// ローカル実行と変更監視で共有するPlaywrightの設定。
import {defineConfig} from 'playwright/test'
export default defineConfig({
  testMatch:'**/*.spec.mjs',
  // 開発サーバーへの同時アクセスを抑えるため、テストは順番に実行する。
  workers:1,
  reporter:[['list'],['html',{open:'never'}]],
  // 起動時に指定されたURLを優先し、失敗したテストの画面と操作記録を残す。
  use:{baseURL:process.env.TEST_LOGIN_URL || 'http://localhost:3000/login',
    trace:'retain-on-failure',screenshot:'only-on-failure'}
})
