import {defineConfig} from 'playwright/test'
export default defineConfig({
  testMatch:'**/*.spec.mjs',
  workers:1,
  reporter:[['list'],['html',{open:'never'}]],
  use:{baseURL:process.env.TEST_LOGIN_URL || 'http://localhost:3000/login',
    trace:'retain-on-failure',screenshot:'only-on-failure'}
})
