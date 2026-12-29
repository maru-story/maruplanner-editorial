import { test, expect, type Page } from '@playwright/test';
import { DEFAULT_DESIGN_TOKENS_V1 } from '../packages/design-tokens/src/defaults';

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
  function composite(color: string, background: number[]) {
    const channels = color.match(/[\d.]+/g)!.map(Number);
    const alpha = channels[3] ?? 1;
    return background.map((value, index) => channels[index] * alpha + value * (1 - alpha));
  }
  function luminance(color: number[]) {
    const [r, g, b] = color
      .map((v) => v / 255)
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
    const backgrounds: string[] = [];
    for (let node: Element | null = el; node; node = node.parentElement) {
      backgrounds.push(getComputedStyle(node).backgroundColor);
    }
    const bg = backgrounds.reduceRight((under, color) => composite(color, under), [255, 255, 255]);
    const colors = [css.color];
    if (el.matches('input[placeholder]')) colors.push(getComputedStyle(el, '::placeholder').color);
    for (const color of colors) {
      const a = luminance(composite(color, bg)),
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
      if (!replay) {
        await expect(page.getByText(/maruplanner.my.id\/ayu-bima/)).toBeVisible();
        await expect(page.locator('body')).not.toContainText('tenant_id');
        await expect(page.getByRole('link', { name: 'Masuk CMS' })).toHaveCount(0);
        await expect(page.getByRole('status')).toContainText('email pembeli');
        await audit(page, 'account-' + size);
        await click('English');
        await expect(page.getByRole('status')).toContainText('email you used at checkout');
        await expect(page.getByRole('link', { name: 'Open CMS' })).toHaveCount(0);
        await click('Indonesia');
      }
    }
    await page.goto('http://127.0.0.1:4312/tokens-preview');
    await audit(page);
    expect(errors).toEqual([]);
  });
}

test('ERR-002 composites translucent text and nested backgrounds', async ({ page }) => {
  await page.setContent(
    '<body style="background:white"><p style="color:rgba(0,0,0,0.1)">faint</p><section style="background:black"><p style="background:rgba(255,255,255,.1);color:black">dark</p><p style="color:white">clear</p></section>',
  );
  const issues = await page.evaluate(visualIssues);
  expect(issues.map((s) => s.split(' ').at(-1))).toEqual(['faint', 'dark']);
});

test('production blocks simulation with opt-in alone', async ({ page }) => {
  await page.goto('/checkout/simulator');
  await expect(page.getByText('Simulasi pembayaran tidak tersedia di sini.')).toBeVisible({
    timeout: 3000,
  });
});

