import { z } from 'zod';

export const DESIGN_TOKENS_SCHEMA_VERSION = '1.0.0' as const;
export const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;
export const MOTION_DURATION_MIN_MS = 1;
export const MOTION_DURATION_MAX_MS = 1000;
export const COPY_TAGLINE_MAX_LENGTH = 120;

export const HexColorSchema = z
  .string()
  .regex(HEX_COLOR_REGEX, 'Expected a 6-digit hex color in #RRGGBB format');

export const ArtDirectionSchema = z.enum([
  'editorial_magazine',
  'modern_gallery',
  'cinema',
  'music_vinyl',
]);

export const VisualPacingSchema = z.enum([
  'quiet_timeless',
  'warm_intimate',
  'bold_kinetic',
]);

export const EventFormatSchema = z.enum([
  'intimate_modern',
  'grand_celebration',
  'modern_heritage',
]);

export const LocaleSchema = z.enum(['id', 'en']);

export const PaletteSourceSchema = z.enum(['pca_photo', 'sample_photo', 'preset']);

export const WcagLevelSchema = z.enum(['AA', 'AAA']);

export const PaletteContrastSchema = z
  .object({
    text_on_background: z.number().min(4.5).max(21),
    text_on_surface: z.number().min(4.5).max(21),
    accent_on_background: z.number().min(3.0).max(21),
    wcag_level: WcagLevelSchema,
  })
  .superRefine((contrast, ctx) => {
    if (contrast.wcag_level !== 'AAA') {
      return;
    }

    if (contrast.text_on_background < 7) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['text_on_background'],
        message: 'wcag_level AAA requires text_on_background >= 7',
      });
    }

    if (contrast.text_on_surface < 7) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['text_on_surface'],
        message: 'wcag_level AAA requires text_on_surface >= 7',
      });
    }
  });

export const PaletteTokensSchema = z.object({
  source: PaletteSourceSchema,
  background: HexColorSchema,
  surface: HexColorSchema,
  primary: HexColorSchema,
  accent: HexColorSchema,
  text_primary: HexColorSchema,
  text_muted: HexColorSchema,
  contrast: PaletteContrastSchema,
});

export const TypographyTokensSchema = z.object({
  preset_id: z.string().min(1),
  heading_family: z.string().min(1),
  body_family: z.string().min(1),
});

export const MotionIntensitySchema = z.enum(['subtle', 'moderate', 'expressive']);

export const ReducedMotionFallbackSchema = z.enum(['instant', 'fade']);

export const MotionTokensSchema = z.object({
  duration_ms: z.number().int().min(MOTION_DURATION_MIN_MS).max(MOTION_DURATION_MAX_MS),
  easing: z.string().min(1),
  intensity: MotionIntensitySchema,
  reduced_motion_fallback: ReducedMotionFallbackSchema,
});

export const CopyTokensSchema = z.object({
  tagline: z.string().max(COPY_TAGLINE_MAX_LENGTH),
  cover_eyebrow: z.string(),
  opening_note: z.string(),
  story_intro: z.string(),
  closing_note: z.string(),
  couple_song_hint: z.string().nullable(),
});

export const SectionTypeSchema = z.enum([
  'cover',
  'bride_groom',
  'story',
  'akad_resepsi',
  'gallery',
  'rsvp',
  'gift',
  'messages',
  'closing',
]);

export const SectionsOrderSchema = z.array(SectionTypeSchema).min(1);

export const DesignTokensV1Schema = z.object({
  schema_version: z.literal(DESIGN_TOKENS_SCHEMA_VERSION),
  art_direction: ArtDirectionSchema,
  visual_pacing: VisualPacingSchema,
  event_format: EventFormatSchema,
  locale: LocaleSchema,
  palette: PaletteTokensSchema,
  typography: TypographyTokensSchema,
  motion: MotionTokensSchema,
  copy: CopyTokensSchema,
  sections_order: SectionsOrderSchema,
});

export type HexColor = z.infer<typeof HexColorSchema>;
export type ArtDirection = z.infer<typeof ArtDirectionSchema>;
export type VisualPacing = z.infer<typeof VisualPacingSchema>;
export type EventFormat = z.infer<typeof EventFormatSchema>;
export type Locale = z.infer<typeof LocaleSchema>;
export type PaletteSource = z.infer<typeof PaletteSourceSchema>;
export type WcagLevel = z.infer<typeof WcagLevelSchema>;
export type PaletteContrast = z.infer<typeof PaletteContrastSchema>;
export type PaletteTokens = z.infer<typeof PaletteTokensSchema>;
export type TypographyTokens = z.infer<typeof TypographyTokensSchema>;
export type MotionIntensity = z.infer<typeof MotionIntensitySchema>;
export type ReducedMotionFallback = z.infer<typeof ReducedMotionFallbackSchema>;
export type MotionTokens = z.infer<typeof MotionTokensSchema>;
export type CopyTokens = z.infer<typeof CopyTokensSchema>;
export type SectionType = z.infer<typeof SectionTypeSchema>;
export type SectionsOrder = z.infer<typeof SectionsOrderSchema>;
export type DesignTokensV1 = z.infer<typeof DesignTokensV1Schema>;
