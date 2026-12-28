import { test, expect, type Page } from '@playwright/test';

async function checkOverlap(page: Page) {
  for (const bottom of [false, true]) {
    const collisions = await page.evaluate(async (bottom) => {
      window.scrollTo(0, bottom ? document.documentElement.scrollHeight : 0);
      await new Promise(requestAnimationFrame);
      const collisions: string[] = [];
      for (const dock of document.querySelectorAll('*')) {
        if (!['sticky', 'fixed'].includes(getComputedStyle(dock).position)) continue;
        const a = dock.getBoundingClientRect();
        for (const target of document.querySelectorAll('footer,button,a,input,select')) {
          if (dock.contains(target) || target.contains(dock)) continue;
          const b = target.getBoundingClientRect();
          if (
            Math.max(a.left, b.left, 0) < Math.min(a.right, b.right, innerWidth) &&
            Math.max(a.top, b.top, 0) < Math.min(a.bottom, b.bottom, innerHeight)
          )
            collisions.push(dock.tagName + ' overlaps ' + target.tagName);
        }
      }
      return collisions;
    }, bottom);
    expect(collisions, 'ERR-002 overlap').toEqual([]);
  }
}
test('ERR-002 rejects a fixed dock covering the footer', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.setContent(
    '<main style="height:1200px"></main><footer>Credit</footer><div style="position:fixed;inset:auto 0 0;height:64px"></div>',
  );
  await expect(checkOverlap(page)).rejects.toThrow(/DIV overlaps FOOTER/);
});
function visualIssues() {
  const issues: string[] = [];
  function luminance(color: string) {
    const [r, g, b] = color
      .match(/[\d.]+/g)!
      .slice(0, 3)
      .map((v) => Number(v) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return r * 0.2126 + g * 0.7152 + b * 0.0722;
  }
  if (document.documentElement.scrollWidth > innerWidth) issues.push('overflow');
  for (const el of document.querySelectorAll('body *')) {
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) continue;
    const css = getComputedStyle(el);
    const control = el.matches('button,a,input,select');
    if (control && innerWidth === 390 && Math.min(rect.width, rect.height) < 44)
      issues.push('small ' + el.outerHTML.slice(0, 120));
    if (control || el.matches('h1')) {
      for (let node: Element | null = el; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.opacity !== '1' || style.visibility !== 'visible')
          issues.push('hidden ' + el.tagName);
      }
    }
    if (
      !Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent?.trim()) &&
      !el.matches('input')
    )
      continue;
    let bg = 'rgb(255,255,255)';
    for (let node: Element | null = el; node; node = node.parentElement) {
      const color = getComputedStyle(node).backgroundColor;
      if (color !== 'rgba(0, 0, 0, 0)') {
        bg = color;
        break;
      }
    }
    const colors = [css.color];
    if (el.matches('input[placeholder]')) colors.push(getComputedStyle(el, '::placeholder').color);
    for (const color of colors) {
      const a = luminance(color),
        b = luminance(bg);
      if ((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) < 4.5)
        issues.push([el.tagName, color, bg, el.textContent?.slice(0, 30)].join(' '));
    }
  }
  return issues;
}
async function audit(page: Page, shot?: string) {
  await expect(page.locator('h1')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  for (const img of await page.locator('img').all()) {
    await img.scrollIntoViewIfNeeded();
    await expect
      .poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0))
      .toBe(true);
  }
  await checkOverlap(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.mouse.move(0, 0);
  expect(await page.evaluate(visualIssues)).toEqual([]);
  if (shot)
    await page.screenshot({
      path: (process.env.SCREENSHOT_DIR || 'test-results') + '/mar-16-' + shot + '.png',
      fullPage: true,
    });
}
for (const [size, width, height] of [
  ['mobile', 390, 844],
  ['desktop', 1440, 900],
] as const) {
  test('checkout and visual gates ' + size, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text() + ' ' + msg.location().url);
    });
    await page.goto('/');
    await page.getByRole('link', { name: 'Pilih paket undangan' }).click();
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click();
    await click('English');
    await expect(page.getByText('Pay Rp229.000')).toBeVisible();
    await click('Indonesia');
    await audit(page, 'checkout-' + size);
    for (const outcome of ['FAILED', 'EXPIRED', 'PAID']) {
      await page.getByRole('button', { name: /Signature/ }).click();
      await page.locator('[name=buyer_email]').fill('test@example.com');
      await page.locator('[name=couple_name]').fill('Ayu & Bima');
      await page.locator('[name=desired_slug]').fill('ayu-bima');
      await click('Bayar Rp349.000');
      await expect(page).toHaveURL(/checkout\/simulator\?/);
      await expect(page.getByText('Menunggu pembayaran')).toBeVisible();
      if (outcome === 'PAID') await audit(page);
      await click(outcome);
      if (outcome === 'PAID') break;
      await expect(
        page.getByText(outcome === 'FAILED' ? 'Pembayaran gagal' : 'Waktu pembayaran habis'),
      ).toBeVisible();
      await page.getByText('Coba Lagi').click();
    }
    await expect(page).toHaveURL(/checkout\/success\?/);
    await page.reload();
    await expect(page.getByText('Pembayaran diterima')).toBeVisible();
    await audit(page, size === 'mobile' ? 'success-mobile' : undefined);
    await page.getByRole('link', { name: 'Atur Password & Masuk CMS' }).click();
    await expect(page).toHaveURL(/auth\/set-password\?token=/);
    await audit(page);
    const link = page.url();
    for (const replay of [false, true]) {
      if (replay) await page.goto(link);
      for (const field of ['password', 'confirm'])
        await page.locator('[name=' + field + ']').fill('test-password');
      await click('Simpan password');
      await expect(
        page.getByRole('heading', { name: replay ? '410' : 'Password tersimpan' }),
      ).toBeVisible();
    }
    await page.goto('http://127.0.0.1:3002/tokens-preview');
    await audit(page);
    expect(errors).toEqual([]);
  });
}
