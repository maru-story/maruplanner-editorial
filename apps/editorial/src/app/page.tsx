import Link from 'next/link';
import { ApiHealthStatus } from '@/components/api-health-status';
import { getDefaultDesignTokens } from '@/lib/design-tokens';

const SAMPLE_ROUTES = [
  {
    href: '/tokens-preview',
    label: 'Editorial Token & Photo Showcase',
    route: '/tokens-preview · Fase 2 Prep',
  },
  { href: '/demo-couple', label: 'Event Invitation Stub', route: '/[eventSlug] · ISR 10s' },
  {
    href: '/demo-couple/budi-santoso',
    label: 'Personalized Guest Stub',
    route: '/[eventSlug]/[guestSlug] · ISR 10s',
  },
  {
    href: '/preview/sample-token',
    label: 'Guarded Live Preview Stub',
    route: '/preview/[previewToken] · Dynamic',
  },
] as const;

export default function EditorialHomePage() {
  const tokens = getDefaultDesignTokens();
  const swatches = [
    { name: 'Background', value: tokens.palette.background },
    { name: 'Surface', value: tokens.palette.surface },
    { name: 'Primary', value: tokens.palette.primary },
    { name: 'Accent', value: tokens.palette.accent },
    { name: 'Text Primary', value: tokens.palette.text_primary },
    { name: 'Text Muted', value: tokens.palette.text_muted },
  ];

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-between px-6 py-12 sm:px-10 sm:py-16">
      <div className="space-y-12">
        <header className="border-b border-current/15 pb-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <p className="font-accent text-[11px] uppercase tracking-[0.22em] text-[var(--mp-accent)]">
              Maruplanner Editorial · Fase 0
            </p>
            <p className="font-accent text-[11px] uppercase tracking-[0.16em] opacity-75">
              Port 3002 · maruplanner.my.id/&lt;slug&gt;
            </p>
          </div>
          <h1 className="font-display mt-5 text-4xl font-normal leading-[1.08] tracking-[-0.01em] sm:text-6xl">
            Editorial renderer shell, validated against DesignTokens v{tokens.schema_version}.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed opacity-80">
            Path-routed invitation surface consuming shared Zod v1 tokens with CSS custom
            properties. Composable Section Engine and full Art Direction layouts follow in Fase 2.
          </p>
        </header>

        <ApiHealthStatus />

        <section aria-labelledby="active-preset-heading" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-current/15 pb-2">
            <h2
              id="active-preset-heading"
              className="font-accent text-xs uppercase tracking-[0.18em] opacity-75"
            >
              Validated Sample Preset ({tokens.art_direction})
            </h2>
            <span className="font-accent text-xs opacity-75">
              WCAG {tokens.palette.contrast.wcag_level} ·{' '}
              {tokens.palette.contrast.text_on_background}:1
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {swatches.map((swatch) => (
              <div
                key={swatch.name}
                className="border border-current/15 bg-[var(--mp-background)] p-3.5"
              >
                <div
                  aria-hidden="true"
                  className="h-10 w-full border border-current/15"
                  style={{ backgroundColor: swatch.value }}
                />
                <p className="mt-2.5 text-xs font-medium">{swatch.name}</p>
                <p className="font-accent text-[11px] uppercase opacity-75">{swatch.value}</p>
              </div>
            ))}
          </div>

          <dl className="grid gap-3 border border-current/15 bg-[var(--mp-surface)] p-4 text-xs sm:grid-cols-3">
            <div>
              <dt className="font-accent uppercase tracking-[0.14em] opacity-70">Visual Pacing</dt>
              <dd className="mt-1 font-medium">{tokens.visual_pacing}</dd>
            </div>
            <div>
              <dt className="font-accent uppercase tracking-[0.14em] opacity-70">Event Format</dt>
              <dd className="mt-1 font-medium">{tokens.event_format}</dd>
            </div>
            <div>
              <dt className="font-accent uppercase tracking-[0.14em] opacity-70">Typography</dt>
              <dd className="mt-1 font-medium">
                {tokens.typography.heading_family} / {tokens.typography.body_family}
              </dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="route-stubs-heading" className="space-y-4">
          <h2
            id="route-stubs-heading"
            className="border-b border-current/15 pb-2 font-accent text-xs uppercase tracking-[0.18em] opacity-75"
          >
            Charter v1 Route Stubs
          </h2>
          <ul className="space-y-2.5">
            {SAMPLE_ROUTES.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="flex flex-wrap items-baseline justify-between gap-2 border border-current/15 px-4 py-3.5 transition-colors hover:bg-[var(--mp-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mp-accent)]"
                >
                  <span className="font-display text-2xl">{item.label}</span>
                  <span className="font-accent text-xs opacity-75">
                    {item.href} · {item.route}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <footer className="mt-12 border-t border-current/15 pt-5 font-accent text-[11px] uppercase tracking-[0.14em] opacity-75">
        maruplanner.my.id · Isolated from wedding-ecosystem-invitation
      </footer>
    </main>
  );
}