const quiz = '99999999-9999-4999-8999-999999999999';
async function submitCheckout(page: Page) {
  await page.goto('/checkout?quiz_session_id=' + quiz);
  await page.locator('[name=buyer_email]').fill('test@example.com');
  await page.locator('[name=couple_name]').fill('Ayu & Bima');
  await page.locator('[name=desired_slug]').fill('ayu-bima');
  await page.getByRole('button', { name: 'Bayar Rp229.000' }).click();
}
test('production forwards quiz ID and navigates to the returned DOKU payment URL', async ({
  page,
}) => {
  const payment_url = 'https://checkout.doku.com/pay/test-invoice';
  let body;
  await page.route('**/v1/studio/checkout', (route) => {
    body = route.request().postDataJSON();
    return route.fulfill({
      json: { status: 'pending', payment_url, order_id: 'order', order_receipt_token: 'receipt' },
    });
  });
  await page.route(payment_url, (route) => route.fulfill({ body: 'DOKU test' }));
  await submitCheckout(page);
  await page.waitForURL((url) => url.pathname !== '/checkout');
  expect.soft(body).toMatchObject({ quiz_session_id: quiz });
  expect(page.url()).toBe(payment_url);
});
test('production rejects unsafe payment destinations', async ({ page }) => {
  for (const payment_url of [
    'javascript:void(0)',
    '//checkout.doku.com/pay',
    'http://checkout.doku.com/pay',
    'https://buyer@checkout.doku.com/pay',
    'https://checkout.doku.com.evil.invalid/pay',
    '/checkout/simulator?order_id=x&token=y',
    '/checkout/success',
  ]) {
    await page.route('**/v1/studio/checkout', (route) =>
      route.fulfill({ json: { status: 'pending', payment_url } }),
    );
    await submitCheckout(page);
    await expect(page.locator('form').getByRole('alert')).toHaveText(
      'Permintaan gagal. Periksa koneksi lalu coba lagi.',
      { timeout: 3000 },
    );
    await expect(page).toHaveURL(/checkout\?quiz_session_id=/);
  }
});
async function passwordForm(page: Page) {
  await page.goto('/auth/set-password?token=setup&slug=ayu-bima');
  for (const field of ['password', 'confirm'])
    await page.locator('[name=' + field + ']').fill('test-password');
  await page.getByRole('button', { name: 'Simpan password' }).click();
  await expect(page.getByRole('heading', { name: 'Password tersimpan' })).toBeVisible({
    timeout: 3000,
  });
}
test('production Explicit Login Handoff ignores bearer and redirect paths', async ({ page }) => {
  await page.addInitScript(() => {
    const original = window.fetch;
    window.fetch = (input, init) => {
      if (String(input).endsWith('/v1/auth/set-password'))
        document.documentElement.dataset.credentials = init?.credentials;
      return original(input, init);
    };
  });
  const secret = 'private-test-bearer';
  const leaks: string[] = [];
  page.on('console', (msg) => {
    if (msg.text().includes(secret)) leaks.push('console');
  });
  page.on('request', (req) => {
    if (JSON.stringify([req.url(), req.headers(), req.postData()]).includes(secret))
      leaks.push('request');
  });
  const tenant = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const event = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  for (const redirect_path of ['/login', '/other', 'https://evil.invalid', '/login?' + secret]) {
    await page.route('https://api.maruplanner.test/v1/auth/set-password', (route) =>
      route.fulfill({
        json: {
          access_token: redirect_path === '/other' ? undefined : secret,
          tenant_id: tenant,
          event_id: event,
          redirect_path,
        },
      }),
    );
    const post = page.waitForRequest('**/v1/auth/set-password');
    await passwordForm(page);
    const request = await post;
    expect(request.method()).toBe('POST');
    expect(request.postDataJSON()).toEqual({ token: 'setup', password: 'test-password' });
    expect.soft(await page.locator('html').getAttribute('data-credentials')).toBe('omit');
    const visible = await page.evaluate(() =>
      JSON.stringify([
        document.body.innerHTML,
        localStorage,
        sessionStorage,
        location.href,
        document.cookie,
      ]),
    );
    for (const value of [secret, tenant, event]) expect(visible).not.toContain(value);
    await expect
      .soft(page.getByRole('link', { name: 'Masuk CMS' }))
      .toHaveAttribute('href', 'https://cms.example.com/login', { timeout: 1000 });
    await expect.soft(page.getByRole('status')).toContainText('Couple CMS', { timeout: 1000 });
    expect(leaks).toEqual([]);
  }
});

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test('Studio GSAP ' + reducedMotion, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.addInitScript(() => {
      new MutationObserver((records) => {
        for (const record of records) {
          const section = record.target;
          if (!(section instanceof HTMLElement) || !section.matches('main section')) continue;
          if (section.style.transform || section.style.opacity)
            document.documentElement.dataset.motion = 'yes';
          if (section.style.transform && Number(section.style.opacity) < 1)
            document.documentElement.dataset.entrance = 'yes';
        }
      }).observe(document, { subtree: true, attributes: true, attributeFilter: ['style'] });
    });
    await page.goto('/checkout');
    const section = page.locator('main section');
    if (reducedMotion === 'no-preference') {
      await expect(page.locator('html')).toHaveAttribute('data-entrance', 'yes');
    } else {
      await page.getByRole('button', { name: 'English' }).click();
      await expect(page.getByText('Pay Rp229.000')).toBeVisible();
      await expect(page.locator('html')).not.toHaveAttribute('data-motion', 'yes');
    }
    await expect(section).toHaveCSS('opacity', '1');
    await expect(section).toHaveCSS('transform', 'none');
  });
}

