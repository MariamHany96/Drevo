import { expect, type Page } from '@playwright/test';

export const SIZES = { small: { width: 320, height: 640 }, phone: { width: 390, height: 844 }, tall: { width: 390, height: 1900 }, tablet: { width: 820, height: 1180 }, desktop: { width: 1280, height: 800 } } as const;
export type Size = keyof typeof SIZES;
export type Language = 'en' | 'ar';
type Answer = { status?: number; body: unknown };

/** Opens the app with made-up answers. Anything not listed answers as an empty server would. */
export async function open(page: Page, o: { size: Size; language: Language; answers?: Record<string, Answer>; path?: string; storage?: Record<string, string> }) {
  await page.setViewportSize(SIZES[o.size]);
  await page.clock.install({ time: new Date('2026-12-26T09:00:00+02:00') });
  await page.clock.pauseAt(new Date('2026-12-26T09:00:01+02:00')); // time moves only when a test says so
  await page.addInitScript(`for (const [k, v] of Object.entries(${JSON.stringify({ drivemate_lang: o.language, ...o.storage })})) localStorage.setItem(k, v);`);
  await page.route((url) => url.pathname.startsWith('/api/'), (route) => {
    const path = new URL(route.request().url()).pathname, hit = o.answers?.[path];
    if (hit) return route.fulfill({ status: hit.status ?? 200, json: hit.body });
    const lists = ['/api/instructors', '/api/packages', '/api/centers'];
    return route.fulfill({ json: lists.includes(path) ? [] : { success: true } });
  });
  await page.goto(o.path ?? '/');
}
export async function shot(page: Page, name: string) {
  await page.mouse.move(0, 0); // away from anything with a hover effect
  await page.evaluate('document.fonts.ready.then(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))))');
  // Chrome shrinks pictures in one of two ways, depending on when they were decoded. This picks one way, for the tests only.
  await page.addStyleTag({ content: 'img { image-rendering: pixelated !important }' });
  await expect(page).toHaveScreenshot(`${name}.png`);
}
