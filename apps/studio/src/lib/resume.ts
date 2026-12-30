import {
  isSessionId,
  EventFormatSchema,
  VisualPacingSchema,
  HexColorSchema,
} from '@maruplanner/design-tokens';
import { samples, type Answers, type Photo } from './quiz';

const key = 'studio:latest';
type Snapshot = { id: string; answers: Answers; photo: Photo; left: number };

export function savePreview(snapshot: Snapshot) {
  try {
    sessionStorage.setItem(key, JSON.stringify(snapshot));
  } catch {
    // A storage restriction must never block a completed generation.
  }
}

export function saveRecovery(answers: Answers, photo?: Photo) {
  try {
    sessionStorage.removeItem(key);
    sessionStorage.setItem(key, JSON.stringify({ answers, photo }));
    history.replaceState(history.state, '', '/?resume=retry');
  } catch {
    // The current form remains usable when storage is unavailable.
  }
}

type Recovery = { id?: undefined; answers: Answers; photo?: Photo };

export function readPreview(): Snapshot | Recovery | undefined {
  try {
    const id = new URLSearchParams(location.search).get('resume');
    const retry = id === 'retry';
    if (!id || (!retry && !isSessionId(id))) return;
    const data: Snapshot = JSON.parse(sessionStorage.getItem(key) ?? 'null');
    if (retry ? data.id !== undefined : data.id !== id || ![0, 1, 2].includes(data.left)) return;
    const { photo, answers } = data;
    EventFormatSchema.parse(answers.event_format);
    VisualPacingSchema.parse(answers.visual_pacing);
    if (
      typeof answers.copy.tagline !== 'string' ||
      typeof answers.copy.couple_song_hint !== 'string'
    )
      return;
    if (!photo) return { answers };
    HexColorSchema.array().length(5).parse(photo.colors);
    const sample = samples.find(
      ([value]) => value === (retry ? photo.sample?.[0] : photo.source?.sample_photo_id),
    );
    if (sample) {
      photo.sample = sample;
      photo.url = '/quiz/' + sample[0] + '.webp';
      photo.source = retry ? undefined : { sample_photo_id: sample[0] };
    } else {
      const path = photo.source?.draft_photo_key;
      if (
        !retry &&
        (!path?.startsWith('drafts/' + id + '/') || !/^drafts\/[\w-]+\/[\w-]+\.webp$/.test(path))
      )
        return;
      if (!/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(photo.url)) return { answers };
      photo.sample = undefined;
      photo.source = retry || !path ? undefined : { draft_photo_key: path };
    }
    return retry ? { answers, photo } : data;
  } catch {
    return;
  }
}

export function webpUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function editorialPreview() {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_EDITORIAL_URL ?? '');
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) return;
    if (
      url.protocol !== 'https:' &&
      !(process.env.NODE_ENV === 'development' && url.protocol === 'http:')
    )
      return;
    return url.origin + '/preview';
  } catch {
    return;
  }
}
