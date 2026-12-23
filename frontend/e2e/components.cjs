// Reactの画面部品をブラウザで動かし、入力やクリックに対する表示と送信内容を検証する。
module.exports = (test, expect, build, root) => {
  const src = root+'/src'
  const mock = root+'/e2e/doubles.mjs'
  // 認証や画面遷移をテスト用の実装に差し替え、外部サービスに依存せずに分岐を再現する。
  const aliases = ['next/image',...['login','signup','confirm-signup','auto-login','resend-code','reset-password','error-message'].map(k=>'@/lib/auth/'+k),'next/navigation','next/link','aws-amplify/auth','@/lib/env','@/lib/api/users',
    '@/lib/auth/current-user','@/lib/auth/logout','@/lib/amplify']
  const record = {id:42,situation:'会議の日程',response:'予定を確認します',createdAt:'2026-01-01',
    assertiveScore:65,aggressiveScore:20,nonAssertiveScore:15,feedback:'相手を尊重できました',improvement:'別の日を提案しましょう'}
  let bundle
  // 指定した画面を開き、テスト中に発生した更新リクエストを呼び出し側に返す。
  async function mount(page,path,remaining=8){
    // 同じ画面群を繰り返し使うため、初回だけブラウザ用のコードを生成する。
    bundle ??= build({
      absWorkingDir:root, bundle:true,write:false,jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},
      alias:{'@':src,...Object.fromEntries(aliases.map(k=>[k,mock]))},
      stdin:{resolveDir:root,loader:'jsx',contents:`
        import {createRoot} from 'react-dom/client'
        import Home from './src/app/(authenticated)/page'
        import New from './src/app/(authenticated)/analysis/new/page'
        import Detail from './src/app/(authenticated)/analysis/[id]/page'
        import Profile from './src/app/(authenticated)/mypage/page'
        import Guard from './src/components/auth/AuthGuard'
        import Logout from './src/components/auth/LogoutButton'
        import Login from './src/components/auth/LoginForm'
        import Signup from './src/components/auth/SignUpForm'
        import Confirm from './src/components/auth/ConfirmSignUpForm'
        import Reset from './src/components/auth/ResetPasswordRequestForm'
        import Finish from './src/components/auth/ResetPasswordConfirmForm'
        const View={'/login':Login,'/signup':Signup,'/signup/confirm':Confirm,'/password-reset':Reset,'/password-reset/confirm':Finish,'/':Home,'/analysis/new':New,'/analysis/42':Detail,'/mypage':Profile,'/logout':Logout}[location.pathname]
        createRoot(document.getElementById('app')).render(location.pathname === '/protected' ? <Guard><textarea aria-label="下書き"/></Guard> : <View/>)
      `}}).outputFiles[0].text
    const writes=[]
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    // テスト用のURLだけに応答し、意図しない外部通信を遮断する。
    await page.route('**/*',r=>{
      const req=r.request(), u=new URL(req.url())
      if(u.origin!=='http://fixture.invalid')return r.abort()
      if(req.isNavigationRequest())return r.fulfill({contentType:'text/html',body:'<!doctype html><div id="app"></div>'})
      // GET以外の通信を記録し、キャンセル時の誤送信や二重送信を検出する。
      if(req.method()!=='GET')writes.push([req.method(),u.pathname,req.postData()])
      const n=Number(u.searchParams.get('page')||1)
      const data={
        '/api/analysis/usage':{dailyLimit:10,remainingCount:remaining},'/api/analysis':{recordId:42},
        '/api/users/me/google-link/finish':{status:'linked'},
        '/api/records/42':record,'/api/users/me/google-link':{status:'available'},
        '/api/records/trend':{records:Array.from({length:20},(_,i)=>({...record,id:20-i}))},
        '/api/records':{records:[{...record,situation:'会議の日程'+n}],pagination:{page:n,total:2,totalPages:2,limit:1}}
      }[u.pathname]
      return data?r.fulfill({json:data}):r.abort()
    })
    await page.goto('http://fixture.invalid'+path)
    await page.addScriptTag({content:bundle})
    expect(errors).toEqual([])
    return writes
  }
  const button=(page,name)=>page.getByRole('button',{name,exact:true})
  // 入力前は送信不可。入力後は残り回数に応じて、送信なしと1回だけの送信を区別する。
  for(const remaining of [0,8])test('模擬API・残り'+remaining+'回と分析送信',async({page})=>{
    const writes=await mount(page,'/analysis/new',remaining)
    await expect(page.getByText('残り'+remaining+'回',{exact:false})).toBeVisible()
    const submit=button(page,'分析する')
    await expect(submit).toBeDisabled()
    for(const field of await page.locator('textarea').all())await field.fill('会議の予定')
    if(!remaining){await expect(submit).toBeDisabled();expect(writes).toHaveLength(0);return}
    await submit.click()
    await expect(page.locator('body')).toHaveAttribute('data-destination','/analysis/42')
    expect(writes).toHaveLength(1)
    expect(writes[0].slice(0,2)).toEqual(['POST','/api/analysis'])
    expect(JSON.parse(writes[0][2]).response).toBe('会議の予定')
  })
  // 詳細画面の数値と文章を照合し、削除を確定したときだけ対象の履歴にDELETEが届くことを確認する。
  test('模擬API・詳細の割合と評価・改善例・削除取消と確定',async({page})=>{
    const writes=await mount(page,'/analysis/42')
    for(const value of ['65%','20%','15%',record.feedback,record.improvement,record.situation,record.response])
      await expect(page.getByText(value,{exact:true})).toBeVisible()
    await button(page,'この履歴を削除').click()
    await button(page,'キャンセル').click()
    expect(writes).toHaveLength(0)
    await button(page,'この履歴を削除').click()
    await button(page,'削除する').click()
    await expect(page.locator('body')).toHaveAttribute('data-destination',/^\//)
    expect(writes.map(w=>w.slice(0,2))).toEqual([['DELETE','/api/records/42']])
  })
  // グラフの3系列が各20点を持ち、次のページで履歴とボタンの状態が切り替わることを確認する。
  test('模擬API・履歴と20件の推移・次ページ',async({page})=>{
    await mount(page,'/')
    await expect(page.getByText('会議の日程1')).toBeVisible()
    await expect(page.locator('polyline')).toHaveCount(3)
    for(const line of await page.locator('polyline').all())
      expect((await line.getAttribute('points')).trim().split(/\s+/)).toHaveLength(20)
    await expect(button(page,'前へ')).toBeDisabled()
    await button(page,'次へ').click()
    await expect(page).toHaveURL(/page=2/)
    await page.reload()
    await page.addScriptTag({content:bundle})
    await expect(page.getByText('会議の日程2')).toBeVisible()
    await expect(button(page,'次へ')).toBeDisabled()
  })
  // Gmail利用者にはプロフィールと操作可能な連携ボタンを表示する。
  test('模擬API・ユーザー情報とGoogle連携ボタン',async({page})=>{
    await mount(page,'/mypage')
    for(const t of ['検証ユーザー','fixture.test@gmail.com'])await expect(page.getByText(t)).toBeVisible()
    await expect(button(page,'Googleアカウントを連携')).toBeEnabled()
  })
  // プロフィールの読み込みを待ち、Gmail以外で連携ボタンが出ないことを確認する。
  test('模擬API・Gmail以外では連携を表示しない',async({page})=>{
    await mount(page,'/mypage?nongmail')
    await expect(page.getByText('fixture@example.invalid')).toBeVisible()
    await expect(button(page,'Googleアカウントを連携')).toHaveCount(0)
  })
  // 連携開始時に保存したstateと同じ値で戻った場合に、連携完了の表示とURLを確認する。
  test('模擬API・Google連携の完了表示',async({page})=>{
    const writes=await mount(page,'/mypage')
    await page.evaluate(()=>sessionStorage.setItem('assertion-check.google-link-state','fixture'))
    await page.goto('http://fixture.invalid/mypage?code=example&state=fixture')
    await page.addScriptTag({content:bundle})
    await expect(page.getByText(/Googleアカウントは連携済みです/)).toBeVisible()
    expect(writes.map(w=>w.slice(0,2))).toEqual([['POST','/api/users/me/google-link/finish']])
    await expect(page).toHaveURL('http://fixture.invalid/mypage')
  })
  // ログアウト処理の呼び出しとログイン画面への遷移指示を別々に確認する。
  test('模擬認証・ログアウト後の遷移先',async({page})=>{
    await mount(page,'/logout')
    await button(page,'ログアウト').click()
    await expect(page.locator('body')).toHaveAttribute('data-logged-out','yes')
    await expect(page.locator('body')).toHaveAttribute('data-destination','/login')
  })
  test('別タブでログアウトしたら再読み込みなしで下書きを閉じる',async({page,context})=>{
    const other=await context.newPage()
    await mount(other,'/protected')
    await other.getByLabel('下書き').fill('架空の相談')
    await mount(page,'/logout')
    await button(page,'ログアウト').click()
    await expect(other.locator('body')).toHaveAttribute('data-destination','/login')
    await expect(other.getByLabel('下書き')).toHaveCount(0)
  })
  test('再表示時に同じ利用者の入力を保持し、利用者が変われば閉じる',async({page})=>{
    await mount(page,'/protected')
    const draft=page.getByLabel('下書き')
    await draft.fill('架空の相談')
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
    await expect(draft).toHaveValue('架空の相談')
    await page.evaluate(()=>{
      sessionStorage.setItem('owner','B')
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await expect(page.locator('body')).toHaveAttribute('data-destination','/login')
    await expect(draft).toHaveCount(0)
  })
  const email='sample@example.invalid'
  const password='Sample123!xyz'
  // 各フォームの入力欄をIDで指定し、送信後にルーターへ渡された遷移先を照合する。
  const submit=async(page,fields,destination)=>{
    for(const [id,value] of Object.entries(fields))await page.locator('#'+id).fill(value)
    await page.locator('button[type=submit]').click()
    await expect(page.locator('body')).toHaveAttribute('data-destination',destination)
  }
  // 登録時のメールアドレスが確認画面に引き継がれ、確認コードの入力後にホームへ進むことを確認する。
  test('模擬認証・メール登録と確認後の自動ログイン',async({page})=>{
    await mount(page,'/signup')
    const next='/signup/confirm?email='+encodeURIComponent(email)
    await submit(page,{email,password,username:'サンプル','confirm-password':password},next)
    await page.goto('http://fixture.invalid'+next)
    await page.addScriptTag({content:bundle})
    await submit(page,{confirmationCode:'123456'},'/')
  })
  // メール認証が成功したときの遷移先はホームとする。
  test('模擬認証・メールログイン後ホームへ',async({page})=>{
    await mount(page,'/login')
    await submit(page,{email,password},'/')
  })
  // 登録画面とログイン画面の両方からGoogle認証の開始処理を呼べることを確認する。
  for(const path of ['/login','/signup'])test('模擬認証・Google呼び出し '+path,async({page})=>{
    await mount(page,path)
    await page.getByRole('button',{name:/Googleで/}).click()
    await expect(page.locator('body')).toHaveAttribute('data-provider','Google')
  })
  // 再設定の申請から確認コードと新しいパスワードの入力を経て、完了通知付きのログイン画面へ進む。
  test('模擬認証・再設定完了後ログインへ',async({page})=>{
    await mount(page,'/password-reset')
    const next='/password-reset/confirm?email='+encodeURIComponent(email)
    await submit(page,{email},next)
    await expect(page.locator('body')).toHaveAttribute('data-requested','yes')
    await page.goto('http://fixture.invalid'+next)
    await page.addScriptTag({content:bundle})
    await submit(page,{confirmationCode:'123456','new-password':password,'confirm-new-password':password},'/login?passwordReset=done')
  })
}
