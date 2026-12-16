// ブラウザからローカルHTTPサーバーを経由し、Reactの画面、HonoのAPI、一時DBをまとめて検証する。
module.exports = (test,expect,{backend,build,load})=>{
  const root=backend+'/../frontend'
  const adapter=root+'/e2e/integration-browser.mjs'
  // 認証SDKやNext.jsのルーターを置き換え、画面からAPIへの通信には実際のfetchを使う。
  const aliases=['aws-amplify/auth','next/link','next/navigation','@/lib/auth/current-user','@/lib/env','@/lib/amplify']
  const serve=load(backend+'/node_modules/@hono/node-server').serve
  let bundle
  async function start(app){
    bundle ??= (await build({
      absWorkingDir:root,bundle:true,write:false,jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},
      alias:{'@':root+'/src',...Object.fromEntries(aliases.map(key=>[key,adapter]))},
      stdin:{resolveDir:root,loader:'jsx',contents:`
        import {createRoot} from 'react-dom/client'
        import Home from './src/app/(authenticated)/page'
        import New from './src/app/(authenticated)/analysis/new/page'
        import Detail from './src/app/(authenticated)/analysis/[id]/page'
        import Profile from './src/app/(authenticated)/mypage/page'
        const View={'/':Home,'/analysis/new':New,'/mypage':Profile}[location.pathname] || Detail
        createRoot(document.getElementById('app')).render(<View/>)
      `}
    })).outputFiles[0].text
    // テストごとにループバックの空きポートを使い、APIと画面を同じサーバーで提供する。
    const server=serve({hostname:'127.0.0.1',port:0,fetch:req=>{
      const path=new URL(req.url).pathname
      if(path.startsWith('/api/'))return app.fetch(req)
      if(path==='/app.js')return new Response(bundle,{headers:{'Content-Type':'application/javascript'}})
      return new Response('<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><div id="app"></div><script src="/app.js"></script>',{headers:{'Content-Type':'text/html'}})
    }})
    await load('node:events').once(server,'listening')
    // テスト終了時に残った接続も閉じ、次のテストへサーバーを持ち越さない。
    return {origin:'http://127.0.0.1:'+server.address().port,close:()=>new Promise(resolve=>{
      server.close(resolve)
      server.closeAllConnections()
    })}
  }
  const headers={Authorization:'Bearer fixture-a'}
  const button=(page,name)=>page.getByRole('button',{name,exact:true})
  // 状況を表す4項目と自分の対応を画面上の順序で入力する。
  async function fill(page){
    const fields=page.locator('textarea')
    await expect(fields).toHaveCount(5)
    const values=['同僚','会議中','準備中','資料の依頼','明日にしましょう']
    for(const [i,value] of values.entries())await fields.nth(i).fill(value)
  }
  // ユーザー同期から履歴の削除までを通し、画面とAPIの両方から保存状態を確かめる。
  test('HTTP結合・ユーザー同期→分析→再読込→履歴→削除→残数',async({page,api})=>{
    const {origin,close}=await start(api.app)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    try{
      await page.goto(origin+'/mypage')
      await expect(page.getByText('結合テスト',{exact:true})).toBeVisible()
      await page.goto(origin+'/')
      await expect(page.getByText('分析履歴はまだありません。')).toBeVisible()
      await page.getByRole('link',{name:'新規作成'}).click()
      await expect(page.getByText(/残り10回/)).toBeVisible()
      await fill(page)
      await button(page,'分析する').click()
      await expect(page).toHaveURL(origin+'/analysis/1')
      await expect(page.getByText('60%',{exact:true})).toBeVisible()
      // 再読み込み後も同じ結果が見えることを確認し、画面内だけに値が残っているケースを除く。
      await page.reload()
      for(const t of ['60%','25%','15%','明日にしましょう','評価','改善例'])
        await expect(page.getByText(t,{exact:true}).first()).toBeVisible()
      const saved=await page.request.get(origin+'/api/records/1',{headers})
      expect(await saved.json()).toMatchObject({response:'明日にしましょう',situation:expect.stringContaining('資料の依頼')})
      await page.goto(origin+'/')
      // 作成した履歴を本文で選び、削除を取り消した場合と確定した場合の取得結果を比較する。
      await page.getByRole('link').filter({hasText:'資料の依頼'}).click()
      await button(page,'この履歴を削除').click()
      await button(page,'キャンセル').click()
      expect((await page.request.get(origin+'/api/records/1',{headers})).status()).toBe(200)
      await button(page,'この履歴を削除').click()
      await button(page,'削除する').click()
      await expect(page.getByText('分析履歴はまだありません。')).toBeVisible()
      expect((await page.request.get(origin+'/api/records/1',{headers})).status()).toBe(404)
      await page.goto(origin+'/analysis/new')
      await expect(page.getByText(/残り9回/)).toBeVisible()
      expect(errors).toEqual([])
    }finally{await close()}
  })
  // AI通信の失敗後も入力と利用枠が残り、再試行に成功した1件だけが保存されることを確認する。
  test('HTTP結合・AI通信失敗後も入力を保持して再試行できる',async({page,api})=>{
    await api.register()
    const {origin,close}=await start(api.app)
    try{
      await page.goto(origin+'/analysis/new')
      await expect(page.getByText(/残り10回/)).toBeVisible()
      await fill(page)
      const response=page.locator('textarea').last()
      await response.fill('通信失敗')
      await button(page,'分析する').click()
      await expect(page.getByRole('alert')).toContainText('分析中にエラーが発生しました')
      await expect(response).toHaveValue('通信失敗')
      await expect(page.locator('textarea').first()).toHaveValue('同僚')
      expect((await api.read('/analysis/usage')).remainingCount).toBe(10)
      await response.fill('時間を相談します')
      await button(page,'分析する').click()
      await expect(page.getByText('時間を相談します',{exact:true})).toBeVisible()
      expect((await api.read('/records')).pagination.total).toBe(1)
      expect((await api.read('/analysis/usage')).remainingCount).toBe(9)
    }finally{await close()}
  })
  // 画面を開いた後に別の操作で最後の枠を使い、上限エラーを受けて送信ボタンが無効になるか調べる。
  test('HTTP結合・表示後に別操作で上限到達、429を表示して再送を止める',async({page,api})=>{
    await api.register()
    await api.pg.exec('insert into analysis_usage(user_id) select 1 from generate_series(1,9)')
    const {origin,close}=await start(api.app)
    try{
      await page.goto(origin+'/analysis/new')
      await expect(page.getByText(/残り1回/)).toBeVisible()
      await fill(page)
      expect((await api.submit('最後の枠')).status).toBe(200)
      const response=page.waitForResponse(r=>r.url()===origin+'/api/analysis')
      await button(page,'分析する').click()
      expect((await response).status()).toBe(429)
      await expect(page.getByText(/本日の分析回数の上限/)).toBeVisible()
      await expect(button(page,'分析する')).toBeDisabled()
      expect((await api.read('/records')).pagination.total).toBe(1)
    }finally{await close()}
  })
}
