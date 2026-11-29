import { defineConfig, devices } from '@playwright/test'

// End-to-end test of the core loop, on a phone-sized Android (Chrome engine)
// and iPhone (Safari engine). Run with: npm run test:e2e
// It uses the real Supabase project and deletes its test users at the end.
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 6 * 60_000, // waits in real time for a session to start (≤ 2 min)
  workers: 2,
  reporter: 'list',
  use: { baseURL: 'http://localhost:5173', trace: 'retain-on-failure' },
  projects: [
    { name: 'android', use: { ...devices['Pixel 7'] }, metadata: { device: 'Pixel 7' } },
    { name: 'iphone', use: { ...devices['iPhone 14'] }, metadata: { device: 'iPhone 14' } },
  ],
  webServer: {
    command: 'npm run dev -- --port 5173 --strictPort',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
})
