import {
  ArtDirectionSchema,
  DEFAULT_DESIGN_TOKENS_V1,
  DesignTokensV1Schema,
} from '@maruplanner/design-tokens';
import { ApiHealthStatus } from '@/components/api-health-status';

const ART_DIRECTION_LABELS: Record<(typeof ArtDirectionSchema.options)[number], string> = {
  'editorial-magazine': 'Editorial Magazine',
  'modern-gallery': 'Modern Gallery',
  cinema: 'Cinema',
  'music-vinyl': 'Music / Vinyl',
};

export default function StudioHomePage() {
  const defaultTokens = DesignTokensV1Schema.parse(DEFAULT_DESIGN_TOKENS_V1);
  const editorialUrl = (
    process.env.NEXT_PUBLIC_EDITORIAL_URL || 'http://localhost:3002'
  ).replace(/\/+$/, '');

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-between px-6 py-12 sm:px-10 sm:py-16">
      <div className="space-y-12">
        <header className="border-b border-[#d9d0c3] pb-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <p className="font-mono-label text-[11px] uppercase tracking-[0.22em] text-[#8c5a3c]">
              Maruplanner Studio · Fase 0
            </p>
            <p className="font-mono-label text-[11px] uppercase tracking-[0.16em] text-[#57534e]">
              Port 3001 · Schema v{defaultTokens.schemaVersion}
            </p>
          </div>
          <h1 className="font-display mt-5 text-4xl font-normal leading-[1.08] tracking-[-0.01em] text-[#1c1917] sm:text-6xl">
            Editorial wedding direction, built on deterministic design tokens.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#57534e]">
            Foundation shell for the Maruplanner v1 Quiz Funnel. Shared Zod v1 design tokens and
            read-only API health wiring are active; full 5-step Quiz Funnel flows follow in Fase 3.
          </p>
        </header>

        <ApiHealthStatus />

        <section aria-labelledby="locked-directions-heading" className="space-y-4">
          <div className="flex items-baseline justify-between border-b border-[#d9d0c3] pb-2">
            <h2
              id="locked-directions-heading"
              className="font-mono-label text-xs uppercase tracking-[0.18em] text-[#57534e]"
            >
              Locked Charter v1 Art Directions
            </h2>
            <span className="font-mono-label text-xs text-[#57534e]">
              Default: {defaultTokens.artDirection}
            </span>
          </div>
          <ol className="grid gap-3 sm:grid-cols-2">
            {ArtDirectionSchema.options.map((direction, index) => (
              <li
                key={direction}
                className="flex items-baseline justify-between border border-[#d9d0c3] bg-[#faf7f2] px-4 py-3.5"
              >
                <span className="font-display text-2xl text-[#1c1917]">
                  {ART_DIRECTION_LABELS[direction]}
                </span>
                <span className="font-mono-label text-[11px] uppercase tracking-[0.14em] text-[#57534e]">
                  0{index + 1} · {direction}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section
          aria-labelledby="renderer-links-heading"
          className="flex flex-wrap items-center justify-between gap-4 border-t border-[#d9d0c3] pt-6"
        >
          <div>
            <h2
              id="renderer-links-heading"
              className="font-mono-label text-xs uppercase tracking-[0.18em] text-[#57534e]"
            >
              Editorial Renderer Surface
            </h2>
            <p className="mt-1 text-sm text-[#57534e]">
              Inspect ISR route stubs and guarded preview wiring on port 3002.
            </p>
          </div>
          <a
            href={editorialUrl}
            className="border border-[#1c1917] bg-[#1c1917] px-4 py-2 font-mono-label text-xs uppercase tracking-[0.16em] text-[#faf7f2] transition-colors hover:bg-[#8c5a3c] hover:border-[#8c5a3c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8c5a3c]"
          >
            Open Editorial ({editorialUrl.replace(/^https?:\/\//, '')})
          </a>
        </section>
      </div>

      <footer className="mt-12 border-t border-[#d9d0c3] pt-5 font-mono-label text-[11px] uppercase tracking-[0.14em] text-[#57534e]">
        maruplanner.my.id · Option C Architecture · Read-only Fase 0 Shell
      </footer>
    </main>
  );
}
