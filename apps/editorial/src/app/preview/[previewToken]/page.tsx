import { Magazine } from '@/components/magazine';
import Link from 'next/link';
import { ApiHealthStatus } from '@/components/api-health-status';
import { getDefaultDesignTokens } from '@/lib/design-tokens';

export const dynamic = 'force-dynamic';

interface PreviewPageProps {
  params: Promise<{ previewToken: string }>;
}

export default async function GuardedPreviewStubPage({ params }: PreviewPageProps) {
  const { previewToken } = await params;
  if (previewToken === 'nadia-aris' || previewToken === 'ayu-bima')
    return <Magazine slug={previewToken} preview watermark_enabled={previewToken === 'ayu-bima'} />;
  const tokens = getDefaultDesignTokens();

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-between px-6 py-12 sm:px-10 sm:py-16">
      <div className="space-y-10">
        <header className="border-b border-current/15 pb-8">
          <p className="font-accent text-[11px] uppercase tracking-[0.22em] text-[var(--mp-accent)]">
            Guarded Live Preview Stub · Dynamic (no cache)
          </p>
          <h1 className="font-display mt-4 text-4xl font-normal leading-[1.08] sm:text-5xl">
            Live preview surface reserved for Fase 2–3.
          </h1>
          <p className="mt-4 font-accent text-xs opacity-75">
            Token: {previewToken} · Preset: {tokens.art_direction} · Schema v{tokens.schema_version}
          </p>
        </header>

        <section className="border border-current/15 bg-[var(--mp-surface)] p-6">
          <p className="font-accent text-[11px] uppercase tracking-[0.18em] opacity-75">
            Preview Boundary
          </p>
          <p className="mt-3 text-sm leading-relaxed opacity-85">
            Dynamic route configured with <code className="font-accent">force-dynamic</code> for
            pre-payment QuizSession previews (Loading Screen, Welcome Cover, and 3–4 guarded core
            sections before paywall).
          </p>
        </section>

        <ApiHealthStatus />
      </div>

      <footer className="mt-12 flex items-center justify-between border-t border-current/15 pt-5 font-accent text-xs">
        <Link href="/" className="underline underline-offset-4 hover:text-[var(--mp-accent)]">
          Back to Editorial Shell
        </Link>
        <span className="opacity-70">Dynamic SSR</span>
      </footer>
    </main>
  );
}
