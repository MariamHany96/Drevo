import fs from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isLoading, showsLoader, subscribeLoading, withLoading } from '../src/core/client/loadingStore.ts';
import { colors, radius } from '../src/core/utils/designTokens.ts';
import { isOpenableUrl, isPaymobUrl } from '../src/core/utils/safeUrl.ts';
import { scaleHorizontal, scaleModerate, scaleVertical } from '../src/core/utils/scaleSize.ts';
import { formatText, pluralForm, setTextLanguage, translate } from '../src/core/utils/translate.ts';

describe('global loading', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it('stays on until every request has finished', async () => {
    const seen: boolean[] = [];
    const stop = subscribeLoading(() => seen.push(isLoading()));
    let endA = () => {}, endB = () => {};
    const a = withLoading(() => new Promise<void>((r) => { endA = r; })), b = withLoading(() => new Promise<void>((r) => { endB = r; }));
    endA(); await a;
    expect(isLoading()).toBe(true);
    endB(); await b;
    expect(isLoading()).toBe(false);
    expect(seen).toEqual([true, true, true, false]);
    stop();
  });
  it('shows for changes, not for reading, unless the request says otherwise', () => {
    expect([showsLoader(), showsLoader({ method: 'GET' }), showsLoader({ method: 'post' }), showsLoader({ method: 'POST', loader: false }), showsLoader({ loader: true })]).toEqual([false, false, true, false, true]);
  });
  it('the web request function counts back down after success, an error, a timeout and a cancel, and sends the same request', async () => {
    const file = '../src/core/api/apiBase.ts';
    const { apiFetch } = await import(/* @vite-ignore */ file);
    const during: boolean[] = [];
    const answer = (next: () => unknown) => vi.fn(async (..._args: any[]) => { during.push(isLoading()); return next(); });
    const ok = answer(() => new Response('{}'));
    vi.stubGlobal('fetch', ok);
    await apiFetch('/api/x', { method: 'POST', body: 'b', loader: true });
    expect(ok.mock.calls[0][0]).toBe('/api/x');
    expect(ok.mock.calls[0][1]).toMatchObject({ method: 'POST', body: 'b' });
    expect(ok.mock.calls[0][1]).not.toHaveProperty('loader');
    for (const name of ['TypeError', 'TimeoutError', 'AbortError']) {
      vi.stubGlobal('fetch', answer(() => { throw Object.assign(new Error('failed'), { name }); }));
      await expect(apiFetch('/api/x', { method: 'POST' })).rejects.toMatchObject({ name });
      expect(isLoading()).toBe(false);
    }
    expect(during).toEqual([true, true, true, true]);
    vi.stubGlobal('fetch', ok);
    await apiFetch('/api/x');
    expect(during.at(-1)).toBe(false);
  });
});

describe('texts', () => {
  it('finds a text in the current language', () => {
    expect(translate('common.close')).toBe('Close');
    setTextLanguage('ar');
    expect(translate('common.close')).toBe('إغلاق');
    setTextLanguage('en');
  });
  it('fills in values and leaves an unknown place visible', () => {
    expect(formatText('Hello {name}, {missing}', { name: 'Mona' }, 'en')).toBe('Hello Mona, {missing}');
  });
  it('picks the same Arabic and English forms as the Unicode rules', () => {
    for (const language of ['ar', 'en'] as const) {
      const rules = new Intl.PluralRules(language);
      for (let n = 0; n <= 320; n++) expect(pluralForm(n, language), `${language} ${n}`).toBe(rules.select(n));
    }
    expect(formatText({ one: '{count} lesson', other: '{count} lessons' }, { count: 3 }, 'en')).toBe('3 lessons');
  });
});

describe('design values', () => {
  it('are the same in Tailwind and in the shared file', () => {
    const css = fs.readFileSync('src/index.css', 'utf8'), kebab = (n: string) => n.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    for (const [name, value] of Object.entries(colors)) expect(css).toContain(`--color-${kebab(name)}: ${value};`);
    for (const [name, value] of Object.entries(radius).filter(([n]) => n !== 'full')) expect(css).toContain(`--radius-${kebab(name)}: ${value}px;`);
  });
  it('do not change with the screen until scaling is switched on, and then stay inside the limits', () => {
    for (const width of [320, 390, 430, 1024, 1920]) expect([scaleHorizontal(16, width), scaleVertical(16, width), scaleModerate(16, width)]).toEqual([16, 16, 16]);
    expect(scaleHorizontal(100, 1920, 1)).toBe(120);
    expect(scaleHorizontal(100, 100, 1)).toBe(85);
  });
});

describe('addresses', () => {
  it('only web pages and phone calls open, and only Paymob may show the card form', () => {
    for (const good of ['https://wa.me/201', 'HTTP://example.com', 'tel:122', 'tel:+201012345678']) expect(isOpenableUrl(good), good).toBe(true);
    for (const bad of ['javascript:alert(1)', 'intent://x#Intent;end', 'file:///etc', 'drevo://x', 'tel:1;x=<a>', '', null]) expect(isOpenableUrl(bad), String(bad)).toBe(false);
    expect(isPaymobUrl('https://accept.paymob.com/api/acceptance/iframes/1?payment_token=t')).toBe(true);
    for (const bad of ['https://accept.paymob.com.evil.test/x', 'https://evil.test/https://accept.paymob.com/', 'http://accept.paymob.com/x']) expect(isPaymobUrl(bad), bad).toBe(false);
  });
});
