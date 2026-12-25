import 'dotenv/config';
import { z } from 'zod';

// Lesson dates and times are Cairo wall-clock times, wherever the server runs.
process.env.TZ = 'Africa/Cairo';

/**
 * All runtime settings are read and validated here, once, at start-up.
 * The server refuses to start in production when a required setting is missing,
 * so a missing key can never turn into a pretend payment or an open login.
 */
const bool = (fallback: boolean) =>
  z
    .string()
    .optional()
    .transform((v) => (v === undefined || v === '' ? fallback : /^(1|true|yes|on)$/i.test(v)));
const text = z.string().trim().optional().default('');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_ENV: z.enum(['development', 'test', 'staging', 'production']).optional(),
  PORT: z.coerce.number().int().min(0).max(65535).default(3000),
  APP_URL: text,
  CORS_ORIGINS: text,
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  LOG_LEVEL: z.string().default('info'),

  DATABASE_URL: text,
  DATABASE_SSL: bool(false),
  DATABASE_POOL_MAX: z.coerce.number().int().min(1).default(10),
  PGLITE_DIR: z.string().default('.data/postgres'),
  RUN_WORKER: bool(true),

  STUDENT_SESSION_DAYS: z.coerce.number().min(1).default(30),
  STAFF_SESSION_HOURS: z.coerce.number().min(1).default(12),
  ADMIN_2FA_REQUIRED: bool(true),
  PLATFORM_COMMISSION_RATE: z.coerce.number().min(0).max(0.9).default(0.15),
  HOLD_MINUTES: z.coerce.number().min(1).default(10),

  SMS_PROVIDER: z.enum(['auto', 'smsmisr', 'twilio', 'victorylink', 'sandbox']).default('auto'),
  SMSMISR_USERNAME: text,
  SMSMISR_PASSWORD: text,
  SMSMISR_SENDER_ID: text,
  SMSMISR_TEMPLATE_ID: text,
  TWILIO_ACCOUNT_SID: text,
  TWILIO_AUTH_TOKEN: text,
  TWILIO_FROM_NUMBER: text,
  TWILIO_WHATSAPP_FROM: text,
  VICTORYLINK_USERNAME: text,
  VICTORYLINK_PASSWORD: text,
  VICTORYLINK_SENDER: text,

  PAYMENT_MODE: z.enum(['mock', 'live']).optional(),
  PAYMOB_API_KEY: text,
  PAYMOB_HMAC_SECRET: text,
  PAYMOB_CARD_INTEGRATION_ID: text,
  PAYMOB_IFRAME_ID: text,
  PAYMOB_WALLET_INTEGRATION_ID: text,
  PAYMOB_KIOSK_INTEGRATION_ID: text,
  FAWRY_BASE_URL: text,
  FAWRY_MERCHANT_CODE: text,
  FAWRY_SECURITY_KEY: text,
  INSTAPAY_MERCHANT_IPA: text,

  FIREBASE_PROJECT_ID: text,
  FIREBASE_SERVICE_ACCOUNT_JSON: text,
  GOOGLE_APPLICATION_CREDENTIALS: text,
  EXPO_ACCESS_TOKEN: text,
});

export type Env = z.infer<typeof schema> & {
  APP_ENV: 'development' | 'test' | 'staging' | 'production';
  PAYMENT_MODE: 'mock' | 'live';
  isDeployed: boolean;
};

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const list = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid configuration:\n${list}`);
  }
  const v = parsed.data;
  const APP_ENV = v.APP_ENV ?? v.NODE_ENV;
  const isDeployed = v.NODE_ENV === 'production' || APP_ENV === 'production' || APP_ENV === 'staging';
  const PAYMENT_MODE = v.PAYMENT_MODE ?? (isDeployed ? 'live' : 'mock');

  const problems: string[] = [];
  if (isDeployed && !v.DATABASE_URL) problems.push('DATABASE_URL is required outside local development.');
  if (APP_ENV === 'production' && PAYMENT_MODE !== 'live') problems.push('PAYMENT_MODE must be "live" in production.');
  if (PAYMENT_MODE === 'live') {
    for (const key of ['PAYMOB_API_KEY', 'PAYMOB_HMAC_SECRET', 'PAYMOB_CARD_INTEGRATION_ID', 'PAYMOB_IFRAME_ID'] as const) {
      if (!v[key]) problems.push(`${key} is required when PAYMENT_MODE=live.`);
    }
  }
  if (Boolean(v.FAWRY_MERCHANT_CODE) !== Boolean(v.FAWRY_SECURITY_KEY)) {
    problems.push('FAWRY_MERCHANT_CODE and FAWRY_SECURITY_KEY must be set together.');
  }
  const sms: Record<string, boolean> = {
    smsmisr: Boolean(v.SMSMISR_USERNAME && v.SMSMISR_PASSWORD && v.SMSMISR_SENDER_ID),
    twilio: Boolean(v.TWILIO_ACCOUNT_SID && v.TWILIO_AUTH_TOKEN && v.TWILIO_FROM_NUMBER),
    victorylink: Boolean(v.VICTORYLINK_USERNAME && v.VICTORYLINK_PASSWORD && v.VICTORYLINK_SENDER),
  };
  // A provider chosen by name must have its own keys. Keys of another provider do not count.
  const smsReady = v.SMS_PROVIDER === 'auto' ? Object.values(sms).some(Boolean) : Boolean(sms[v.SMS_PROVIDER]);
  if (APP_ENV === 'production' && !smsReady) {
    problems.push('A live SMS provider (SMSMISR_*, TWILIO_* or VICTORYLINK_*) is required in production.');
  }
  if (problems.length) throw new Error(`Refusing to start:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  return { ...v, APP_ENV, PAYMENT_MODE, isDeployed };
}

export const env = loadEnv();
