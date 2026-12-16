import {test,expect} from 'playwright/test';

test('対象ページが正常に開き、本文が表示される', async ({page,baseURL})=>{
  const errors=[];
  page.on('pageerror', e => errors.push(e.message));
  const response = await page.goto(baseURL);
  expect(response?.ok()).toBe(true);
  await expect(page.locator('body')).not.toHaveText('');
  expect(errors).toEqual([]);
});
