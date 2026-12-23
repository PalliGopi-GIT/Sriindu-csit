import { defineConfig } from '@playwright/test'

// Focused run config used by tests/staff/focus.ps1. Point testMatch at the spec
// for the package under work so iterating never reruns the whole suite.
export default defineConfig({
  testDir: '.',
  testMatch: ['ad5.spec.ts'],
  grep: process.env.STAFF_GREP ? new RegExp(process.env.STAFF_GREP) : undefined,
  workers: 1,
  timeout: 300000,
  reporter: [['list'], ['json', { outputFile: '../docs/audit/.staff-focus.json' }]],
  use: { baseURL: 'http://localhost:3494', trace: 'off', screenshot: 'only-on-failure' },
})
