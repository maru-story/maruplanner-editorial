export {
  DESIGN_TOKENS_SCHEMA_VERSION,
  HEX_COLOR_REGEX,
  MOTION_DURATION_MIN_MS,
  MOTION_DURATION_MAX_MS,
  COPY_TAGLINE_MAX_LENGTH,
  HexColorSchema,
  ArtDirectionSchema,
  VisualPacingSchema,
  EventFormatSchema,
  LocaleSchema,
  PaletteSourceSchema,
  WcagLevelSchema,
  PaletteContrastSchema,
  PaletteTokensSchema,
  TypographyTokensSchema,
  MotionIntensitySchema,
  ReducedMotionFallbackSchema,
  MotionTokensSchema,
  CopyTokensSchema,
  SectionTypeSchema,
  SectionsOrderSchema,
  DesignTokensV1Schema,
  type HexColor,
  type ArtDirection,
  type VisualPacing,
  type EventFormat,
  type Locale,
  type PaletteSource,
  type WcagLevel,
  type PaletteContrast,
  type PaletteTokens,
  type TypographyTokens,
  type MotionIntensity,
  type ReducedMotionFallback,
  type MotionTokens,
  type CopyTokens,
  type SectionType,
  type SectionsOrder,
  type DesignTokensV1,
} from './schema.js';

export { DEFAULT_DESIGN_TOKENS_V1 } from './defaults.js';

export {
  WCAG_CONTRAST_THRESHOLDS,
  parseHexRgb,
  computeRelativeLuminance,
  computeContrastRatio,
  primaryLabelColor,
  validateTokenContrast,
  type ContrastPairKey,
  type ContrastFailure,
  type ContrastValidationResult,
  type RgbColor,
} from './contrast.js';

export {
  TYPOGRAPHY_PRESETS,
  getTypographyPreset,
  findTypographyPresetById,
  type FontFaceMetadata,
  type EditorialTypeScale,
  type EditorialLineHeights,
  type EditorialLetterSpacing,
  type TypographyPreset,
} from './typography.js';

export {
  VISUAL_PACING_MOTION,
  ART_DIRECTION_PRESETS,
  getArtDirectionPreset,
  applyVisualPacing,
} from './presets.js';

export { generateCssVariables, generateReducedMotionCss, generateCssBlock } from './css-vars.js';

export {
  UNSPLASH_UTM_SOURCE,
  UNSPLASH_UTM_MEDIUM,
  UNSPLASH_MAX_WIDTH,
  UNSPLASH_DEFAULT_QUALITY,
  EditorialSamplePhotoSchema,
  CURATED_UNSPLASH_SAMPLE_PHOTOS,
  withUnsplashAttributionUtm,
  optimizeUnsplashUrl,
  fetchUnsplashEditorialSamples,
  type EditorialSamplePhoto,
  type OptimizeUnsplashOptions,
  type SamplePhotoFetchResult,
  type FetchUnsplashSamplesOptions,
} from './unsplash.js';
export { identifySample, samplePalettes } from './samples.js';
export const isSessionId = (id: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
