// 実際のHonoアプリとDrizzleを使い、テストごとに独立した一時DBでAPIの動作を確かめる。
module.exports = (test,expect,{build,PGlite,backend,fs,load})=>{
  // API単体とブラウザ結合の両テストで、同じ初期化と後片付けを使う。
  const isolated=test.extend({
    api:[async ({},use,info)=>{
    const file=info.outputPath('api.cjs')
    await build({
      absWorkingDir:backend,platform:'node',bundle:true,format:'cjs',outfile:file,
      stdin:{resolveDir:backend,contents:`
        export {app} from './src/app'
        export {setDB} from './src/db/client.js'
        export {analysisResponseSchema} from './src/schemas/analysis'
      `},
      // テスト用ビルドだけで認証情報の検証とGoogle連携ルートを差し替える。
      plugins:[{name:'isolated',setup(b){
        b.onResolve({filter:/^(aws-jwt-verify|.*\/env|.*\/google-link\.js)$/},args=>{
          if(args.importer.includes('node_modules'))return
          return {path:args.path,namespace:'local'}
        })
        b.onLoad({filter:/.*/,namespace:'local'},args=>({
          resolveDir:backend,contents:args.path.endsWith('google-link.js')
            ? "import { Hono } from 'hono'; export default new Hono()"
            : `
            export const env={cognitoUserPoolId:'fixture',cognitoAppClientId:'fixture',corsOrigin:'http://localhost:3000'}
            export const CognitoJwtVerifier={create:()=>({verify:async token=>{
              if(!['fixture-a','fixture-b'].includes(token))throw Error('unrecognized fixture')
              return {sub:token.slice(-1)}
            }})}
          `
        }))
        // DBの接続先をPGliteに切り替え、Bedrockの代わりに固定の分析結果や失敗を返す。
        b.onResolve({filter:/\/(client|bedrock)(\.js)?$/},args=>{
          if(args.importer.includes('node_modules'))return
          return {path:args.path.includes('bedrock')?'ai':'db',namespace:'fixture'}
        })
        b.onLoad({filter:/.*/,namespace:'fixture'},args=>args.path==='db'?{
          resolveDir:backend,contents:`
            import {drizzle} from 'drizzle-orm/pglite'
            let db
            export function setDB(pg){db=drizzle(pg)}
            export const getDb=async()=>db
          `
        }:{contents:`
          export class BedrockRequestError extends Error {}
          export async function converseWithClaude(_,prompt){
            if(JSON.parse(prompt).situation==='不正な回答')return '{}'
            if(JSON.parse(prompt).situation==='通信失敗' || JSON.parse(prompt).response==='通信失敗')throw new BedrockRequestError()
            if(JSON.parse(prompt).situation==='全て0')return JSON.stringify({safetyFirst:false,assertive:0,aggressive:0,nonAssertive:0,feedback:'評価',suggestion:'改善例'})
            if(JSON.parse(prompt).situation==='合計99')return JSON.stringify({safetyFirst:false,assertive:33,aggressive:33,nonAssertive:33,feedback:'評価',suggestion:'改善例'})
            if(JSON.parse(prompt).situation==='危険')return JSON.stringify({safetyFirst:true})
            if(JSON.parse(prompt).situation==='情報不足')return JSON.stringify({insufficient:true,feedback:'判断保留',suggestion:'具体的には？'})
            return JSON.stringify({safetyFirst:false,assertive:60,aggressive:25,nonAssertive:15,feedback:'評価',suggestion:'改善例'})
          }
        `})
      }}],external:['@electric-sql/pglite']
    })
    const {app,setDB,analysisResponseSchema}=load(file)
    const pg=new PGlite()
    try{
      await pg.waitReady
      setDB(pg)
      // 本番用と同じマイグレーションをファイル名順に適用し、空のDBから開始する。
      for(const sql of fs.readdirSync(backend+'/drizzle').filter(f=>f.endsWith('.sql')).sort())
        await pg.exec(fs.readFileSync(backend+'/drizzle/'+sql,'utf8'))

      // テスト用の利用者を指定してHonoに直接リクエストを渡す。
      const request=(path,method='GET',body,user='a')=>app.request('/api'+path,{
        method,headers:{Authorization:'Bearer fixture-'+user,'Content-Type':'application/json'},body:JSON.stringify(body)})
      const read=async path=>{const r=await request(path);expect(r.status).toBe(200);return r.json()}
      const submit=situation=>request('/analysis','POST',{situation,response:'対応'})
      const register=async(user='a')=>{
        const r=await request('/users/me','POST',{username:user},user)
        expect(r.status).toBe(200)
        return r.json()
      }
      await use({app,pg,request,read,submit,register,analysisResponseSchema})
    }finally{await pg.close()}
    },{timeout:60000}]
  })
  load(backend+'/../frontend/e2e/integration.cjs')(isolated,expect,{backend,build,load})
  // 公開のヘルスチェックと認証必須のAPIを区別し、同じ利用者の再同期で登録が重複しないことを確認する。
  isolated('API・ヘルスチェック、未認証、ユーザー同期と入力制限',async({api})=>{
    const {app,request,register}=api
    expect((await app.request('/health')).status).toBe(200)
    for(const path of ['/api/users/me','/api/records','/api/analysis/usage'])
      expect((await app.request(path)).status).toBe(401)
    expect((await request('/users/me')).status).toBe(404)
    for(const username of ['   ','あ'.repeat(21)])
      expect((await request('/users/me','POST',{username})).status).toBe(400)
    const first=await register()
    expect(await register()).toEqual(first)
    expect(await api.read('/users/me')).toEqual(first)
  })
  // 検索条件を組み合わせた件数、不正な条件の拒否、別の利用者の履歴が空であることを確認する。
  isolated('API・ユーザー別の履歴、検索、ページと日付条件',async({api})=>{
    const {register,submit,request,read}=api
    await register()
    await register('b')
    expect((await submit('予定調整')).status).toBe(200)
    expect((await submit('会議')).status).toBe(200)
    expect((await read('/records?q=予定&type=assertive&period=1w')).pagination.total).toBe(1)
    expect((await read('/records?type=aggressive')).pagination.total).toBe(0)
    for(const query of ['period=bad','type=bad','page=1.5','q='+'x'.repeat(101)])
      expect((await request('/records?'+query)).status).toBe(400)
    const other=await request('/records','GET',undefined,'b')
    expect((await other.json()).records).toEqual([])
    expect((await read('/records')).pagination.total).toBe(2)
  })
  // AIから返答が届く前の失敗だけ利用枠を戻す。形式が不正な返答も履歴には残さない。
  isolated('API・AI通信失敗は枠を戻し、不正な回答は保存しない',async({api})=>{
    await api.register()
    for(const [input,left] of [['通信失敗',10],['不正な回答',9]]){
      expect((await api.submit(input)).status).toBe(500)
      expect((await api.read('/analysis/usage')).remainingCount).toBe(left)
      expect((await api.read('/records')).pagination.total).toBe(0)
    }
  })
  // 分析内容と分析結果の保存が一つのトランザクションで行われることを確認する。
  isolated('API・結果の書き込み失敗時に入力レコードもロールバック',async({api})=>{
    await api.register()
    // 一時DBだけに制約を加えて2回目のINSERTを失敗させ、先に保存した入力も取り消されるか調べる。
    await api.pg.exec("alter table analysis_results add constraint fixture_error check (feedback <> '評価')")
    expect((await api.submit('保存失敗')).status).toBe(500)
    for(const table of ['records','analysis_results']){
      const result=await api.pg.query('select count(*)::int as n from '+table)
      expect(result.rows[0].n).toBe(0)
    }
    expect((await api.read('/analysis/usage')).remainingCount).toBe(9)
  })
  isolated('一時DB・合計99の得点を割合に変換して履歴に保存する',async({api})=>{
    await api.register()
    const response=await api.submit('合計99')
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({assertive:34,aggressive:33,nonAssertive:33})
    expect((await api.read('/records/trend')).records).toMatchObject([
      {assertiveScore:34,aggressiveScore:33,nonAssertiveScore:33}
    ])
    expect((await api.read('/analysis/usage')).remainingCount).toBe(9)
  })

  isolated('一時DB・判断保留時は利用枠だけを消費して履歴を保存しない',async({api})=>{
    await api.register()
    for(const situation of ['危険','情報不足','全て0']){
      const response=await api.submit(situation)
      expect(response.status).toBe(422)
      const data=await response.json()
      expect(data).not.toHaveProperty('assertive')
      expect(data.suggestion).toBeTruthy()
    }
    expect((await api.read('/analysis/usage')).remainingCount).toBe(7)
    expect((await api.read('/records/trend')).records).toHaveLength(0)
  })

  // 同じ利用者のデータを段階的に増やし、入力の検証から履歴削除後の残数まで追跡する。
  isolated('一時DB・入力検証、分析と保存、日次上限、履歴の分離と削除',async({api})=>{
      const {pg,request,read,submit,analysisResponseSchema}=api
      await api.register()
      await api.register('b')
      // 入力不備で分析枠を消費せず、割合の合計が99の回答は検証を通らないことを確認する。
      await test.step('入力の境界値と合計100の検証',async()=>{
        for(const value of ['','あ'.repeat(501)])expect((await submit(value)).status).toBe(400)
        expect(analysisResponseSchema.safeParse({assertive:60,aggressive:20,nonAssertive:19,feedback:'評価',suggestion:'改善'}).success).toBe(false)
        expect((await read('/analysis/usage')).remainingCount).toBe(10)
      })
      // 別の利用者の使用履歴を日付境界の前後に置き、当日分の1件だけが集計されるか調べる。
      await test.step('日本時間0時の直前は前日、0時ちょうどは当日',async()=>{
        await pg.exec(`insert into analysis_usage(user_id,created_at)
          select 2, (date_trunc('day', now() at time zone 'Asia/Tokyo') at time zone 'Asia/Tokyo') + delta
          from (values (interval '-1 second'),(interval '0 seconds')) offsets(delta)`)
        expect((await (await request('/analysis/usage','GET',undefined,'b')).json()).remainingCount).toBe(9)
      })
      // 500文字ちょうどの入力を含む10件を保存し、上限到達後も別の利用者の残数は変わらないことを確認する。
      await test.step('10回まで保存して11回目を拒否',async()=>{
        for(let i=1;i<=10;i++){
          const r=await submit(i===1?'あ'.repeat(500):'予定'+i)
          expect(r.status).toBe(200)
          expect(await r.json()).toMatchObject({recordId:i,assertive:60,aggressive:25,nonAssertive:15})
        }
        expect((await submit('上限')).status).toBe(429)
        expect((await read('/analysis/usage')).remainingCount).toBe(0)
        expect((await (await request('/analysis/usage','GET',undefined,'b')).json()).remainingCount).toBe(9)
      })
      // 使用履歴の日付だけを過去に移して21件を作り、推移の20件と一覧の最終ページを照合する。
      await test.step('日付の切り替え・最新20件・5件ずつのページ送り',async()=>{
        for(let i=11;i<=21;i++){
          if(i===11||i===21)await pg.exec("update analysis_usage set created_at=now()-interval '2 days'")
          expect((await submit('予定'+i)).status).toBe(200)
        }
        const trend=(await read('/records/trend')).records
        expect(trend.map(r=>r.id)).toEqual(Array.from({length:20},(_,i)=>21-i))
        expect(trend[0]).not.toHaveProperty('situation')
        const first=await read('/records?page=1')
        expect(first.pagination).toMatchObject({total:21,limit:5,totalPages:5})
        expect(first.records.map(r=>r.id)).toEqual([21,20,19,18,17])
        expect((await read('/records?page=5')).records.map(r=>r.id)).toEqual([1])
        expect((await request('/records?page=0')).status).toBe(400)
      })
      // 削除後に詳細が取得できなくなり、消費済みの分析枠は戻らないことを確認する。
      await test.step('詳細取得と一時データの削除',async()=>{
        expect(await read('/records/21')).toMatchObject({situation:'予定21',response:'対応',feedback:'評価',improvement:'改善例'})
        expect((await request('/records/21','DELETE')).status).toBe(204)
        expect((await request('/records/21')).status).toBe(404)
        expect((await read('/records')).pagination.total).toBe(20)
        expect((await read('/analysis/usage')).remainingCount).toBe(9)
      })
  })
}
