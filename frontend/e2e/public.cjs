module.exports = (test, expect) => {
  test.use({actionTimeout:6000})
  for(const width of [390,1280]) {
    test('公開画面の表示・コンソール '+width,async({page})=>{
      test.setTimeout(90000)
      await page.setViewportSize({width,height:844})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      for(const [path,title] of Object.entries({
        signup:'新規登録','signup/confirm':'メール認証','password-reset':'パスワードの再設定',
        'password-reset/confirm':'新しいパスワードの設定','assertion-guide':'アサーション',
        terms:'利用規約',privacy:'プライバシーポリシー'
      })) await test.step(path,async()=>{
        expect((await page.goto('/'+path)).ok()).toBeTruthy()
        await expect(page.getByRole('heading',{name:title}).first()).toBeVisible()
        if(path.endsWith('confirm')) await expect(page.locator('#confirmationCode')).toBeEditable()
        if(path==='assertion-guide')for(const label of ['① アサーティブ','② アグレッシブ','③ ノンアサーティブ'])
          await expect(page.getByText(label,{exact:true})).toBeVisible()
        await page.evaluate(async()=>{await document.fonts.ready})
        expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth),path).toBeLessThanOrEqual(width)
      })
      expect(errors).toEqual([])
    })
  }
  test('登録時のパスワード不一致を送信前に拒否',async({page})=>{
    await page.route('**/*',r=>r.request().method()==='GET'?r.continue():r.abort())
    await page.goto('/login')
    await expect(page.getByRole('button',{name:'Googleでログイン'})).toBeVisible()
    await page.locator('a[href="/signup"]').click()
    await expect(page.getByRole('button',{name:/Googleで/})).toBeVisible()
    await page.locator('#username').fill('テスト')
    await page.locator('#email').fill('sample@example.invalid')
    await page.locator('#password').fill('Example1!abc')
    await page.locator('#confirm-password').fill('Example2!abc')
    await page.locator('button[type=submit]').click()
    await expect(page.getByText('パスワードが一致しません。')).toBeVisible()
  })
  test('ログインの表示切替と再設定リンク・不正メール',async({page})=>{
    await page.goto('/login')
    await page.getByRole('button',{name:'パスワードを表示する'}).click()
    await expect(page.locator('#password')).toHaveAttribute('type','text')
    await page.locator('a[href="/password-reset"]').click()
    const email=page.locator('input[type=email]')
    await email.fill('invalid')
    expect(await email.evaluate(el=>el.validity.typeMismatch)).toBe(true)
  })
  for(const path of ['/','/analysis/new','/analysis/1','/mypage'])
    test('未ログイン時に保護 '+path,async({page})=>{
      await page.goto(path)
      await expect(page).toHaveURL(/\/login$/,{timeout:12000})
      await expect(page.locator('input[type=email]')).toBeVisible()
    })
}
