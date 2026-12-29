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
  expect(sample).toEqual({
    art_direction: 'editorial_magazine',
    locale: 'en',
    visual_pacing: 'warm_intimate',
    event_format: 'modern_heritage',
    tagline: 'x'.repeat(120),
    couple_song_hint: null,
    palette_source: 'sample_photo',
    sample_photo_id: 'L29XFVmRAKc',
  });
  expect(upload).not.toHaveProperty('sample_photo_id');
  expect(upload).toMatchObject({
    tagline: sample.tagline,
    visual_pacing: sample.visual_pacing,
    event_format: sample.event_format,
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
