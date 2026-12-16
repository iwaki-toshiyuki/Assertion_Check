// ログイン画面のHTTP応答と、ブラウザでのフォーム表示を別々に検証する。
import { test, expect } from 'playwright/test';

test('ログイン画面のHTTP応答とタイトル', async ({request,baseURL})=>{
  // 転送先の成功を誤って数えないよう、最初の応答のステータスとタイトルを調べる。
  const response = await request.get(baseURL,{maxRedirects:0});
  expect(response.status()).toBe(200);
  expect(await response.text()).toContain('<title>アサーションCheck</title>');
});

// 画面幅ごとに入力欄、ログインボタン、再設定と新規登録へのリンクを確認する。
for (const width of [390,1280]) {
  test('ログイン画面の表示とブラウザエラー '+width+'px',async ({page},info)=>{
    // 未処理の例外とコンソールへのエラー出力をまとめて記録する。
    const errors=[];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', msg => { if(msg.type()==='error') errors.push(msg.text()) });
    await page.setViewportSize({width,height:844});
    await page.goto('/login');
    for(const type of ['email','password']){
      const input=page.locator('input[type='+type+']');
      await expect(input).toBeVisible({timeout:15000});
      await expect(input).toBeEditable();
    }
    await expect(page.getByRole('button',{name:'ログイン',exact:true})).toBeVisible();
    await expect(page.locator('a[href="/password-reset"]').first()).toBeVisible();
    await expect(page.locator('a[href="/signup"]').first()).toBeVisible();
    await page.evaluate(async()=>{await document.fonts.ready});
    // 描画中の撮影だけが失敗した場合は、次の描画を待って最大2回再試行する。
    for (let attempt = 0; ; attempt++) {
      try {
        const body = await page.screenshot({ fullPage: true, animations: 'disabled' });
        await info.attach('login-'+width, { body, contentType: 'image/png' });
        break;
      } catch (error) {
        if (attempt >= 2 || !String(error).includes('Unable to capture screenshot')) throw error;
        await page.evaluate(() => new Promise(done =>
          requestAnimationFrame(() => requestAnimationFrame(() => done()))));
      }
    }
    // ページの内容が画面幅を超え、横スクロールが必要になっていないか確認する。
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(errors).toEqual([]);
  });
}