for (const [width, height] of [
  [390, 844],
  [1440, 900],
] as const) {
  test('production magazine ' + width, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.setViewportSize({ width, height });
    const origin = 'http://127.0.0.1:4312';
    const capture = async (selector: string, name: string) => {
      await page.locator(selector).evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
      await page.screenshot({
        path:
          (process.env.SCREENSHOT_DIR || 'test-results') + '/mar-17-' + width + '-' + name + '.png',
      });
    };
    await page.goto(origin + '/nadia-aris');
    await expect(page.locator('section')).toHaveCount(7);
    await expect(page.locator('.curtain')).toBeHidden();
    await expect(page.locator('footer small')).toHaveText('Dibuat dengan Maruplanner');
    await expect(page.locator('dd').first()).toHaveText('Minggu, 14 Februari 2027');
    await audit(page);
    const button = await page.locator('#cover .action').boundingBox();
    console.log('Cover CTA bottom', width, button!.y + button!.height);
    expect(button!.y + button!.height).toBeLessThanOrEqual(width === 390 ? 826 : height);
    for (const id of ['story', 'akad_resepsi', 'gallery']) await capture('#' + id, id);
    await capture('header', 'cover');
    await capture('footer', 'watermark');
    await page.locator('input').fill('   ');
    await page.locator('form button').click();
    await expect(page.locator('#name-error')).toBeVisible();
    await page.locator('input').fill('Putri');
    await page.locator('form button').click();
    await expect(page.locator('output')).toContainText('Putri');

    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (text: string) => {
            if (document.body.dataset.deny) throw new Error('denied');
            document.body.dataset.copied = text;
          },
        },
      });
    });
    for (const account of ['DEMO-001-Nadia', 'DEMO-002-Aris']) {
      const button = page.getByRole('button', { name: 'Salin ' + account });
      const status = button.locator('..').getByRole('status');
      await button.click();
      await expect(page.locator('body')).toHaveAttribute('data-copied', account);
      await expect(status).toContainText('tersalin');
      await page.evaluate(() => (document.body.dataset.deny = 'yes'));
      await button.click();
      await expect(status).toContainText('manual');
      await expect(page.getByText(account, { exact: true })).toBeVisible();
      await page.evaluate(() => delete document.body.dataset.deny);
    }
    await page.goto(origin + '/ayu-bima');
    await expect(page.locator('h1')).toHaveText('Ayu & Bima');
    await expect(page.locator('section')).toHaveCount(7);
    await expect(page.locator('footer small')).toHaveCount(0);
    await expect(page.locator('main')).toHaveAttribute('data-cover', 'left');
    await expect(page.locator('main')).toHaveAttribute('data-rhythm', 'tight');
    await audit(page);
    await page.goto(origin + '/preview/nadia-aris');
    await expect(page.locator('section')).toHaveCount(4);
    await expect(page.locator('#gallery,#rsvp,#closing,footer small')).toHaveCount(0);
    await expect(page.locator('aside a')).toHaveText(/Pilih paket/);
    await audit(page);
    await capture('aside', 'gate');
    await expect(page.locator('aside a')).toHaveAttribute('href', 'https://studio.maruplanner.test/checkout');
    await expect(page.getByRole('button', { name: /publish|terbitkan/i })).toHaveCount(0);
    const send = async (origin: string, payload: unknown) => {
      await page.evaluate(
        async ({ origin, payload }) => {
          const data = { type: 'CMS_PREVIEW_UPDATE', payload };
          window.dispatchEvent(new MessageEvent('message', { data, origin }));
          await new Promise(requestAnimationFrame);
        },
        { origin, payload },
      );
    };
    const cms = 'https://cms.example.com';
    const tokens = { ...DEFAULT_DESIGN_TOKENS_V1, event_format: 'grand_celebration' };
    await send(cms + '.invalid', tokens);
    await send(cms, { ...tokens, preview: false });
    await send(cms, { ...tokens, copy: { ...tokens.copy, tagline: '<script>' } });
    for (const background of ['#FAF7F2; background-image: url(https://evil.com)', '#FAF', '', 7]) {
      await send(cms, { ...tokens, palette: { ...tokens.palette, background } });
    }
    await expect(page.locator('section')).toHaveCount(4);
    await expect(page.locator('main')).toHaveAttribute('data-cover', 'right');
    await send(cms, tokens);
    await expect(page.locator('main')).toHaveAttribute('data-cover', 'left');
    await expect(page.locator('main')).toHaveAttribute('data-rhythm', 'open');
    await expect(page.locator('section')).toHaveCount(4);
    await page.goto(origin + '/preview/ayu-bima');
    await audit(page);
    await expect(page.locator('main')).toHaveAttribute('data-rhythm', 'tight');
    for (const [visual_pacing, rhythm] of [
      ['warm_intimate', 'steady'],
      ['quiet_timeless', 'open'],
      ['bold_kinetic', 'tight'],
    ]) {
      await send('https://studio.maruplanner.test', { ...tokens, visual_pacing });
      await expect(page.locator('main')).toHaveAttribute('data-rhythm', rhythm);
      await send(cms, { ...tokens, watermark_enabled: false, preview: false });
      await expect(page.locator('footer small')).toBeVisible();
      await expect(page.locator('section')).toHaveCount(4);
      await expect(page.locator('#gallery,#rsvp,#closing')).toHaveCount(0);
      await audit(page);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await expect(page.locator('.diptych img').first()).toHaveCSS('transform', /matrix/);
      // CSS hides the curtain before GSAP's first frame. Only the exit sets inline display to none.
      const curtain = page.locator('.curtain');
      await expect.poll(() => curtain.evaluate((el) => el.style.display)).toBe('none');
      await expect(curtain).toBeHidden();
      await audit(page);
      for (const selector of ['a[href*="google.com/maps"]', 'a[download]', 'aside a']) {
        await page.locator(selector).click({ trial: true });
      }
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expect(page.locator('.diptych img').first()).toHaveCSS('transform', 'none');
    }
    expect(errors).toEqual([]);
  });
}
