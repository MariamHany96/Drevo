import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { open, shot, type Language, type Size } from './setup';

type Answers = NonNullable<Parameters<typeof open>[1]['answers']>;
const LAILA = { id: 'std-1', name: 'Laila Hassan', phone: '+201012345678', gender: 'female', area: 'New Cairo & 5th Settlement', areaAr: 'التجمع الخامس والقاهرة الجديدة', areas: ['New Cairo & 5th Settlement'], areasAr: ['التجمع الخامس والقاهرة الجديدة'], transmission: 'automatic', goals: [], goalsAr: [], idVerified: true, onboarded: true };
const student = (more: object = {}): Answers => ({ '/api/auth/me': { body: { success: true, accountType: 'student', id: 'std-1', student: { ...LAILA, ...more } } }, '/api/package-pass': { body: null } });
const coach: Answers = { '/api/auth/me': { body: { success: true, accountType: 'instructor', id: 'c1', instructor: { id: 'c1', name: 'Karim Mansour', phone: '+201112223334', verified: true, status: 'active' } } } };
const pass = { id: 'p1', packageId: 'a', packageTitle: 'Ten hours', packageTitleAr: 'عشر ساعات', instructorId: 'c1', instructorName: 'Karim Mansour', instructorNameAr: 'كريم منصور', instructorAvatar: '', instructorPhone: '', totalHours: 10, totalSessions: 5, completedSessions: 2, remainingSessions: 3, totalPaidEgp: 3400, bookingStrategy: 'flexible', activeSessionIndex: 2, sessionDurationMinutes: 120, sessions: ['completed', 'completed', 'available', 'available', 'available'].map((status, i) => ({ id: `s${i}`, index: i + 1, status })) };
const notice = (id: string, isRead: boolean, recipientRole = 'student') => ({ id, recipientRole, recipientId: 'std-1', eventType: 'booking_confirmed', title: 'Lesson confirmed', titleAr: 'تم تأكيد الحصة', body: 'Tomorrow at 10', bodyAr: 'غداً الساعة ١٠', isRead, createdAt: '2026-12-25T10:00:00Z' });
const failed = { status: 409, body: { success: false, error: 'This phone is already used.', errorAr: 'هذا الرقم مستخدم بالفعل.' } };
const good = { body: { success: true } };
const SIGNED_IN = { drevo_session: 'test-session' }, GUEST = { drivemate_guest_browsing: '1' };

/** Fills the public settings that are empty while developing. */
const settings = (page: Page, values: Record<string, string>) => page.route(/\/src\/core\/config\.ts/, async (route) => {
  const answer = await route.fetch(); let body = await answer.text();
  for (const [key, value] of Object.entries(values)) body = body.replace(`env.VITE_${key}`, JSON.stringify(value));
  await route.fulfill({ response: answer, body });
});
type Permission = 'default' | 'granted' | 'denied' | 'missing';
const notifications = (page: Page, now: Permission, next = now) => page.addInitScript(`${now === 'missing' ? 'delete window.Notification' : `window.Notification = class { static permission = '${now}'; static async requestPermission() { this.permission = '${next}'; return '${next}'; } }`}`);

