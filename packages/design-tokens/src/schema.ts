import { z } from 'zod';

export const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export const HexColorSchema = z
  .string()
  .regex(HEX_COLOR_REGEX, 'Expected a 6-digit hex color in #RRGGBB format');

export const ArtDirectionSchema = z.enum([
  'editorial-magazine',
  'modern-gallery',
  'cinema',
  'music-vinyl',
]);

export const VisualPacingSchema = z.enum([
  'quiet-timeless',
  'warm-intimate',
  'bold-kinetic',
]);

export const EventFormatSchema = z.enum([
  'intimate-modern',
  'grand-celebration',
  'modern-heritage',
]);

export const WcagLevelSchema = z.enum(['AA', 'AAA']);

export const PaletteContrastSchema = z
  .object({
    textOnSurfaceRatio: z.number().min(1).max(21),
    textOnDominantRatio: z.number().min(1).max(21).optional(),
    wcagLevel: WcagLevelSchema,
    meetsAA: z.boolean(),
  })
  .superRefine((contrast, ctx) => {
    if (contrast.meetsAA && contrast.textOnSurfaceRatio < 4.5) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['textOnSurfaceRatio'],
        message: 'textOnSurfaceRatio must be at least 4.5 when meetsAA is true',
      });
    }
    if (contrast.wcagLevel === 'AAA' && (!contrast.meetsAA || contrast.textOnSurfaceRatio < 7)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['wcagLevel'],
        message: 'wcagLevel AAA requires meetsAA=true and textOnSurfaceRatio >= 7',
      });
    }
  });

export const PaletteTokensSchema = z.object({
  dominant: HexColorSchema,
  accent: HexColorSchema,
  surface: HexColorSchema,
  text: HexColorSchema,
  contrast: PaletteContrastSchema,
});

export const TypographyScaleSchema = z.object({
  displayRem: z.number().positive(),
  headingRem: z.number().positive(),
  bodyRem: z.number().positive(),
  captionRem: z.number().positive(),
});

export const TypographyTokensSchema = z.object({
  displayFont: z.string().min(1),
  bodyFont: z.string().min(1),
  accentFont: z.string().min(1),
  scale: TypographyScaleSchema,
});

export const ReducedMotionFallbackSchema = z.enum(['instant', 'opacity-only']);

export const MotionTokensSchema = z.object({
  durationFastMs: z.number().int().min(0).max(2000),
  durationBaseMs: z.number().int().min(0).max(4000),
  durationSlowMs: z.number().int().min(0).max(8000),
  easing: z.string().min(1),
  reducedMotionFallback: ReducedMotionFallbackSchema,
});

export const DesignTokensV1Schema = z.object({
  schemaVersion: z.literal(1),
  artDirection: ArtDirectionSchema,
  visualPacing: VisualPacingSchema,
  eventFormat: EventFormatSchema,
  palette: PaletteTokensSchema,
  typography: TypographyTokensSchema,
  motion: MotionTokensSchema,
});

export type HexColor = z.infer<typeof HexColorSchema>;
export type ArtDirection = z.infer<typeof ArtDirectionSchema>;
export type VisualPacing = z.infer<typeof VisualPacingSchema>;
export type EventFormat = z.infer<typeof EventFormatSchema>;
export type WcagLevel = z.infer<typeof WcagLevelSchema>;
export type PaletteContrast = z.infer<typeof PaletteContrastSchema>;
export type PaletteTokens = z.infer<typeof PaletteTokensSchema>;
export type TypographyScale = z.infer<typeof TypographyScaleSchema>;
export type TypographyTokens = z.infer<typeof TypographyTokensSchema>;
export type ReducedMotionFallback = z.infer<typeof ReducedMotionFallbackSchema>;
export type MotionTokens = z.infer<typeof MotionTokensSchema>;
export type DesignTokensV1 = z.infer<typeof DesignTokensV1Schema>;
