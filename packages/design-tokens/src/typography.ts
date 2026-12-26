import type { ArtDirection } from './schema.js';

export interface FontFaceMetadata {
  family: string;
  css_variable: `--font-${string}`;
  fallback_stack: string;
  weights: readonly string[];
  display: 'swap';
}

export interface EditorialTypeScale {
  display: string;
  h1: string;
  h2: string;
  h3: string;
  body: string;
  small: string;
  caption: string;
}

export interface EditorialLineHeights {
  display: string;
  heading: string;
  body: string;
  label: string;
}

export interface EditorialLetterSpacing {
  display: string;
  heading: string;
  body: string;
  label: string;
}

export interface TypographyPreset {
  preset_id: string;
  art_direction: ArtDirection;
  label: string;
  rationale: string;
  heading: FontFaceMetadata;
  body: FontFaceMetadata;
  label_font: FontFaceMetadata;
  scale: EditorialTypeScale;
  line_heights: EditorialLineHeights;
  letter_spacing: EditorialLetterSpacing;
}

const SHARED_TYPE_SCALE: EditorialTypeScale = {
  display: 'clamp(2.5rem, 6vw, 4.75rem)',
  h1: 'clamp(2rem, 4.2vw, 3.35rem)',
  h2: 'clamp(1.5rem, 2.8vw, 2.25rem)',
  h3: 'clamp(1.1875rem, 1.8vw, 1.5rem)',
  body: 'clamp(0.96875rem, 1.1vw, 1.0625rem)',
  small: '0.875rem',
  caption: '0.75rem',
};

