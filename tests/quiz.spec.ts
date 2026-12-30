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
      ...document.querySelectorAll('.quiz button, .quiz summary,.quiz label,.quiz a,.live a'),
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
    await expect(page.locator('.cover img')).toHaveAttribute('src', /^data:image/);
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
import { samplePalettes } from '../packages/design-tokens/src/samples';
import type { Locator } from '@playwright/test';
const id = '84f1945a-8a14-4a87-87c7-cb71e4f5001b';
const api = 'https://api.maruplanner.test/v1/studio/quiz-sessions';
const studio = 'https://studio.maruplanner.test';
const preview = 'https://editorial.maruplanner.test/preview?session=';
const now = new Date().toISOString();
const draft = {
  id,
  status: 'draft',
  market_code: 'ID',
  locale: 'id',
  schema_version: '1.0.0',
  expires_at: new Date(Date.now() + 86400000).toISOString(),
  created_at: now,
  updated_at: now,
  converted_at: null,
  design_tokens: null,
  art_direction: 'editorial_magazine',
  visual_pacing: null,
  event_format: null,
  tagline: null,
  couple_song_hint: null,
  draft_photo_key: null,
};

async function origins(page: Page) {
  for (const [host, port] of [
    [studio, 4311],
    [preview.split('/preview')[0], 4312],
  ] as const) {
    await page.route(host + '/**', async (route) => {
      const url = new URL(route.request().url());
      await route.fulfill({
        response: await route.fetch({
          url: 'http://127.0.0.1:' + port + url.pathname + url.search,
        }),
      });
    });
  }
  await page.addInitScript(() => {
    const original = window.fetch;
    window.fetch = (url, options) => {
      if (String(url).includes('quiz-sessions') || String(url).startsWith('https://upload.test')) {
        if (
          options?.credentials !== 'omit' ||
          options.cache !== 'no-store' ||
          options.redirect !== 'error'
        )
          throw Error('unsafe request');
      }
      return original(url, options);
    };
  });
}
async function contrast(label: Locator, i: number) {
  const [fg, bg] = await label.evaluate((el) => [
    getComputedStyle(el).color,
    getComputedStyle(el).backgroundColor,
  ]);
  const rgb = (s: string) => s.match(/\d+/g)!.map(Number);
  const lum = (s: string) =>
    rgb(s).reduce((sum, n, k) => {
      const v = n / 255;
      return (
        sum +
        [0.2126, 0.7152, 0.0722][k]! * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
      );
    }, 0.05);
  const ratio = Math.max(lum(fg!) / lum(bg!), lum(bg!) / lum(fg!));
  expect(rgb(fg!)).toEqual(i % 2 ? [28, 25, 23] : [255, 255, 255]);
  expect(rgb(bg!)).toEqual(
    samplePalettes[i]!.palette.primary.slice(1)
      .match(/../g)!
      .map((s) => parseInt(s, 16)),
  );
  expect(ratio).toBeGreaterThanOrEqual(4.5);
  console.log(samplePalettes[i]!.id, fg, bg, ratio.toFixed(3));
}
for (const width of [390, 1440]) {
  test('production guarded preview ' + width, async ({ page }) => {
    await origins(page);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.emulateMedia({ reducedMotion: width === 390 ? 'reduce' : 'no-preference' });
    let current = 0;
    const seen = new Set<string>();
    const failures = [422, 0];
    let release!: () => void;
    const pending = new Promise<void>((r) => (release = r));
    const key = 'drafts/' + id + '/photo.webp';
    let uploaded = false;
    await page.route('https://upload.test/**', async (route) => {
      expect(route.request().method()).toBe('PUT');
      expect(route.request().headers()['content-type']).toBe('image/webp');
      const bytes = route.request().postDataBuffer()!;
      expect(bytes.toString('ascii', 8, 12)).toBe('WEBP');
      expect(bytes.length).toBeLessThanOrEqual(2097152);
      uploaded = true;
      await route.fulfill({ status: 200 });
    });
    await page.route(api + '**', async (route) => {
      const req = route.request();
      const path = req.url().slice(api.length);
      expect(req.headers().cookie).toBeUndefined();
      const design_tokens = {
        ...tokens,
        palette: samplePalettes[current]!.palette,
        sections_order: [
          'gallery',
          'gift',
          'messages',
          'rsvp',
          'closing',
          'story',
          'cover',
          'akad_resepsi',
          'bride_groom',
        ],
      };
      if (req.method() === 'GET') {
        expect(path).toBe('/' + id);
        return route.fulfill({ json: { ...draft, status: 'generated', design_tokens } });
      }
      expect(req.method()).toBe('POST');
      const data = req.postDataJSON();
      if (!path) {
        expect(data).toStrictEqual({ art_direction: 'editorial_magazine' });
        return route.fulfill({ status: 201, json: draft });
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
          return route.fulfill({ json: { palette: { ...tokens.palette, source: 'pca_photo' } } });
        }
        expect(data).toEqual({ sample_photo_id: samplePalettes[current]!.id });
        return route.fulfill({ json: { palette: design_tokens.palette } });
      }
      expect(path).toBe('/' + id + '/generate');
      expect(data).toEqual({
        locale: 'id',
        art_direction: 'editorial_magazine',
        visual_pacing: 'warm_intimate',
        event_format: 'intimate_modern',
        palette_source: 'sample_photo',
        sample_photo_id: samplePalettes[current]!.id,
        tagline: expect.any(String),
        couple_song_hint: 'Lagu',
      });
      await pending;
      const status = failures.shift();
      if (status === 0) return route.abort();
      if (status) return route.fulfill({ status, json: {} });
      const k = JSON.stringify(data);
      const cache_hit = seen.has(k);
      if (!cache_hit && seen.size === 3) return route.fulfill({ status: 429, json: {} });
      seen.add(k);
      return route.fulfill({
        json: {
          quiz_session_id: id,
          status: 'generated',
          design_tokens,
          cache_hit,
          ai_fallback: current === 1,
          remaining_generations: 3 - seen.size,
        },
      });
    });
    const button = page.locator('.actions button').last();
    const next = () => button.click();
    const line = page.getByLabel(/Kalimat pembuka/);
    const song = page.getByLabel(/Judul lagu kalian/);
    for (const i of [0, 1, 2, 3]) {
      current = i;
      seen.clear();
      await page.goto(studio);
      await next();
      if (!i) {
        await page
          .locator('input[type=file]')
          .setInputFiles('apps/studio/public/quiz/SiniLJkXhMc.webp');
        await expect(page.locator('.swatch i')).toHaveCount(5);
      }
      const src = '/quiz/' + samplePalettes[i]!.id + '.webp';
      await page.locator('.samples button').nth(i).click();
      await expect(page.locator('.cover img')).toHaveAttribute('src', src);
      await expect(page.locator('.credit a')).toHaveAttribute(
        'href',
        'https://unsplash.com/photos/' + samplePalettes[i]!.id,
      );
      for (let k = 0; k < 3; k++) await next();
      await contrast(button, i);
      await song.fill('Lagu');
      await line.fill('line 1');
      if (!i) {
        for (let k = 0; k < 2; k++) {
          await next();
          if (!k) {
            await expect(page.locator('.highlight img')).toHaveAttribute('src', src);
            const bars = page.locator('.highlight i');
            await expect(bars).toHaveCount(5);
            if (width === 390) await expect(bars.first()).not.toHaveAttribute('style', /transform/);
            else await expect(bars.first()).toHaveAttribute('style', /transform/);
            await expect(page.getByRole('status')).toHaveText('Menyusun halaman…');
            const title = await page.locator('.highlight h1').boundingBox();
            expect(title!.x + title!.width / 2).toBeCloseTo(width / 2, 0);
            await inspect(page, 'loading-' + width);
            release();
          }
          await expect(button).toContainText('Coba lagi');
          await expect(line).toHaveValue('line 1');
          await expect(song).toHaveValue('Lagu');
        }
      }
      for (const n of i ? [1] : [1, 1, 2, 3, 4]) {
        await line.fill('line ' + n);
        await next();
        if (n === 4) {
          await expect(page.locator('.quiz [role=alert]')).toContainText('Batas');
          await expect(page.locator('.result a').first()).toHaveAttribute('href', preview + id);
          await expect(page.locator('.result a').last()).toHaveAttribute(
            'href',
            '/checkout?quiz_session_id=' + id,
          );
          break;
        }
        await expect(page).toHaveURL(preview + id);
        await expect(page.locator('#cover img')).toHaveAttribute('src', studio + src);
        await page.evaluate(
          ({ origin, payload }) =>
            window.dispatchEvent(
              new MessageEvent('message', {
                origin,
                data: { type: 'CMS_PREVIEW_UPDATE', payload },
              }),
            ),
          { origin: studio, payload: tokens },
        );
        expect(await page.locator('section').evaluateAll((els) => els.map((e) => e.id))).toEqual([
          'cover',
          'bride_groom',
          'story',
          'akad_resepsi',
        ]);
        await expect(page.locator('#gallery,#rsvp,#gift,#messages,#closing')).toHaveCount(0);
        await contrast(page.locator('#cover a'), i);
        if (!i && n === 1) await inspect(page, 'cover-' + width);
        await page.locator('aside').scrollIntoViewIfNeeded();
        await contrast(page.locator('aside a').first(), i);
        if (!i && n === 1) await inspect(page, 'gate-' + width);
        if (i) {
          await page.getByText('Lihat 3 paket undangan').click();
          await expect(page).toHaveURL(studio + '/checkout?quiz_session_id=' + id);
          await expect(page.locator('h1').first()).toBeVisible();
        } else {
          await page.getByText('Ubah pilihan').click();
          await expect(line).toHaveValue('line ' + n);
          await expect(song).toHaveValue('Lagu');
          await expect(page.locator('.quiz [role=status]')).toContainText(String(3 - n));
        }
      }
    }
    await page.unrouteAll({ behavior: 'wait' });
  });
}
test('production preview rejects invalid sessions and keeps uploads private', async ({ page }) => {
  await origins(page);
  let calls = 0;
  let response: object = draft;
  await page.route(api + '**', (route) => {
    calls++;
    return route.fulfill(response);
  });
  const invalid = async (value: string) => {
    await page.goto(preview + value);
    await expect(page.getByText('Buat undangan baru')).toHaveAttribute('href', studio);
  };
  for (const s of ['', 'bad', '..%2Fsecrets', id + '&session=' + id]) await invalid(s);
  expect(calls).toBe(0);
  const generated = { ...draft, status: 'generated', design_tokens: tokens };
  for (response of [
    { status: 404 },
    { status: 409 },
    { status: 410 },
    ...[
      draft,
      { ...generated, id: 'other' },
      { ...generated, status: 'converted' },
      { ...generated, expires_at: now },
      { ...generated, design_tokens: null },
      { ...generated, design_tokens: {} },
    ].map((json) => ({ json })),
  ])
    await invalid(id);
  response = {
    json: {
      ...generated,
      draft_photo_key: 'drafts/' + id + '/photo.webp',
      design_tokens: { ...tokens, palette: { ...tokens.palette, source: 'pca_photo' } },
    },
  };
  await page.goto(preview + id);
  await expect(page.locator('#cover')).toBeVisible();
  await expect(page.locator('img')).toHaveCount(0);
  await page.unrouteAll({ behavior: 'wait' });
});

