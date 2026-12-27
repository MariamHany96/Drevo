import { expect, test, type Page } from '@playwright/test';
import { open, shot, type Language, type Size } from './setup';

const PHONE = '01012345678';
const sandbox = { body: { success: true, deliveryMode: 'sandbox', testOtpCode: '482913', carrier: 'Vodafone' } };
const live = { body: { success: true, deliveryMode: 'live_gateway', carrier: 'Vodafone' } };
const send = '/api/sms/send-otp', verify = '/api/sms/verify-otp', students = '/api/students', coaches = '/api/instructors';
const good = { body: { success: true, verified: true, token: 't' } };
const refused = { status: 400, body: { success: false, error: 'This code is wrong or has expired.', errorAr: 'الكود غير صحيح أو انتهت صلاحيته.' } };
const failed = { status: 409, body: { success: false, error: 'This phone is already used.', errorAr: 'هذا الرقم مستخدم بالفعل.' } };
type Answers = Parameters<typeof open>[1]['answers'];

/** The words on buttons, in either language. */
const W = {
  next: /^(Continue|متابعة)$/, verify: /Verify & continue|تأكيد والمتابعة/, useCode: /Use Code|تعبئة الرمز/, resend: /Resend code|أعد إرسال الكود/, back: /^(Back|رجوع)$/,
  manual: /^(Manual|مانيوال)/, remove: /^(Remove area|إزالة المنطقة)$/,
};
const button = (page: Page, name: RegExp) => page.getByRole('button', { name });
const say = (page: Page, text: RegExp) => expect(page.getByText(text).first()).toBeVisible();

async function register(page: Page, size: Size, language: Language, answers: Answers = {}) {
  await open(page, { size, language, answers });
  await expect(page.getByAltText('Drevo. Learn. Drive. Go.')).toBeVisible(); await page.clock.runFor(2000);
  await page.getByTestId('welcome-get-started-btn').click(); await expect(page.getByTestId('student-name-input')).toBeVisible();
}
const fillIn = async (page: Page, name = 'Laila Hassan') => { await page.getByTestId('student-name-input').fill(name); await page.getByTestId('phone-input').fill(PHONE); };
async function code(page: Page, size: Size, language: Language, answers: Answers = {}) {
  await register(page, size, language, { [send]: sandbox, [verify]: good, ...answers }); await fillIn(page); await page.getByTestId('send-otp-btn').click(); await expect(page.getByTestId('otp-digit-0')).toBeVisible();
}
async function setup(page: Page, size: Size, language: Language, answers: Answers = {}) {
  await code(page, size, language, answers); await page.getByTestId('autofill-sandbox-otp-btn').click(); await page.getByTestId('verify-otp-btn').click(); await expect(page.getByTestId('setup-continue-btn')).toBeVisible();
}
async function ready(page: Page, size: Size, language: Language, answers: Answers = {}) {
  await setup(page, size, language, answers); await page.getByTestId('setup-gender-female').click(); await page.getByTestId('setup-continue-btn').click(); await expect(page.getByTestId('onboarding-go-home-btn')).toBeVisible();
}
const blurred = (page: Page) => page.evaluate('document.activeElement.blur()');

