module.exports = (test, expect, build, root) => {
  const src = root+'/src'
  const mock = root+'/e2e/doubles.mjs'
  const aliases = ['next/image',...['login','signup','confirm-signup','auto-login','resend-code','reset-password','error-message'].map(k=>'@/lib/auth/'+k),'next/navigation','next/link','aws-amplify/auth','@/lib/env','@/lib/api/users',
    '@/lib/auth/current-user','@/lib/auth/logout','@/lib/amplify']
  const record = {id:42,situation:'会議の日程',response:'予定を確認します',createdAt:'2026-01-01',
    assertiveScore:65,aggressiveScore:20,nonAssertiveScore:15,feedback:'相手を尊重できました',improvement:'別の日を提案しましょう'}
  let bundle
  async function mount(page,path,remaining=8){
    bundle ??= build({
      absWorkingDir:root, bundle:true,write:false,jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},
      alias:{'@':src,...Object.fromEntries(aliases.map(k=>[k,mock]))},
      stdin:{resolveDir:root,loader:'jsx',contents:`
        import {createRoot} from 'react-dom/client'
        import Home from './src/app/(authenticated)/page'
        import New from './src/app/(authenticated)/analysis/new/page'
        import Detail from './src/app/(authenticated)/analysis/[id]/page'
        import Profile from './src/app/(authenticated)/mypage/page'
        import Logout from './src/components/auth/LogoutButton'
        import Login from './src/components/auth/LoginForm'
        import Signup from './src/components/auth/SignUpForm'
        import Confirm from './src/components/auth/ConfirmSignUpForm'
        import Reset from './src/components/auth/ResetPasswordRequestForm'
        import Finish from './src/components/auth/ResetPasswordConfirmForm'
        const View={'/login':Login,'/signup':Signup,'/signup/confirm':Confirm,'/password-reset':Reset,'/password-reset/confirm':Finish,'/':Home,'/analysis/new':New,'/analysis/42':Detail,'/mypage':Profile,'/logout':Logout}[location.pathname]
        createRoot(document.getElementById('app')).render(<View/>)
      `}}).outputFiles[0].text
    const writes=[]
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/*',r=>{
      const req=r.request(), u=new URL(req.url())
      if(u.origin!=='http://fixture.invalid')return r.abort()
      if(req.isNavigationRequest())return r.fulfill({contentType:'text/html',body:'<!doctype html><div id="app"></div>'})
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
  test('模擬API・ユーザー情報とGoogle連携ボタン',async({page})=>{
    await mount(page,'/mypage')
    for(const t of ['検証ユーザー','fixture.test@gmail.com'])await expect(page.getByText(t)).toBeVisible()
    await expect(button(page,'Googleアカウントを連携')).toBeEnabled()
  })
  test('模擬API・Gmail以外では連携を表示しない',async({page})=>{
    await mount(page,'/mypage?nongmail')
    await expect(page.getByText('fixture@example.invalid')).toBeVisible()
    await expect(button(page,'Googleアカウントを連携')).toHaveCount(0)
  })
  test('模擬API・Google連携の完了表示',async({page})=>{
    const writes=await mount(page,'/mypage')
    await page.evaluate(()=>sessionStorage.setItem('assertion-check.google-link-state','fixture'))
    await page.goto('http://fixture.invalid/mypage?code=example&state=fixture')
    await page.addScriptTag({content:bundle})
    await expect(page.getByText(/Googleアカウントは連携済みです/)).toBeVisible()
    expect(writes.map(w=>w.slice(0,2))).toEqual([['POST','/api/users/me/google-link/finish']])
    await expect(page).toHaveURL('http://fixture.invalid/mypage')
  })
  test('模擬認証・ログアウト後の遷移先',async({page})=>{
    await mount(page,'/logout')
    await button(page,'ログアウト').click()
    await expect(page.locator('body')).toHaveAttribute('data-logged-out','yes')
    await expect(page.locator('body')).toHaveAttribute('data-destination','/login')
  })
  const email='sample@example.invalid'
  const password='Sample123!xyz'
  const submit=async(page,fields,destination)=>{
    for(const [id,value] of Object.entries(fields))await page.locator('#'+id).fill(value)
    await page.locator('button[type=submit]').click()
    await expect(page.locator('body')).toHaveAttribute('data-destination',destination)
  }
  test('模擬認証・メール登録と確認後の自動ログイン',async({page})=>{
    await mount(page,'/signup')
    const next='/signup/confirm?email='+encodeURIComponent(email)
    await submit(page,{email,password,username:'サンプル','confirm-password':password},next)
    await page.goto('http://fixture.invalid'+next)
    await page.addScriptTag({content:bundle})
    await submit(page,{confirmationCode:'123456'},'/')
  })
  test('模擬認証・メールログイン後ホームへ',async({page})=>{
    await mount(page,'/login')
    await submit(page,{email,password},'/')
  })
  for(const path of ['/login','/signup'])test('模擬認証・Google呼び出し '+path,async({page})=>{
    await mount(page,path)
    await page.getByRole('button',{name:/Googleで/}).click()
    await expect(page.locator('body')).toHaveAttribute('data-provider','Google')
  })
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
