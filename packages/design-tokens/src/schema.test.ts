import { describe, expect, it } from 'vitest';
import {
  COPY_TAGLINE_MAX_LENGTH,
  DEFAULT_DESIGN_TOKENS_V1,
  DESIGN_TOKENS_SCHEMA_VERSION,
  DesignTokensV1Schema,
  MOTION_DURATION_MAX_MS,
  MOTION_DURATION_MIN_MS,
} from './index.js';

describe('DesignTokensV1Schema', () => {
  it('accepts DEFAULT_DESIGN_TOKENS_V1', () => {
    const result = DesignTokensV1Schema.safeParse(DEFAULT_DESIGN_TOKENS_V1);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.schema_version).toBe(DESIGN_TOKENS_SCHEMA_VERSION);
      expect(result.data.art_direction).toBe('editorial_magazine');
      expect(result.data.locale).toBe('id');
      expect(result.data.palette.contrast.wcag_level).toBe('AAA');
    }
  });

  it('accepts valid AA and AAA token configurations', () => {
    const aaResult = DesignTokensV1Schema.safeParse({
      ...DEFAULT_DESIGN_TOKENS_V1,
      art_direction: 'cinema',
      visual_pacing: 'bold_kinetic',
      event_format: 'grand_celebration',
      locale: 'en',
      palette: {
        ...DEFAULT_DESIGN_TOKENS_V1.palette,
        source: 'pca_photo',
        contrast: {
          text_on_background: 4.5,
          text_on_surface: 4.5,
          accent_on_background: 3.0,
          wcag_level: 'AA',
        },
      },
      motion: {
        duration_ms: MOTION_DURATION_MIN_MS,
        easing: 'ease-out',
        intensity: 'expressive',
        reduced_motion_fallback: 'instant',
      },
      copy: {
        ...DEFAULT_DESIGN_TOKENS_V1.copy,
        tagline: 'a'.repeat(COPY_TAGLINE_MAX_LENGTH),
        couple_song_hint: 'Lover - Taylor Swift',
      },
      sections_order: ['cover', 'akad_resepsi', 'rsvp', 'closing'],
    });
    expect(aaResult.success).toBe(true);

    const aaaBoundaryResult = DesignTokensV1Schema.safeParse({
      ...DEFAULT_DESIGN_TOKENS_V1,
      palette: {
        ...DEFAULT_DESIGN_TOKENS_V1.palette,
        source: 'sample_photo',
        contrast: {
          text_on_background: 7,
          text_on_surface: 7,
          accent_on_background: 3,
          wcag_level: 'AAA',
        },
      },
      motion: {
        ...DEFAULT_DESIGN_TOKENS_V1.motion,
        duration_ms: MOTION_DURATION_MAX_MS,
        intensity: 'moderate',
      },
    });
    expect(aaaBoundaryResult.success).toBe(true);
  });

  it('rejects unsupported schema_version values', () => {
    for (const invalidVersion of ['2.0.0', '1.0', 1, '']) {
      const result = DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        schema_version: invalidVersion,
      });
      expect(result.success).toBe(false);
    }
  });

  it('rejects invalid enum values across top-level, palette, motion, and sections_order', () => {
    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        art_direction: 'editorial-magazine',
      }).success,
    ).toBe(false);

    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        visual_pacing: 'quiet-timeless',
      }).success,
    ).toBe(false);

    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        event_format: 'intimate-modern',
      }).success,
    ).toBe(false);

    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        locale: 'fr',
      }).success,
    ).toBe(false);

    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        palette: {
          ...DEFAULT_DESIGN_TOKENS_V1.palette,
          source: 'ai_generated',
        },
      }).success,
    ).toBe(false);

    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        motion: {
          ...DEFAULT_DESIGN_TOKENS_V1.motion,
          intensity: 'extreme',
        },
      }).success,
    ).toBe(false);

    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        motion: {
          ...DEFAULT_DESIGN_TOKENS_V1.motion,
          reduced_motion_fallback: 'opacity-only',
        },
      }).success,
    ).toBe(false);

    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        sections_order: ['cover', 'hero'],
      }).success,
    ).toBe(false);
  });

  it('rejects invalid hex colors in palette fields', () => {
    const colorFields = [
      'background',
      'surface',
      'primary',
      'accent',
      'text_primary',
      'text_muted',
    ] as const;

    for (const field of colorFields) {
      for (const invalidColor of ['#FFF', 'FAF7F2', '#GGGGGG', 'rgb(0,0,0)', '#FAF7F2FF']) {
        const result = DesignTokensV1Schema.safeParse({
          ...DEFAULT_DESIGN_TOKENS_V1,
          palette: {
            ...DEFAULT_DESIGN_TOKENS_V1.palette,
            [field]: invalidColor,
          },
        });
        expect(result.success).toBe(false);
      }
    }
  });

  it('rejects contrast threshold violations and AAA mismatches', () => {
    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        palette: {
          ...DEFAULT_DESIGN_TOKENS_V1.palette,
          contrast: {
            text_on_background: 4.49,
            text_on_surface: 7.5,
            accent_on_background: 4.0,
            wcag_level: 'AA',
          },
        },
      }).success,
    ).toBe(false);

    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        palette: {
          ...DEFAULT_DESIGN_TOKENS_V1.palette,
          contrast: {
            text_on_background: 7.5,
            text_on_surface: 4.49,
            accent_on_background: 4.0,
            wcag_level: 'AA',
          },
        },
      }).success,
    ).toBe(false);

    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        palette: {
          ...DEFAULT_DESIGN_TOKENS_V1.palette,
          contrast: {
            text_on_background: 7.5,
            text_on_surface: 7.5,
            accent_on_background: 2.99,
            wcag_level: 'AA',
          },
        },
      }).success,
    ).toBe(false);

    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        palette: {
          ...DEFAULT_DESIGN_TOKENS_V1.palette,
          contrast: {
            text_on_background: 6.99,
            text_on_surface: 8.0,
            accent_on_background: 4.0,
            wcag_level: 'AAA',
          },
        },
      }).success,
    ).toBe(false);

    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        palette: {
          ...DEFAULT_DESIGN_TOKENS_V1.palette,
          contrast: {
            text_on_background: 8.0,
            text_on_surface: 6.99,
            accent_on_background: 4.0,
            wcag_level: 'AAA',
          },
        },
      }).success,
    ).toBe(false);
  });

  it('rejects tagline longer than 120 characters and empty sections_order', () => {
    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        copy: {
          ...DEFAULT_DESIGN_TOKENS_V1.copy,
          tagline: 'a'.repeat(COPY_TAGLINE_MAX_LENGTH + 1),
        },
      }).success,
    ).toBe(false);

    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        sections_order: [],
      }).success,
    ).toBe(false);
  });

  it('rejects non-integer and out-of-bounds motion.duration_ms', () => {
    for (const invalidDuration of [0, -50, 320.5, MOTION_DURATION_MAX_MS + 1, Number.NaN]) {
      const result = DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        motion: {
          ...DEFAULT_DESIGN_TOKENS_V1.motion,
          duration_ms: invalidDuration,
        },
      });
      expect(result.success).toBe(false);
    }
  });

  it('rejects missing required fields and empty typography or easing strings', () => {
    const { copy: _omittedCopy, ...missingCopy } = DEFAULT_DESIGN_TOKENS_V1;
    void _omittedCopy;
    expect(DesignTokensV1Schema.safeParse(missingCopy).success).toBe(false);

    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        typography: {
          ...DEFAULT_DESIGN_TOKENS_V1.typography,
          preset_id: '',
        },
      }).success,
    ).toBe(false);

    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        motion: {
          ...DEFAULT_DESIGN_TOKENS_V1.motion,
          easing: '',
        },
      }).success,
    ).toBe(false);
  });
});
