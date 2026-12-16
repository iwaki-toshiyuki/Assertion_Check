// Build the real Hono routes with a disposable database and deterministic AI.
module.exports = (test,expect,{build,PGlite,backend,fs,load})=>{
  test('一時DB・入力検証、分析と保存、日次上限、履歴の分離と削除',async({},info)=>{
    test.setTimeout(60000)
    const file=info.outputPath('api.cjs')
    await build({
      absWorkingDir:backend,platform:'node',bundle:true,format:'cjs',outfile:file,
      stdin:{resolveDir:backend,contents:`
        import { Hono } from 'hono'
        import analysis from './src/routes/analysis'
        import records from './src/routes/records'
        export { setDB } from './src/db/client.js'
        export { analysisResponseSchema } from './src/schemas/analysis'
        export const app=new Hono()
        app.use('*',async(c,next)=>{c.set('cognitoSub',c.req.header('X-Fixture'));await next()})
        app.route('/analysis',analysis)
        app.route('/records',records)
      `},
      plugins:[{name:'isolated',setup(b){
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
            if(JSON.parse(prompt).situation==='通信失敗')throw new BedrockRequestError()
            return JSON.stringify({assertive:60,aggressive:25,nonAssertive:15,feedback:'評価',suggestion:'改善例'})
          }
        `})
      }}],external:['@electric-sql/pglite']
    })
    const {app,setDB,analysisResponseSchema}=load(file)
    const pg=new PGlite()
    try{
      await pg.waitReady
      setDB(pg)
      for(const sql of fs.readdirSync(backend+'/drizzle').filter(f=>f.endsWith('.sql')).sort())
        await pg.exec(fs.readFileSync(backend+'/drizzle/'+sql,'utf8'))
      await pg.exec("insert into users(cognito_sub,username) values ('a','A'),('b','B')")
      const request=(path,method='GET',body,user='a')=>app.request(path,{
        method,headers:{'X-Fixture':user,'Content-Type':'application/json'},body:JSON.stringify(body)})
      const read=async path=>{const r=await request(path);expect(r.status).toBe(200);return r.json()}
      const submit=situation=>request('/analysis','POST',{situation,response:'対応'})
      await test.step('入力の境界値と合計100の検証',async()=>{
        for(const value of ['','あ'.repeat(501)])expect((await submit(value)).status).toBe(400)
        expect(analysisResponseSchema.safeParse({assertive:60,aggressive:20,nonAssertive:19,feedback:'評価',suggestion:'改善'}).success).toBe(false)
        expect((await read('/analysis/usage')).remainingCount).toBe(10)
      })
      await test.step('日本時間0時の直前は前日、0時ちょうどは当日',async()=>{
        await pg.exec(`insert into analysis_usage(user_id,created_at)
          select 2, (date_trunc('day', now() at time zone 'Asia/Tokyo') at time zone 'Asia/Tokyo') + delta
          from (values (interval '-1 second'),(interval '0 seconds')) offsets(delta)`)
        expect((await (await request('/analysis/usage','GET',undefined,'b')).json()).remainingCount).toBe(9)
      })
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
      await test.step('詳細取得と一時データの削除',async()=>{
        expect(await read('/records/21')).toMatchObject({situation:'予定21',response:'対応',feedback:'評価',improvement:'改善例'})
        expect((await request('/records/21','DELETE')).status).toBe(204)
        expect((await request('/records/21')).status).toBe(404)
        expect((await read('/records')).pagination.total).toBe(20)
        expect((await read('/analysis/usage')).remainingCount).toBe(9)
      })
    }finally{await pg.close()}
  })
}
