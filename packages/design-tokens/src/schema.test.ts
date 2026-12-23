import { describe, expect, it } from 'vitest';
import { DEFAULT_DESIGN_TOKENS_V1, DesignTokensV1Schema } from './index.js';

describe('DesignTokensV1Schema', () => {
  it('accepts DEFAULT_DESIGN_TOKENS_V1', () => {
    const result = DesignTokensV1Schema.safeParse(DEFAULT_DESIGN_TOKENS_V1);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.schemaVersion).toBe(1);
      expect(result.data.artDirection).toBe('editorial-magazine');
    }
  });

  it('rejects unsupported schemaVersion', () => {
    const result = DesignTokensV1Schema.safeParse({
      ...DEFAULT_DESIGN_TOKENS_V1,
      schemaVersion: 2,
    });
    expect(result.success).toBe(false);
  });

  it('rejects unknown artDirection, visualPacing, and eventFormat values', () => {
    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        artDirection: 'floral-classic',
      }).success,
    ).toBe(false);

    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        visualPacing: 'hyper-flash',
      }).success,
    ).toBe(false);

    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        eventFormat: 'western-banquet',
      }).success,
    ).toBe(false);
  });

  it('rejects invalid hex colors', () => {
    for (const invalidColor of ['#FFF', 'FAF7F2', '#GGGGGG', 'rgb(0,0,0)']) {
      const result = DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        palette: {
          ...DEFAULT_DESIGN_TOKENS_V1.palette,
          accent: invalidColor,
        },
      });
      expect(result.success).toBe(false);
    }
  });

  it('rejects missing required fields', () => {
    const { typography: _omitted, ...missingTypography } = DEFAULT_DESIGN_TOKENS_V1;
    void _omitted;
    expect(DesignTokensV1Schema.safeParse(missingTypography).success).toBe(false);
  });

  it('rejects invalid contrast metadata types and inconsistent WCAG thresholds', () => {
    expect(
      DesignTokensV1Schema.safeParse({
        ...DEFAULT_DESIGN_TOKENS_V1,
        palette: {
          ...DEFAULT_DESIGN_TOKENS_V1.palette,
          contrast: {
            textOnSurfaceRatio: '16.37',
            wcagLevel: 'AAA',
            meetsAA: true,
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
            textOnSurfaceRatio: 3.1,
            wcagLevel: 'AA',
            meetsAA: true,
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
            textOnSurfaceRatio: 5.0,
            wcagLevel: 'AAA',
            meetsAA: true,
          },
        },
      }).success,
    ).toBe(false);
  });
});
