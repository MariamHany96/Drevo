import { expect, test, type Page } from '@playwright/test';
import { open, shot, type Language, type Size } from './setup';

const note = (id: string, recipientRole: string, isRead: boolean, titleEn: string, titleAr: string, createdAt: string) => ({ id, recipientRole, recipientId: 'x', eventType: 'booking_confirmed', titleEn, titleAr, isRead, createdAt, messageEn: 'Karim Mansour confirmed your lesson for tomorrow at 10:00. Meet at the usual place, five minutes early.', messageAr: 'أكد كريم منصور حصتك غداً الساعة ١٠:٠٠. قابله في المكان المعتاد قبل الموعد بخمس دقائق.' });
const LIST = [
  note('n1', 'student', false, 'Lesson confirmed', 'تم تأكيد الحصة', '2026-12-26T06:40:00Z'), note('n2', 'student', false, 'Your payment for the ten-hour package has arrived and was checked', 'وصل دفع باقة العشر ساعات وتمت مراجعته بنجاح من فريق دريفو', '2026-12-25T10:00:00Z'), note('n3', 'student', true, 'Lesson finished', 'انتهت الحصة', '2026-11-02T15:30:00Z'),
  note('d1', 'independent_driver', false, 'New request', 'طلب جديد', '2026-12-26T06:00:00Z'), note('d2', 'center_driver', true, 'Schedule changed', 'تغير الجدول', '2026-12-24T06:00:00Z'), note('a1', 'admin', false, 'For staff', 'للإدارة', '2026-12-26T06:00:00Z'),
];
const accounts = { student: { accountType: 'student', student: { id: 's1', name: 'Laila Hassan', phone: '+201012345678', onboarded: true } }, instructor: { accountType: 'instructor', instructor: { id: 'c1', name: 'Karim Mansour', phone: '+201112223334', verified: true, status: 'active' } } };
interface Setup { role?: keyof typeof accounts; list?: typeof LIST; push?: string; next?: string }
async function visit(page: Page, size: Size, language: Language, { role = 'student', list = LIST, push = 'default', next = push }: Setup = {}) {
  const sent: string[] = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/api/') && !u.pathname.endsWith('/stream-ticket') && r.method() !== 'GET') sent.push(`${r.method()} ${u.pathname}${u.search} ${r.postData() ?? ''}`.trim()); });
  await page.addInitScript(`window.Notification = class { static permission = '${push}'; static async requestPermission() { this.permission = '${next}'; return '${next}'; } }`);
  await open(page, { size, language, storage: { drevo_session: 't' }, path: `/visual/notifications.html?role=${role}`, answers: { '/api/auth/me': { body: { success: true, ...accounts[role] } }, '/api/package-pass': { body: null }, '/api/notifications': { body: list } } });
  if (list.length) await expect(page.getByTestId('notifications-clear-all-btn')).toBeVisible();
  await page.evaluate('document.fonts.ready.then(() => 1)');
  return sent;
}
const blurred = (page: Page) => page.evaluate('document.activeElement.blur()');
const markAll = (page: Page) => page.getByTestId('notifications-mark-all-read-btn'), clear = (page: Page) => page.getByTestId('notifications-clear-all-btn'), push = (page: Page) => page.getByTestId('notifications-push-switch'), empty = (page: Page) => page.getByRole('heading', { level: 2 }), row = (page: Page, name: RegExp) => page.getByRole('button', { name });

for (const language of ['en', 'ar'] as const) {
  for (const size of ['small', 'phone', 'tall', 'tablet', 'desktop'] as const) {
    test(`notifications ${size}-${language}`, async ({ page }) => { await visit(page, size, language); await shot(page, `notifications-${size}-${language}`); });
    test(`no notifications ${size}-${language}`, async ({ page }) => { await visit(page, size, language, { list: [] }); await expect(empty(page)).toBeVisible(); await shot(page, `notifications-empty-${size}-${language}`); });
  }
  test(`notifications of a coach ${language}`, async ({ page }) => {
    const sent = await visit(page, 'phone', language, { role: 'instructor' }); await shot(page, `notifications-coach-${language}`);
    await markAll(page).click(); await expect.poll(() => sent.length).toBe(2); expect(sent.join('\n')).toMatchSnapshot(`notifications-coach-requests-${language}.txt`);
  });
  test(`notifications, push ${language}`, async ({ page }) => {
    await visit(page, 'phone', language, { push: 'default', next: 'granted' }); await expect(push(page)).toHaveAttribute('aria-checked', 'false'); await push(page).click(); await expect(push(page)).toHaveAttribute('aria-checked', 'true'); await expect(page.getByTestId('message')).toHaveText(/Push notifications enabled|تم تفعيل إشعارات/);
    await blurred(page); await shot(page, `notifications-push-on-${language}`); await push(page).click(); await expect(page.getByTestId('message')).toHaveText(/managed in browser|مفعلة من إعدادات/);
  });
  test(`notifications, push refused ${language}`, async ({ page }) => { await visit(page, 'phone', language, { push: 'default', next: 'denied' }); await push(page).click(); await expect(page.getByTestId('message')).toHaveText(/Notifications are blocked|الإشعارات محظورة/); await expect(push(page)).toHaveAttribute('aria-checked', 'false'); });
  test(`notifications, reading ${language}`, async ({ page }) => {
    const sent = await visit(page, 'phone', language);
    await row(page, /Lesson finished|انتهت الحصة/).click(); await expect(page).toHaveTitle('opened'); expect(sent).toEqual([]);
    await row(page, /Lesson confirmed|تم تأكيد/).click(); await blurred(page); await shot(page, `notifications-one-read-${language}`); await markAll(page).click(); await expect(markAll(page)).toHaveCount(0); await blurred(page); await shot(page, `notifications-all-read-${language}`);
    expect(sent.join('\n')).toMatchSnapshot(`notifications-requests-${language}.txt`);
  });
  test(`notifications, clearing and closing ${language}`, async ({ page }) => {
    const sent = await visit(page, 'desktop', language); await clear(page).click(); await expect(empty(page)).toBeVisible(); await expect.poll(() => sent.length).toBe(1); expect(sent.join('\n')).toMatchSnapshot(`notifications-clear-requests-${language}.txt`);
    await page.getByTestId('notifications-back-btn').click(); await expect(page).toHaveTitle('closed'); await page.getByTestId('reopen').click(); await expect(empty(page)).toBeVisible(); await page.getByRole('button', { name: /^(Close|إغلاق)$/ }).click(); await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.reload(); await expect(empty(page)).toBeVisible(); // still cleared, although the server sends them again
  });
  test(`notifications, hover ${language}`, async ({ page }) => {
    await visit(page, 'desktop', language);
    for (const [name, target] of Object.entries({ back: page.getByTestId('notifications-back-btn'), close: page.getByRole('button', { name: /^(Close|إغلاق)$/ }), all: markAll(page), clear: clear(page) })) { await target.hover(); await expect(target).toHaveScreenshot(`notifications-hover-${name}-${language}.png`); }
  });
}
