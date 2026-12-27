import { expect, test, type Page, type Route } from '@playwright/test';
import { open, shot, type Language, type Size } from './setup';

const message = (id: string, senderRole: string, senderName: string, messageText: string, more: object = {}) => ({ id, bookingId: 'b1', senderRole, senderName, messageText, messageType: 'text', status: 'delivered', createdAt: `2026-12-26T06:4${id.length}:00Z`, ...more });
const LIST = [
  message('a', 'student', 'Laila Hassan', 'Good morning! Where do we meet?'), message('aa', 'instructor', 'Karim Mansour', 'صباح الخير، نتقابل عند البوابة'),
  message('aaa', 'student', 'Laila Hassan', 'Meeting point selected: City Stars - Gate 4', { messageType: 'landmark_pickup', meetingPointName: 'City Stars - Gate 4', lat: 30.0732, lng: 31.3458 }),
  message('aaaa', 'center_driver', 'Karim Mansour', 'Meeting point selected: Dusit Thani Hotel - Gate 2', { messageType: 'landmark_pickup', meetingPointName: 'Dusit Thani Hotel - Gate 2' }),
];
const PINS = [
  message('b', 'student', 'Laila Hassan', 'Shared live GPS coordinates (30.0195, 31.4285)', { messageType: 'gps_pin', meetingPointName: 'Road 90 North', lat: 30.0195, lng: 31.4285 }),
  message('bb', 'center_manager', 'Huda Samir', 'Shared live GPS coordinates (30.0732, 31.3458)', { messageType: 'gps_pin', meetingPointName: 'Road 90 North', lat: 30.0732, lng: 31.3458 }),
  message('bbb', 'student', 'Laila Hassan', 'A pin that lost its place', { messageType: 'gps_pin' }), message('bbbb', 'system', 'Drevo', `A long one without spaces ${'abcdefghij'.repeat(9)}`, { createdAt: '' }), message('bbbb', 'system', 'Drevo', 'The same id again'),
];
interface Setup { who?: string; list?: object[] | null; long?: boolean; gps?: 'found' | 'refused' | 'waiting'; reply?: object; status?: number }
async function visit(page: Page, size: Size, language: Language, { who = 'student', list = LIST, long, gps = 'found', reply = message('new', 'student', 'Laila Hassan', 'What the server saved'), status = 200 }: Setup = {}) {
  const sent: string[] = [], seen = { reads: 0 };
  await page.addInitScript(`Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition: (yes, no) => { const how = '${gps}'; if (how === 'found') yes({ coords: { latitude: 30.12345678, longitude: 31.98765432, accuracy: 12 } }); else if (how === 'refused') no(new Error('denied')); } } });`);
  const isCoach = /oach/.test(who);
  await open(page, { size, language, ...(isCoach && { storage: { drevo_session: 't' }, answers: { '/api/auth/me': { body: { success: true, accountType: 'instructor', instructor: { id: 'c1', name: 'Karim Mansour', phone: '+201112223334', verified: true, status: 'active', vehicleModel: 'Hyundai Elantra' } } }, '/api/notifications': { body: [] } } }), path: `/visual/chat.html?who=${who}${long ? '&long=1' : ''}` });
  const note = (r: Route) => sent.push(`${r.request().method()} ${new URL(r.request().url()).pathname} ${r.request().postData()}`);
  await page.route('**/api/sessions/*/live-location', (r) => { note(r); return r.fulfill({ json: { success: true } }); });
  await page.route('**/api/messages/**', (r) => {
    if (r.request().method() !== 'GET') { note(r); return r.fulfill({ status, json: reply }); }
    seen.reads++;
    return list ? r.fulfill({ json: list }) : undefined;
  });
  // The typefaces come first: the window scrolls to its end once, and a late one would change where that is.
  await page.evaluate(`Promise.all([400, 500, 600, 700, 800].flatMap((w) => ${language === 'ar' ? "['Cairo']" : "['Inter', '\\'JetBrains Mono\\'']"}.map((f) => document.fonts.load(w + ' 12px ' + f, 'Aa1 →أب١'))))`);
  await page.getByTestId('open').click();
  if (list) await expect(list.length ? page.getByText(/^08:4/).first() : page.getByText(/Coordinate your|ابدأ التنسيق/)).toBeVisible();
  else await expect(page.getByText(/Loading coordination|جاري تحميل/)).toBeVisible();
  await settled(page);
  return { sent, seen };
}
/** Until the messages have stopped sliding. */
const settled = async (page: Page) => {
  await page.evaluate('document.fonts.ready.then(() => 1)');
  for (let was = NaN, same = 0; same < 4;) { const now = Number(await page.evaluate(`[...document.querySelectorAll('.overflow-y-auto')].at(-1)?.scrollTop ?? 0`)); same = now === was ? same + 1 : 0; was = now; await new Promise((r) => setTimeout(r, 40)); }
};
const blurred = (page: Page) => page.evaluate('document.activeElement.blur()');
const input = (page: Page) => page.getByTestId('chat-message-input'), send = (page: Page) => page.getByTestId('chat-send-btn'), badge = (page: Page) => page.getByTestId('chat-notification-sent-badge');
const gpsButton = (page: Page) => page.getByRole('button', { name: /Share Live GPS|إرسال اللوكيشن|Locating|جاري تحديد/ }), refresh = (page: Page) => page.getByRole('button', { name: /^(Refresh|تحديث الرسائل)$/ });
const place = (page: Page) => page.getByRole('button', { name: /^(City Stars|سيتي ستارز)/ }), quick = (page: Page, name: RegExp) => page.getByRole('button', { name });

