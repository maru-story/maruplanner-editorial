import { z } from 'zod';
import { ArtDirectionSchema, type ArtDirection } from './schema.js';

export const UNSPLASH_UTM_SOURCE = 'maruplanner';
export const UNSPLASH_UTM_MEDIUM = 'referral';
export const UNSPLASH_MAX_WIDTH = 1200;
export const UNSPLASH_DEFAULT_QUALITY = 80;

export const EditorialSamplePhotoSchema = z.object({
  id: z.string().min(1),
  art_direction: ArtDirectionSchema,
  title: z.string().min(1),
  photographer_name: z.string().min(1),
  photographer_url: z.string().url(),
  unsplash_url: z.string().url(),
  raw_image_url: z.string().url(),
  alt_text: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  aspect_ratio: z.string().min(1),
});

export type EditorialSamplePhoto = z.infer<typeof EditorialSamplePhotoSchema>;

export interface OptimizeUnsplashOptions {
  width?: number;
  quality?: number;
  fit?: 'crop' | 'max' | 'clip';
}

export interface SamplePhotoFetchResult {
  source: 'unsplash_api' | 'curated_fallback';
  photos: EditorialSamplePhoto[];
  fallback_reason?: 'missing_access_key' | 'api_error' | 'empty_results' | 'client_runtime';
}