const LANGUAGES = ['en', 'ar'] as const;
for (const language of LANGUAGES) {
  for (const size of ['small', 'phone', 'tablet', 'desktop'] as const) {
    const at = `${size}-${language}`;
    test(`student, name and phone ${at}`, async ({ page }) => { await register(page, size, language); await shot(page, `student-register-${at}`); });
    test(`student, code ${at}`, async ({ page }) => { await code(page, size, language); await shot(page, `student-code-${at}`); });
    test(`student, setup ${at}`, async ({ page }) => { await setup(page, size, language); await shot(page, `student-setup-${at}`); });
    test(`student, ready ${at}`, async ({ page }) => { await ready(page, size, language); await shot(page, `student-ready-${at}`); });
  }
  const at = `phone-${language}`;
  test(`student, as a coach with a bad name ${at}`, async ({ page }) => {
    await register(page, 'phone', language); await page.getByTestId('register-account-toggle-coach').click(); await shot(page, `student-register-coach-${at}`);
    await page.getByTestId('student-name-input').fill('x'); await page.getByTestId('send-otp-btn').click(); await expect(page.getByRole('alert')).toBeVisible(); await blurred(page); await shot(page, `student-register-error-${at}`);
    await page.getByTestId('student-name-input').fill('xy'); await expect(page.getByRole('alert')).toHaveCount(0);
  });
  test(`student, sending ${at}`, async ({ page }) => { await register(page, 'phone', language); await page.route(`**${send}`, () => {}); await fillIn(page); await page.getByTestId('send-otp-btn').click(); await expect(page.getByTestId('send-otp-btn')).toBeDisabled(); await blurred(page); await shot(page, `student-sending-${at}`); });
  test(`student, focused fields ${at}`, async ({ page }) => { await register(page, 'phone', language); await page.getByTestId('student-name-input').focus(); await shot(page, `student-focus-name-${at}`); await page.getByTestId('phone-input').focus(); await shot(page, `student-focus-phone-${at}`); });
  test(`student, real message, wrong code, resend ${at}`, async ({ page }) => {
    await code(page, 'phone', language, { [send]: live, [verify]: refused }); await shot(page, `student-live-${at}`);
    for (let i = 0; i < 6; i++) await page.getByTestId(`otp-digit-${i}`).fill(String(i + 1)); await page.getByTestId('verify-otp-btn').click(); await expect(page.getByRole('alert')).toBeVisible();
    for (let i = 0; i < 46; i++) await page.clock.runFor(1000);
    await blurred(page); await shot(page, `student-wrong-code-${at}`);
    await page.getByTestId('otp-digit-0').fill('9'); await expect(page.getByRole('alert')).toHaveCount(0); await button(page, W.resend).click(); await expect(button(page, W.resend)).toHaveCount(0);
  });
  test(`student, whole setup page and its choices ${at}`, async ({ page }) => {
    await setup(page, 'tall', language); await shot(page, `student-setup-whole-${at}`);
    await page.getByTestId('setup-continue-btn').click(); await expect(page.getByRole('alert')).toBeVisible(); await blurred(page); await shot(page, `student-setup-no-gender-${at}`);
    await page.getByTestId('setup-gender-male').click(); await page.getByTestId('setup-transmission-manual').click(); await button(page, /Some practice|عندي تجربة/).click(); await page.getByTestId('setup-area-dropdown-btn').click({ position: { x: 5, y: 5 } }); await blurred(page); await shot(page, `student-setup-areas-open-${at}`);
    await page.keyboard.press('Escape'); await expect(page.getByTestId('setup-area-option-maadi')).toHaveCount(0);
    await page.getByTestId('setup-area-dropdown-btn').click({ position: { x: 5, y: 5 } }); await page.getByTestId('setup-area-option-maadi').click(); await button(page, W.remove).first().click(); await button(page, W.remove).first().click();
    await page.getByTestId('setup-continue-btn').click(); await blurred(page); await shot(page, `student-setup-no-area-${at}`);
  });
  test(`student, saving fails ${at}`, async ({ page }) => { await ready(page, 'phone', language, { [students]: failed }); await page.getByTestId('onboarding-go-home-btn').click(); await expect(page.getByRole('alert')).toBeVisible(); await blurred(page); await shot(page, `student-save-error-${at}`); });
  test(`student, saving ${at}`, async ({ page }) => { await ready(page, 'phone', language); await page.route(`**${students}`, () => {}); await page.getByTestId('onboarding-go-home-btn').click(); await expect(page.getByTestId('onboarding-go-home-btn')).toBeDisabled(); await blurred(page); await shot(page, `student-saving-${at}`); });
}

