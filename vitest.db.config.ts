import { defineConfig } from 'vitest/config'

// `npm run test:db`: security tests against the real Supabase project.
export default defineConfig({
  test: { include: ['tests/db/**/*.test.ts'], testTimeout: 15_000, fileParallelism: false },
})
