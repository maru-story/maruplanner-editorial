'use client';

/* eslint-disable @next/next/no-img-element -- Unsplash URLs are pre-optimized via optimizeUnsplashUrl (w<=1200, auto=format, fit=crop, q=80) for mobile WhatsApp WebView performance. */

import { useState, type CSSProperties } from 'react';
import Link from 'next/link';
import {
  ArtDirectionSchema,
  TYPOGRAPHY_PRESETS,
  VisualPacingSchema,
  applyVisualPacing,
  generateCssBlock,
  generateCssVariables,
  getArtDirectionPreset,
  optimizeUnsplashUrl,
  validateTokenContrast,
  type ArtDirection,
  type EditorialSamplePhoto,
  type SamplePhotoFetchResult,
  type VisualPacing,
} from '@maruplanner/design-tokens';

interface TokensPreviewShowcaseProps {
  photos: EditorialSamplePhoto[];
  photoSource: SamplePhotoFetchResult['source'];
  fallbackReason?: SamplePhotoFetchResult['fallback_reason'];
}

const ART_DIRECTION_META: Record<
  ArtDirection,
  { label: string; issue: string; couple: string; location: string; date: string }
> = {
  editorial_magazine: {
    label: 'Editorial Magazine',
    issue: 'Edisi 01 · Cetak Editorial',
    couple: 'Nadia & Raka',
    location: 'Menteng, Jakarta Pusat',
    date: '14 November 2026',
  },
  modern_gallery: {
    label: 'Modern Gallery',
    issue: 'Edisi 02 · Ruang Kurasi',
    couple: 'Saras & Dimas',
    location: 'Kemang, Jakarta Selatan',
    date: '28 November 2026',
  },
  cinema: {
    label: 'Cinema',
    issue: 'Edisi 03 · Layar Lebar',
    couple: 'Kirana & Bagas',
    location: 'Ubud, Gianyar',
    date: '12 Desember 2026',
  },
  music_vinyl: {
    label: 'Music / Vinyl',
    issue: 'Edisi 04 · Piringan Analog',
    couple: 'Laras & Bumi',
    location: 'Ciumbuleuit, Bandung',
    date: '19 Desember 2026',
  },
};

const VISUAL_PACING_LABELS: Record<VisualPacing, { label: string; summary: string }> = {
  quiet_timeless: {
    label: 'Quiet & Timeless',
    summary: '360ms · transisi hening dan terukur',
  },
  warm_intimate: {
    label: 'Warm & Intimate',
    summary: '480ms · laju hangat dan tenang',
  },
  bold_kinetic: {
    label: 'Bold & Kinetic',
    summary: '260ms · ritme tegas dan responsif',
  },
};

function formatSourceNotice(
  source: SamplePhotoFetchResult['source'],
  fallbackReason?: SamplePhotoFetchResult['fallback_reason'],
): string {
  if (source === 'unsplash_api') {
    return 'Sumber foto: Unsplash API langsung (teroptimasi w<=1200, auto=format, q=80).';
  }
  if (fallbackReason === 'missing_access_key') {
    return 'Sumber foto: Katalog kurasi Unsplash (UNSPLASH_ACCESS_KEY belum diisi pada server).';
  }
  return 'Sumber foto: Katalog kurasi Unsplash (mode cadangan aktif).';
}