// ---- Coach
const coach = async (page: Page, size: Size, language: Language, o: { fresh?: boolean; answers?: Answers } = {}) => { await open(page, { size, language, answers: o.answers, path: `/visual/coach.html${o.fresh ? '' : '?name=Karim%20Mansour'}` }); await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); };
const nationalId = (page: Page) => page.getByLabel(/Egyptian National ID|الرقم القومي المصري/), licence = (page: Page) => page.getByLabel(/Driving license number|رقم رخصة القيادة/), years = (page: Page) => page.getByLabel(/Years of coaching|سنوات الخبرة/), model = (page: Page) => page.getByLabel(/Vehicle model|موديل السيارة/), year = (page: Page) => page.getByLabel(/^(Year|سنة الصنع)$/);
async function vehicle(page: Page, size: Size, language: Language, answers: Answers = {}) { await coach(page, size, language, { answers }); await nationalId(page).fill('28503140101923'); await licence(page).fill('EGY-DL-881290'); await page.getByTestId('coach-profile-continue-btn').click(); await expect(page.getByTestId('coach-vehicle-continue-btn')).toBeVisible(); await blurred(page); }
async function review(page: Page, size: Size, language: Language, answers: Answers = {}) { await vehicle(page, size, language, answers); await page.getByTestId('coach-vehicle-continue-btn').click(); await expect(page.getByTestId('coach-submit-application-btn')).toBeVisible(); }

