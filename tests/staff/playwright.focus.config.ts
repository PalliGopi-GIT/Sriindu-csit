import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  testMatch: ['ad3.spec.ts'],
  workers: 1,
  timeout: 420000,
  reporter: [['list'], ['json', { outputFile: '../docs/audit/.staff-focus.json' }]],
  use: { baseURL: 'http://localhost:3494', trace: 'off', screenshot: 'only-on-failure' },
})