export function TokensPreviewShowcase({
  photos,
  photoSource,
  fallbackReason,
}: TokensPreviewShowcaseProps) {
  const [artDirection, setArtDirection] = useState<ArtDirection>('editorial_magazine');
  const [visualPacing, setVisualPacing] = useState<VisualPacing>('quiet_timeless');
  const [motionReplayKey, setMotionReplayKey] = useState(0);
  const [showCssOutput, setShowCssOutput] = useState(false);

  const basePreset = getArtDirectionPreset(artDirection);
  const activeTokens = applyVisualPacing(basePreset, visualPacing);
  const typographyPreset = TYPOGRAPHY_PRESETS[artDirection];
  const cssVars = generateCssVariables(activeTokens);
  const cssBlock = generateCssBlock(activeTokens, ':root');
  const contrastReport = validateTokenContrast(activeTokens);

  const meta = ART_DIRECTION_META[artDirection];
  const leadPhoto = photos.find((item) => item.art_direction === artDirection) ?? photos[0];
  const swatches = [
    { token: '--mp-background', label: 'Background', hex: activeTokens.palette.background },
    { token: '--mp-surface', label: 'Surface', hex: activeTokens.palette.surface },
    { token: '--mp-primary', label: 'Primary', hex: activeTokens.palette.primary },
    { token: '--mp-accent', label: 'Accent', hex: activeTokens.palette.accent },
    { token: '--mp-text-primary', label: 'Text Primary', hex: activeTokens.palette.text_primary },
    { token: '--mp-text-muted', label: 'Text Muted', hex: activeTokens.palette.text_muted },
  ];

  function handleSelectDirection(nextDirection: ArtDirection) {
    setArtDirection(nextDirection);
    setMotionReplayKey((count) => count + 1);
  }

  function handleSelectPacing(nextPacing: VisualPacing) {
    setVisualPacing(nextPacing);
    setMotionReplayKey((count) => count + 1);
  }

  return (
    <div
      style={cssVars as CSSProperties}
      data-art-direction={artDirection}
      data-visual-pacing={visualPacing}
      className="min-h-screen bg-[var(--mp-background)] text-[var(--mp-text-primary)] transition-colors duration-300"
    >
      <header className="border-b border-[var(--mp-border-hairline)]">
        <div className="mx-auto flex max-w-[var(--mp-container-max)] flex-wrap items-center justify-between gap-4 px-[var(--mp-mobile-safe-x)] py-4 sm:px-10">
          <Link
            href="/"
            className="font-display inline-flex min-h-[44px] items-center text-2xl tracking-[-0.01em] text-[var(--mp-text-primary)] hover:text-[var(--mp-accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--mp-accent)]"
          >
            Maruplanner
          </Link>

          <nav aria-label="Navigasi pratinjau token" className="flex items-center gap-0.5 sm:gap-2">
            <a
              href="#specimen"
              className="font-label inline-flex min-h-[44px] items-center px-2 text-[11px] uppercase tracking-[0.1em] text-[var(--mp-text-muted)] transition-colors hover:text-[var(--mp-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mp-accent)] sm:px-3 sm:text-xs sm:tracking-[0.12em]"
            >
              Spesimen
            </a>
            <a
              href="#kontras"
              className="font-label inline-flex min-h-[44px] items-center px-2 text-[11px] uppercase tracking-[0.1em] text-[var(--mp-text-muted)] transition-colors hover:text-[var(--mp-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mp-accent)] sm:px-3 sm:text-xs sm:tracking-[0.12em]"
            >
              Kontras
            </a>
            <a
              href="#sampel-foto"
              className="font-label inline-flex min-h-[44px] items-center px-2 text-[11px] uppercase tracking-[0.1em] text-[var(--mp-text-muted)] transition-colors hover:text-[var(--mp-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mp-accent)] sm:px-3 sm:text-xs sm:tracking-[0.12em]"
            >
              Sampel Foto
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[var(--mp-container-max)] px-[var(--mp-mobile-safe-x)] pb-[var(--mp-mobile-safe-bottom)] sm:px-10">
        <section
          aria-label="Kontrol arah seni dan tempo gerak"
          className="border-b border-[var(--mp-border-hairline)] py-6"
        >
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="font-label text-xs uppercase tracking-[0.12em] text-[var(--mp-text-muted)]">
                Arah Seni (DesignTokens v{activeTokens.schema_version})
              </p>
              <div
                role="tablist"
                aria-label="Pilih arah seni undangan"
                className="mt-3 flex flex-wrap gap-2"
              >
                {ArtDirectionSchema.options.map((direction) => {
                  const isActive = direction === artDirection;
                  return (
                    <button
                      key={direction}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectDirection(direction)}
                      className={`min-h-[44px] border px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mp-accent)] ${
                        isActive
                          ? 'border-[var(--mp-primary)] bg-[var(--mp-primary)] text-[var(--mp-background)]'
                          : 'border-[var(--mp-border-hairline)] bg-transparent text-[var(--mp-text-primary)] hover:border-[var(--mp-accent)] hover:bg-[var(--mp-surface)]'
                      }`}
                    >
                      {ART_DIRECTION_META[direction].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5">
              <p className="font-label text-xs uppercase tracking-[0.12em] text-[var(--mp-text-muted)]">
                Tempo Gerak (Visual Pacing)
              </p>
              <div
                role="group"
                aria-label="Pilih tempo gerak undangan"
                className="mt-3 flex flex-wrap gap-2"
              >
                {VisualPacingSchema.options.map((pacing) => {
                  const isActive = pacing === visualPacing;
                  return (
                    <button
                      key={pacing}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => handleSelectPacing(pacing)}
                      className={`min-h-[44px] border px-3.5 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mp-accent)] ${
                        isActive
                          ? 'border-[var(--mp-accent)] bg-[var(--mp-surface)] text-[var(--mp-text-primary)] underline decoration-[var(--mp-accent)] decoration-2 underline-offset-4'
                          : 'border-[var(--mp-border-hairline)] bg-transparent text-[var(--mp-text-muted)] hover:border-[var(--mp-text-primary)] hover:text-[var(--mp-text-primary)]'
                      }`}
                    >
                      {VISUAL_PACING_LABELS[pacing].label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section
          id="specimen"
          aria-labelledby="specimen-heading"
          className="border-b border-[var(--mp-border-hairline)] py-10 sm:py-16"
        >
          <div className="grid gap-10 lg:grid-cols-12 lg:items-stretch">
            <div key={motionReplayKey} className="mp-motion-cue lg:col-span-7 lg:pr-6">
              <p className="font-label text-xs uppercase tracking-[var(--mp-tracking-label)] text-[var(--mp-accent)]">
                {meta.issue} · {activeTokens.copy.cover_eyebrow}
              </p>

              <h1
                id="specimen-heading"
                className="font-display mt-5 font-normal text-[var(--mp-text-primary)]"
                style={{
                  fontSize: 'var(--mp-text-display)',
                  lineHeight: 'var(--mp-leading-display)',
                  letterSpacing: 'var(--mp-tracking-display)',
                }}
              >
                {meta.couple}
              </h1>

              <p
                className="mt-5 max-w-xl text-[var(--mp-text-primary)]"
                style={{
                  fontSize: 'var(--mp-text-h3)',
                  lineHeight: 'var(--mp-leading-heading)',
                }}
              >
                {activeTokens.copy.tagline}
              </p>

              <p
                className="mt-5 max-w-xl text-[var(--mp-text-muted)]"
                style={{
                  fontSize: 'var(--mp-text-body)',
                  lineHeight: 'var(--mp-leading-body)',
                }}
              >
                {activeTokens.copy.opening_note} {activeTokens.copy.story_intro}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMotionReplayKey((count) => count + 1)}
                  className="min-h-[44px] border border-[var(--mp-accent)] bg-[var(--mp-accent)] px-5 py-2.5 text-sm font-medium text-[var(--mp-background)] transition-opacity hover:opacity-90 active:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mp-text-primary)]"
                >
                  Putar Ulang Transisi Pacing
                </button>
                <a
                  href="#sampel-foto"
                  className="inline-flex min-h-[44px] items-center border border-[var(--mp-border-hairline)] px-5 py-2.5 text-sm font-medium text-[var(--mp-text-primary)] transition-colors hover:border-[var(--mp-text-primary)] hover:bg-[var(--mp-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mp-accent)]"
                >
                  Lihat 4 Foto Sampel
                </a>
              </div>

              <dl className="mt-10 grid grid-cols-2 gap-6 border-t border-[var(--mp-border-hairline)] pt-6 sm:grid-cols-3">
                <div>
                  <dt className="font-label text-xs uppercase tracking-[0.12em] text-[var(--mp-text-muted)]">
                    Tanggal
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium">{meta.date}</dd>
                </div>
                <div>
                  <dt className="font-label text-xs uppercase tracking-[0.12em] text-[var(--mp-text-muted)]">
                    Lokasi
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium">{meta.location}</dd>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <dt className="font-label text-xs uppercase tracking-[0.12em] text-[var(--mp-text-muted)]">
                    Ritme Gerak
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium">
                    {activeTokens.motion.duration_ms}ms · {activeTokens.motion.intensity}
                  </dd>
                </div>
              </dl>

              <div className="mt-8 border-t border-[var(--mp-border-hairline)] pt-6">
                <p className="font-label text-xs uppercase tracking-[0.12em] text-[var(--mp-text-muted)]">
                  Pasangan Tipografi · {typographyPreset.heading.family} + {typographyPreset.body.family}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[var(--mp-text-muted)]">
                  {typographyPreset.rationale}
                </p>

                <div className="mt-5 grid gap-3 border border-[var(--mp-border-hairline)] bg-[var(--mp-surface)] p-4 sm:grid-cols-3">
                  <div>
                    <p className="font-label text-[11px] uppercase tracking-[0.12em] text-[var(--mp-text-muted)]">
                      H1 Editorial
                    </p>
                    <p className="font-display mt-1 text-3xl leading-tight">Akad & Resepsi</p>
                  </div>
                  <div>
                    <p className="font-label text-[11px] uppercase tracking-[0.12em] text-[var(--mp-text-muted)]">
                      H2 Babak
                    </p>
                    <p className="font-display mt-1 text-2xl leading-tight">Kisah Perjalanan</p>
                  </div>
                  <div>
                    <p className="font-label text-[11px] uppercase tracking-[0.12em] text-[var(--mp-text-muted)]">
                      Paragraf Tubuh
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--mp-text-muted)]">
                      Skala cair clamp() menjaga kenyamanan baca pada browser WhatsApp.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              {leadPhoto ? (
                <div className="mp-photo-frame h-full overflow-hidden border border-[var(--mp-border-hairline)] bg-[var(--mp-surface)]">
                  <img
                    src={optimizeUnsplashUrl(leadPhoto.raw_image_url, { width: 1200 })}
                    alt={leadPhoto.alt_text}
                    width={leadPhoto.width}
                    height={leadPhoto.height}
                    fetchPriority="high"
                    className="mp-photo-zoom block aspect-[4/5] w-full object-cover lg:aspect-auto lg:h-full"
                  />
                </div>
              ) : (
                <div
                  role="status"
                  className="flex aspect-[4/5] items-center justify-center border border-[var(--mp-border-hairline)] bg-[var(--mp-surface)] p-6 text-center text-sm text-[var(--mp-text-muted)]"
                >
                  Foto sampel belum tersedia. Muat ulang halaman untuk mencoba kembali.
                </div>
              )}
            </div>
          </div>
        </section>

        <section
          id="kontras"
          aria-labelledby="contrast-heading"
          className="border-b border-[var(--mp-border-hairline)] py-10 sm:py-16"
        >
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2
                id="contrast-heading"
                className="font-display font-normal"
                style={{ fontSize: 'var(--mp-text-h2)', lineHeight: 'var(--mp-leading-heading)' }}
              >
                Validasi Kontras WCAG
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--mp-text-muted)]">
                Seluruh rasio dihitung langsung pada runtime dari hex palet aktif melalui rumus
                luminansi relatif WCAG 2.1.
              </p>

              <div className="mt-6 border border-[var(--mp-border-hairline)] bg-[var(--mp-surface)] p-5">
                <p className="font-label text-xs uppercase tracking-[0.12em] text-[var(--mp-text-muted)]">
                  Status Terhitung
                </p>
                <p className="font-display mt-2 text-3xl text-[var(--mp-text-primary)]" data-testid="wcag-verdict">
                  {contrastReport.pass ? `Lulus · WCAG ${contrastReport.wcag_level}` : 'Gagal WCAG'}
                </p>
                <p className="mt-2 text-xs text-[var(--mp-text-muted)]">
                  {VISUAL_PACING_LABELS[visualPacing].summary} · fallback{' '}
                  {activeTokens.motion.reduced_motion_fallback}
                </p>
              </div>
            </div>

            <div className="space-y-6 lg:col-span-8">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="border border-[var(--mp-border-hairline)] p-4">
                  <p className="font-label text-xs uppercase tracking-[0.12em] text-[var(--mp-text-muted)]">
                    Text / Background
                  </p>
                  <p className="font-display mt-2 text-3xl" data-testid="ratio-text-bg">
                    {contrastReport.ratios.text_on_background.toFixed(2)}:1
                  </p>
                  <p className="mt-1 text-xs text-[var(--mp-text-muted)]">Batas minimum 4.50:1</p>
                </div>

                <div className="border border-[var(--mp-border-hairline)] p-4">
                  <p className="font-label text-xs uppercase tracking-[0.12em] text-[var(--mp-text-muted)]">
                    Text / Surface
                  </p>
                  <p className="font-display mt-2 text-3xl" data-testid="ratio-text-surface">
                    {contrastReport.ratios.text_on_surface.toFixed(2)}:1
                  </p>
                  <p className="mt-1 text-xs text-[var(--mp-text-muted)]">Batas minimum 4.50:1</p>
                </div>

                <div className="border border-[var(--mp-border-hairline)] p-4">
                  <p className="font-label text-xs uppercase tracking-[0.12em] text-[var(--mp-text-muted)]">
                    Accent / Background
                  </p>
                  <p className="font-display mt-2 text-3xl" data-testid="ratio-accent-bg">
                    {contrastReport.ratios.accent_on_background.toFixed(2)}:1
                  </p>
                  <p className="mt-1 text-xs text-[var(--mp-text-muted)]">Batas minimum 3.00:1</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {swatches.map((swatch) => (
                  <div
                    key={swatch.token}
                    className="border border-[var(--mp-border-hairline)] bg-[var(--mp-background)] p-3"
                  >
                    <div
                      aria-hidden="true"
                      className="h-9 w-full border border-[var(--mp-border-hairline)]"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <p className="mt-2.5 text-xs font-medium">{swatch.label}</p>
                    <p className="mt-0.5 text-[11px] text-[var(--mp-text-muted)]">
                      {swatch.hex} · {swatch.token}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section
          id="sampel-foto"
          aria-labelledby="sample-gallery-heading"
          className="border-b border-[var(--mp-border-hairline)] py-10 sm:py-16"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2
                id="sample-gallery-heading"
                className="font-display font-normal"
                style={{ fontSize: 'var(--mp-text-h2)', lineHeight: 'var(--mp-leading-heading)' }}
              >
                Katalog Foto Sampel Prewedding
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--mp-text-muted)]">
                Empat foto terverifikasi untuk tombol Coba Pakai Foto Sampel pada langkah 2 kuis.
                Pilih salah satu bingkai untuk mengaktifkan arah seninya.
              </p>
            </div>
            <p className="text-xs text-[var(--mp-text-muted)]" data-testid="photo-source-status">
              {formatSourceNotice(photoSource, fallbackReason)}
            </p>
          </div>

          {photos.length === 0 ? (
            <div
              role="status"
              className="mt-8 border border-[var(--mp-border-hairline)] bg-[var(--mp-surface)] p-8 text-sm text-[var(--mp-text-muted)]"
            >
              Tidak ada foto sampel yang dimuat saat ini. Periksa koneksi jaringan atau konfigurasi
              server lalu muat ulang halaman.
            </div>
          ) : (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
              {photos.map((photo, index) => {
                const isSelected = photo.art_direction === artDirection;
                const spanClass =
                  index === 0
                    ? 'lg:col-span-5 lg:h-[430px]'
                    : index === 1
                      ? 'lg:col-span-7 lg:h-[430px]'
                      : index === 2
                        ? 'lg:col-span-7 lg:h-[400px]'
                        : 'lg:col-span-5 lg:h-[400px]';
                const mobileAspectClass =
                  index === 0 ? 'aspect-[4/5] lg:aspect-auto' : 'aspect-[3/2] lg:aspect-auto';
                const objectPositionClass = index === 0 ? 'object-top' : 'object-center';

                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => handleSelectDirection(photo.art_direction)}
                    aria-pressed={isSelected}
                    aria-label={`Aktifkan arah seni ${ART_DIRECTION_META[photo.art_direction].label} dengan foto ${photo.title}`}
                    className={`mp-photo-frame group block w-full overflow-hidden border p-0 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--mp-accent)] ${spanClass} ${mobileAspectClass} ${
                      isSelected
                        ? 'border-[var(--mp-accent)] ring-1 ring-[var(--mp-accent)]'
                        : 'border-[var(--mp-border-hairline)] hover:border-[var(--mp-text-primary)]'
                    }`}
                  >
                    <img
                      src={optimizeUnsplashUrl(photo.raw_image_url, { width: 1200 })}
                      alt={photo.alt_text}
                      width={photo.width}
                      height={photo.height}
                      loading="lazy"
                      className={`mp-photo-zoom block h-full w-full object-cover ${objectPositionClass}`}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section aria-labelledby="css-output-heading" className="py-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 id="css-output-heading" className="font-display text-2xl font-normal">
                Keluaran CSS Custom Properties
              </h2>
              <p className="mt-1 text-sm text-[var(--mp-text-muted)]">
                Blok deterministik siap tempel termasuk fallback prefers-reduced-motion.
              </p>
            </div>
            <button
              type="button"
              aria-expanded={showCssOutput}
              aria-controls="generated-css-block"
              onClick={() => setShowCssOutput((open) => !open)}
              className="min-h-[44px] border border-[var(--mp-border-hairline)] px-4 py-2 text-sm font-medium text-[var(--mp-text-primary)] transition-colors hover:border-[var(--mp-accent)] hover:bg-[var(--mp-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mp-accent)]"
            >
              {showCssOutput ? 'Sembunyikan Blok CSS' : 'Tampilkan Blok CSS'}
            </button>
          </div>

          {showCssOutput ? (
            <pre
              id="generated-css-block"
              className="mt-5 overflow-x-auto border border-[var(--mp-border-hairline)] bg-[var(--mp-surface)] p-5 text-xs leading-relaxed text-[var(--mp-text-primary)]"
            >
              <code>{cssBlock}</code>
            </pre>
          ) : null}
        </section>
      </main>

      <footer className="border-t border-[var(--mp-border-hairline)]">
        <div className="mx-auto flex max-w-[var(--mp-container-max)] flex-col gap-3 px-[var(--mp-mobile-safe-x)] py-6 text-xs text-[var(--mp-text-muted)] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-10">
          <p>
            Kredit foto Unsplash:{' '}
            {photos.map((photo, index) => (
              <span key={photo.id}>
                {index > 0 ? ' · ' : ''}
                <a
                  href={photo.photographer_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center underline decoration-[var(--mp-border-hairline)] underline-offset-4 hover:text-[var(--mp-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mp-accent)]"
                >
                  {photo.photographer_name}
                </a>{' '}
                (
                <a
                  href={photo.unsplash_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center underline decoration-[var(--mp-border-hairline)] underline-offset-4 hover:text-[var(--mp-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mp-accent)]"
                >
                  Unsplash
                </a>
                )
              </span>
            ))}
          </p>
          <p>maruplanner.my.id · Token Layer v{activeTokens.schema_version}</p>
        </div>
      </footer>
    </div>
  );
}
