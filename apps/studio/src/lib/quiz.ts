import {
  PaletteTokensSchema,
  validateTokenContrast,
  type VisualPacing,
  type EventFormat,
  type Locale,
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
export type Photo = { url: string; source: Source; colors: string[]; sample?: Sample };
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
  } else source = { sample_photo_id: input[0] };
  let colors: string[];
  if (local) colors = await localColors(url, signal);
  else {
    const result = await request('/' + id + '/extract-palette', source, signal);
    const p = PaletteTokensSchema.parse(result.palette);
    if (
      !validateTokenContrast(p).pass ||
      p.source !== (source.sample_photo_id ? 'sample_photo' : 'pca_photo')
    )
      throw new QuizError(422);
    colors = [p.text_primary, p.primary, p.accent, p.surface, p.background];
  }
  return { source, url, colors, sample: input instanceof Blob ? undefined : input };
}
export function payload(answers: Answers, locale: Locale, source: Source) {
  if (answers.copy.tagline.length > 120) throw new QuizError(400);
  return {
    art_direction: direction,
    visual_pacing: answers.visual_pacing,
    event_format: answers.event_format,
    locale,
    ...(source.sample_photo_id
      ? { palette_source: 'sample_photo', sample_photo_id: source.sample_photo_id }
      : { palette_source: 'pca_photo', draft_photo_key: source.draft_photo_key }),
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
export async function generate(
  id: string,
  body: ReturnType<typeof payload>,
  signal: AbortSignal,
  seen: Set<string>,
): Promise<number> {
  if (local) return quota(seen, body);
  const result = await request('/' + id + '/generate', body, signal);
  if (
    result.quiz_session_id !== id ||
    result.status !== 'generated' ||
    ![0, 1, 2, 3].includes(result.remaining_generations)
  )
    throw new QuizError(500);
  return result.remaining_generations;
}
