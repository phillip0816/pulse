import { defineConfig } from 'vitest/config'

// `npm test`: fast unit tests in src/. Database tests use vitest.db.config.ts.
export default defineConfig({
  test: { include: ['src/**/*.test.ts'] },
})
