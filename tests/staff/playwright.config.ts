import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  testMatch: ['ad1.spec.ts', 'ad2.spec.ts', 'ad3.spec.ts', 'ad3-conflict.spec.ts'],
  workers: 1,
  timeout: 150000,
  // The list reporter goes to a console that this environment buffers, so the
  // run also writes a JSON report to disk. That file is the durable evidence.
  reporter: [['list'], ['json', { outputFile: '../docs/audit/.staff-playwright.json' }]],
  use: { baseURL: 'http://localhost:3494', trace: 'off', screenshot: 'off' },
})
