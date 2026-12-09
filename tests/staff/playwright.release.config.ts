import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.ts',
  workers: 1,
  timeout: 300000,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:3494', trace: 'off', screenshot: 'off' },
})
