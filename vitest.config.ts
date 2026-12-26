import path from 'node:path';
import { defineConfig } from 'vitest/config';

const ALIASES = ['app', 'core', 'platform', 'navigation', 'features', 'shared', 'assets', 'components', 'hooks', 'theme', 'helpers', 'icons'];

// Tests run on an in-memory PostgreSQL (PGlite). Set TEST_DATABASE_URL to use a real, empty PostgreSQL instead.
export default defineConfig({
  resolve: { alias: Object.fromEntries(ALIASES.map((a) => [`@${a}`, path.resolve(import.meta.dirname, 'src', a)])) },
  test: {
    include: ['tests/**/*.test.ts'],
    testTimeout: 60_000,
    hookTimeout: 90_000,
    fileParallelism: false,
    env: { NODE_ENV: 'test', APP_ENV: 'test', PGLITE_DIR: 'memory', RUN_WORKER: 'false', SMS_PROVIDER: 'sandbox', PAYMENT_MODE: 'mock', DATABASE_URL: process.env.TEST_DATABASE_URL ?? '', PAYMOB_HMAC_SECRET: 'test-hmac', FAWRY_MERCHANT_CODE: 'test', FAWRY_SECURITY_KEY: 'test-fawry' },
  },
});
