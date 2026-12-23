import Link from 'next/link';
import { ApiHealthStatus } from '@/components/api-health-status';
import { formatSlugLabel, getDefaultDesignTokens } from '@/lib/design-tokens';

export const revalidate = 10;

interface GuestPageProps {
  params: Promise<{ eventSlug: string; guestSlug: string }>;
}

export default async function PersonalizedGuestStubPage({ params }: GuestPageProps) {
  const { eventSlug, guestSlug } = await params;
  const tokens = getDefaultDesignTokens();
  const eventTitle = formatSlugLabel(eventSlug);
  const guestName = formatSlugLabel(guestSlug);

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-between px-6 py-12 sm:px-10 sm:py-16">
      <div className="space-y-10">
        <header className="border-b border-current/15 pb-8">
          <p className="font-accent text-[11px] uppercase tracking-[0.22em] text-[var(--mp-accent)]">
            Personalized Guest Stub · ISR (revalidate = 10s)
          </p>
          <p className="mt-4 font-accent text-xs uppercase tracking-[0.18em] opacity-75">
            Dear {guestName}
          </p>
          <h1 className="font-display mt-2 text-5xl font-normal leading-[1.05] sm:text-6xl">
            {eventTitle}
          </h1>
          <p className="mt-4 font-accent text-xs opacity-75">
            Path: /{eventSlug}/{guestSlug} · Format: {tokens.event_format}
          </p>
        </header>

        <section className="border border-current/15 bg-[var(--mp-surface)] p-6">
          <p className="font-accent text-[11px] uppercase tracking-[0.18em] opacity-75">
            Guest-Targeted Route Ready
          </p>
          <p className="mt-3 text-sm leading-relaxed opacity-85">
            Personalized guest slug routing is wired on DesignTokens v{tokens.schema_version} (
            {tokens.art_direction}). Guest RSVP and QR check-in payload hydration connect in Fase 2
            and Fase 6.
          </p>
        </section>

        <ApiHealthStatus />
      </div>

      <footer className="mt-12 flex items-center justify-between border-t border-current/15 pt-5 font-accent text-xs">
        <Link
          href={`/${eventSlug}`}
          className="underline underline-offset-4 hover:text-[var(--mp-accent)]"
        >
          View Event Stub (/{eventSlug})
        </Link>
        <Link href="/" className="underline underline-offset-4 hover:text-[var(--mp-accent)]">
          Editorial Home
        </Link>
      </footer>
    </main>
  );
}