for (const language of LANGUAGES) {
  for (const size of ['small', 'phone', 'tablet', 'desktop'] as const) {
    const at = `${size}-${language}`;
    test(`coach, name and phone ${at}`, async ({ page }) => { await coach(page, size, language, { fresh: true }); await shot(page, `coach-register-${at}`); });
    test(`coach, profile ${at}`, async ({ page }) => { await coach(page, size, language); await shot(page, `coach-profile-${at}`); });
    test(`coach, vehicle ${at}`, async ({ page }) => { await vehicle(page, size, language); await shot(page, `coach-vehicle-${at}`); });
    test(`coach, review ${at}`, async ({ page }) => { await review(page, size, language); await shot(page, `coach-review-${at}`); });
  }
  const at = `phone-${language}`;
  test(`coach, code ${at}`, async ({ page }) => {
    await coach(page, 'phone', language, { fresh: true, answers: { [send]: sandbox, [verify]: good } });
    await button(page, W.next).click(); await expect(page.getByRole('alert')).toBeVisible(); await blurred(page); await shot(page, `coach-register-error-${at}`);
    await page.getByLabel(/Full name|الاسم بالكامل/).fill('Karim Mansour'); await page.getByLabel(/Mobile number|رقم الموبايل/).fill(PHONE); await button(page, W.next).click(); await expect(button(page, W.useCode)).toBeVisible(); await blurred(page); await shot(page, `coach-code-${at}`);
    await button(page, W.verify).click(); await expect(page.getByRole('alert')).toBeVisible(); await blurred(page); await shot(page, `coach-code-error-${at}`);
    await button(page, W.useCode).click(); await button(page, W.verify).click(); await expect(page.getByTestId('coach-profile-continue-btn')).toBeVisible();
    await button(page, W.back).click(); await say(page, /Join as a Drevo Coach|انضم كمدرب دريفو/);
  });
  test(`coach, profile checks ${at}`, async ({ page }) => {
    await coach(page, 'phone', language); await page.getByTestId('coach-profile-continue-btn').click(); await expect(page.getByRole('alert')).toBeVisible(); await blurred(page); await shot(page, `coach-profile-error-${at}`);
    await nationalId(page).fill('٢8503140101923'); await expect(nationalId(page)).toHaveValue('28503140101923'); await button(page, /Female coach|مدربة/).click(); await licence(page).fill('EGY-DL-881290'); await years(page).fill('7'); await blurred(page); await shot(page, `coach-profile-filled-${at}`);
    await licence(page).focus(); await shot(page, `coach-profile-focus-${at}`);
  });
  test(`coach, whole vehicle page and its choices ${at}`, async ({ page }) => {
    await vehicle(page, 'tall', language); await shot(page, `coach-vehicle-whole-${at}`);
    await button(page, W.manual).click(); await button(page, /Night|ليلي|سهرة|أواخر/).first().click(); await button(page, /^(Fri|الجمعة)$/).click(); await button(page, /^(Sat|السبت)$/).click(); await blurred(page); await shot(page, `coach-vehicle-changed-${at}`);
    await model(page).fill(''); await page.getByTestId('coach-vehicle-continue-btn').click(); await expect(page.getByRole('alert')).toBeVisible(); await blurred(page); await shot(page, `coach-vehicle-error-${at}`);
    await model(page).fill('Kia Cerato'); await year(page).fill('2021'); await button(page, W.remove).first().click(); await button(page, W.remove).first().click(); await page.getByTestId('coach-vehicle-continue-btn').click(); await expect(page.getByRole('alert')).toBeVisible(); await blurred(page); await shot(page, `coach-vehicle-no-area-${at}`);
  });
  test(`coach, sending fails, then works ${at}`, async ({ page }) => {
    await review(page, 'phone', language, { [coaches]: failed }); await page.getByTestId('coach-submit-application-btn').click(); await expect(page.getByRole('alert')).toBeVisible(); await blurred(page); await shot(page, `coach-submit-error-${at}`);
    await page.route((url) => url.pathname === coaches, (r) => r.fulfill({ status: 201, json: { success: true, id: 'c1' } })); await page.getByTestId('coach-submit-application-btn').click(); await expect(page.getByTestId('coach-onboarding-go-dashboard-btn')).toBeVisible(); await blurred(page); await shot(page, `coach-ready-${at}`);
    await page.getByTestId('coach-onboarding-go-dashboard-btn').click(); await expect(page).toHaveTitle('completed');
  });
}
const recorded = (page: Page) => {
  const sent: string[] = [];
  page.on('request', (r) => { const path = new URL(r.url()).pathname; if (r.method() === 'POST' && [send, verify, students, coaches].includes(path)) sent.push(`${path}\n${JSON.stringify(JSON.parse(r.postData()!), null, 1)}`); });
  return sent;
};
for (const language of LANGUAGES) {
  test(`student registration sends the same requests as before, ${language}`, async ({ page }) => {
    const sent = recorded(page); await ready(page, 'phone', language); await page.getByTestId('onboarding-go-home-btn').click(); await expect.poll(() => sent.length).toBe(3);
    expect(sent.join('\n\n')).toMatchSnapshot(`student-requests-${language}.txt`);
  });
  test(`coach registration sends the same requests as before, ${language}`, async ({ page }) => {
    const sent = recorded(page); await review(page, 'phone', language); await page.getByTestId('coach-submit-application-btn').click(); await expect.poll(() => sent.length).toBe(1);
    expect(sent.join('\n\n')).toMatchSnapshot(`coach-requests-${language}.txt`);
  });
}
test('student goes back one step at a time', async ({ page }) => {
  await setup(page, 'phone', 'en'); await button(page, W.back).click(); await expect(page.getByTestId('otp-digit-0')).toHaveValue('4'); await button(page, W.back).click(); await expect(page.getByTestId('student-name-input')).toHaveValue('Laila Hassan'); await button(page, W.back).click(); await expect(page.getByTestId('welcome-get-started-btn')).toBeVisible();
});
test('coach goes back one step at a time', async ({ page }) => {
  await review(page, 'phone', 'en'); await button(page, W.back).click(); await expect(model(page)).toHaveValue('Hyundai Elantra CN7'); await button(page, W.back).click(); await expect(nationalId(page)).toHaveValue('28503140101923'); await button(page, W.back).click(); await expect(page).toHaveTitle('cancelled');
});
