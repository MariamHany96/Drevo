import { env } from '../config/env.ts';
import { normalizeEgyptianPhone } from './smsProvider.ts';

export interface WhatsappSendResult {
  success: boolean;
  provider: string;
  deliveryMode: 'live_twilio_whatsapp' | 'sandbox_wa_link';
  status: 'sent' | 'logged_sandbox' | 'failed';
  gatewayMessageId: string;
  normalizedPhone: string;
  whatsappLink: string;
  error?: string;
}

export function buildWhatsappDeepLink(rawPhone: string, message: string): {
  normalizedPhone: string;
  whatsappLink: string;
} {
  const { e164 } = normalizeEgyptianPhone(rawPhone);
  const digits = e164.replace(/[^\d]/g, '');
  const encoded = encodeURIComponent(message);
  return {
    normalizedPhone: e164,
    whatsappLink: `https://wa.me/${digits}?text=${encoded}`,
  };
}

export async function dispatchWhatsappMessage(
  rawPhone: string,
  message: string
): Promise<WhatsappSendResult> {
  const { normalizedPhone, whatsappLink } = buildWhatsappDeepLink(rawPhone, message);
  const accountSid = env.TWILIO_ACCOUNT_SID;
  const authToken = env.TWILIO_AUTH_TOKEN;
  const whatsappFrom = env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';

  if (accountSid && authToken) {
    try {
      const auth = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
      const bodyParams = new URLSearchParams({
        To: `whatsapp:${normalizedPhone}`,
        From: whatsappFrom.startsWith('whatsapp:') ? whatsappFrom : `whatsapp:${whatsappFrom}`,
        Body: message,
      });

      const response = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: bodyParams.toString(),
        }
      );

      const data = (await response.json()) as any;
      if (response.ok && data?.sid) {
        return {
          success: true,
          provider: 'Twilio WhatsApp Business API',
          deliveryMode: 'live_twilio_whatsapp',
          status: 'sent',
          gatewayMessageId: data.sid,
          normalizedPhone,
          whatsappLink,
        };
      }

      return {
        success: false,
        provider: 'Twilio WhatsApp Business API',
        deliveryMode: 'live_twilio_whatsapp',
        status: 'failed',
        gatewayMessageId: `WA-ERR-${Date.now()}`,
        normalizedPhone,
        whatsappLink,
        error: data?.message || 'Twilio WhatsApp dispatch failed',
      };
    } catch (err: any) {
      return {
        success: false,
        provider: 'Twilio WhatsApp Business API',
        deliveryMode: 'live_twilio_whatsapp',
        status: 'failed',
        gatewayMessageId: `WA-ERR-${Date.now()}`,
        normalizedPhone,
        whatsappLink,
        error: err?.message || 'WhatsApp network dispatch error',
      };
    }
  }

  return {
    success: true,
    provider: 'Drevo WhatsApp Gateway (Sandbox Link + Audit Log)',
    deliveryMode: 'sandbox_wa_link',
    status: 'logged_sandbox',
    gatewayMessageId: `WA-LOG-${Date.now().toString().slice(-6)}`,
    normalizedPhone,
    whatsappLink,
  };
}
