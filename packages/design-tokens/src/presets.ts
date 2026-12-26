import { DEFAULT_DESIGN_TOKENS_V1 } from './defaults.js';
import {
  DESIGN_TOKENS_SCHEMA_VERSION,
  type ArtDirection,
  type DesignTokensV1,
  type MotionTokens,
  type VisualPacing,
} from './schema.js';
import { TYPOGRAPHY_PRESETS } from './typography.js';

export const VISUAL_PACING_MOTION: Readonly<Record<VisualPacing, MotionTokens>> = {
  quiet_timeless: {
    duration_ms: 360,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    intensity: 'subtle',
    reduced_motion_fallback: 'fade',
  },
  warm_intimate: {
    duration_ms: 480,
    easing: 'cubic-bezier(0.25, 0.8, 0.25, 1)',
    intensity: 'moderate',
    reduced_motion_fallback: 'fade',
  },
  bold_kinetic: {
    duration_ms: 260,
    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    intensity: 'expressive',
    reduced_motion_fallback: 'instant',
  },
};

const BASE_SECTIONS_ORDER = DEFAULT_DESIGN_TOKENS_V1.sections_order;

export const ART_DIRECTION_PRESETS: Readonly<Record<ArtDirection, DesignTokensV1>> = {
  editorial_magazine: DEFAULT_DESIGN_TOKENS_V1,
  modern_gallery: {
    schema_version: DESIGN_TOKENS_SCHEMA_VERSION,
    art_direction: 'modern_gallery',
    visual_pacing: 'quiet_timeless',
    event_format: 'intimate_modern',
    locale: 'id',
    palette: {
      source: 'preset',
      background: '#F7F7F4',
      surface: '#EAEAE4',
      primary: '#181816',
      accent: '#3B5249',
      text_primary: '#161614',
      text_muted: '#54544E',
      contrast: {
        text_on_background: 16.88,
        text_on_surface: 15.0,
        accent_on_background: 7.86,
        wcag_level: 'AAA',
      },
    },
    typography: {
      preset_id: TYPOGRAPHY_PRESETS.modern_gallery.preset_id,
      heading_family: TYPOGRAPHY_PRESETS.modern_gallery.heading.family,
      body_family: TYPOGRAPHY_PRESETS.modern_gallery.body.family,
    },
    motion: VISUAL_PACING_MOTION.quiet_timeless,
    copy: {
      tagline: 'Ruang hening, garis bersih, dan perayaan cinta yang terkurasi.',
      cover_eyebrow: 'Exhibition of Two',
      opening_note:
        'Kami mengundang Anda menghadiri perayaan pernikahan dalam suasana galeri intim.',
      story_intro: 'Setiap pertemuan menyusun babak kecil yang membawa kami ke hari ini.',
      closing_note: 'Terima kasih telah menjadi bagian dari momen berharga kami.',
      couple_song_hint: null,
    },
    sections_order: BASE_SECTIONS_ORDER,
  },
  cinema: {
    schema_version: DESIGN_TOKENS_SCHEMA_VERSION,
    art_direction: 'cinema',
    visual_pacing: 'warm_intimate',
    event_format: 'grand_celebration',
    locale: 'id',
    palette: {
      source: 'preset',
      background: '#121110',
      surface: '#1D1B18',
      primary: '#F2ECE1',
      accent: '#D4A359',
      text_primary: '#F5F0E6',
      text_muted: '#B5ADA0',
      contrast: {
        text_on_background: 16.61,
        text_on_surface: 15.13,
        accent_on_background: 8.25,
        wcag_level: 'AAA',
      },
    },
    typography: {
      preset_id: TYPOGRAPHY_PRESETS.cinema.preset_id,
      heading_family: TYPOGRAPHY_PRESETS.cinema.heading.family,
      body_family: TYPOGRAPHY_PRESETS.cinema.body.family,
    },
    motion: VISUAL_PACING_MOTION.warm_intimate,
    copy: {
      tagline: 'Sebuah babak baru yang dirayakan dalam bingkai hangat layar lebar.',
      cover_eyebrow: 'Feature Presentation',
      opening_note:
        'Dengan rasa syukur, kami mengundang Anda menyaksikan awal perjalanan baru kami.',
      story_intro: 'Dari adegan pertemuan pertama hingga janji seumur hidup di hadapan keluarga.',
      closing_note: 'Doa restu dan kehadiran Anda melengkapi akhir kisah yang penuh makna.',
      couple_song_hint: null,
    },
    sections_order: BASE_SECTIONS_ORDER,
  },
  music_vinyl: {
    schema_version: DESIGN_TOKENS_SCHEMA_VERSION,
    art_direction: 'music_vinyl',
    visual_pacing: 'bold_kinetic',
    event_format: 'intimate_modern',
    locale: 'id',
    palette: {
      source: 'preset',
      background: '#F5EFE4',
      surface: '#E7DEC9',
      primary: '#232730',
      accent: '#9B3A2B',
      text_primary: '#1B1A18',
      text_muted: '#595248',
      contrast: {
        text_on_background: 15.2,
        text_on_surface: 12.99,
        accent_on_background: 6.05,
        wcag_level: 'AAA',
      },
    },
    typography: {
      preset_id: TYPOGRAPHY_PRESETS.music_vinyl.preset_id,
      heading_family: TYPOGRAPHY_PRESETS.music_vinyl.heading.family,
      body_family: TYPOGRAPHY_PRESETS.music_vinyl.body.family,
    },
    motion: VISUAL_PACING_MOTION.bold_kinetic,
    copy: {
      tagline: 'Dua nada yang bertemu pada satu piringan hangat untuk selamanya.',
      cover_eyebrow: 'Side A: The Vow',
      opening_note:
        'Kami mengundang Anda merayakan hari pernikahan kami bersama keluarga dan sahabat.',
      story_intro: 'Seperti sisi A dan sisi B, setiap cerita berputar dalam irama yang selaras.',
      closing_note: 'Kehadiran Anda adalah melodi terbaik di perayaan kami.',
      couple_song_hint: null,
    },
    sections_order: BASE_SECTIONS_ORDER,
  },
};

export function getArtDirectionPreset(artDirection: ArtDirection): DesignTokensV1 {
  return ART_DIRECTION_PRESETS[artDirection];
}

export function applyVisualPacing(
  tokens: DesignTokensV1,
  visualPacing: VisualPacing,
): DesignTokensV1 {
  return {
    ...tokens,
    visual_pacing: visualPacing,
    motion: { ...VISUAL_PACING_MOTION[visualPacing] },
  };
}
