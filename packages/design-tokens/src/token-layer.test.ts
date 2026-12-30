import { describe, expect, it } from 'vitest';
import {
  ART_DIRECTION_PRESETS,
  ArtDirectionSchema,
  DEFAULT_DESIGN_TOKENS_V1,
  DesignTokensV1Schema,
  TYPOGRAPHY_PRESETS,
  VisualPacingSchema,
  applyVisualPacing,
  computeContrastRatio,
  primaryLabelColor,
  generateCssBlock,
  generateCssVariables,
  generateReducedMotionCss,
  getArtDirectionPreset,
  validateTokenContrast,
} from './index.js';

describe('Token Layer: Presets, Typography, CSS Variables, and WCAG Contrast', () => {
  it('validates all 4 Art Direction presets through DesignTokensV1Schema and WCAG contrast', () => {
    for (const direction of ArtDirectionSchema.options) {
      const preset = getArtDirectionPreset(direction);
      const parsed = DesignTokensV1Schema.safeParse(preset);
      expect(parsed.success).toBe(true);

      const contrast = validateTokenContrast(preset);
      expect(contrast.pass).toBe(true);
      expect(contrast.failures).toEqual([]);
      expect(contrast.ratios.text_on_background).toBe(preset.palette.contrast.text_on_background);
      expect(contrast.ratios.text_on_surface).toBe(preset.palette.contrast.text_on_surface);
      expect(contrast.ratios.accent_on_background).toBe(
        preset.palette.contrast.accent_on_background,
      );
      expect(contrast.wcag_level).toBe(preset.palette.contrast.wcag_level);

      const typography = TYPOGRAPHY_PRESETS[direction];
      expect(typography.preset_id).toBe(preset.typography.preset_id);
      expect(typography.heading.family).toBe(preset.typography.heading_family);
      expect(typography.body.family).toBe(preset.typography.body_family);
      expect(typography.heading.display).toBe('swap');
      expect(typography.body.display).toBe('swap');
    }

    expect(ART_DIRECTION_PRESETS.editorial_magazine).toBe(DEFAULT_DESIGN_TOKENS_V1);
  });

  it('generates deterministic CSS custom properties and reduced-motion fallback block', () => {
    const firstVars = generateCssVariables(DEFAULT_DESIGN_TOKENS_V1);
    const secondVars = generateCssVariables(DEFAULT_DESIGN_TOKENS_V1);
    expect(firstVars).toEqual(secondVars);

    expect(firstVars['--mp-background']).toBe('#FAF7F2');
    expect(firstVars['--mp-surface']).toBe('#ECE6DC');
    expect(firstVars['--mp-accent']).toBe('#8C5A3C');
    expect(firstVars['--mp-border-hairline']).toBe('rgba(28, 25, 23, 0.16)');
    expect(firstVars['--mp-font-heading']).toContain('var(--font-cormorant-garamond');
    expect(firstVars['--mp-font-body']).toContain('var(--font-plus-jakarta-sans');
    expect(firstVars['--mp-mobile-safe-x']).toBe('1.25rem');
    expect(firstVars['--mp-motion-duration']).toBe('320ms');
    expect(firstVars['--mp-motion-distance']).toBe('8px');

    const blockA = generateCssBlock(DEFAULT_DESIGN_TOKENS_V1, '.mp-scope');
    const blockB = generateCssBlock(DEFAULT_DESIGN_TOKENS_V1, '.mp-scope');
    expect(blockA).toBe(blockB);
    expect(blockA).toContain('.mp-scope {');
    expect(blockA).toContain('@media (prefers-reduced-motion: reduce)');
    expect(blockA).toContain('--mp-motion-distance: 0px;');
    expect(blockA).toContain('--mp-motion-duration: 120ms;');

    const instantFallback = generateReducedMotionCss(':root', 'instant');
    expect(instantFallback).toContain('--mp-motion-duration: 1ms;');
  });

  it('updates motion tokens cleanly across all VisualPacing values', () => {
    for (const pacing of VisualPacingSchema.options) {
      const updated = applyVisualPacing(DEFAULT_DESIGN_TOKENS_V1, pacing);
      expect(DesignTokensV1Schema.safeParse(updated).success).toBe(true);
      expect(updated.visual_pacing).toBe(pacing);

      const vars = generateCssVariables(updated);
      expect(vars['--mp-motion-duration']).toBe(`${updated.motion.duration_ms}ms`);
      expect(vars['--mp-motion-easing']).toBe(updated.motion.easing);
    }
  });

  it('computes accurate WCAG 2.1 contrast ratios and catches low-contrast failures', () => {
    expect(computeContrastRatio('#000000', '#FFFFFF')).toBe(21);
    expect(computeContrastRatio('#FFFFFF', '#FFFFFF')).toBe(1);
    expect(computeContrastRatio('#1C1917', '#FAF7F2')).toBe(16.37);

    const aaPass = validateTokenContrast({
      ...DEFAULT_DESIGN_TOKENS_V1.palette,
      background: '#FFFFFF',
      surface: '#F4F4F4',
      text_primary: '#666666',
      accent: '#946200',
    });
    expect(aaPass.pass).toBe(true);
    expect(aaPass.wcag_level).toBe('AA');
    expect(aaPass.failures).toEqual([]);

    const lowContrast = validateTokenContrast({
      ...DEFAULT_DESIGN_TOKENS_V1.palette,
      background: '#FAF7F2',
      surface: '#ECE6DC',
      text_primary: '#A8A29E',
      accent: '#D6CFC7',
    });
    expect(lowContrast.pass).toBe(false);
    expect(lowContrast.wcag_level).toBe('FAIL');
    expect(lowContrast.failures.map((item) => item.pair)).toEqual([
      'text_on_background',
      'text_on_surface',
      'accent_on_background',
    ]);
  });
});

it('chooses the stronger label before rounding even when both ratios display as 4.18', () => {
  expect(computeContrastRatio('#FFFFFF', '#8060FE')).toBe(4.18);
  expect(computeContrastRatio('#1C1917', '#8060FE')).toBe(4.18);
  expect(primaryLabelColor('#8060FE')).toBe('#1C1917');
});

it('avoids white on light primary and exposes a contrasting CSS label', () => {
  const tokens = structuredClone(DEFAULT_DESIGN_TOKENS_V1);
  for (const primary of ['#FFFFFF', '#1C1917']) {
    tokens.palette.primary = primary;
    const label = generateCssVariables(tokens)['--mp-on-primary']!;
    expect(computeContrastRatio(label, primary)).toBeGreaterThanOrEqual(4.5);
  }
  expect(computeContrastRatio('#FFFFFF', '#FFFFFF')).toBe(1);
});

import { samplePalettes, identifySample } from './samples.js';

it.each(samplePalettes)('matches both app labels on $id', ({ id, palette }) => {
  expect(identifySample(palette)).toBe(id);
  expect(identifySample({ ...palette, source: 'pca_photo' })).toBeUndefined();
  const expected = ['L29XFVmRAKc', 'SiniLJkXhMc'].includes(id) ? '#FFFFFF' : '#1C1917';
  expect(primaryLabelColor(palette.primary)).toBe(expected);
  expect(generateCssVariables({ ...DEFAULT_DESIGN_TOKENS_V1, palette })['--mp-on-primary']).toBe(
    expected,
  );
  expect(computeContrastRatio(expected, palette.primary)).toBeGreaterThanOrEqual(4.5);
});
