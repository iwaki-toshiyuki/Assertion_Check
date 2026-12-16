// 設定された開始ページが正常に応答し、本文が空でないことを確認する。
import {test,expect} from 'playwright/test';

test('対象ページが正常に開き、本文が表示される', async ({page,baseURL})=>{
  const errors=[];
  // 読み込み中の例外も拾えるように、ページを開く前に監視を開始する。
  page.on('pageerror', e => errors.push(e.message));
  const response = await page.goto(baseURL);
  expect(response?.ok()).toBe(true);
  await expect(page.locator('body')).not.toHaveText('');
  expect(errors).toEqual([]);
});
