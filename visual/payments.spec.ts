import { expect, test, type Page } from '@playwright/test';
import { open, shot, type Language, type Size } from './setup';

const LAILA = { id: 'std-1', name: 'Laila Hassan', phone: '+201012345678', gender: 'female', onboarded: true };
const METHODS = { instapay: true, paymob_card: true, vodafone_cash: true, fawry: true };
const PAID = { id: 'pay1', referenceCode: 'DRV-482913', instructorName: 'Karim Mansour', amountEgp: 3400, paymentMethod: 'paymob_card', gatewayProvider: 'Paymob', gatewayStatus: 'verified_in_escrow' };
const waiting = (gatewayStatus: string, more: object = {}) => ({ success: true, requiresClientAction: true, gatewayStatus, messageEn: '', messageAr: '', payment: { ...PAID, gatewayStatus }, ...more });
const CARD = waiting('pending_gateway', { gatewayProvider: 'Paymob Accept', iframeUrl: 'https://accept.paymob.com/api/acceptance/iframes/1?payment_token=t' }), WALLET = waiting('pending_gateway', { redirectUrl: 'https://wallet.example/confirm' });
const FAWRY = waiting('awaiting_fawry_cash', { gatewayProvider: 'Fawry', fawryReferenceCode: '9384756102' }), REVIEW = waiting('awaiting_review', { gatewayProvider: 'InstaPay' });
const DONE = { success: true, gatewayStatus: 'verified_in_escrow', messageEn: 'Paid.', messageAr: 'تم الدفع.', payment: PAID };

/** They come first: a late one changes how high the window is. */
const typefaces = (page: Page, language: Language) => page.evaluate(`Promise.all([400, 500, 600, 700, 800].flatMap((w) => ['Cairo', 'Inter', '"JetBrains Mono"'].slice(${language === 'ar' ? '0' : '1'}).map((f) => document.fonts.load(w + ' 12px ' + f, 'Aa1 →أب١'))))`);
interface Setup { query?: string; caps?: object | null; answer?: object; status?: object | null }
async function checkout(page: Page, size: Size, language: Language, { query = '', caps = { success: true, testMode: false, methods: METHODS, instapayIpa: 'drevo@instapay' }, answer = DONE, status = { success: true, gatewayStatus: 'pending_gateway' } }: Setup = {}) {
  const sent: string[] = [], seen = { status, checks: 0 };
  await page.addInitScript(`{ let n = 0; crypto.randomUUID = () => 'key-' + ++n; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.copied = t; } } }); }`);
  await open(page, { size, language, storage: { drevo_session: 't' }, answers: { '/api/auth/me': { body: { success: true, accountType: 'student', id: 'std-1', student: LAILA } }, '/api/package-pass': { body: null }, '/api/ledger': { body: [] }, '/api/payments': { body: [] }, '/api/lessons': { body: [] }, '/api/notifications': { body: [] } }, path: `/visual/payments.html?${query}` });
  await page.route('**/api/payments/capabilities', (r) => (caps ? r.fulfill({ json: caps }) : r.fulfill({ status: 500, json: { success: false, error: 'No' } })));
  await page.route('**/api/payments/process', (r) => { const q = r.request(); sent.push(`${q.method()} ${new URL(q.url()).pathname} ${q.headers()['idempotency-key']} ${q.postData()}`); return seen.status === null ? undefined : r.fulfill({ json: answer }); });
  await page.route(/\/api\/payments\/pay1/, (r) => { seen.checks++; return r.fulfill({ json: seen.status ?? {} }); });
  await page.route('https://accept.paymob.com/**', (r) => r.fulfill({ contentType: 'text/html', body: '<body style="background:#cde">card form' }));
  await expect(page.getByTestId('state')).toContainText('Laila Hassan');
  await typefaces(page, language);
  await page.getByTestId('open').click(); await expect(page.getByTestId('payment-gateway-modal')).toBeVisible();
  if (caps && Object.values((caps as any).methods).some(Boolean)) await expect(page.locator('[data-testid^=payment-method-]').first()).toBeVisible();
  return { sent, seen };
}
const method = (page: Page, name: string) => page.getByTestId(`payment-method-${name}`), pay = (page: Page) => page.getByTestId('process-payment-btn'), error = (page: Page) => page.getByTestId('payment-error-banner');
const reference = (page: Page) => page.getByTestId('instapay-reference-input'), wallet = (page: Page) => page.getByTestId('wallet-phone-input');
const verify = (page: Page) => page.getByRole('button', { name: /^(Verify Payment|التحقق من حالة)/ }), change = (page: Page) => page.getByRole('button', { name: /^(Change Method|تغيير الوسيلة)$/ }), done = (page: Page) => page.getByTestId('payment-success-done-btn');
const blurred = (page: Page) => page.evaluate('document.activeElement.blur()');
const copyIpa = (page: Page) => page.getByTitle(/^(Copy IPA|نسخ العنوان)$/);

