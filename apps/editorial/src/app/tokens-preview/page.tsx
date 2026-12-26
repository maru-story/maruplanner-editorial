import type { Metadata } from 'next';
import { fetchUnsplashEditorialSamples } from '@maruplanner/design-tokens';
import { TokensPreviewShowcase } from '@/components/tokens-preview-showcase';

export const metadata: Metadata = {
  title: 'Maruplanner Editorial: Token Layer & Sampel Foto',
  description:
    'Pratinjau sistem token desain, tipografi editorial, rasio kontras WCAG, dan foto sampel Unsplash untuk Maruplanner v1.',
};

export const dynamic = 'force-dynamic';

export default async function TokensPreviewPage() {
  const sampleResult = await fetchUnsplashEditorialSamples();

  return (
    <TokensPreviewShowcase
      photos={sampleResult.photos}
      photoSource={sampleResult.source}
      fallbackReason={sampleResult.fallback_reason}
    />
  );
}
