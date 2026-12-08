import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  testMatch: ['ad1.spec.ts', 'ad2.spec.ts'],
  workers: 1,
  timeout: 150000,
  reporter: 'list',
  use: { baseURL: 'http://localhost:3494', trace: 'off', screenshot: 'off' },
})
