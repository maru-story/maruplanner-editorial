import { afterEach, it, expect, vi } from 'vitest';
import { dimensions, checkSize } from './photo';
import { payload, quota, samples, type Answers } from './quiz';
import { quizCopy } from './quiz-copy';
const answers: Answers = {
  visual_pacing: 'warm_intimate',
  event_format: 'modern_heritage',
  copy: { tagline: 'x'.repeat(120), couple_song_hint: ' ' },
};
it('scales both orientations without upsampling or zero dimensions', () => {
  expect(dimensions(3200, 1600)).toEqual([1200, 600]);
  expect(dimensions(1, 5000)).toEqual([1, 1200]);
  expect(dimensions(640, 480)).toEqual([640, 480]);
  for (const n of [1, 2097152]) checkSize(n);
  for (const n of [0, 1.2, 2097153]) expect(() => checkSize(n)).toThrow();
});
it('keeps answers independent of exclusive photo replacements and flattens copy', () => {
  const sample = payload(answers, 'en', { sample_photo_id: samples[0][0] });
  const upload = payload(answers, 'en', { draft_photo_key: 'drafts/a/a.webp' });
  expect(sample).toStrictEqual({
    art_direction: 'editorial_magazine',
    locale: 'en',
    visual_pacing: 'warm_intimate',
    event_format: 'modern_heritage',
    tagline: 'x'.repeat(120),
    couple_song_hint: null,
    palette_source: 'sample_photo',
    sample_photo_id: 'L29XFVmRAKc',
  });
  expect(upload).toStrictEqual({
    art_direction: 'editorial_magazine',
    locale: 'en',
    visual_pacing: 'warm_intimate',
    event_format: 'modern_heritage',
    tagline: 'x'.repeat(120),
    couple_song_hint: null,
    draft_photo_key: 'drafts/a/a.webp',
    palette_source: 'pca_photo',
  });
  expect(() =>
    payload({ ...answers, copy: { ...answers.copy, tagline: 'x'.repeat(121) } }, 'id', {
      sample_photo_id: samples[1][0],
    }),
  ).toThrow();
});
it('charges only three misses and keeps cache available at zero', () => {
  const seen = new Set<string>();
  expect([1, 1, 2, 3, 2].map((i) => quota(seen, { i }))).toEqual([2, 2, 1, 0, 0]);
  expect(() => quota(seen, { i: 4 })).toThrow('429');
});
it('prints the UTC cover date in both languages', () => {
  for (const locale of ['id', 'en'] as const)
    expect(quizCopy[locale].date).toBe(
      new Date('2027-02-14').toLocaleDateString(locale, { dateStyle: 'full', timeZone: 'UTC' }),
    );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});