const entry = (id: string, type: string, amountEgp: number, more: object = {}) => ({ id, type, amountEgp, timestamp: '2026-12-26 09:00', hash: `0x${id.repeat(9)}abcdef0123456789`, descriptionEn: `What happened with the money of ${id}, in a sentence that is long enough for two lines`, descriptionAr: `ما حدث للمبلغ في العملية ${id} في جملة طويلة تكفي لسطرين على الهاتف`, ...more });
const ENTRIES = [entry('aa', 'ESCROW_HOLD', 3400), entry('bb', 'SESSION_CREDIT_MINT', 0), entry('cc', 'SESSION_RESERVED', 485, { sessionNumber: 1 }), entry('dd', 'SESSION_CONFIRMED', 485, { sessionNumber: 2 }), entry('ee', 'SESSION_SETTLED', 1485, { sessionNumber: 3 }), entry('ff', 'PENALTY_REFUND', 242.5, { sessionNumber: 4 })];
const PASS = { id: 'p', totalSessions: 7, totalPaidEgp: 3400, totalHours: 10, completedSessions: 2, remainingSessions: 5, sessions: ['completed', 'completed', 'confirmed', 'pending_booking'].map((status, i) => ({ status, sessionNumber: i + 1 })) };
async function history(page: Page, size: Size, language: Language, { entries = ENTRIES, pass = PASS as object | null } = {}) {
  await page.addInitScript(`Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.copied = t; } } });`);
  await open(page, { size, language, storage: { drevo_session: 't' }, answers: { '/api/auth/me': { body: { success: true, accountType: 'student', id: 'std-1', student: LAILA } }, '/api/package-pass': { body: pass }, '/api/ledger': { body: entries }, '/api/payments': { body: [] }, '/api/lessons': { body: [] }, '/api/notifications': { body: [] } }, path: '/visual/payments.html?window=history' });
  await expect(page.getByTestId('state')).toHaveText(`Laila Hassan|${entries.length}`);
  await typefaces(page, language); await page.getByTestId('open').click(); await expect(page.getByTestId('escrow-ledger-drawer')).toBeVisible();
}
const filter = (page: Page, name: RegExp) => page.getByRole('button', { name }), ALL = /^(All Entries|كل العمليات)/, PAYMENTS = /^(Payments|المدفوعات)$/, SETTLED = /^(Settled|المصروفات)$/, REFUNDS = /^(Refunds|التعويضات)$/;
const hash = (page: Page) => page.getByTitle(/^(Copy Cryptographic|نسخ رمز التحقق)/);

