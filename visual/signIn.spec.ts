import { expect, test, type Page } from '@playwright/test';
import { open, shot, type Language, type Size } from './setup';

const PHONE = '01012345678';
const sandbox = { success: true, deliveryMode: 'sandbox', testOtpCode: '482913', carrier: 'Vodafone' };
const live = { success: true, deliveryMode: 'live_gateway', carrier: 'Vodafone' };
const send = '/api/sms/send-otp', verify = '/api/sms/verify-otp', me = '/api/auth/me';
const refused = { status: 400, body: { success: false, error: 'This code is wrong or has expired.', errorAr: 'الكود غير صحيح أو انتهت صلاحيته.' } };

const splash = (page: Page) => expect(page.getByAltText('Drevo. Learn. Drive. Go.')).toBeVisible();
async function welcome(page: Page) { await splash(page); await page.clock.runFor(2000); await expect(page.getByTestId('welcome-get-started-btn')).toBeVisible(); }
async function login(page: Page) { await welcome(page); await page.getByTestId('welcome-already-account-btn').click(); await expect(page.getByTestId('login-phone-input')).toBeVisible(); }
async function code(page: Page) { await login(page); await page.getByTestId('login-phone-input').fill(PHONE); await page.getByTestId('login-send-otp-btn').click(); await expect(page.getByTestId('login-otp-digit-0')).toBeVisible(); }

const EVERY: Array<[Size, Language]> = (['small', 'phone', 'tablet', 'desktop'] as const).flatMap((s) => (['en', 'ar'] as const).map((l) => [s, l] as [Size, Language]));
for (const [size, language] of EVERY) {
  const at = `${size}-${language}`;
  test(`splash ${at}`, async ({ page }) => { await open(page, { size, language }); await splash(page); await shot(page, `splash-${at}`); });
  test(`welcome ${at}`, async ({ page }) => { await open(page, { size, language }); await welcome(page); await shot(page, `welcome-${at}`); });
  test(`sign-in, phone number ${at}`, async ({ page }) => { await open(page, { size, language }); await login(page); await shot(page, `login-phone-${at}`); });
  test(`sign-in, code ${at}`, async ({ page }) => { await open(page, { size, language, answers: { [send]: { body: sandbox } } }); await code(page); await shot(page, `login-code-${at}`); });
}
for (const language of ['en', 'ar'] as const) {
  const at = `phone-${language}`, base = { size: 'phone', language } as const;
  test(`sign-in, bad number ${at}`, async ({ page }) => {
    await open(page, base); await login(page); await page.getByTestId('login-phone-input').fill('123'); await page.getByTestId('login-send-otp-btn').click();
    await expect(page.locator('.text-xs.space-y-2, [role=alert]').first()).toBeVisible(); await shot(page, `login-bad-number-${at}`);
  });
  test(`sign-in, sending ${at}`, async ({ page }) => {
    await open(page, base); await login(page); await page.route(`**${send}`, () => {}); await page.getByTestId('login-phone-input').fill(PHONE);
    await page.getByTestId('login-send-otp-btn').click(); await expect(page.getByTestId('login-send-otp-btn')).toBeDisabled(); await shot(page, `login-sending-${at}`);
  });
  test(`sign-in, focused number ${at}`, async ({ page }) => { await open(page, base); await login(page); await page.getByTestId('login-phone-input').focus(); await shot(page, `login-focus-${at}`); });
  test(`sign-in, real message, filled code, resend ${at}`, async ({ page }) => {
    await open(page, { ...base, answers: { [send]: { body: live }, [verify]: refused } }); await code(page); await shot(page, `login-live-${at}`);
    for (let i = 0; i < 6; i++) await page.getByTestId(`login-otp-digit-${i}`).fill(String(i + 1));
    await expect(page.getByTestId('login-otp-digit-5')).toBeFocused();
    await page.getByTestId('login-verify-btn').click(); await expect(page.getByTestId('login-verify-btn')).toBeEnabled();
    for (let i = 0; i < 46; i++) await page.clock.runFor(1000);
    await shot(page, `login-wrong-code-${at}`);
  });
  test(`sign-in, no account ${at}`, async ({ page }) => {
    await open(page, { ...base, answers: { [send]: { body: sandbox }, [verify]: { body: { success: true, verified: true, token: 't' } }, [me]: { body: { success: true, accountType: 'new' } } } });
    await code(page); await page.getByTestId('login-autofill-otp-btn').click(); await page.getByTestId('login-verify-btn').click();
    await expect(page.locator('button.w-full.min-h-\\[40px\\], [data-testid=login-create-account-btn]')).toBeVisible(); await shot(page, `login-no-account-${at}`);
  });
}
test('the code boxes move, step back and take a pasted code', async ({ page }) => {
  await open(page, { size: 'phone', language: 'ar', answers: { [send]: { body: sandbox } } }); await code(page);
  const box = (i: number) => page.getByTestId(`login-otp-digit-${i}`);
  await box(0).focus(); await page.keyboard.type('٤٨'); await expect(box(2)).toBeFocused(); await expect(box(0)).toHaveValue('4');
  await page.keyboard.press('Backspace'); await expect(box(1)).toBeFocused();
  await box(0).evaluate((el: any) => {
    const w = el.ownerDocument.defaultView, d = new w.DataTransfer();
    d.setData('text', '12 34-56');
    el.dispatchEvent(new w.ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true }));
  });
  for (let i = 0; i < 6; i++) await expect(box(i)).toHaveValue(String(i + 1));
});
test('sends the same requests', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (r) => { if (/send-otp|verify-otp/.test(r.url())) sent.push(`${r.method()} ${new URL(r.url()).pathname} ${r.postData()}`); });
  await open(page, { size: 'phone', language: 'en', answers: { [send]: { body: sandbox }, [verify]: refused } }); await code(page);
  await page.getByTestId('login-autofill-otp-btn').click(); await page.getByTestId('login-verify-btn').click();
  await expect.poll(() => sent.length).toBe(2);
  expect(sent.join('\n')).toMatchSnapshot('login-requests.txt');
});
