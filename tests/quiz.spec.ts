import { test, expect, type Page } from '@playwright/test';
import { DEFAULT_DESIGN_TOKENS_V1 as tokens } from '../packages/design-tokens/src/defaults';
import { join } from 'node:path';

async function inspect(page: Page, name?: string) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode()));
  });
  const issues = await page.evaluate(() => {
    const failures: string[] = [];
    if (document.documentElement.scrollWidth > innerWidth) failures.push('overflow');
    for (const el of document.querySelectorAll('*')) {
      if (['fixed', 'sticky'].includes(getComputedStyle(el).position))
        failures.push('dock ' + el.tagName);
    }
    const controls = [
      ...document.querySelectorAll('.quiz button, .quiz summary,.quiz label,.quiz a'),
    ].map((el) => el.getBoundingClientRect());
    controls.forEach((a, i) => {
      if (a.width < 44 || a.height < 44 || a.left < 0 || a.right > innerWidth)
        failures.push('size ' + i);
      for (const b of controls.slice(i + 1))
        if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
          failures.push('collision ' + i);
    });
    return failures;
  });
  expect(issues).toEqual([]);
  if (name)
    await page.screenshot({
      path: join(process.env.SCREENSHOT_DIR || 'test-results', name + '.png'),
    });
}
for (const width of [390, 1440]) {
  test('Studio quiz ' + width, async ({ page }) => {
    const reduced = width === 390;
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.setViewportSize({ width, height: reduced ? 844 : 900 });
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click();
    const next = () => page.locator('.actions button').last().click();
    const file = page.locator('input[type=file]');
    await page.goto('/');
    await expect(page.locator('.segments i')).toHaveCount(5);
    await inspect(page, 'quiz-1-' + width);
    for (const summary of await page.locator('summary').all()) {
      await summary.click();
      await expect(summary.locator('..')).toHaveAttribute('open', '');
      await summary.click();
    }
    await next();
    await file.setInputFiles({
      name: 'bad.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.from('broken'),
    });
    await expect(page.locator('.quiz').getByRole('alert')).toBeVisible();
    await click('Coba Pakai Foto Sampel');
    await expect(page.locator('.swatch i')).toHaveCount(5);
    await inspect(page, 'quiz-2-' + width);
    const first = await page.locator('.swatch').innerHTML();
    await next();
    await page.getByText('Bold & Kinetic').click();
    await expect(page.getByRole('radio').nth(2)).toBeChecked();
    await page.getByText('Bold & Kinetic').click();
    if (reduced)
      await expect(page.locator('.names span').first()).not.toHaveAttribute('style', /transform/);
    else await expect(page.locator('.names span').first()).toHaveAttribute('style', /transform/);
    await inspect(page);
    await next();
    await page.getByText('Grand Celebration').click();
    await inspect(page);
    await next();
    const line = page.getByLabel(/Kalimat pembuka/);
    await line.fill('Sampai jumpa di kaki Bukit Menoreh.');
    await inspect(page, 'quiz-5-' + width);
    for (let i = 0; i < 3; i++) await click('Kembali');
    await file.setInputFiles('apps/studio/public/quiz/IfjHaIoAoqE.webp');
    await expect(page.locator('.cover img')).toHaveAttribute('src', /^blob:/);
    expect(await page.locator('.swatch').innerHTML()).not.toBe(first);
    await page.locator('.samples button').nth(1).click();
    await expect(page.locator('.cover img')).toHaveAttribute('src', /mLIurLmSRAY/);
    await file.setInputFiles({
      name: 'bad-after.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.from('corrupt'),
    });
    await expect(page.locator('.quiz').getByRole('alert')).toBeVisible();
    await expect(page.locator('.cover img')).toHaveAttribute('src', /mLIurLmSRAY/);
    await next();
    await expect(page.getByRole('radio').nth(2)).toBeChecked();
    await next();
    await expect(page.getByRole('radio').nth(1)).toBeChecked();
    await next();
    await expect(line).toHaveValue('Sampai jumpa di kaki Bukit Menoreh.');
    await next();
    await expect(page.getByRole('status')).toContainText('2');
    await inspect(page);
    expect(errors).toEqual([]);
  });
}
test('production quiz contract and last preview after 429', async ({ page }) => {
  const id = 'quiz-24';
  const base = 'https://api.maruplanner.test/v1/studio/quiz-sessions';
  const key = 'drafts/' + id + '/photo.webp';
  const seen = new Set<string>();
  let uploaded = false;
  let generateCalls = 0;
  const expected = [
    ['L29XFVmRAKc', 'Karsten Winegeart'],
    ['mLIurLmSRAY', 'Jakob Owens'],
    ['SiniLJkXhMc', 'Jakob Owens'],
    ['IfjHaIoAoqE', 'Foto Pettine'],
  ];
  const extracted: string[] = [];
  await page.addInitScript(() => {
    const original = window.fetch;
    window.fetch = (url, options) => {
      if (String(url).includes('quiz-sessions') || String(url).startsWith('https://upload.test')) {
        if (options?.credentials !== 'omit' || options.cache !== 'no-store')
          throw Error('unsafe request');
      }
      return original(url, options);
    };
  });
  await page.route('https://upload.test/**', async (route) => {
    const bytes = route.request().postDataBuffer()!;
    expect(bytes.toString('ascii', 8, 12)).toBe('WEBP');
    expect(bytes.length).toBeLessThanOrEqual(2097152);
    uploaded = true;
    await route.fulfill({ status: 200 });
  });
  await page.route(base + '**', async (route) => {
    const request = route.request();
    const data = request.postDataJSON();
    const path = request.url().slice(base.length);
    expect(request.method()).toBe('POST');
    expect(request.headers().cookie).toBeUndefined();
    if (!path) {
      expect(data).toEqual({ art_direction: 'editorial_magazine', locale: 'id' });
      return route.fulfill({
        status: 201,
        json: {
          quiz_session_id: id,
          status: 'draft',
          expires_at: new Date(Date.now() + 60000).toISOString(),
        },
      });
    }
    if (path === '/' + id + '/photo-upload-url') {
      expect(data).toEqual({ content_type: 'image/webp', byte_size: expect.any(Number) });
      return route.fulfill({
        json: {
          upload_url: 'https://upload.test/photo',
          draft_photo_key: key,
          expires_in_sec: 300,
        },
      });
    }
    if (path === '/' + id + '/extract-palette') {
      if (data.draft_photo_key) {
        expect(uploaded).toBe(true);
        expect(data).toEqual({ draft_photo_key: key });
      } else {
        expect(data).toEqual({ sample_photo_id: expected[extracted.length % 4]![0] });
        extracted.push(data.sample_photo_id);
      }
      return route.fulfill({
        json: {
          palette: {
            ...tokens.palette,
            source: data.draft_photo_key ? 'pca_photo' : 'sample_photo',
          },
        },
      });
    }
    expect(path).toBe('/' + id + '/generate');
    generateCalls += 1;
    expect(data).toEqual({
      locale: 'id',
      art_direction: 'editorial_magazine',
      visual_pacing: 'warm_intimate',
      event_format: 'intimate_modern',
      palette_source: 'sample_photo',
      sample_photo_id: 'L29XFVmRAKc',
      tagline: expect.any(String),
      couple_song_hint: null,
    });
    const k = JSON.stringify(data);
    const cache_hit = seen.has(k);
    if (!cache_hit && seen.size === 3) return route.fulfill({ status: 429, json: {} });
    seen.add(k);
    return route.fulfill({
      json: {
        quiz_session_id: id,
        status: 'generated',
        design_tokens: tokens,
        cache_hit,
        ai_fallback: false,
        remaining_generations: 3 - seen.size,
      },
    });
  });
  await page.goto('/');
  const next = () => page.locator('.actions button').last().click();
  await next();
  await page.locator('input[type=file]').setInputFiles('apps/studio/public/quiz/SiniLJkXhMc.webp');
  await expect(page.locator('.swatch i')).toHaveCount(5);
  for (const [i, [sample, credit]] of expected.entries()) {
    const thumb = page.locator('.samples button').nth(i);
    await expect(thumb.locator('img')).toHaveAttribute('src', '/quiz/' + sample + '.webp');
    await thumb.click();
    await expect(page.locator('.cover img')).toHaveAttribute('src', '/quiz/' + sample + '.webp');
    await expect(page.locator('.credit a')).toHaveText(credit);
    await expect(page.locator('.credit a')).toHaveAttribute(
      'href',
      'https://unsplash.com/photos/' + sample,
    );
  }
  expect(extracted).toEqual(expected.map(([sampleId]) => sampleId));
  await page.locator('.samples button').first().click();
  await expect(page.locator('.cover img')).toHaveAttribute('src', /L29XFVmRAKc/);
  for (let i = 0; i < 3; i++) await next();
  for (const n of [1, 1, 2, 3, 4]) {
    await page.getByLabel(/Kalimat pembuka/).fill('line ' + n);
    await next();
    await expect(page.locator('.actions button').last()).toBeEnabled();
    await expect(page.getByRole('status')).toContainText(String(Math.max(0, 3 - n)));
  }
  expect(generateCalls).toBe(5);
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
  await expect(page.locator('.quiz').getByRole('alert')).toContainText('Batas');
  await expect(page.locator('.result a').first()).toHaveAttribute(
    'href',
    'http://127.0.0.1:4312?session=' + id,
  );
  await page.locator('.result a').last().click();
  await expect(page).toHaveURL('/checkout?quiz_session_id=' + id);
});