export const TYPOGRAPHY_PRESETS: Readonly<Record<ArtDirection, TypographyPreset>> = {
  editorial_magazine: {
    preset_id: 'editorial_serif_sans',
    art_direction: 'editorial_magazine',
    label: 'Editorial Serif + Humanist Sans',
    rationale:
      'Cormorant Garamond membawa kontras stroke klasik majalah cetak, dipasangkan Plus Jakarta Sans yang tajam pada layar ponsel Indonesia.',
    heading: {
      family: 'Cormorant Garamond',
      css_variable: '--font-cormorant-garamond',
      fallback_stack: '"Iowan Old Style", Georgia, serif',
      weights: ['400', '500', '600'],
      display: 'swap',
    },
    body: {
      family: 'Plus Jakarta Sans',
      css_variable: '--font-plus-jakarta-sans',
      fallback_stack: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      weights: ['400', '500', '600'],
      display: 'swap',
    },
    label_font: {
      family: 'DM Sans',
      css_variable: '--font-dm-sans',
      fallback_stack: '-apple-system, BlinkMacSystemFont, sans-serif',
      weights: ['400', '500'],
      display: 'swap',
    },
    scale: SHARED_TYPE_SCALE,
    line_heights: {
      display: '1.02',
      heading: '1.12',
      body: '1.68',
      label: '1.35',
    },
    letter_spacing: {
      display: '-0.02em',
      heading: '-0.015em',
      body: '0em',
      label: '0.12em',
    },
  },
  modern_gallery: {
    preset_id: 'gallery_didone_grotesk',
    art_direction: 'modern_gallery',
    label: 'Architectural Didone + Gallery Grotesk',
    rationale:
      'Bodoni Moda menghadirkan kontras tipis-tebal khas katalog pameran, diredam DM Sans yang netral dan terukur untuk teks kuratorial.',
    heading: {
      family: 'Bodoni Moda',
      css_variable: '--font-bodoni-moda',
      fallback_stack: '"Didot", Georgia, serif',
      weights: ['400', '500', '600'],
      display: 'swap',
    },
    body: {
      family: 'DM Sans',
      css_variable: '--font-dm-sans',
      fallback_stack: '-apple-system, BlinkMacSystemFont, sans-serif',
      weights: ['400', '500', '600'],
      display: 'swap',
    },
    label_font: {
      family: 'DM Sans',
      css_variable: '--font-dm-sans',
      fallback_stack: '-apple-system, BlinkMacSystemFont, sans-serif',
      weights: ['400', '500'],
      display: 'swap',
    },
    scale: {
      ...SHARED_TYPE_SCALE,
      display: 'clamp(2.35rem, 5.5vw, 4.35rem)',
    },
    line_heights: {
      display: '1.04',
      heading: '1.14',
      body: '1.64',
      label: '1.35',
    },
    letter_spacing: {
      display: '-0.025em',
      heading: '-0.015em',
      body: '0.005em',
      label: '0.14em',
    },
  },
  cinema: {
    preset_id: 'cinema_display_humanist',
    art_direction: 'cinema',
    label: 'Title-Card Serif + Subtitle Humanist',
    rationale:
      'Cinzel memberi bobot poster film layar lebar pada permukaan gelap, dipasangkan Source Sans 3 yang jernih seperti takarir sinema.',
    heading: {
      family: 'Cinzel',
      css_variable: '--font-cinzel',
      fallback_stack: '"Trajan Pro", Georgia, serif',
      weights: ['400', '500', '600'],
      display: 'swap',
    },
    body: {
      family: 'Source Sans 3',
      css_variable: '--font-source-sans-3',
      fallback_stack: '-apple-system, BlinkMacSystemFont, sans-serif',
      weights: ['400', '500', '600'],
      display: 'swap',
    },
    label_font: {
      family: 'Source Sans 3',
      css_variable: '--font-source-sans-3',
      fallback_stack: '-apple-system, BlinkMacSystemFont, sans-serif',
      weights: ['400', '500'],
      display: 'swap',
    },
    scale: {
      ...SHARED_TYPE_SCALE,
      display: 'clamp(2.15rem, 5vw, 4rem)',
    },
    line_heights: {
      display: '1.08',
      heading: '1.18',
      body: '1.7',
      label: '1.35',
    },
    letter_spacing: {
      display: '0.04em',
      heading: '0.025em',
      body: '0.01em',
      label: '0.14em',
    },
  },
  music_vinyl: {
    preset_id: 'vinyl_serif_grotesk',
    art_direction: 'music_vinyl',
    label: 'Analog Soft Serif + Liner-Note Sans',
    rationale:
      'Fraunces membawa kehangatan sampul piringan hitam klasik, dipadukan Manrope yang rapi untuk catatan liner dan jadwal acara.',
    heading: {
      family: 'Fraunces',
      css_variable: '--font-fraunces',
      fallback_stack: 'Georgia, serif',
      weights: ['400', '500', '600'],
      display: 'swap',
    },
    body: {
      family: 'Manrope',
      css_variable: '--font-manrope',
      fallback_stack: '-apple-system, BlinkMacSystemFont, sans-serif',
      weights: ['400', '500', '600'],
      display: 'swap',
    },
    label_font: {
      family: 'Manrope',
      css_variable: '--font-manrope',
      fallback_stack: '-apple-system, BlinkMacSystemFont, sans-serif',
      weights: ['400', '500'],
      display: 'swap',
    },
    scale: {
      ...SHARED_TYPE_SCALE,
      display: 'clamp(2.35rem, 5.4vw, 4.4rem)',
    },
    line_heights: {
      display: '1.04',
      heading: '1.14',
      body: '1.66',
      label: '1.35',
    },
    letter_spacing: {
      display: '-0.02em',
      heading: '-0.01em',
      body: '0em',
      label: '0.12em',
    },
  },
};

export function getTypographyPreset(artDirection: ArtDirection): TypographyPreset {
  return TYPOGRAPHY_PRESETS[artDirection];
}

export function findTypographyPresetById(presetId: string): TypographyPreset | undefined {
  return Object.values(TYPOGRAPHY_PRESETS).find((preset) => preset.preset_id === presetId);
}