for (const scenario of [429, 404, 409, 410, 'missing file'] as const) {
  const missing = scenario === 'missing file';
  const status = missing ? 410 : scenario;
  test('production recovery ' + scenario, async ({ page }) => {
    await origins(page);
    const fresh = 'a2c97741-ba0a-45fe-bad4-11975fac5a01';
    const upload = status === 410;
    const preset = status === 409 || missing;
    let creates = 0,
      dead = false,
      puts = 0;
    const generated: string[] = [];
    const extracted: string[] = [];
    await page.route('https://upload.test/**', async (route) => {
      expect(route.request().headers()['content-type']).toBe('image/webp');
      expect(route.request().postDataBuffer()!.toString('ascii', 8, 12)).toBe('WEBP');
      puts++;
      await route.fulfill({ status: 200 });
    });
    await page.route(api + '**', async (route) => {
      const req = route.request();
      const path = req.url().slice(api.length);
      if (!path) {
        expect(req.method()).toBe('POST');
        expect(req.postDataJSON()).toStrictEqual({ art_direction: 'editorial_magazine' });
        return route.fulfill({ status: 201, json: { ...draft, id: ++creates === 1 ? id : fresh } });
      }
      const session = path.split('/')[1]!;
      if (dead && session === id) return route.fulfill({ status, json: {} });
      if (req.method() === 'GET')
        return route.fulfill({
          json: { ...draft, id: session, status: 'generated', design_tokens: tokens },
        });
      const key = 'drafts/' + session + '/photo.webp';
      if (path.endsWith('/photo-upload-url'))
        return route.fulfill({
          json: {
            upload_url: 'https://upload.test/' + session,
            draft_photo_key: key,
            expires_in_sec: 300,
          },
        });
      const data = req.postDataJSON();
      const source = upload ? { draft_photo_key: key } : { sample_photo_id: 'L29XFVmRAKc' };
      if (path.endsWith('/extract-palette')) {
        expect(data).toEqual(source);
        extracted.push(session);
        return route.fulfill({
          json: {
            palette: preset
              ? { ...tokens.palette, source: 'preset' }
              : upload
                ? { ...tokens.palette, source: 'pca_photo' }
                : samplePalettes[0]!.palette,
          },
        });
      }
      expect(path).toBe('/' + session + '/generate');
      expect(req.method()).toBe('POST');
      expect(data).toStrictEqual({
        art_direction: 'editorial_magazine',
        locale: 'id',
        palette_source: preset ? 'preset' : upload ? 'pca_photo' : 'sample_photo',
        ...(preset ? {} : source),
        tagline: 'Bersama',
        couple_song_hint: 'Melodi',
        visual_pacing: 'bold_kinetic',
        event_format: 'grand_celebration',
      });
      generated.push(session);
      if (generated.length === (status === 429 ? 1 : 2)) {
        dead = status !== 429;
        return route.fulfill({ status, json: {} });
      }
      return route.fulfill({
        json: {
          quiz_session_id: session,
          status: 'generated',
          design_tokens: tokens,
          remaining_generations: 2,
          ai_fallback: false,
          cache_hit: false,
        },
      });
    });
    await page.goto(studio);
    const next = () => page.locator('.actions button').last().click();
    await next();
    if (upload)
      await page
        .locator('input[type=file]')
        .setInputFiles('apps/studio/public/quiz/SiniLJkXhMc.webp');
    else await page.locator('.samples button').first().click();
    await expect(page.locator('.swatch i')).toHaveCount(5);
    await next();
    await page.getByText('Bold & Kinetic').click();
    await next();
    await page.getByText('Grand Celebration').click();
    await next();
    const line = page.getByLabel(/Kalimat pembuka/);
    await line.fill('Bersama');
    await page.getByLabel(/Judul lagu kalian/).fill('Melodi');
    await next();
    if (status !== 429) {
      await page.getByText('Ubah pilihan').click();
      await expect(line).toHaveValue('Bersama');
      await next();
    }
    const alert = page.locator('.quiz [role=alert]');
    await expect(alert).toBeVisible();
    expect(await page.locator('.result a').count()).toBe(0);
    if (status === 429) await expect(alert).toHaveText('Batas tercapai. Coba lagi nanti.');
    else {
      expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toContain(id);
      expect(page.url()).not.toContain(id);
      if (missing)
        await page.evaluate(() => {
          const data = JSON.parse(sessionStorage.getItem('studio:latest')!);
          delete data.photo.url;
          sessionStorage.setItem('studio:latest', JSON.stringify(data));
        });
      if (status !== 404) await page.reload();
      if (missing) {
        await expect(alert).toContainText('Pilih kembali foto');
        await page
          .locator('input[type=file]')
          .setInputFiles('apps/studio/public/quiz/SiniLJkXhMc.webp');
        await expect(page.locator('.swatch i')).toHaveCount(5);
        for (let k = 0; k < 3; k++) await next();
      }
      await expect(line).toHaveValue('Bersama');
      await expect(page.getByLabel(/Judul lagu kalian/)).toHaveValue('Melodi');
      await expect(page.locator('.result a')).toHaveCount(0);
    }
    if (missing) await next();
    else await page.getByRole('button', { name: 'Coba lagi' }).click();
    await expect(page).toHaveURL(preview + (dead ? fresh : id));
    expect(creates).toBe(dead ? 2 : 1);
    expect(extracted).toEqual(dead ? [id, fresh] : [id]);
    expect(generated).toEqual(dead ? [id, id, fresh] : [id, id]);
    expect(puts).toBe(upload ? 2 : 0);
    await page.unrouteAll({ behavior: 'wait' });
  });
}
