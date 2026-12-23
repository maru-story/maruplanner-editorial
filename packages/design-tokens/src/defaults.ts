import type { DesignTokensV1 } from './schema.js';

export const DEFAULT_DESIGN_TOKENS_V1: DesignTokensV1 = {
  schemaVersion: 1,
  artDirection: 'editorial-magazine',
  visualPacing: 'quiet-timeless',
  eventFormat: 'intimate-modern',
  palette: {
    dominant: '#ECE6DC',
    accent: '#8C5A3C',
    surface: '#FAF7F2',
    text: '#1C1917',
    contrast: {
      textOnSurfaceRatio: 16.37,
      textOnDominantRatio: 14.09,
      wcagLevel: 'AAA',
      meetsAA: true,
    },
  },
  typography: {
    displayFont: 'Cormorant Garamond',
    bodyFont: 'Plus Jakarta Sans',
    accentFont: 'IBM Plex Mono',
    scale: {
      displayRem: 3.5,
      headingRem: 1.75,
      bodyRem: 1,
      captionRem: 0.75,
    },
  },
  motion: {
    durationFastMs: 160,
    durationBaseMs: 320,
    durationSlowMs: 640,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    reducedMotionFallback: 'opacity-only',
  },
};