/** The home screen appears after a short timer, and the clock stands still until it is moved. */
async function toProfile(page: Page) {
  const tab = page.getByRole('button', { name: /^(Profile|حسابي)$/ }).last();
  await expect(async () => { await page.clock.runFor(400); await expect(tab).toBeVisible({ timeout: 200 }); }).toPass();
  await tab.click(); await expect(page.getByTestId('student-profile-view')).toBeVisible();
  await page.evaluate('document.fonts.ready.then(() => 1)'); // before that the rows have another height, and a press scrolls further
}
interface Setup { answers?: Answers; settings?: Record<string, string>; guest?: boolean; push?: [Permission, Permission?] }
async function profile(page: Page, size: Size, language: Language, o: Setup = {}) {
  await notifications(page, ...(o.push ?? ['default'] as [Permission])); if (o.settings) await settings(page, o.settings);
  await open(page, { size, language, answers: { ...(o.guest ? {} : student()), ...o.answers }, storage: o.guest ? GUEST : SIGNED_IN });
  await toProfile(page);
  if (!o.guest) await expect(page.getByTestId('student-profile-view').getByText('+201012345678')).toBeVisible();
}
async function sheet(page: Page, size: Size, language: Language, o: Setup & { coach?: boolean } = {}) {
  await notifications(page, ...(o.push ?? ['default'] as [Permission])); if (o.settings) await settings(page, o.settings);
  await open(page, { size, language, answers: { ...(o.guest ? {} : o.coach ? coach : student()), ...o.answers }, storage: o.guest ? GUEST : SIGNED_IN, path: '/visual/account.html' });
  await expect(page.getByTestId(o.guest ? 'open-sign-in-btn' : 'sign-out-btn')).toBeVisible();
}
const button = (page: Page, name: RegExp) => page.getByRole('button', { name });
const blurred = (page: Page) => page.evaluate('document.activeElement.blur()');
const EDIT = /Laila Hassan/, SAVE = /^(Save Changes|حفظ التعديلات)$/, HELP = /^(Help & support|المساعدة والدعم)/, GUIDE = /^(App guide|دليل التطبيق)/, REPORT = /^(Report a problem|الإبلاغ عن مشكلة)$/, SEND = /^(Send report|إرسال البلاغ)$/, DELETE = /^(Delete my account|حذف حسابي)$/;
const nameBox = (page: Page) => page.getByRole('dialog').locator('input[type=text]'), phoneBox = (page: Page) => page.getByRole('dialog').locator('input[dir=ltr]');
/** Everything that was sent, compared with what the original sent. */
function record(page: Page) { const sent: string[] = []; page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/api/') && !u.pathname.endsWith('/stream-ticket') && r.method() !== 'GET') sent.push(`${r.method()} ${u.pathname} ${r.postData() ?? ''}`); }); return sent; }
const compare = (name: string, sent: string[]) => { const file = `visual/screens/${name}.txt`, now = sent.join('\n') + '\n'; if (!existsSync(file) || process.env.NEW_REQUESTS) writeFileSync(file, now); expect(now).toBe(readFileSync(file, 'utf8')); };

for (const language of ['en', 'ar'] as const) {
  for (const size of ['small', 'phone', 'tall', 'tablet', 'desktop'] as const) {
    const at = `${size}-${language}`;
    test(`profile ${at}`, async ({ page }) => { await profile(page, size, language); await shot(page, `profile-${at}`); });
    test(`edit profile ${at}`, async ({ page }) => { await profile(page, size, language); await button(page, EDIT).click(); await expect(button(page, SAVE)).toBeAttached(); await shot(page, `profile-edit-${at}`); });
    test(`sheet, signed in ${at}`, async ({ page }) => { await sheet(page, size, language); await shot(page, `account-${at}`); });
    test(`sheet, visitor ${at}`, async ({ page }) => { await sheet(page, size, language, { guest: true }); await shot(page, `account-visitor-${at}`); });
  }
  const at = `tall-${language}`;
  test(`profile, visitor ${at}`, async ({ page }) => { await profile(page, 'tall', language, { guest: true }); await shot(page, `profile-visitor-${at}`); await page.getByTestId('profile-switch-mode-btn').click(); await expect(page.getByTestId('open-sign-in-btn')).toBeVisible(); await page.getByTestId('open-sign-in-btn').click(); await expect(page.getByRole('dialog')).toHaveCount(0); });
  test(`profile, package and unread ${at}`, async ({ page }) => {
    await profile(page, 'tall', language, { answers: { ...student({ transmission: 'manual', idVerified: false }), '/api/package-pass': { body: pass }, '/api/notifications': { body: [notice('1', false), notice('2', false), notice('3', true), notice('4', false, 'admin')] } } });
    await expect(page.getByText(/2 unread updates|2 غير مقروءة/)).toBeVisible(); await shot(page, `profile-package-${at}`);
  });
  test(`profile, hover ${at}`, async ({ page }) => {
    await profile(page, 'tall', language);
    for (const id of ['profile-payments-btn', 'profile-sign-out-btn']) { await page.getByTestId(id).hover(); await expect(page.getByTestId(id)).toHaveScreenshot(`${id}-hover-${language}.png`); }
    await button(page, EDIT).hover(); await expect(button(page, EDIT)).toHaveScreenshot(`profile-card-hover-${language}.png`);
  });
  test(`profile, where the rows lead ${at}`, async ({ page }) => {
    await profile(page, 'tall', language);
    await page.getByTestId('profile-payments-btn').click(); await shot(page, `profile-payments-${at}`); await page.reload(); await toProfile(page);
    await page.getByTestId('profile-notifications-btn').click(); await shot(page, `profile-notifications-${at}`); await page.reload(); await toProfile(page);
    await page.getByTestId('profile-switch-mode-btn').click(); await expect(page.getByRole('dialog', { name: /^(Account|الحساب)$/ })).toBeVisible(); await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0);
    await button(page, /^(My coach|مدربي)/).click(); await expect(page.getByTestId('student-profile-view')).toHaveCount(0);
  });
  test(`profile, signing out leaves nothing personal ${at}`, async ({ page }) => {
    await page.addInitScript(`if (!localStorage.getItem('drivemate_lang')) { localStorage.setItem('drivemate_face_id_phone', '+201012345678'); localStorage.setItem('drivemate_student_gender', 'female'); localStorage.setItem('drivemate_booking_preferences', JSON.stringify({ selectedDateIso: 'all', selectedShift: 'morning', genderFilter: 'female', genderPolicyVersion: 2 })); }`);
    await profile(page, 'tall', language); const kept = (key: string) => page.evaluate((k) => localStorage.getItem(k), key);
    expect(await kept('drivemate_face_id_phone')).toBe(''); expect(await kept('drivemate_student_gender')).toBe('female');
    await page.getByTestId('profile-sign-out-btn').click(); await expect(page.getByTestId('student-profile-view')).toHaveCount(0);
    await expect.poll(() => kept('drivemate_student_gender')).toBe(''); await expect.poll(async () => JSON.parse((await kept('drivemate_booking_preferences')) ?? '{}')).toMatchObject({ selectedShift: 'all', genderFilter: 'all' });
    expect(await page.evaluate('JSON.stringify(localStorage)')).not.toContain('1012345678');
  });
  test(`profile, language ${at}`, async ({ page }) => {
    await profile(page, 'tall', language); const other = language === 'en' ? 'ar' : 'en', title = (l: string) => page.getByRole('heading', { level: 1, name: l === 'en' ? 'Profile' : 'حسابي', exact: true });
    await page.getByTestId('profile-language-toggle').click(); await expect(title(other)).toBeVisible(); await button(page, language === 'en' ? /^English$/ : /^عربي$/).click(); await expect(title(language)).toBeVisible();
  });
  test(`edit profile, checks and saving ${at}`, async ({ page }) => {
    const sent = record(page); await profile(page, 'tall', language, { answers: { '/api/students': failed } }); await button(page, EDIT).click();
    await nameBox(page).fill('x'); await button(page, SAVE).click(); await expect(page.getByRole('alert')).toBeVisible(); await blurred(page); await shot(page, `profile-edit-bad-name-${at}`);
    await nameBox(page).fill('Laila Adel'); await phoneBox(page).fill('123'); await button(page, SAVE).click(); await blurred(page); await shot(page, `profile-edit-bad-phone-${at}`);
    await phoneBox(page).fill('01112223334'); await button(page, /^(Male|ذكر)$/).click(); await button(page, /^(Manual|مانيوال)$/).click(); await button(page, /Maadi|المعادي/).click(); await button(page, /New Cairo|التجمع/).last().click(); await button(page, /Maadi|المعادي/).last().click();
    await blurred(page); await shot(page, `profile-edit-changed-${at}`);
    await button(page, SAVE).click(); await expect(page.getByRole('alert')).toBeVisible(); await blurred(page); await shot(page, `profile-edit-refused-${at}`);
    await page.route((u) => u.pathname === '/api/students', () => {}); await button(page, SAVE).click(); await expect(page.getByRole('dialog').getByRole('button', { disabled: true })).toHaveCount(1); await blurred(page); await shot(page, `profile-edit-saving-${at}`);
    compare(`profile-requests-${language}`, sent);
  });
  test(`edit profile, saved ${at}`, async ({ page }) => {
    await profile(page, 'tall', language, { answers: { '/api/students': { body: { success: true, student: { ...LAILA, name: 'Laila Adel' } } } } }); await button(page, EDIT).click(); await nameBox(page).fill('Laila Adel'); await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toHaveCount(0); await expect(page.getByText(/Profile updated successfully|تم تحديث بيانات/)).toBeVisible();
    await button(page, EDIT).click(); await nameBox(page).fill('Somebody'); await button(page, /^(Cancel|إلغاء)$/).click(); await button(page, EDIT).click(); await expect(nameBox(page)).toHaveValue('Laila Hassan');
  });
  test(`edit profile, focus ${at}`, async ({ page }) => { await profile(page, 'phone', language); await button(page, EDIT).click(); await nameBox(page).focus(); await shot(page, `profile-edit-focus-name-${language}`); await phoneBox(page).focus(); await shot(page, `profile-edit-focus-phone-${language}`); });
  test(`edit profile, empty name ${at}`, async ({ page }) => { const sent = record(page); await profile(page, 'phone', language); await button(page, EDIT).click(); await nameBox(page).fill(''); await button(page, SAVE).click(); await expect(page.getByRole('dialog').getByRole('alert')).toHaveCount(0); expect(await nameBox(page).evaluate((e: HTMLInputElement) => e.validity.valueMissing)).toBe(true); expect(sent).toEqual([]); });
  for (const size of ['phone', 'desktop'] as const) {
    test(`help ${size}-${language}`, async ({ page }) => {
      await profile(page, size, language, { settings: { SUPPORT_PHONE: '19123' } }); await button(page, HELP).click(); await expect(page.getByRole('dialog')).toBeVisible(); await shot(page, `profile-help-${size}-${language}`);
      expect(await page.getByRole('dialog').getByRole('link').getAttribute('href')).toBe('tel:19123');
      await button(page, /cancellation|سياسة إلغاء/).click(); await blurred(page); await shot(page, `profile-help-second-${size}-${language}`); await button(page, /cancellation|سياسة إلغاء/).click(); await blurred(page); await shot(page, `profile-help-closed-${size}-${language}`);
    });
    test(`guide ${size}-${language}`, async ({ page }) => {
      await profile(page, size, language); await button(page, GUIDE).click(); await expect(page.getByRole('dialog')).toBeVisible(); await shot(page, `profile-guide-${size}-${language}`);
      await page.evaluate("window.addEventListener('drevo-replay-guide', () => { document.title = 'replay'; })"); await button(page, /Replay Interactive|تشغيل الجولة/).click(); await expect(page.getByTestId('student-profile-view')).toHaveCount(0); await page.clock.runFor(100); await expect(page).toHaveTitle('replay');
    });
  }
  test(`help without a support number ${at}`, async ({ page }) => { await profile(page, 'phone', language); await button(page, HELP).click(); await shot(page, `profile-help-no-phone-${language}`); });
  test(`profile, sign out ${at}`, async ({ page }) => { const sent = record(page); await profile(page, 'tall', language); await page.getByTestId('profile-sign-out-btn').click(); await expect(page.getByTestId('welcome-get-started-btn')).toBeVisible(); expect(sent).toEqual(['POST /api/auth/logout {}']); });

  // New, not in the original: signing out had nothing to show that it was working.
  test(`profile, slow sign out shows the loader ${at}`, async ({ page }) => {
    await profile(page, 'tall', language); let finish = () => {}; await page.route((u) => u.pathname === '/api/auth/logout', (r) => { finish = () => void r.fulfill({ json: { success: true } }); });
    const loader = page.getByTestId('global-loader'); await page.getByTestId('profile-sign-out-btn').click(); await expect(loader).toBeAttached(); await expect(page.getByRole('status')).toHaveCount(0);
    await page.clock.runFor(350); await expect(page.getByRole('status')).toHaveCount(1); finish(); await expect(loader).toHaveCount(0); await expect(page.getByTestId('welcome-get-started-btn')).toBeVisible();
  });

  // ---- The account sheet
  test(`sheet, coach ${at}`, async ({ page }) => { await sheet(page, 'tall', language, { coach: true }); await shot(page, `account-coach-${at}`); });
  test(`sheet, all optional parts ${at}`, async ({ page }) => {
    const all = { TERMS_URL: 'https://drevo.test/terms', PRIVACY_URL: 'https://drevo.test/privacy', PREVIEW_FEATURES: 'true' };
    await sheet(page, 'tall', language, { settings: all }); await shot(page, `account-links-${at}`); expect(await page.getByRole('link').evaluateAll((l) => l.map((a) => `${(a as HTMLAnchorElement).href} ${(a as HTMLAnchorElement).target} ${(a as HTMLAnchorElement).rel}`))).toEqual(['https://drevo.test/terms _blank noopener noreferrer', 'https://drevo.test/privacy _blank noopener noreferrer']);
    await page.evaluate("window.addEventListener('drevo-open-demo', () => { document.title += ' demo'; })"); await page.getByTestId('open-center-pitch-demo-btn').click(); await expect(page).toHaveTitle('closed demo');
  });
  test(`sheet, visitor with links ${at}`, async ({ page }) => { await sheet(page, 'tall', language, { guest: true, settings: { TERMS_URL: 'https://drevo.test/terms' } }); await shot(page, `account-visitor-links-${at}`); await page.getByTestId('role-btn-instructor').click(); await expect(page).toHaveTitle('closed'); });
  test(`sheet, notifications ${at}`, async ({ page }) => {
    const sent = record(page); await sheet(page, 'tall', language, { push: ['default', 'granted'], answers: { '/api/push/test': good } });
    await button(page, /^(Enable Push Alerts|تفعيل الإشعارات)$/).click(); await expect(page.getByText(/only while the app is open|أثناء فتح التطبيق فقط/)).toBeVisible(); await blurred(page); await shot(page, `account-push-on-${at}`);
    await button(page, /^(Test Lesson Push|تجربة إشعار التأكيد)$/).click(); await expect(page.getByText(/Test notification sent|تم إرسال الإشعار التجريبي/)).toBeVisible(); await blurred(page); await shot(page, `account-push-tested-${at}`);
    await page.route((u) => u.pathname === '/api/push/test', () => {}); await button(page, /^(Test Lesson Push|تجربة إشعار التأكيد)$/).click(); await blurred(page); await shot(page, `account-push-busy-${at}`); expect(sent).toEqual(['POST /api/push/test {}', 'POST /api/push/test {}']);
  });
  test(`sheet, notifications refused ${at}`, async ({ page }) => {
    await sheet(page, 'tall', language, { push: ['default', 'denied'], answers: { '/api/push/test': { status: 400, body: { success: false } } } });
    await button(page, /^(Enable Push Alerts|تفعيل الإشعارات)$/).click(); await expect(page.getByText(/permission was denied|تم رفض إذن/)).toBeVisible(); await blurred(page); await shot(page, `account-push-denied-${at}`);
    await button(page, /^(Test Lesson Push|تجربة إشعار التأكيد)$/).click(); await expect(page.getByText(/Failed to send test push|تعذر إرسال الإشعار التجريبي/)).toBeVisible();
  });
  test(`sheet, no notifications here ${at}`, async ({ page }) => { await sheet(page, 'tall', language, { push: ['missing'] }); await shot(page, `account-push-missing-${at}`); });
  test(`sheet, report ${at}`, async ({ page }) => {
    const sent = record(page); await sheet(page, 'tall', language, { answers: { '/api/reports': { status: 500, body: { success: false } } } });
    await button(page, REPORT).click(); await blurred(page); await shot(page, `account-report-${at}`); await page.getByRole('textbox').focus(); await shot(page, `account-report-focus-${at}`);
    await page.getByRole('textbox').fill(' lost '); await button(page, SEND).click(); await expect(page.getByRole('alert')).toBeVisible(); await blurred(page); await shot(page, `account-report-short-${at}`);
    await page.getByRole('textbox').fill('  The map did not open.  '); await button(page, SEND).click(); await expect(page.getByText(/Not sent\. Try again|لم يتم الإرسال/)).toBeVisible();
    await page.route((u) => u.pathname === '/api/reports', (r) => r.fulfill({ json: { success: true } })); await button(page, SEND).click(); await expect(page.getByRole('textbox')).toHaveCount(0); await expect(page.getByTestId('message')).toHaveText(/We received your report|وصلنا بلاغك/);
    await button(page, REPORT).click(); await expect(page.getByRole('textbox')).toHaveValue(''); await page.getByRole('textbox').fill('Again, please'); await page.route((u) => u.pathname === '/api/reports', () => {}); await button(page, SEND).click(); await blurred(page); await shot(page, `account-report-sending-${at}`);
    compare(`account-requests-${language}`, sent);
  });
  test(`sheet, delete ${at}`, async ({ page }) => {
    const sent = record(page); await sheet(page, 'tall', language, { answers: { '/api/account': failed } });
    await page.getByTestId('delete-account-btn').click(); await blurred(page); await shot(page, `account-delete-${at}`); await button(page, DELETE).click(); await expect(page.getByRole('alert')).toBeVisible(); await blurred(page); await shot(page, `account-delete-failed-${at}`);
    await button(page, /^(Keep my account|الاحتفاظ بالحساب)$/).click(); await expect(page.getByRole('alert')).toHaveCount(0); await page.getByTestId('delete-account-btn').click(); await expect(page.getByRole('alert')).toHaveCount(0);
    await page.route((u) => u.pathname === '/api/account', () => {}); await button(page, DELETE).click(); await blurred(page); await shot(page, `account-delete-busy-${at}`); expect(sent).toEqual(['DELETE /api/account {"confirm":true}', 'DELETE /api/account {"confirm":true}']);
  });
  test(`sheet, deleted and signed out ${at}`, async ({ page }) => {
    await sheet(page, 'tall', language, { answers: { '/api/account': good } }); await page.getByTestId('delete-account-btn').click(); await button(page, DELETE).click(); await expect(page.getByTestId('message')).toHaveText(/Your account was deleted|تم حذف حسابك/); await expect(page.getByTestId('open-sign-in-btn')).toBeVisible(); expect(await page.evaluate("localStorage.getItem('drevo_session')")).toBeNull();
  });
  test(`sheet, sign out ${at}`, async ({ page }) => { const sent = record(page); await sheet(page, 'tall', language); await page.getByTestId('sign-out-btn').click(); await expect(page).toHaveTitle('closed'); await expect(page.getByTestId('open-sign-in-btn')).toBeVisible(); expect(sent).toEqual(['POST /api/auth/logout {}']); });
}