export interface FetchUnsplashSamplesOptions {
  accessKey?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export function withUnsplashAttributionUtm(rawUrl: string): string {
  const url = new URL(rawUrl);
  url.searchParams.set('utm_source', UNSPLASH_UTM_SOURCE);
  url.searchParams.set('utm_medium', UNSPLASH_UTM_MEDIUM);
  return url.toString();
}

export function optimizeUnsplashUrl(
  rawUrl: string,
  options: OptimizeUnsplashOptions = {},
): string {
  const url = new URL(rawUrl);
  const requestedWidth = options.width ?? UNSPLASH_MAX_WIDTH;
  const clampedWidth = Math.max(1, Math.min(UNSPLASH_MAX_WIDTH, Math.round(requestedWidth)));
  const requestedQuality = options.quality ?? UNSPLASH_DEFAULT_QUALITY;
  const clampedQuality = Math.max(1, Math.min(100, Math.round(requestedQuality)));

  url.searchParams.set('auto', 'format');
  url.searchParams.set('fit', options.fit ?? 'crop');
  url.searchParams.set('w', String(clampedWidth));
  url.searchParams.set('q', String(clampedQuality));
  return url.toString();
}

export const CURATED_UNSPLASH_SAMPLE_PHOTOS: readonly EditorialSamplePhoto[] = [
  {
    id: 'BOhDR9n4u2s',
    art_direction: 'editorial_magazine',
    title: 'Veil & Quiet Portrait',
    photographer_name: 'Nathan Dumlao',
    photographer_url: 'https://unsplash.com/@nate_dumlao?utm_source=maruplanner&utm_medium=referral',
    unsplash_url:
      'https://unsplash.com/photos/woman-touching-chest-of-man-BOhDR9n4u2s?utm_source=maruplanner&utm_medium=referral',
    raw_image_url: 'https://images.unsplash.com/photo-1519741196428-6a2175fa2557',
    alt_text:
      'Potret dekat mempelai pria dan wanita di bawah tudung pengantin dengan pencahayaan editorial lembut',
    width: 4480,
    height: 6720,
    aspect_ratio: '2/3',
  },
  {
    id: 'Ygbd3Jkj5BE',
    art_direction: 'modern_gallery',
    title: 'Negative Space Studio',
    photographer_name: 'JAN Pictures',
    photographer_url: 'https://unsplash.com/@janpictures?utm_source=maruplanner&utm_medium=referral',
    unsplash_url:
      'https://unsplash.com/photos/man-in-black-suit-kissing-woman-in-white-wedding-dress-Ygbd3Jkj5BE?utm_source=maruplanner&utm_medium=referral',
    raw_image_url: 'https://images.unsplash.com/photo-1620315412781-52fbd9ea9bbe',
    alt_text:
      'Pasangan pengantin berdiri saling berhadapan sambil bergandengan tangan di ruang studio putih minimalis',
    width: 5905,
    height: 3937,
    aspect_ratio: '3/2',
  },
  {
    id: 'IfjHaIoAoqE',
    art_direction: 'cinema',
    title: 'Golden Ridge Widescreen',
    photographer_name: 'Foto Pettine',
    photographer_url: 'https://unsplash.com/@fotopettine?utm_source=maruplanner&utm_medium=referral',
    unsplash_url:
      'https://unsplash.com/photos/a-bride-and-groom-walking-on-a-hill-IfjHaIoAoqE?utm_source=maruplanner&utm_medium=referral',
    raw_image_url: 'https://images.unsplash.com/photo-1532712938310-34cb3982ef74',
    alt_text:
      'Pasangan pengantin berjalan bergandengan tangan melintasi bukit padang rumput pada cahaya senja sinematik',
    width: 5184,
    height: 3456,
    aspect_ratio: '3/2',
  },
  {
    id: 'rQSauuUzx0w',
    art_direction: 'music_vinyl',
    title: 'Golden Hour Analog Sleeve',
    photographer_name: 'Anna Vi',
    photographer_url:
      'https://unsplash.com/@anna_vi_travel?utm_source=maruplanner&utm_medium=referral',
    unsplash_url:
      'https://unsplash.com/photos/wedded-couple-face-to-face-with-each-other-on-grass-field-during-golden-hour-rQSauuUzx0w?utm_source=maruplanner&utm_medium=referral',
    raw_image_url: 'https://images.unsplash.com/photo-1547911139-c06c87da7115',
    alt_text:
      'Pasangan pengantin saling menatap hangat di padang rumput bermandikan cahaya matahari sore bernuansa film analog',
    width: 4104,
    height: 2736,
    aspect_ratio: '3/2',
  },
] as const;

interface UnsplashApiPhotoItem {
  id?: string;
  description?: string | null;
  alt_description?: string | null;
  width?: number;
  height?: number;
  urls?: { raw?: string };
  links?: { html?: string };
  user?: { name?: string; links?: { html?: string } };
}

function formatAspectRatio(width: number, height: number): string {
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const divisor = gcd(width, height);
  const w = Math.round(width / divisor);
  const h = Math.round(height / divisor);
  if (w > 20 || h > 20) {
    return width >= height ? '3/2' : '2/3';
  }
  return `${w}/${h}`;
}

function normalizeApiPhoto(
  item: UnsplashApiPhotoItem,
  artDirection: ArtDirection,
): EditorialSamplePhoto | null {
  const rawUrl = item.urls?.raw;
  const photoHtml = item.links?.html;
  const photographerHtml = item.user?.links?.html;
  if (!item.id || !rawUrl || !photoHtml || !photographerHtml || !item.user?.name) {
    return null;
  }

  const width = item.width && item.width > 0 ? Math.round(item.width) : 1200;
  const height = item.height && item.height > 0 ? Math.round(item.height) : 800;
  const altText = (item.alt_description || item.description || 'Editorial wedding couple portrait').trim();

  const parsed = EditorialSamplePhotoSchema.safeParse({
    id: item.id,
    art_direction: artDirection,
    title: altText.slice(0, 64),
    photographer_name: item.user.name.trim(),
    photographer_url: withUnsplashAttributionUtm(photographerHtml),
    unsplash_url: withUnsplashAttributionUtm(photoHtml),
    raw_image_url: rawUrl,
    alt_text: altText,
    width,
    height,
    aspect_ratio: formatAspectRatio(width, height),
  });

  return parsed.success ? parsed.data : null;
}

function curatedFallback(
  reason: NonNullable<SamplePhotoFetchResult['fallback_reason']>,
): SamplePhotoFetchResult {
  return {
    source: 'curated_fallback',
    photos: [...CURATED_UNSPLASH_SAMPLE_PHOTOS],
    fallback_reason: reason,
  };
}

function mapApiResultsToSamples(results: UnsplashApiPhotoItem[]): EditorialSamplePhoto[] | null {
  const directions = ArtDirectionSchema.options;
  const byDirection = new Map<ArtDirection, EditorialSamplePhoto>();

  for (let i = 0; i < directions.length; i += 1) {
    const direction = directions[i]!;
    const item = results[i];
    const normalized = item ? normalizeApiPhoto(item, direction) : null;
    if (normalized) {
      byDirection.set(direction, normalized);
    }
  }

  if (byDirection.size === 0) {
    return null;
  }

  return directions.map(
    (direction, index) => byDirection.get(direction) ?? CURATED_UNSPLASH_SAMPLE_PHOTOS[index]!,
  );
}

function readServerEnv(name: string): string | undefined {
  const runtime = globalThis as { process?: { env?: Record<string, string | undefined> } };
  return runtime.process?.env?.[name];
}

export async function fetchUnsplashEditorialSamples(
  options: FetchUnsplashSamplesOptions = {},
): Promise<SamplePhotoFetchResult> {
  if (typeof window !== 'undefined') {
    return curatedFallback('client_runtime');
  }

  const accessKey = (options.accessKey ?? readServerEnv('UNSPLASH_ACCESS_KEY') ?? '').trim();
  if (!accessKey) {
    return curatedFallback('missing_access_key');
  }

  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  const endpoint =
    'https://api.unsplash.com/search/photos?query=editorial+wedding+couple&per_page=4&content_filter=high';

  try {
    const response = await fetchFn(endpoint, {
      headers: { Authorization: `Client-ID ${accessKey}`, 'Accept-Version': 'v1' },
      signal: AbortSignal.timeout(options.timeoutMs ?? 5000),
    });
    if (!response.ok) {
      return curatedFallback('api_error');
    }

    const payload = (await response.json()) as { results?: UnsplashApiPhotoItem[] };
    const mapped = mapApiResultsToSamples(Array.isArray(payload.results) ? payload.results : []);
    return mapped ? { source: 'unsplash_api', photos: mapped } : curatedFallback('empty_results');
  } catch {
    return curatedFallback('api_error');
  }
}