for (const language of ['en', 'ar'] as const) {
  for (const size of ['small', 'phone', 'tall', 'tablet', 'desktop'] as const) {
    test(`chat ${size}-${language}`, async ({ page }) => { await visit(page, size, language, { long: size === 'small' }); await shot(page, `chat-${size}-${language}`); });
    test(`chat, empty ${size}-${language}`, async ({ page }) => { await visit(page, size, language, { list: [] }); await shot(page, `chat-empty-${size}-${language}`); });
  }
  for (const who of ['toCenter', 'coach', 'centerCoach', 'center']) test(`chat of ${who} ${language}`, async ({ page }) => { await visit(page, 'tall', language, { who, list: PINS }); await shot(page, `chat-${who}-${language}`); });
  for (const who of ['toCenter', 'coach']) test(`chat, scrolled up ${who} ${language}`, async ({ page }) => { await visit(page, 'tablet', language, { who, list: PINS }); await page.evaluate(`[...document.querySelectorAll('.overflow-y-auto')].at(-1).scrollTop = 0`); await settled(page); await shot(page, `chat-top-${who}-${language}`); });
  test(`chat, loading ${language}`, async ({ page }) => { await visit(page, 'phone', language, { list: null }); await shot(page, `chat-loading-${language}`); });
  test(`chat, writing ${language}`, async ({ page }) => {
    const { sent } = await visit(page, 'phone', language);
    await expect(send(page)).toBeDisabled(); await input(page).fill('   '); await expect(send(page)).toBeDisabled(); await input(page).press('Enter'); expect(sent).toEqual([]);
    await input(page).fill('  12 34  '); await shot(page, `chat-writing-${language}`); await input(page).press('Enter'); await expect(badge(page)).toBeVisible(); await expect(input(page)).toHaveValue('');
    await expect(page.getByText('What the server saved')).toBeVisible(); await settled(page); await blurred(page); await shot(page, `chat-sent-${language}`);
    await page.clock.runFor(3100); await expect(badge(page)).toHaveCount(0); await expect(page.getByText('What the server saved')).toHaveCount(0); // the next refresh is the truth
    await input(page).fill('again'); await send(page).click(); await expect.poll(() => sent.length).toBe(2); expect(sent.join('\n')).toMatchSnapshot(`chat-requests-${language}.txt`);
  });
  test(`chat, places and quick answers ${language}`, async ({ page }) => {
    const { sent } = await visit(page, 'desktop', language, { who: 'centerCoach', reply: { ...message('new', 'center_driver', 'Karim Mansour', 'What the server saved'), messageType: 'location', meetingPointName: 'City Stars - Gate 4' } });
    await expect(quick(page, /^(Which car|ما نوع)/)).toHaveCount(0); await input(page).fill('56');
    const names = [/^(Arrived at|وصلت عند)/, /^(On my way|أنا في الطريق)/, /^(My car: Hyundai Elantra|سيارتي: Hyundai Elantra)$/, /^(I am waiting|أنا واقف)/];
    for (const [i, press] of [place(page), ...names.map((n) => quick(page, n))].entries()) { await press.click(); await expect.poll(() => sent.length).toBe(i + 1); await expect(badge(page)).toBeVisible(); }
    await expect(input(page)).toHaveValue('56'); expect(sent.join('\n')).toMatchSnapshot(`chat-quick-requests-${language}.txt`);
  });
  for (const who of ['student', 'coach']) test(`chat, own place ${who} ${language}`, async ({ page }) => {
    const { sent } = await visit(page, 'phone', language, { who }); await gpsButton(page).click(); await expect(badge(page)).toBeVisible(); expect(sent.join('\n')).toMatchSnapshot(`chat-gps-requests-${who}-${language}.txt`);
  });
  test(`chat, no own place ${language}`, async ({ page }) => {
    const { sent } = await visit(page, 'small', language, { gps: 'refused' }); await gpsButton(page).click(); await expect(page.getByText(/^(Please grant|يرجى السماح)/)).toBeVisible(); await settled(page); await blurred(page); await shot(page, `chat-gps-refused-${language}`); expect(sent).toEqual([]);
  });
  test(`chat, looking for own place ${language}`, async ({ page }) => { await visit(page, 'phone', language, { gps: 'waiting' }); await gpsButton(page).click(); await expect(gpsButton(page)).toBeDisabled(); await blurred(page); await shot(page, `chat-gps-waiting-${language}`); });
  test(`chat, news and closing ${language}`, async ({ page }) => {
    const { seen } = await visit(page, 'phone', language); expect(seen.reads).toBe(1);
    const news = (detail: object) => page.evaluate((d) => { window.dispatchEvent(new CustomEvent('drivemate:chat-notification', { detail: d })); }, detail);
    await news({ bookingId: 'other' }); await news({ bookingId: 'b1' }); await expect.poll(() => seen.reads).toBe(2); await news({}); await expect.poll(() => seen.reads).toBe(3); await refresh(page).click(); await expect.poll(() => seen.reads).toBe(4);
    await page.clock.runFor(6100); await expect.poll(() => seen.reads).toBe(6);
    await refresh(page).locator('xpath=following-sibling::button').click(); await expect(page).toHaveTitle('closed'); await expect(input(page)).toHaveCount(0); await news({ bookingId: 'b1' }); await page.clock.runFor(6100); expect(seen.reads).toBe(6);
  });
  test(`chat, map link ${language}`, async ({ page }) => { await visit(page, 'tall', language, { list: PINS }); const link = page.getByRole('link').first(); await expect(link).toHaveAttribute('href', 'https://www.openstreetmap.org/?mlat=30.0195&mlon=31.4285#map=17/30.0195/31.4285'); await expect(link).toHaveAttribute('rel', 'noopener noreferrer'); await expect(link).toHaveAttribute('target', '_blank'); });
  test(`chat, refused message ${language}`, async ({ page }) => {
    const refusal = { success: false, error: 'Too many requests. Please wait a minute.', errorAr: 'طلبات كثيرة. انتظر دقيقة.' };
    const { sent } = await visit(page, 'phone', language, { status: 429, reply: refusal }); const alert = page.getByRole('alert');
    await input(page).fill('1234'); await send(page).click(); await expect(alert).toContainText(language === 'ar' ? refusal.errorAr : refusal.error); await expect(input(page)).toHaveValue('1234'); await expect(badge(page)).toHaveCount(0); await expect(send(page)).toBeEnabled();
    await settled(page); await blurred(page); await shot(page, `chat-refused-${language}`);
    await page.route('**/api/messages/**', (r) => (r.request().method() === 'POST' ? r.abort() : r.fallback())); await quick(page, /^(Arrived at|وصلت عند)/).click(); await expect(alert).toContainText(/Please try again|حاول مرة أخرى/); await expect(input(page)).toHaveValue('1234');
    await page.route('**/api/messages/**', (r) => (r.request().method() === 'POST' ? r.fulfill({ json: { ...message('ok', 'student', 'Laila Hassan', 'Now it worked'), success: true } }) : r.fallback())); await send(page).click(); await expect(badge(page)).toBeVisible(); await expect(alert).toHaveCount(0); await expect(input(page)).toHaveValue(''); expect(sent.length).toBe(1);
  });
  test(`chat, reading older messages ${language}`, async ({ page }) => {
    const list: object[] = Array.from({ length: 14 }, (_, i) => message(`m${i}`, i % 2 ? 'instructor' : 'student', 'Laila Hassan', `Message ${i}`, { createdAt: '2026-12-26T06:41:00Z' }));
    const { seen } = await visit(page, 'phone', language, { list });
    const where = () => page.evaluate<{ top: number; left: number }>(`(() => { const s = [...document.querySelectorAll('.overflow-y-auto')].at(-1); return { top: s.scrollTop, left: Math.round(s.scrollHeight - s.clientHeight - s.scrollTop) }; })()`);
    const news = async () => { const before = seen.reads; await page.clock.runFor(3000); await expect.poll(() => seen.reads).toBe(before + 1); await page.waitForTimeout(150); await settled(page); return where(); };
    expect((await where()).left).toBeLessThan(2);
    // At the end it stays at the end, also when the last message grows.
    list[13] = { ...list[13], messageType: 'landmark_pickup', meetingPointName: 'City Stars - Gate 4' }; expect((await news()).left).toBeLessThan(2);
    // Further up nothing moves, until there is a new message.
    await page.evaluate(`[...document.querySelectorAll('.overflow-y-auto')].at(-1).scrollTop = 40`); await settled(page); expect((await news()).top).toBe(40); expect((await news()).top).toBe(40);
    list.push(message('m14', 'instructor', 'Karim Mansour', 'Something new')); expect((await news()).left).toBeLessThan(2);
    // Opened again, it starts at the end.
    await page.evaluate(`[...document.querySelectorAll('.overflow-y-auto')].at(-1).scrollTop = 40`); await settled(page); await refresh(page).locator('xpath=following-sibling::button').click(); await page.getByTestId('open').click(); await expect(page.getByText('Something new')).toBeVisible(); await settled(page); expect((await where()).left).toBeLessThan(2);
  });
  /** The visible part of a small button, which can be higher than it looks. */
  const chip = (page: Page, name: RegExp) => page.getByRole('dialog').or(page.locator('.max-w-lg')).last().getByText(name).last().locator('xpath=ancestor-or-self::*[contains(@class,"bg-white")][1]');
  test(`chat, hover ${language}`, async ({ page }) => {
    await visit(page, 'desktop', language, { list: PINS.slice(0, 2) }); await input(page).fill('1234'); await blurred(page);
    for (const [name, target] of Object.entries({ refresh: refresh(page), close: refresh(page).locator('xpath=following-sibling::button'), gps: gpsButton(page), place: chip(page, /^(City Stars|سيتي ستارز)/), quick: chip(page, /^(Arrived at|وصلت عند)/), send: send(page), mine: page.getByRole('link').first(), theirs: page.getByRole('link').last() })) { await target.hover(); await expect(target).toHaveScreenshot(`chat-hover-${name}-${language}.png`); }
  });
}