it('stops stale presigns even when fetch ignores cancellation', async () => {
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.test');
  const { extract } = await import('./quiz');
  const controller = new AbortController();
  const fetch = vi.fn(async () => {
    controller.abort();
    return Response.json({
      upload_url: 'https://upload.test',
      draft_photo_key: 'drafts/a/photo.webp',
    });
  });
  vi.stubGlobal('fetch', fetch);
  await expect(
    extract('a', new Blob(['x'], { type: 'image/webp' }), '', controller.signal),
  ).rejects.toMatchObject({ name: 'AbortError' });
  expect(fetch).toHaveBeenCalledTimes(1);
});
it('rejects cross-session keys before PUT', async () => {
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.test');
  const { extract } = await import('./quiz');
  const fetch = vi.fn(async () =>
    Response.json({ upload_url: 'https://upload.test', draft_photo_key: 'drafts/b/photo.webp' }),
  );
  vi.stubGlobal('fetch', fetch);
  await expect(
    extract('a', new Blob(['x'], { type: 'image/webp' }), '', new AbortController().signal),
  ).rejects.toMatchObject({ status: 400 });
  expect(fetch).toHaveBeenCalledTimes(1);
});
it.each(['L29XFVmRAKc', 'mLIurLmSRAY', 'SiniLJkXhMc', 'IfjHaIoAoqE'])(
  'serializes approved %s without a draft key',
  (id) => {
    const sample = samples.find(([value]) => value === id)!;
    const body = JSON.parse(JSON.stringify(payload(answers, 'id', { sample_photo_id: sample[0] })));
    expect(body).toMatchObject({ sample_photo_id: id, palette_source: 'sample_photo' });
    expect(body).not.toHaveProperty('draft_photo_key');
  },
);
it.each([{ sample_photo_id: 'L29XFVmRAKc' }, { draft_photo_key: 'drafts/old/a.webp' }] as const)(
  'omits stale photo fields for preset fallback %j',
  (source) => {
    expect(payload(answers, 'id', source, 'preset')).toStrictEqual({
      art_direction: 'editorial_magazine',
      locale: 'id',
      visual_pacing: 'warm_intimate',
      event_format: 'modern_heritage',
      tagline: 'x'.repeat(120),
      couple_song_hint: null,
      palette_source: 'preset',
    });
  },
);
it('rejects cross-source mismatches', () => {
  expect(() => payload(answers, 'id', { sample_photo_id: samples[0][0] }, 'pca_photo')).toThrow(
    '400',
  );
  expect(() =>
    payload(answers, 'id', { draft_photo_key: 'drafts/a/a.webp' }, 'sample_photo'),
  ).toThrow('400');
});
it.each(['BOhDR9n4u2s', 'Ygbd3Jkj5BE', 'rQSauuUzx0w', 'ifjhaioaoqe', ''])(
  'rejects stale sample %s before any request',
  async (id) => {
    const { extract, handoff } = await import('./quiz');
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const stale = JSON.parse(JSON.stringify({ sample_photo_id: id }));
    expect(() => payload(answers, 'id', stale)).toThrow('400');
    const signal = new AbortController().signal;
    await expect(
      extract('a', JSON.parse(JSON.stringify([id, 'old', 50])), '', signal),
    ).rejects.toThrow('400');
    await expect(
      handoff('a', { ...stale, palette_source: 'sample_photo' }, signal, new Set()),
    ).rejects.toThrow('400');
    expect(fetch).not.toHaveBeenCalled();
  },
);
it('calls POST /generate in production with VERCEL_ENV=production and never writes sessionStorage', async () => {
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('VERCEL_ENV', 'production');
  vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'production');
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.maruplanner.my.id');
  const setItem = vi.fn();
  vi.stubGlobal('sessionStorage', { setItem });
  const { handoff } = await import('./quiz');
  const body = payload(answers, 'id', { sample_photo_id: 'L29XFVmRAKc' });
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        quiz_session_id: 'sess-prod-1',
        status: 'generated',
        remaining_generations: 2,
      }),
    )
    .mockResolvedValueOnce(Response.json({ error: 'RATE_LIMITED' }, { status: 429 }));
  vi.stubGlobal('fetch', fetch);
  const signal = new AbortController().signal;
  await expect(handoff('sess-prod-1', body, signal, new Set())).resolves.toBe(2);
  expect(fetch).toHaveBeenCalledWith(
    'https://api.maruplanner.my.id/v1/studio/quiz-sessions/sess-prod-1/generate',
    expect.objectContaining({
      method: 'POST',
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      body: JSON.stringify(body),
    }),
  );
  await expect(handoff('sess-prod-1', body, signal, new Set())).rejects.toMatchObject({
    status: 429,
  });
  expect(setItem).not.toHaveBeenCalled();
});

it('posts only art_direction when creating a draft', async () => {
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.test');
  const { createDraft } = await import('./quiz');
  const id = '84f1945a-8a14-4a87-87c7-cb71e4f5001b';
  const fetch = vi
    .fn()
    .mockResolvedValue(
      Response.json({
        id,
        status: 'draft',
        expires_at: new Date(Date.now() + 60000).toISOString(),
      }),
    );
  vi.stubGlobal('fetch', fetch);
  const signal = new AbortController().signal;
  expect(await createDraft(signal)).toBe(id);
  expect(fetch).toHaveBeenCalledWith(
    'https://api.test/v1/studio/quiz-sessions',
    expect.objectContaining({
      method: 'POST',
      credentials: 'omit',
      cache: 'no-store',
      body: JSON.stringify({ art_direction: 'editorial_magazine' }),
    }),
  );
});
it('sets the signed WebP content type explicitly before browser inference', async () => {
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.test');
  const { extract } = await import('./quiz');
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        upload_url: 'https://upload.test/photo',
        draft_photo_key: 'drafts/a/photo.webp',
      }),
    )
    .mockResolvedValueOnce(new Response(null, { status: 503 }));
  vi.stubGlobal('fetch', fetch);
  const blob = new Blob(['x'], { type: 'image/webp' });
  await expect(extract('a', blob, '', new AbortController().signal)).rejects.toMatchObject({
    status: 503,
  });
  expect(fetch).toHaveBeenNthCalledWith(
    2,
    'https://upload.test/photo',
    expect.objectContaining({
      method: 'PUT',
      credentials: 'omit',
      cache: 'no-store',
      headers: { 'Content-Type': 'image/webp' },
      body: blob,
    }),
  );
});
