import crypto from 'node:crypto';
import { env } from '../config/env.ts';
import { db } from '../db/client.ts';
import { normalizeEgyptianMobile } from '../../src/core/validation/egyptianValidation.ts';

export type SmsProviderName = 'twilio' | 'smsmisr' | 'victorylink' | 'sandbox_db';

export interface SmsDispatchResult {
  success: boolean;
  provider: SmsProviderName;
  deliveryMode: 'live_gateway' | 'sandbox';
  gatewayMessageId?: string;
  normalizedPhone: string;
  carrier: string;
  error?: string;
}

export function normalizeEgyptianPhone(rawPhone: string): { e164: string; local: string; carrier: string; valid: boolean } {
  const res = normalizeEgyptianMobile(rawPhone);
  return {
    e164: res.e164,
    local: res.local,
    carrier: res.carrier || '',
    valid: res.valid,
  };
}

export const maskPhone = (p: string) => (p ? `${p.slice(0, 5)}****${p.slice(-3)}` : '');

export function getActiveSmsProvider(): SmsProviderName {
  const forced = env.SMS_PROVIDER;
  const hasTwilio = Boolean(
    env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM_NUMBER
  );
  const hasSmsMisr = Boolean(
    env.SMSMISR_USERNAME && env.SMSMISR_PASSWORD && env.SMSMISR_SENDER_ID
  );
  const hasVictoryLink = Boolean(
    env.VICTORYLINK_USERNAME && env.VICTORYLINK_PASSWORD && env.VICTORYLINK_SENDER
  );

  if (forced === 'twilio' && hasTwilio) return 'twilio';
  if (forced === 'smsmisr' && hasSmsMisr) return 'smsmisr';
  if (forced === 'victorylink' && hasVictoryLink) return 'victorylink';
  if (forced === 'auto') {
    if (hasSmsMisr) return 'smsmisr';
    if (hasTwilio) return 'twilio';
    if (hasVictoryLink) return 'victorylink';
  }
  return 'sandbox_db';
}

export function isLiveSmsConfigured(): boolean {
  return getActiveSmsProvider() !== 'sandbox_db';
}

export async function dispatchSms(params: {
  phone: string;
  message: string;
  purpose: 'otp_verification' | 'request_picked_up' | 'driver_proposed' | 'booking_confirmed' | 'chat_message' | 'general';
  otpCode?: string;
}): Promise<SmsDispatchResult> {
  const { e164, local, carrier } = normalizeEgyptianPhone(params.phone);
  const provider = getActiveSmsProvider();
  const logId = `smslog-${crypto.randomUUID()}`;

  if (!local || local.length < 10) {
    return {
      success: false,
      provider,
      deliveryMode: provider === 'sandbox_db' ? 'sandbox' : 'live_gateway',
      normalizedPhone: e164,
      carrier,
      error: 'Invalid mobile number format',
    };
  }

  let gatewayMessageId: string | undefined;
  let status = 'sent';
  let errorMessage: string | undefined;
  let deliveryMode: 'live_gateway' | 'sandbox' = 'sandbox';

  try {
    if (provider === 'twilio') {
      deliveryMode = 'live_gateway';
      const sid = env.TWILIO_ACCOUNT_SID;
      const token = env.TWILIO_AUTH_TOKEN;
      const from = env.TWILIO_FROM_NUMBER;
      const body = new URLSearchParams({
        To: e164,
        From: from,
        Body: params.message,
      });

      const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST',
        signal: AbortSignal.timeout(15_000),
        headers: {
          Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      });
      const json: any = await resp.json();
      if (!resp.ok) {
        throw new Error(json?.message || `Twilio HTTP ${resp.status}`);
      }
      gatewayMessageId = json.sid;
    } else if (provider === 'smsmisr') {
      deliveryMode = 'live_gateway';
      const isOtp = params.purpose === 'otp_verification' && params.otpCode && env.SMSMISR_TEMPLATE_ID;
      const endpoint = isOtp
        ? 'https://smsmisr.com/api/OTP/'
        : 'https://smsmisr.com/api/SMS/';
      const query = new URLSearchParams({
        environment: env.isDeployed ? '1' : '2',
        username: env.SMSMISR_USERNAME,
        password: env.SMSMISR_PASSWORD,
        sender: env.SMSMISR_SENDER_ID,
        mobile: e164.replace('+', ''),
        language: /[\u0600-\u06FF]/.test(params.message) ? '2' : '1',
        ...(isOtp
          ? { template: env.SMSMISR_TEMPLATE_ID, otp: params.otpCode ?? '' }
          : { message: params.message }),
      });

      const resp = await fetch(`${endpoint}?${query.toString()}`, { method: 'POST', signal: AbortSignal.timeout(15_000) });
      const json: any = await resp.json().catch(() => ({}));
      if (!resp.ok || (json.code && !['1901', '4901', '6000'].includes(String(json.code)))) {
        throw new Error(json?.message || `SMS Misr error code ${json?.code || resp.status}`);
      }
      gatewayMessageId = String(json.SMSID || json.request_id || `smsmisr-${Date.now()}`);
    } else if (provider === 'victorylink') {
      deliveryMode = 'live_gateway';
      const payload = {
        UserName: env.VICTORYLINK_USERNAME,
        Password: env.VICTORYLINK_PASSWORD,
        SMSSender: env.VICTORYLINK_SENDER,
        SMSReceiver: e164.replace('+', ''),
        SMSText: params.message,
        SMSLang: /[\u0600-\u06FF]/.test(params.message) ? 'AR' : 'EN',
        SMSID: logId,
      };
      const resp = await fetch('https://smsvas.vlserv.com/VLSMSPlatformResellerAPI/NewSendingAPI/api/SMSSender/SendSMS', {
        method: 'POST',
        signal: AbortSignal.timeout(15_000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json: any = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(json?.Message || `VictoryLink HTTP ${resp.status}`);
      }
      gatewayMessageId = String(json?.SMSID || logId);
    } else {
      deliveryMode = 'sandbox';
      status = 'logged_sandbox';
      gatewayMessageId = `sandbox-${Date.now()}`;
    }
  } catch (err: any) {
    status = 'failed';
    errorMessage = err?.message || 'SMS gateway dispatch error';
  }

  // The message text is never stored: it can contain a sign-in code.
  await db
    .prepare(`INSERT INTO sms_outbound_logs (id, phone_masked, purpose, provider, delivery_mode, gateway_message_id, status, error_message)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(logId, maskPhone(e164), params.purpose, provider, deliveryMode, gatewayMessageId ?? null, status, errorMessage?.slice(0, 200) ?? null);

  return {
    success: status !== 'failed',
    provider,
    deliveryMode,
    gatewayMessageId,
    normalizedPhone: e164,
    carrier,
    error: errorMessage,
  };
}
