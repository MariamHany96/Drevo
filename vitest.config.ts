import { defineConfig } from 'vitest/config';

// Tests run on an in-memory PostgreSQL (PGlite). Set TEST_DATABASE_URL to use a real, empty PostgreSQL instead.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    testTimeout: 60_000,
    hookTimeout: 90_000,
    fileParallelism: false,
    env: { NODE_ENV: 'test', APP_ENV: 'test', PGLITE_DIR: 'memory', RUN_WORKER: 'false', SMS_PROVIDER: 'sandbox', PAYMENT_MODE: 'mock', DATABASE_URL: process.env.TEST_DATABASE_URL ?? '', PAYMOB_HMAC_SECRET: 'test-hmac', FAWRY_MERCHANT_CODE: 'test', FAWRY_SECURITY_KEY: 'test-fawry' },
  },
});
