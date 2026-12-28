import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ArtDirectionSchema,
  CURATED_UNSPLASH_SAMPLE_PHOTOS,
  EditorialSamplePhotoSchema,
  UNSPLASH_MAX_WIDTH,
  UNSPLASH_UTM_MEDIUM,
  UNSPLASH_UTM_SOURCE,
  fetchUnsplashEditorialSamples,
  optimizeUnsplashUrl,
} from './index.js';

function getEnvRecord(): Record<string, string | undefined> {
  const runtime = globalThis as { process?: { env?: Record<string, string | undefined> } };
  return runtime.process?.env ?? {};
}

describe('Unsplash Editorial Sample Photo Pipeline', () => {
  const originalEnvKey = getEnvRecord().UNSPLASH_ACCESS_KEY;

  afterEach(() => {
    const env = getEnvRecord();
    if (originalEnvKey === undefined) {
      delete env.UNSPLASH_ACCESS_KEY;
    } else {
      env.UNSPLASH_ACCESS_KEY = originalEnvKey;
    }
    vi.restoreAllMocks();
  });

  it('validates all 4 curated Unsplash sample photos and TOS attribution metadata', () => {
    expect(CURATED_UNSPLASH_SAMPLE_PHOTOS).toHaveLength(4);

    const coveredDirections = new Set<string>();
    for (const photo of CURATED_UNSPLASH_SAMPLE_PHOTOS) {
      const parsed = EditorialSamplePhotoSchema.safeParse(photo);
      expect(parsed.success).toBe(true);
      coveredDirections.add(photo.art_direction);

      const photographerUrl = new URL(photo.photographer_url);
      expect(photographerUrl.searchParams.get('utm_source')).toBe(UNSPLASH_UTM_SOURCE);
      expect(photographerUrl.searchParams.get('utm_medium')).toBe(UNSPLASH_UTM_MEDIUM);

      const unsplashUrl = new URL(photo.unsplash_url);
      expect(unsplashUrl.searchParams.get('utm_source')).toBe(UNSPLASH_UTM_SOURCE);
      expect(unsplashUrl.searchParams.get('utm_medium')).toBe(UNSPLASH_UTM_MEDIUM);

      expect(photo.raw_image_url.startsWith('https://images.unsplash.com/')).toBe(true);
      expect(photo.width).toBeGreaterThan(0);
      expect(photo.height).toBeGreaterThan(0);
      expect(photo.alt_text.length).toBeGreaterThan(10);
    }

    expect(coveredDirections).toEqual(new Set(ArtDirectionSchema.options));
  });

  it('strictly clamps width <= 1200 and applies mobile WebView optimization params', () => {
    const base = 'https://images.unsplash.com/photo-1519741196428-6a2175fa2557';

    const defaultOptimized = new URL(optimizeUnsplashUrl(base));
    expect(defaultOptimized.searchParams.get('auto')).toBe('format');
    expect(defaultOptimized.searchParams.get('fit')).toBe('crop');
    expect(defaultOptimized.searchParams.get('w')).toBe(String(UNSPLASH_MAX_WIDTH));
    expect(defaultOptimized.searchParams.get('q')).toBe('80');

    const clampedHigh = new URL(optimizeUnsplashUrl(base, { width: 4000, quality: 95 }));
    expect(clampedHigh.searchParams.get('w')).toBe('1200');
    expect(clampedHigh.searchParams.get('q')).toBe('95');

    const mobileNarrow = new URL(optimizeUnsplashUrl(base, { width: 780 }));
    expect(mobileNarrow.searchParams.get('w')).toBe('780');
    expect(mobileNarrow.searchParams.get('q')).toBe('80');
  });

  it('returns curated fallback seamlessly when UNSPLASH_ACCESS_KEY is unset', async () => {
    delete getEnvRecord().UNSPLASH_ACCESS_KEY;
    const mockFetch = vi.fn();

    const result = await fetchUnsplashEditorialSamples({
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    expect(result.source).toBe('curated_fallback');
    expect(result.fallback_reason).toBe('missing_access_key');
    expect(result.photos).toHaveLength(4);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('maps live Unsplash API responses into typed EditorialSamplePhoto[] when access key is set', async () => {
    const mockResponse = {
      ok: true,
      json: async () => ({
        results: [
          {
            id: 'api_photo_1',
            alt_description: 'Bride and groom editorial frame one',
            width: 3600,
            height: 5400,
            urls: { raw: 'https://images.unsplash.com/photo-test-1' },
            links: { html: 'https://unsplash.com/photos/api_photo_1' },
            user: {
              name: 'Studio Satu',
              links: { html: 'https://unsplash.com/@studiosatu' },
            },
          },
          {
            id: 'api_photo_2',
            alt_description: 'Minimalist gallery wedding couple two',
            width: 4800,
            height: 3200,
            urls: { raw: 'https://images.unsplash.com/photo-test-2' },
            links: { html: 'https://unsplash.com/photos/api_photo_2' },
            user: {
              name: 'Studio Dua',
              links: { html: 'https://unsplash.com/@studiodua' },
            },
          },
          {
            id: 'api_photo_3',
            alt_description: 'Cinema golden light couple three',
            width: 5000,
            height: 3333,
            urls: { raw: 'https://images.unsplash.com/photo-test-3' },
            links: { html: 'https://unsplash.com/photos/api_photo_3' },
            user: {
              name: 'Studio Tiga',
              links: { html: 'https://unsplash.com/@studiotiga' },
            },
          },
          {
            id: 'api_photo_4',
            alt_description: 'Analog film couple four',
            width: 4000,
            height: 2667,
            urls: { raw: 'https://images.unsplash.com/photo-test-4' },
            links: { html: 'https://unsplash.com/photos/api_photo_4' },
            user: {
              name: 'Studio Empat',
              links: { html: 'https://unsplash.com/@studioempat' },
            },
          },
        ],
      }),
    };

    const accessKey = 'test-key-from-mock';
    const mockFetch = vi.fn().mockResolvedValue(mockResponse);

    const result = await fetchUnsplashEditorialSamples({
      accessKey,
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBe(
      `Client-ID ${accessKey}`,
    );

    expect(result.source).toBe('unsplash_api');
    expect(result.photos).toHaveLength(4);
    expect(result.photos[0]?.id).toBe('api_photo_1');
    expect(result.photos[0]?.art_direction).toBe('editorial_magazine');
    expect(result.photos[0]?.photographer_url).toContain('utm_source=maruplanner');
    expect(result.photos[0]?.unsplash_url).toContain('utm_medium=referral');
    expect(result.photos[0]?.aspect_ratio).toBe('2/3');
  });

  it('falls back cleanly when Unsplash API returns HTTP error or throws network/timeout error', async () => {
    const rateLimitedFetch = vi.fn().mockResolvedValue({ ok: false, status: 403 });
    const rateLimited = await fetchUnsplashEditorialSamples({
      accessKey: 'test-key-rate-limit',
      fetchImpl: rateLimitedFetch as unknown as typeof fetch,
    });
    expect(rateLimited.source).toBe('curated_fallback');
    expect(rateLimited.fallback_reason).toBe('api_error');
    expect(rateLimited.photos).toHaveLength(4);

    const timeoutFetch = vi.fn().mockRejectedValue(new DOMException('Timeout', 'TimeoutError'));
    const timedOut = await fetchUnsplashEditorialSamples({
      accessKey: 'test-key-timeout',
      fetchImpl: timeoutFetch as unknown as typeof fetch,
    });
    expect(timedOut.source).toBe('curated_fallback');
    expect(timedOut.fallback_reason).toBe('api_error');
    expect(timedOut.photos).toHaveLength(4);
  });
});
