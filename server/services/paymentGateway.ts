import crypto from 'node:crypto';
import { env } from '../config/env.ts';
import { HttpError } from '../http/errors.ts';

export type PaymentGatewayMode = 'live_paymob' | 'live_fawry' | 'live_instapay' | 'sandbox_escrow';

export interface GatewayChargeInput {
  paymentId: string;
  paymentMethod: 'instapay' | 'paymob_card' | 'vodafone_cash' | 'fawry';
  amountEgp: number;
  studentId: string;
  studentName: string;
  studentPhone: string;
  packageTitle: string;
  mobileWalletNumber?: string;
  instapayReference?: string;
  callbackUrl?: string;
}

export interface GatewayChargeResult {
  success: boolean;
  gatewayMode: PaymentGatewayMode;
  gatewayProvider: string;
  gatewayStatus: 'verified_in_escrow' | 'pending_gateway' | 'awaiting_fawry_cash' | 'awaiting_review';
  referenceCode: string;
  gatewayOrderId?: string;
  iframeUrl?: string;
  redirectUrl?: string;
  fawryReferenceCode?: string;
  requiresClientAction: boolean;
  error?: string;
}

export function isPaymobConfigured(): boolean {
  return Boolean(env.PAYMOB_API_KEY);
}

export function isFawryConfigured(): boolean {
  return Boolean(env.FAWRY_MERCHANT_CODE && env.FAWRY_SECURITY_KEY);
}

export function verifyPaymobHmac(obj: any, receivedHmac: string): boolean {
  const secret = env.PAYMOB_HMAC_SECRET;
  if (!secret || !receivedHmac || !obj) return false;

  const fields = [
    obj.amount_cents,
    obj.created_at,
    obj.currency,
    obj.error_occured,
    obj.has_parent_transaction,
    obj.id,
    obj.integration_id,
    obj.is_3d_secure,
    obj.is_auth,
    obj.is_capture,
    obj.is_refunded,
    obj.is_standalone_payment,
    obj.is_voided,
    obj.order?.id ?? obj.order,
    obj.owner,
    obj.pending,
    obj.source_data?.pan,
    obj.source_data?.sub_type,
    obj.source_data?.type,
    obj.success,
  ];

  const concatenated = fields.map((v) => (v === undefined || v === null ? '' : String(v))).join('');
  const expected = crypto.createHmac('sha512', secret).update(concatenated).digest('hex');
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(String(receivedHmac), 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function createPaymobPaymentKey(params: {
  amountCents: number;
  integrationId: string;
  merchantOrderId: string;
  studentName: string;
  studentPhone: string;
  packageTitle: string;
}): Promise<{ orderId: string; paymentToken: string }> {
  const apiKey = env.PAYMOB_API_KEY;

  // Step 1: Authenticate
  const authRes = await fetch('https://accept.paymob.com/api/auth/tokens', {
    method: 'POST',
    signal: AbortSignal.timeout(20_000),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: apiKey }),
  });
  const authJson: any = await authRes.json();
  if (!authRes.ok || !authJson.token) {
    throw new Error(authJson?.detail || 'Paymob authentication failed');
  }

  // Step 2: Order Registration
  const orderRes = await fetch('https://accept.paymob.com/api/ecommerce/orders', {
    method: 'POST',
    signal: AbortSignal.timeout(20_000),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      auth_token: authJson.token,
      delivery_needed: 'false',
      amount_cents: String(params.amountCents),
      currency: 'EGP',
      merchant_order_id: params.merchantOrderId,
      items: [
        {
          name: params.packageTitle,
          amount_cents: String(params.amountCents),
          description: 'Driving lessons package',
          quantity: '1',
        },
      ],
    }),
  });
  const orderJson: any = await orderRes.json();
  if (!orderRes.ok || !orderJson.id) {
    throw new Error(orderJson?.message || 'Paymob order registration failed');
  }

  // Step 3: Payment Key Generation
  const [firstName, ...restName] = (params.studentName || 'Drevo Student').trim().split(' ');
  const keyRes = await fetch('https://accept.paymob.com/api/acceptance/payment_keys', {
    method: 'POST',
    signal: AbortSignal.timeout(20_000),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      auth_token: authJson.token,
      amount_cents: String(params.amountCents),
      expiration: 3600,
      order_id: orderJson.id,
      billing_data: {
        apartment: 'NA',
        email: 'NA',
        floor: 'NA',
        first_name: firstName || 'Student',
        street: 'Cairo',
        building: 'NA',
        phone_number: params.studentPhone || 'NA',
        shipping_method: 'NA',
        postal_code: '11511',
        city: 'Cairo',
        country: 'EG',
        last_name: restName.join(' ') || 'User',
        state: 'Cairo',
      },
      currency: 'EGP',
      integration_id: Number(params.integrationId),
      lock_order_when_paid: 'true',
    }),
  });
  const keyJson: any = await keyRes.json();
  if (!keyRes.ok || !keyJson.token) {
    throw new Error(keyJson?.message || 'Paymob payment key generation failed');
  }

  return { orderId: String(orderJson.id), paymentToken: String(keyJson.token) };
}

