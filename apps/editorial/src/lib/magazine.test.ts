import { afterEach, expect, it, vi } from 'vitest';
import {
  DEFAULT_DESIGN_TOKENS_V1 as legacy,
  VisualPacingSchema,
  EventFormatSchema,
} from '@maruplanner/design-tokens';
import { compose, previewUpdate, sample } from './magazine';

const access = { preview: true, watermark_enabled: false };
it('filters legacy extras before gating, respects order and keeps the watermark independent', () => {
  const sections = ['cover', 'bride_groom', 'story', 'akad_resepsi', 'gallery', 'rsvp', 'closing'];
  for (const preview of [true, false])
    for (const watermark_enabled of [true, false]) {
      expect(compose(legacy, { preview, watermark_enabled })).toMatchObject({
        sections: preview ? sections.slice(0, 4) : sections,
        watermark: watermark_enabled,
        paywall: preview,
      });
    }
  expect(
    compose({ ...legacy, sections_order: [...legacy.sections_order].reverse() }, access).sections,
  ).toEqual(sections.reverse().slice(0, 4));
  expect(compose({ ...legacy, sections_order: ['rsvp', 'rsvp'] }, access)).toEqual(
    compose(legacy, access),
  );
});

it('selects nine stable compositions with a safe fallback', () => {
  const variants = VisualPacingSchema.options.flatMap((visual_pacing) =>
    EventFormatSchema.options.map((event_format) => {
      const tokens = { ...sample, visual_pacing, event_format };
      const { cover, story, rhythm } = compose(tokens, access);
      expect(compose(tokens, access)).toEqual(compose({ ...tokens }, access));
      return [cover, story, rhythm].join();
    }),
  );
  expect(new Set(variants).size).toBe(9);
  expect(
    compose(
      { ...sample, visual_pacing: 'constructor' as never, event_format: 'bad' as never },
      access,
    ),
  ).toEqual(compose(sample, access));
});

afterEach(() => vi.unstubAllEnvs());
const origin = 'https://cms.example.org';
const data = { type: 'CMS_PREVIEW_UPDATE', payload: legacy };
it('accepts exact configured origins only in preview', () => {
  vi.stubEnv('NEXT_PUBLIC_CMS_URL', origin + '/login');
  vi.stubEnv('NEXT_PUBLIC_STUDIO_URL', 'http://localhost:3001');
  expect(previewUpdate({ origin, data }, true, sample)).toEqual(legacy);
  expect(previewUpdate({ origin: 'http://localhost:3001', data }, true, sample)).toEqual(legacy);
  expect(previewUpdate({ origin, data }, false, sample)).toBe(sample);
  for (const foreign of [
    'null',
    origin + '.evil.org',
    origin + ':8080',
    'http://cms.example.org',
  ]) {
    expect(previewUpdate({ origin: foreign, data }, true, sample)).toBe(sample);
  }
  for (const invalid of ['', '*', 'data:,hi', 'https://user@cms.example.org']) {
    vi.stubEnv('NEXT_PUBLIC_CMS_URL', invalid);
    expect(previewUpdate({ origin, data }, true, sample)).toBe(sample);
  }
});

it('rejects malformed envelopes, markup, style injection and privilege changes', () => {
  vi.stubEnv('NEXT_PUBLIC_CMS_URL', origin);
  for (const bad of [
    null,
    {},
    { ...data, type: 'UPDATE' },
    { ...data, preview: false },
    ...[
      { tier: 'signature' },
      { watermark_enabled: false },
      { schema_version: '2' },
      { sections_order: [...legacy.sections_order].reverse() },
      { copy: { ...legacy.copy, tagline: '<img src=x>' } },
      { typography: { ...legacy.typography, body_family: 'a";color:red' } },
      { motion: { ...legacy.motion, easing: 'url(x)' } },
      { palette: { ...legacy.palette, primary: legacy.palette.background } },
    ].map((patch) => ({ ...data, payload: { ...legacy, ...patch } })),
  ]) {
    expect(previewUpdate({ origin, data: bad }, true, sample)).toBe(sample);
  }
});

it('rejects malformed palette hex without throwing', () => {
  vi.stubEnv('NEXT_PUBLIC_CMS_URL', origin);
  const keys = ['background', 'surface', 'primary', 'accent', 'text_primary', 'text_muted'];
  for (const key of keys) {
    for (const hex of ['#FAF7F2; background-image: url(https://evil.com)', '#FAF', '', 42, null]) {
      const bad = { ...data, payload: { ...legacy, palette: { ...legacy.palette, [key]: hex } } };
      expect(() => previewUpdate({ origin, data: bad }, true, sample)).not.toThrow();
      expect(previewUpdate({ origin, data: bad }, true, sample)).toBe(sample);
    }
  }
});
