import { DESIGN_TOKENS_SCHEMA_VERSION, type DesignTokensV1 } from './schema.js';

export const DEFAULT_DESIGN_TOKENS_V1: DesignTokensV1 = {
  schema_version: DESIGN_TOKENS_SCHEMA_VERSION,
  art_direction: 'editorial_magazine',
  visual_pacing: 'quiet_timeless',
  event_format: 'intimate_modern',
  locale: 'id',
  palette: {
    source: 'preset',
    background: '#FAF7F2',
    surface: '#ECE6DC',
    primary: '#2C2520',
    accent: '#8C5A3C',
    text_primary: '#1C1917',
    text_muted: '#57534E',
    contrast: {
      text_on_background: 16.37,
      text_on_surface: 14.09,
      accent_on_background: 5.39,
      wcag_level: 'AAA',
    },
  },
  typography: {
    preset_id: 'editorial_serif_sans',
    heading_family: 'Cormorant Garamond',
    body_family: 'Plus Jakarta Sans',
  },
  motion: {
    duration_ms: 320,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    intensity: 'subtle',
    reduced_motion_fallback: 'fade',
  },
  copy: {
    tagline: 'Dua jiwa, satu cerita yang dirayakan bersama orang-orang terkasih.',
    cover_eyebrow: 'The Wedding Celebration',
    opening_note:
      'Dengan penuh rasa syukur, kami mengundang Anda untuk merayakan hari bahagia kami.',
    story_intro:
      'Berawal dari percakapan sederhana hingga melangkah bersama menuju babak baru.',
    closing_note: 'Kehadiran dan doa restu Anda merupakan kehormatan terbesar bagi kami.',
    couple_song_hint: null,
  },
  sections_order: [
    'cover',
    'bride_groom',
    'story',
    'akad_resepsi',
    'gallery',
    'rsvp',
    'gift',
    'messages',
    'closing',
  ],
};
