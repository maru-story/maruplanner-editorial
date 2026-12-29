import {
  PaletteTokensSchema,
  validateTokenContrast,
  type VisualPacing,
  type EventFormat,
  type Locale,
  type PaletteSource,
} from '@maruplanner/design-tokens';
import { marketConfig } from './market-config';
import { checkSize, localColors } from './photo';

export const samples = [
  ['L29XFVmRAKc', 'Karsten Winegeart', 63],
  ['mLIurLmSRAY', 'Jakob Owens', 36],
  ['SiniLJkXhMc', 'Jakob Owens', 54],
  ['IfjHaIoAoqE', 'Foto Pettine', 76],
] as const;
export type Sample = (typeof samples)[number];
type Source =
  | { sample_photo_id: Sample[0]; draft_photo_key?: never }
  | { draft_photo_key: string; sample_photo_id?: never };
export type Answers = {
  visual_pacing: VisualPacing;
  event_format: EventFormat;
  copy: { tagline: string; couple_song_hint: string };
};
export type Photo = {
  url: string;
  source: Source;
  palette_source: PaletteSource;
  colors: string[];
  sample?: Sample;
};
const api = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');
const local =
  marketConfig.localFallback &&
  (process.env.NODE_ENV !== 'production' ||
    (process.env.NEXT_PUBLIC_QUIZ_TEST === 'true' && !process.env.VERCEL_ENV));
const direction = 'editorial_magazine';
export class QuizError extends Error {
  constructor(public status: number) {
    super(String(status));
  }
}
function checkedSample(value: unknown) {
  const sample = samples.find(([id]) => id === value);
  if (!sample) throw new QuizError(400);
  return sample[0];
}
async function request(path: string, body: object, signal: AbortSignal) {
  signal.throwIfAborted();
  if (!api) throw new QuizError(503);
  const res = await fetch(api + '/v1/studio/quiz-sessions' + path, {
    method: 'POST',
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  signal.throwIfAborted();
  if (!res.ok) throw new QuizError(res.status);
  const result = await res.json();
  signal.throwIfAborted();
  return result;
}
export async function createDraft(locale: Locale, signal: AbortSignal): Promise<string> {
  if (local) return 'local-' + crypto.randomUUID();
  const draft = await request('', { art_direction: direction, locale }, signal);
  if (
    draft.status !== 'draft' ||
    typeof draft.quiz_session_id !== 'string' ||
    !/^[-\w]+$/.test(draft.quiz_session_id) ||
    !(Date.parse(draft.expires_at) > Date.now())
  )
    throw new QuizError(410);
  return draft.quiz_session_id;
}
export async function extract(
  id: string,
  input: Blob | Sample,
  url: string,
  signal: AbortSignal,
): Promise<Photo> {
  let source: Source;
  if (input instanceof Blob) {
    checkSize(input.size);
    if (input.type !== 'image/webp') throw new QuizError(422);
    const prefix = 'drafts/' + id + '/';
    if (local) source = { draft_photo_key: prefix + crypto.randomUUID() + '.webp' };
    else {
      const { upload_url, draft_photo_key } = await request(
        '/' + id + '/photo-upload-url',
        { content_type: input.type, byte_size: input.size },
        signal,
      );
      if (
        typeof draft_photo_key !== 'string' ||
        !draft_photo_key.startsWith(prefix) ||
        !/^[-\w.]+$/.test(draft_photo_key.slice(prefix.length)) ||
        draft_photo_key.includes('..') ||
        new URL(upload_url).protocol !== 'https:'
      )
        throw new QuizError(400);
      signal.throwIfAborted();
      const res = await fetch(upload_url, {
        method: 'PUT',
        body: input,
        credentials: 'omit',
        cache: 'no-store',
        redirect: 'error',
        signal,
      });
      signal.throwIfAborted();
      if (!res.ok) throw new QuizError(res.status);
      source = { draft_photo_key };
    }
  } else source = { sample_photo_id: checkedSample(input[0]) };
  const expectedSource = source.sample_photo_id ? 'sample_photo' : 'pca_photo';
  let colors: string[];
  let palette_source: PaletteSource = expectedSource;
  if (local) colors = await localColors(url, signal);
  else {
    const result = await request('/' + id + '/extract-palette', source, signal);
    const p = PaletteTokensSchema.parse(result.palette);
    if (
      !validateTokenContrast(p).pass ||
      (p.source !== expectedSource && p.source !== 'preset')
    )
      throw new QuizError(422);
    palette_source = p.source;
    colors = [p.text_primary, p.primary, p.accent, p.surface, p.background];
  }
  return { source, palette_source, url, colors, sample: input instanceof Blob ? undefined : input };
}
export function payload(
  answers: Answers,
  locale: Locale,
  source: Source,
  paletteSource?: PaletteSource,
) {
  if (('sample_photo_id' in source) === ('draft_photo_key' in source)) throw new QuizError(400);
  if ('sample_photo_id' in source) checkedSample(source.sample_photo_id);
  if (answers.copy.tagline.length > 120) throw new QuizError(400);
  const expected = source.sample_photo_id ? ('sample_photo' as const) : ('pca_photo' as const);
  const resolvedSource = paletteSource ?? expected;
  if (resolvedSource !== expected && resolvedSource !== 'preset') throw new QuizError(400);
  return {
    art_direction: direction,
    visual_pacing: answers.visual_pacing,
    event_format: answers.event_format,
    locale,
    ...(source.sample_photo_id
      ? { palette_source: resolvedSource, sample_photo_id: source.sample_photo_id }
      : { palette_source: resolvedSource, draft_photo_key: source.draft_photo_key }),
    tagline: answers.copy.tagline.trim() || undefined,
    couple_song_hint: answers.copy.couple_song_hint.trim() || null,
  };
}
export function quota(seen: Set<string>, body: object) {
  const key = JSON.stringify(body);
  if (!seen.has(key) && seen.size >= 3) throw new QuizError(429);
  seen.add(key);
  return 3 - seen.size;
}
// MAR-25 will consume the Studio handoff and own live generation.
// Only the loopback verification server exercises the intercepted /generate contract.
export async function handoff(
  id: string,
  body: ReturnType<typeof payload>,
  signal: AbortSignal,
  seen: Set<string>,
): Promise<number | undefined> {
  signal.throwIfAborted();
  if ('sample_photo_id' in body && body.sample_photo_id !== undefined)
    checkedSample(body.sample_photo_id);
  if (
    'draft_photo_key' in body &&
    body.draft_photo_key !== undefined &&
    !body.draft_photo_key.startsWith('drafts/' + id + '/')
  )
    throw new QuizError(400);
  if (body.palette_source === 'sample_photo' && !('sample_photo_id' in body && body.sample_photo_id))
    throw new QuizError(400);
  if (body.palette_source === 'pca_photo' && !('draft_photo_key' in body && body.draft_photo_key))
    throw new QuizError(400);
  if (local) return quota(seen, body);
  if (
    process.env.NEXT_PUBLIC_QUIZ_TEST !== 'true' ||
    api !== 'http://127.0.0.1:4312' ||
    process.env.VERCEL_ENV
  ) {
    sessionStorage.setItem('studio:quiz:' + id, JSON.stringify(body));
    return undefined;
  }
  const result = await request('/' + id + '/generate', body, signal);
  if (
    result.quiz_session_id !== id ||
    result.status !== 'generated' ||
    ![0, 1, 2, 3].includes(result.remaining_generations)
  )
    throw new QuizError(500);
  return result.remaining_generations;
}