for (const language of ['en', 'ar'] as const) {
  for (const size of ['small', 'phone', 'tall', 'tablet', 'desktop'] as const) {
    const at = `${size}-${language}`, query = size === 'small' ? 'long=1' : '';
    test(`pay ${at}`, async ({ page }) => { await checkout(page, size, language, { query }); await shot(page, `pay-${at}`); });
    test(`pay, receipt ${at}`, async ({ page }) => { await checkout(page, size, language, { query }); await pay(page).click(); await expect(done(page)).toBeVisible(); await shot(page, `pay-receipt-${at}`); });
    test(`pay, history ${at}`, async ({ page }) => { await history(page, size, language); await shot(page, `pay-history-${at}`); });
  }
  for (const name of ['instapay', 'vodafone_cash', 'fawry']) for (const size of ['small', 'tall', 'desktop'] as const) test(`pay with ${name} ${size}-${language}`, async ({ page }) => {
    await checkout(page, size, language, { query: 'gate=1&noslot=1' }); await method(page, name).click(); await blurred(page); if (size !== 'tall') await page.evaluate(`document.querySelector('[data-testid=payment-gateway-modal] .overflow-y-auto').scrollTop = 1e6`); await shot(page, `pay-${name}-${size}-${language}`);
  });
  for (const [name, answer] of Object.entries({ card: CARD, wallet: WALLET, fawry: FAWRY, review: REVIEW })) for (const size of ['small', 'tall', 'desktop'] as const) test(`pay, waiting for ${name} ${size}-${language}`, async ({ page }) => { await checkout(page, size, language, { answer }); await pay(page).click(); await expect(verify(page)).toBeVisible(); await blurred(page); await shot(page, `pay-waiting-${name}-${size}-${language}`); });
  const at = `tall-${language}`;
  test(`pay, test mode ${at}`, async ({ page }) => { await checkout(page, 'tall', language, { caps: { success: true, testMode: true, methods: { ...METHODS, paymob_card: false }, instapayIpa: 'drevo@instapay' } }); await expect(page.getByTestId('test-mode-notice')).toBeVisible(); await expect(method(page, 'paymob_card')).toHaveCount(0); await shot(page, `pay-test-mode-${at}`); });
  test(`pay, not available ${at}`, async ({ page }) => { await checkout(page, 'tall', language, { caps: null }); await expect(page.getByText(/^(Payment is not available|الدفع غير متاح)/)).toBeVisible(); await shot(page, `pay-not-available-${at}`); });
  test(`pay, no methods ${at}`, async ({ page }) => { await checkout(page, 'tall', language, { caps: { success: true, methods: { instapay: false, paymob_card: false, vodafone_cash: false, fawry: false } } }); await expect(page.getByText(/^(Payment is not available|الدفع غير متاح)/)).toBeVisible(); });
  test(`pay, wrong details ${at}`, async ({ page }) => {
    const { sent } = await checkout(page, 'tall', language, { query: 'match=1' });
    await method(page, 'instapay').click(); await expect(reference(page)).toHaveValue(''); await reference(page).fill(' 1234 '); await pay(page).click(); await expect(error(page)).toHaveText(/minimum 5|٥ أحرف/); await blurred(page); await shot(page, `pay-wrong-reference-${at}`);
    await method(page, 'vodafone_cash').click(); await expect(error(page)).toHaveCount(0); await expect(wallet(page)).toHaveValue('+201012345678'); await wallet(page).fill('0131234567'); await pay(page).click(); await expect(error(page)).toHaveText(/valid 11-digit|١١ رقماً/); await blurred(page); await shot(page, `pay-wrong-wallet-${at}`);
    expect(sent).toEqual([]);
    await method(page, 'instapay').click(); await expect(reference(page)).toHaveValue(' 1234 '); await copyIpa(page).click(); expect(await page.evaluate('window.copied')).toBe('drevo@instapay'); await blurred(page); await shot(page, `pay-copied-${at}`);
  });
  test(`pay, what is sent ${language}`, async ({ page }) => {
    const { sent } = await checkout(page, 'phone', language, { query: 'gate=1', answer: { success: false, gatewayStatus: 'failed', messageEn: 'The bank refused this card.', messageAr: 'رفض البنك هذه البطاقة.' } });
    await pay(page).click(); await expect(error(page)).toHaveText(/The bank refused|رفض البنك/); await pay(page).click(); await expect.poll(() => sent.length).toBe(2);
    await method(page, 'instapay').click(); await reference(page).fill(' IPN4829 '); await pay(page).click(); await expect.poll(() => sent.length).toBe(3); await expect(error(page)).toBeVisible();
    await method(page, 'vodafone_cash').click(); await wallet(page).fill('+20 10 1234 5678'); await pay(page).click(); await expect.poll(() => sent.length).toBe(4); await expect(error(page)).toBeVisible();
    await method(page, 'fawry').click(); await pay(page).click(); await expect.poll(() => sent.length).toBe(5); await expect(error(page)).toBeVisible();
    expect(sent.join('\n')).toMatchSnapshot(`pay-requests-${language}.txt`);
  });
  test(`pay, request of a centre ${language}`, async ({ page }) => { const { sent } = await checkout(page, 'phone', language, { query: 'match=1&noslot=1' }); await pay(page).click(); await expect(done(page)).toBeVisible(); expect(sent.join('\n')).toMatchSnapshot(`pay-requests-match-${language}.txt`); });
  test(`pay, lost connection ${language}`, async ({ page }) => {
    const { sent } = await checkout(page, 'phone', language); await page.route('**/api/payments/process', (r) => { sent.push(r.request().headers()['idempotency-key']); return r.abort(); });
    await pay(page).click(); await expect(error(page)).toHaveText(/could not confirm|لم نتمكن من تأكيد/); await pay(page).click(); await expect.poll(() => sent.length).toBe(2); await expect(error(page)).toBeVisible();
    expect(sent[0]).toBe(sent[1]); // the same attempt, so it can never be charged twice
    await method(page, 'fawry').click(); await pay(page).click(); await expect.poll(() => sent.length).toBe(3); expect(sent[2]).not.toBe(sent[0]);
  });
  test(`pay, connecting ${at}`, async ({ page }) => { const { sent } = await checkout(page, 'tall', language, { status: null }); await pay(page).click(); await expect(pay(page)).toBeDisabled(); await expect.poll(() => sent.length).toBe(1); await blurred(page); await shot(page, `pay-connecting-${at}`); });
  test(`pay, until it is confirmed ${language}`, async ({ page }) => {
    const { seen } = await checkout(page, 'tall', language, { answer: CARD }); await pay(page).click(); await expect(verify(page)).toBeVisible(); await expect(page.locator('iframe')).toHaveAttribute('src', (CARD as any).iframeUrl);
    await page.clock.runFor(3900); expect(seen.checks).toBe(0); await page.clock.runFor(200); await expect.poll(() => seen.checks).toBe(1); await page.clock.runFor(4000); await expect.poll(() => seen.checks).toBe(2);
    await verify(page).click(); await expect.poll(() => seen.checks).toBe(3); await expect(page.getByText(/^(The payment is not confirmed yet|لم يصل تأكيد)/)).toBeVisible(); await blurred(page); await shot(page, `pay-not-confirmed-${language}`);
    seen.status = { success: true, isPaid: true, gatewayStatus: 'verified_in_escrow', messageEn: 'Paid', messageAr: 'تم' }; await verify(page).click(); await expect(done(page)).toBeVisible(); const before = seen.checks; await page.clock.runFor(20100); expect(seen.checks).toBe(before);
    await done(page).click(); await expect(page).toHaveTitle('lessons'); await expect(page.getByTestId('payment-gateway-modal')).toHaveCount(0);
  });
  test(`pay, checking ${language}`, async ({ page }) => { await checkout(page, 'tall', language, { answer: REVIEW }); await pay(page).click(); await page.route(/\/api\/payments\/pay1/, () => undefined); await verify(page).click(); await expect(verify(page)).toBeDisabled(); await blurred(page); await shot(page, `pay-checking-${language}`); });
  test(`pay, cash is checked slowly and can fail ${language}`, async ({ page }) => {
    const { seen, sent } = await checkout(page, 'phone', language, { answer: FAWRY }); await pay(page).click(); await expect(verify(page)).toBeVisible();
    await page.clock.runFor(19900); expect(seen.checks).toBe(0); await page.clock.runFor(200); await expect.poll(() => seen.checks).toBe(1);
    await change(page).click(); await expect(pay(page)).toBeVisible(); await page.clock.runFor(20100); expect(seen.checks).toBe(1);
    await pay(page).click(); await expect(verify(page)).toBeVisible(); expect(sent.length).toBe(1); seen.status = { success: true, gatewayStatus: 'expired' }; await verify(page).click(); await expect(error(page)).toHaveText(/did not go through|لم تتم عملية/); await pay(page).click(); await expect.poll(() => sent.length).toBe(2); expect(sent[1]).not.toBe(sent[0]);
    await page.getByTestId('payment-close-btn').click(); await expect(page).toHaveTitle('closed');
  });
  const answers = (page: Page, sent: string[], list: (object | null)[]) => page.route('**/api/payments/process', (r) => { sent.push(r.request().headers()['idempotency-key']); const next = list.shift(); return next ? r.fulfill({ json: next }) : r.abort(); });
  const receipt = (page: Page) => page.getByTestId('payment-success-done-btn'), form = (page: Page) => page.locator('iframe');
  test(`pay, back to the card form after changing ${language}`, async ({ page }) => {
    const { sent, seen } = await checkout(page, 'phone', language, { answer: CARD });
    await pay(page).click(); await expect(form(page)).toBeVisible(); await change(page).click(); await method(page, 'fawry').click(); await method(page, 'paymob_card').click(); await pay(page).click();
    await expect(form(page)).toHaveAttribute('src', (CARD as any).iframeUrl); expect(sent.length).toBe(1); // the same payment, so never a second one
    await page.clock.runFor(4100); await expect.poll(() => seen.checks).toBe(1);
  });
  test(`pay, card form after a lost connection ${language}`, async ({ page }) => {
    await checkout(page, 'phone', language); const sent: string[] = [], { iframeUrl: _, ...withoutForm } = CARD as any;
    await answers(page, sent, [null, { ...withoutForm, requiresClientAction: false }, CARD]); await pay(page).click(); await expect(error(page)).toBeVisible(); await pay(page).click(); await expect(form(page)).toBeVisible();
    expect(sent[1]).toBe(sent[0]); expect(sent.length).toBe(3); expect(sent[2]).not.toBe(sent[0]);
  });
  test(`pay, never a form from another address ${language}`, async ({ page }) => {
    await checkout(page, 'phone', language, { answer: waiting('pending_gateway', { iframeUrl: 'https://accept.paymob.com.evil.example/x', redirectUrl: 'http://evil.example/y' }) });
    await pay(page).click(); await expect(error(page)).toHaveText(/^(Something went wrong|حدث خطأ)/); await expect(form(page)).toHaveCount(0); await expect(pay(page)).toBeEnabled();
  });
  test(`pay, an unfinished payment is not a receipt ${language}`, async ({ page }) => {
    await checkout(page, 'phone', language); await answers(page, [], [null, waiting('pending', { requiresClientAction: false })]); await method(page, 'vodafone_cash').click();
    await pay(page).click(); await expect(error(page)).toBeVisible(); await pay(page).click(); await expect(verify(page)).toBeVisible(); await expect(receipt(page)).toHaveCount(0);
    await expect(page.getByText(/^(Approve the payment|وافق على طلب)/)).toBeVisible(); await expect(page.getByRole('link')).toHaveCount(0);
  });
  test(`pay, only when a method is ready ${language}`, async ({ page }) => {
    const { sent } = await checkout(page, 'phone', language, { caps: { success: true, methods: { instapay: false, paymob_card: false, vodafone_cash: false, fawry: false } } }); await expect(pay(page)).toBeDisabled(); expect(sent).toEqual([]);
  });
  test(`pay, waits for the methods ${language}`, async ({ page }) => {
    await checkout(page, 'phone', language); await page.getByTestId('payment-close-btn').click(); let go = () => {}; const held = new Promise<void>((r) => { go = r; });
    await page.route('**/api/payments/capabilities', async (r) => { await held; return r.fallback(); }); await page.getByTestId('open').click(); await expect(pay(page)).toBeDisabled(); go(); await expect(pay(page)).toBeEnabled();
  });
  test(`pay, no tick when copying is refused ${language}`, async ({ page }) => {
    await checkout(page, 'phone', language); await page.evaluate(`navigator.clipboard.writeText = async () => { window.asked = true; throw new Error('no'); }`); await method(page, 'instapay').click(); await copyIpa(page).click();
    await expect.poll(() => page.evaluate('window.asked')).toBe(true); await expect(copyIpa(page).locator('.lucide-copy')).toBeVisible();
  });
  test(`pay, wallet link ${language}`, async ({ page }) => { await checkout(page, 'phone', language, { answer: WALLET }); await pay(page).click(); const link = page.getByRole('link'); await expect(link).toHaveAttribute('href', 'https://wallet.example/confirm'); await expect(link).toHaveAttribute('rel', 'noopener noreferrer'); await expect(link).toHaveAttribute('target', '_blank'); });
  for (const [name, provider] of Object.entries({ instapay: 'InstaPay', fawry: 'Fawry', wallet: 'Vodafone Cash', other: 'Cheque' })) test(`pay, receipt for ${name} ${at}`, async ({ page }) => { await checkout(page, 'tall', language, { query: name === 'other' ? 'noplace=1&noslot=1' : 'gate=1', answer: { ...DONE, payment: { ...PAID, gatewayProvider: provider } } }); await pay(page).click(); await expect(done(page)).toBeVisible(); await shot(page, `pay-receipt-${name}-${at}`); });
  test(`pay, hover ${language}`, async ({ page }) => {
    const hover = async (all: Record<string, ReturnType<Page['locator']>>) => { for (const [name, target] of Object.entries(all)) { await target.hover(); await expect(target).toHaveScreenshot(`pay-hover-${name}-${language}.png`); } };
    await checkout(page, 'desktop', language, { answer: WALLET }); await hover({ close: page.getByTestId('payment-close-btn'), method: method(page, 'fawry'), pay: pay(page) });
    await method(page, 'instapay').click(); await blurred(page); await hover({ copy: copyIpa(page), chosen: method(page, 'instapay') }); await reference(page).click(); await page.mouse.move(0, 0); await expect(reference(page)).toHaveScreenshot(`pay-focus-reference-${language}.png`);
    await method(page, 'paymob_card').click(); await pay(page).click(); await expect(verify(page)).toBeVisible(); await hover({ link: page.getByRole('link'), verify: verify(page), change: change(page) });
  });
  test(`pay, history filters ${language}`, async ({ page }) => {
    await history(page, 'tall', language); await expect(hash(page)).toHaveCount(6);
    for (const [name, button, count] of [['payments', PAYMENTS, 3], ['settled', SETTLED, 1], ['refunds', REFUNDS, 1]] as const) { await filter(page, button).click(); await expect(hash(page)).toHaveCount(count); await blurred(page); await shot(page, `pay-history-${name}-${language}`); }
    await filter(page, ALL).click(); await hash(page).nth(1).click(); expect(await page.evaluate('window.copied')).toBe(ENTRIES[1].hash); await blurred(page); await shot(page, `pay-history-copied-${language}`); await page.clock.runFor(2100); await expect(hash(page)).toHaveCount(6); await shot(page, `pay-history-tall-${language}`);
    await page.getByRole('button', { name: /^(Close|إغلاق)$/ }).click(); await expect(page).toHaveTitle('closed');
  });
  for (const size of ['phone', 'desktop'] as const) test(`pay, empty history ${size}-${language}`, async ({ page }) => { await history(page, size, language, { entries: [], pass: null }); await shot(page, `pay-history-empty-${size}-${language}`); });
  test(`pay, history hover ${language}`, async ({ page }) => { await history(page, 'desktop', language); for (const [name, target] of Object.entries({ filter: page.getByRole('button', { name: SETTLED }).getByText(SETTLED).or(page.locator('button', { hasText: SETTLED })).last().locator('xpath=ancestor-or-self::*[contains(@class,"border")][1]'), hash: hash(page).first().locator('xpath=descendant-or-self::*[contains(@class,"border")][1]') })) { await target.hover(); await expect(target).toHaveScreenshot(`pay-history-hover-${name}-${language}.png`); } });
}
