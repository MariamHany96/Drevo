import { expect, test, type Page } from '@playwright/test';

const visit = async (page: Page, language: string) => {
  const problems: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push(e.message));
  await page.goto(`/visual/gallery.html?l=${language}`);
  await expect(page.getByTestId('log')).toBeAttached();
  return problems;
};
for (const language of ['en', 'ar']) {
  test(`every shared component draws, has a name and works, ${language}`, async ({ page }) => {
    const ar = language === 'ar', w = (en: string, arabic: string) => (ar ? arabic : en), log = page.getByTestId('log');
    const problems = await visit(page, language);
    const unnamed = await page.locator('button, input, select, a, [role=switch], [role=tab]').evaluateAll((all: any[]) => all.filter((e) => !(e.getAttribute('aria-label') || e.innerText?.trim() || e.labels?.length)).map((e) => e.outerHTML.slice(0, 120)));
    expect(unnamed).toEqual([]);
    expect(await page.evaluate('document.documentElement.scrollWidth <= innerWidth')).toBe(true);

    await page.getByRole('button', { name: 'danger', exact: true }).click(); await expect(log).toHaveText('danger');
    await expect(page.getByTestId('busy')).toBeDisabled();
    await page.getByRole('tab', { name: w('Second', 'الثاني') }).click(); await expect(page.getByRole('tab', { name: w('Second', 'الثاني') })).toHaveAttribute('aria-selected', 'true');
    const name = page.getByLabel(w('Name', 'الاسم'), { exact: true }).first(); await name.fill('x'); await expect(name).toHaveAttribute('aria-invalid', 'true'); await expect(name).toHaveAccessibleDescription(w('Too short', 'قصير جداً'));
    await page.getByRole('button', { name: w('Clear', 'مسح') }).click(); await expect(name).toHaveValue('');
    const password = page.getByLabel(w('Password', 'كلمة المرور'), { exact: true }); await password.fill('secret'); await expect(password).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: w('Toggle password visibility', 'إظهار أو إخفاء كلمة المرور') }).click(); await expect(password).toHaveAttribute('type', 'text');
    await page.getByLabel(w('Phone', 'الهاتف'), { exact: true }).fill('٠١٠ 12'); await expect(page.getByLabel(w('Phone', 'الهاتف'), { exact: true })).toHaveValue('01012');
    await page.getByLabel(w('Area', 'المنطقة')).selectOption('b'); await expect(page.getByLabel(w('Area', 'المنطقة'))).toHaveValue('b');
    await page.getByLabel(w('Agree', 'أوافق')).check(); await page.getByRole('switch').click(); await expect(page.getByRole('switch')).toBeChecked();
    await page.getByRole('button', { name: w('Open card', 'افتح البطاقة') }).click(); await expect(log).toHaveText('card');
    await page.getByRole('button', { name: w('Open window', 'افتح النافذة') }).click(); await expect(page.getByRole('dialog')).toBeVisible(); await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.getByRole('button', { name: w('Open question', 'افتح السؤال') }).click(); await page.getByRole('button', { name: w('Delete', 'حذف') }).click(); await expect(log).toHaveText('deleted');
    const turned = await page.getByRole('img', { name: w('Forward', 'التالي') }).evaluate((e: any) => e.ownerDocument.defaultView.getComputedStyle(e).transform);
    expect(turned).toBe(ar ? 'matrix(-1, 0, 0, 1, 0, 0)' : 'none');
    expect(problems).toEqual([]);
  });
}
test('small buttons can be pressed in an area of at least 44 by 44', async ({ page }) => {
  await visit(page, 'en');
  const bell = page.getByRole('button', { name: 'Notifications' }), box = (await bell.boundingBox())!;
  expect([box.width, box.height]).toEqual([36, 36]);
  await page.mouse.click(box.x - 3, box.y + 18); await expect(page.getByTestId('log')).toHaveText('bell');
});
test('the global loader waits 300 ms, stays until every request has ended, and stops second presses', async ({ page }) => {
  await page.clock.install(); await visit(page, 'en');
  const loader = page.getByTestId('global-loader'), spinner = loader.getByRole('status');
  await page.evaluate('startRequest()'); await expect(loader).toBeAttached(); await expect(spinner).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'danger', exact: true }).click({ timeout: 400 })).rejects.toThrow();
  await page.evaluate('startRequest()'); await page.clock.runFor(350); await expect(spinner).toBeVisible();
  await page.evaluate('endRequest()'); await expect(spinner).toBeVisible();
  await page.evaluate('endRequest()'); await expect(loader).toHaveCount(0);
});
