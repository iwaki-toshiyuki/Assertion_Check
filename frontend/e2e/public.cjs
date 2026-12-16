// 開発サーバーの公開画面を開き、未ログインの利用者が操作できる範囲を確かめる。
module.exports = (test, expect) => {
  test.use({actionTimeout:6000})
  // スマホ幅とPC幅で同じページを巡回し、表示崩れやJavaScriptエラーを検出する。
  for(const width of [390,1280]) {
    test('公開画面の表示・コンソール '+width,async({page})=>{
      test.setTimeout(90000)
      await page.setViewportSize({width,height:844})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      // レポートで問題のあるページを特定できるよう、URLごとに確認手順を分ける。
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
        // フォントの読み込み後に横幅を測り、はみ出しがあっても残りのページの検証を続ける。
        await page.evaluate(async()=>{await document.fonts.ready})
        expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth),path).toBeLessThanOrEqual(width)
      })
      expect(errors).toEqual([])
    })
  }
  // 確認欄と異なるパスワードを入力し、登録前に不一致の案内が表示されるか確認する。
  test('登録時のパスワード不一致を送信前に拒否',async({page})=>{
    // 実際の登録を防ぐため、このテストではGET以外の通信を遮断する。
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
  // パスワードの表示切り替えと、再設定画面でブラウザがメール形式の誤りを検出することを確認する。
  test('ログインの表示切替と再設定リンク・不正メール',async({page})=>{
    await page.goto('/login')
    await page.getByRole('button',{name:'パスワードを表示する'}).click()
    await expect(page.locator('#password')).toHaveAttribute('type','text')
    await page.locator('a[href="/password-reset"]').click()
    const email=page.locator('input[type=email]')
    await email.fill('invalid')
    expect(await email.evaluate(el=>el.validity.typeMismatch)).toBe(true)
  })
  // 保護された各URLを直接開き、ログイン画面に移ってメール入力欄が表示されるか確認する。
  for(const path of ['/','/analysis/new','/analysis/1','/mypage'])
    test('未ログイン時に保護 '+path,async({page})=>{
      await page.goto(path)
      await expect(page).toHaveURL(/\/login$/,{timeout:12000})
      await expect(page.locator('input[type=email]')).toBeVisible()
    })
}
