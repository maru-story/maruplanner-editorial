import { Magazine } from '@/components/magazine';
import Link from 'next/link';
import { ApiHealthStatus } from '@/components/api-health-status';
import { formatSlugLabel, getDefaultDesignTokens } from '@/lib/design-tokens';

export const revalidate = 10;

interface EventPageProps {
  params: Promise<{ eventSlug: string }>;
}

export default async function EventInvitationStubPage({ params }: EventPageProps) {
  const { eventSlug } = await params;
  if (eventSlug === 'nadia-aris' || eventSlug === 'ayu-bima')
    return (
      <Magazine slug={eventSlug} preview={false} watermark_enabled={eventSlug === 'nadia-aris'} />
    );
  const tokens = getDefaultDesignTokens();
  const displayTitle = formatSlugLabel(eventSlug);

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-between px-6 py-12 sm:px-10 sm:py-16">
      <div className="space-y-10">
        <header className="border-b border-current/15 pb-8">
          <p className="font-accent text-[11px] uppercase tracking-[0.22em] text-[var(--mp-accent)]">
            Event Route Stub · ISR (revalidate = 10s)
          </p>
          <h1 className="font-display mt-4 text-5xl font-normal leading-[1.05] sm:text-6xl">
            {displayTitle}
          </h1>
          <p className="mt-4 font-accent text-xs opacity-75">
            Slug: /{eventSlug} · Direction: {tokens.art_direction} · Pacing: {tokens.visual_pacing}
          </p>
        </header>

        <section className="border border-current/15 bg-[var(--mp-surface)] p-6">
          <p className="font-accent text-[11px] uppercase tracking-[0.18em] opacity-75">
            Fase 0 Invitation Shell
          </p>
          <p className="mt-3 text-sm leading-relaxed opacity-85">
            DesignTokensV1 preset validated and applied via CSS custom properties. Full Composable
            Section Engine rendering for public wedding slugs arrives in Fase 2.
          </p>
        </section>

        <ApiHealthStatus />
      </div>

      <footer className="mt-12 flex items-center justify-between border-t border-current/15 pt-5 font-accent text-xs">
        <Link href="/" className="underline underline-offset-4 hover:text-[var(--mp-accent)]">
          Back to Editorial Shell
        </Link>
        <span className="opacity-70">WCAG {tokens.palette.contrast.wcag_level}</span>
      </footer>
    </main>
  );
}