/** Which methods can really take money with the current settings. The apps show only these. */
export function paymentCapabilities() {
  const mock = env.PAYMENT_MODE === 'mock';
  return {
    testMode: mock,
    methods: {
      paymob_card: mock || Boolean(env.PAYMOB_CARD_INTEGRATION_ID && env.PAYMOB_IFRAME_ID && isPaymobConfigured()),
      vodafone_cash: mock || Boolean(env.PAYMOB_WALLET_INTEGRATION_ID && isPaymobConfigured()),
      fawry: mock || isFawryConfigured() || Boolean(env.PAYMOB_KIOSK_INTEGRATION_ID && isPaymobConfigured()),
      instapay: mock || Boolean(env.INSTAPAY_MERCHANT_IPA),
    },
    instapayIpa: env.INSTAPAY_MERCHANT_IPA || (mock ? 'test-only@instapay' : ''),
  };
}

/** Asks Paymob directly what happened to an order, for payments whose notification never arrived. */
export async function inquirePaymobOrder(merchantOrderId: string): Promise<any | null> {
  if (!isPaymobConfigured()) return null;
  const post = async (url: string, body: object) => {
    const r = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(20_000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return r.ok ? ((await r.json()) as any) : null;
  };
  const auth = await post('https://accept.paymob.com/api/auth/tokens', { api_key: env.PAYMOB_API_KEY });
  if (!auth?.token) throw new Error('Paymob authentication failed');
  return post('https://accept.paymob.com/api/ecommerce/orders/transaction_inquiry', { auth_token: auth.token, merchant_order_id: merchantOrderId });
}

/** Fawry server notification signature (V2): SHA-256 over the documented field order. */
export function verifyFawrySignature(n: any): boolean {
  if (!env.FAWRY_SECURITY_KEY || !n?.messageSignature) return false;
  const money = (v: unknown) => Number(v ?? 0).toFixed(2);
  const raw = [n.fawryRefNumber, n.merchantRefNumber, money(n.paymentAmount), money(n.orderAmount), n.orderStatus, n.paymentMethod, n.paymentRefrenceNumber ?? n.paymentReferenceNumber ?? '', env.FAWRY_SECURITY_KEY].map((v) => String(v ?? '')).join('');
  const a = crypto.createHash('sha256').update(raw).digest();
  const b = Buffer.from(String(n.messageSignature), 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function initiateGatewayCharge(input: GatewayChargeInput): Promise<GatewayChargeResult> {
  const amountCents = Math.round(Number(input.amountEgp) * 100);
  if (!paymentCapabilities().methods[input.paymentMethod]) {
    throw new HttpError(503, 'PAYMENT_METHOD_UNAVAILABLE', 'This payment method is not available yet. Choose another one.', 'طريقة الدفع هذه غير متاحة حالياً. اختر طريقة أخرى.');
  }

  // InstaPay has no payment confirmation service for us, so a person checks every transfer.
  if (input.paymentMethod === 'instapay') {
    return {
      success: true, gatewayMode: env.PAYMENT_MODE === 'mock' ? 'sandbox_escrow' : 'live_instapay', gatewayProvider: 'InstaPay',
      gatewayStatus: 'awaiting_review', referenceCode: input.instapayReference!, requiresClientAction: false,
    };
  }
  if (env.PAYMENT_MODE === 'mock') {
    const referenceCode = `TEST-${crypto.randomInt(1e8, 1e9)}`;
    return {
      success: true, gatewayMode: 'sandbox_escrow', gatewayProvider: 'Test payment (no money is taken)', gatewayStatus: 'verified_in_escrow',
      referenceCode, fawryReferenceCode: input.paymentMethod === 'fawry' ? referenceCode : undefined, requiresClientAction: false,
    };
  }

  // 1. Live Paymob Card / Meeza
  if (
    input.paymentMethod === 'paymob_card' &&
    isPaymobConfigured() &&
    env.PAYMOB_CARD_INTEGRATION_ID &&
    env.PAYMOB_IFRAME_ID
  ) {
    const { orderId, paymentToken } = await createPaymobPaymentKey({
      amountCents,
      integrationId: env.PAYMOB_CARD_INTEGRATION_ID,
      merchantOrderId: input.paymentId,
      studentName: input.studentName,
      studentPhone: input.studentPhone,
      packageTitle: input.packageTitle,
    });
    const iframeId = env.PAYMOB_IFRAME_ID;
    return {
      success: true,
      gatewayMode: 'live_paymob',
      gatewayProvider: 'Paymob Accept (Cards & Meeza)',
      gatewayStatus: 'pending_gateway',
      referenceCode: `PMB-${orderId}`,
      gatewayOrderId: orderId,
      iframeUrl: `https://accept.paymob.com/api/acceptance/iframes/${iframeId}?payment_token=${paymentToken}`,
      requiresClientAction: true,
    };
  }

  // 2. Live Paymob Mobile Wallet (Vodafone / Orange / Etisalat / WE Cash)
  if (
    input.paymentMethod === 'vodafone_cash' &&
    isPaymobConfigured() &&
    env.PAYMOB_WALLET_INTEGRATION_ID
  ) {
    const { orderId, paymentToken } = await createPaymobPaymentKey({
      amountCents,
      integrationId: env.PAYMOB_WALLET_INTEGRATION_ID,
      merchantOrderId: input.paymentId,
      studentName: input.studentName,
      studentPhone: input.studentPhone,
      packageTitle: input.packageTitle,
    });

    const walletRes = await fetch('https://accept.paymob.com/api/acceptance/payments/pay', {
      method: 'POST',
    signal: AbortSignal.timeout(20_000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source: {
          identifier: (input.mobileWalletNumber || input.studentPhone || '').replace(/\D/g, ''),
          subtype: 'WALLET',
        },
        payment_token: paymentToken,
      }),
    });
    const walletJson: any = await walletRes.json();
    if (!walletRes.ok) {
      throw new Error(walletJson?.detail || walletJson?.message || 'Paymob Wallet charge failed');
    }

    return {
      success: true,
      gatewayMode: 'live_paymob',
      gatewayProvider: 'Paymob Mobile Wallets',
      // Only the signed Paymob notification can mark this as paid.
      gatewayStatus: 'pending_gateway',
      referenceCode: `PMB-WLT-${orderId}`,
      gatewayOrderId: orderId,
      redirectUrl: walletJson.redirect_url || undefined,
      requiresClientAction: Boolean(walletJson.redirect_url),
    };
  }

  // 3. Live Fawry Pay (Direct Fawry Charge API or Paymob Kiosk)
  if (input.paymentMethod === 'fawry' && isFawryConfigured()) {
    const merchantCode = env.FAWRY_MERCHANT_CODE;
    const securityKey = env.FAWRY_SECURITY_KEY;
    const baseUrl = env.FAWRY_BASE_URL || 'https://atfawry.com';
    const customerProfileId = input.studentId;
    const amountFixed = Number(input.amountEgp).toFixed(2);
    const sigRaw = `${merchantCode}${input.paymentId}${customerProfileId}PAYATFAWRY${amountFixed}${securityKey}`;
    const signature = crypto.createHash('sha256').update(sigRaw).digest('hex');

    const resp = await fetch(`${baseUrl}/ECommerceWeb/Fawry/payments/charge`, {
      method: 'POST',
    signal: AbortSignal.timeout(20_000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        merchantCode,
        merchantRefNum: input.paymentId,
        customerName: input.studentName,
        customerMobile: input.studentPhone,
        customerProfileId,
        paymentMethod: 'PAYATFAWRY',
        amount: Number(amountFixed),
        currencyCode: 'EGP',
        description: input.packageTitle,
        chargeItems: [
          {
            itemId: input.packageTitle.slice(0, 20),
            description: input.packageTitle,
            price: Number(amountFixed),
            quantity: 1,
          },
        ],
        signature,
      }),
    });
    const json: any = await resp.json();
    if (!resp.ok || (json.statusCode && Number(json.statusCode) !== 200)) {
      throw new Error(json?.statusDescription || 'Fawry charge creation failed');
    }

    return {
      success: true,
      gatewayMode: 'live_fawry',
      gatewayProvider: 'Fawry Retail Pay',
      gatewayStatus: 'awaiting_fawry_cash',
      referenceCode: String(json.referenceNumber),
      fawryReferenceCode: String(json.referenceNumber),
      gatewayOrderId: String(json.merchantRefNumber || input.paymentId),
      requiresClientAction: false,
    };
  }

  if (
    input.paymentMethod === 'fawry' &&
    isPaymobConfigured() &&
    env.PAYMOB_KIOSK_INTEGRATION_ID
  ) {
    const { orderId, paymentToken } = await createPaymobPaymentKey({
      amountCents,
      integrationId: env.PAYMOB_KIOSK_INTEGRATION_ID,
      merchantOrderId: input.paymentId,
      studentName: input.studentName,
      studentPhone: input.studentPhone,
      packageTitle: input.packageTitle,
    });
    const kioskRes = await fetch('https://accept.paymob.com/api/acceptance/payments/pay', {
      method: 'POST',
    signal: AbortSignal.timeout(20_000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source: { identifier: 'AGGREGATOR', subtype: 'AGGREGATOR' },
        payment_token: paymentToken,
      }),
    });
    const kioskJson: any = await kioskRes.json();
    if (!kioskRes.ok) {
      throw new Error(kioskJson?.detail || 'Paymob Kiosk/Fawry creation failed');
    }
    const billRef = String(kioskJson.data?.bill_reference || `FWY-${orderId}`);
    return {
      success: true,
      gatewayMode: 'live_paymob',
      gatewayProvider: 'Paymob Fawry/Aman Kiosk',
      gatewayStatus: 'awaiting_fawry_cash',
      referenceCode: billRef,
      fawryReferenceCode: billRef,
      gatewayOrderId: orderId,
      requiresClientAction: false,
    };
  }

  throw new HttpError(503, 'PAYMENT_METHOD_UNAVAILABLE', 'This payment method is not available yet. Choose another one.', 'طريقة الدفع هذه غير متاحة حالياً. اختر طريقة أخرى.');
}
