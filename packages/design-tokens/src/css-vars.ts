import { parseHexRgb, primaryLabelColor } from './contrast.js';
import {
  DesignTokensV1Schema,
  type DesignTokensV1,
  type MotionIntensity,
  type ReducedMotionFallback,
} from './schema.js';
import {
  findTypographyPresetById,
  getTypographyPreset,
  type FontFaceMetadata,
} from './typography.js';

const MOTION_DISTANCE_BY_INTENSITY: Readonly<Record<MotionIntensity, string>> = {
  subtle: '8px',
  moderate: '16px',
  expressive: '24px',
};

function formatFontStack(family: string, presetFace: FontFaceMetadata): string {
  if (family === presetFace.family) {
    return `var(${presetFace.css_variable}, "${family}"), ${presetFace.fallback_stack}`;
  }
  return `"${family}", ${presetFace.fallback_stack}`;
}

function buildHairlineRgba(textHex: string, alpha = 0.16): string {
  const { r, g, b } = parseHexRgb(textHex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function generateCssVariables(input: DesignTokensV1): Record<string, string> {
  const tokens = DesignTokensV1Schema.parse(input);
  const typographyPreset =
    findTypographyPresetById(tokens.typography.preset_id) ??
    getTypographyPreset(tokens.art_direction);

  const durationFast = Math.max(120, Math.round(tokens.motion.duration_ms * 0.6));
  const durationSlow = Math.min(1000, Math.round(tokens.motion.duration_ms * 1.45));

  return {
    '--mp-background': tokens.palette.background,
    '--mp-surface': tokens.palette.surface,
    '--mp-primary': tokens.palette.primary,
    '--mp-on-primary': primaryLabelColor(tokens.palette.primary),
    '--mp-accent': tokens.palette.accent,
    '--mp-text-primary': tokens.palette.text_primary,
    '--mp-text-muted': tokens.palette.text_muted,
    '--mp-border-hairline': buildHairlineRgba(tokens.palette.text_primary, 0.16),

    '--mp-font-heading': formatFontStack(tokens.typography.heading_family, typographyPreset.heading),
    '--mp-font-body': formatFontStack(tokens.typography.body_family, typographyPreset.body),
    '--mp-font-label': formatFontStack(
      typographyPreset.label_font.family,
      typographyPreset.label_font,
    ),

    '--mp-text-display': typographyPreset.scale.display,
    '--mp-text-h1': typographyPreset.scale.h1,
    '--mp-text-h2': typographyPreset.scale.h2,
    '--mp-text-h3': typographyPreset.scale.h3,
    '--mp-text-body': typographyPreset.scale.body,
    '--mp-text-small': typographyPreset.scale.small,
    '--mp-text-caption': typographyPreset.scale.caption,

    '--mp-leading-display': typographyPreset.line_heights.display,
    '--mp-leading-heading': typographyPreset.line_heights.heading,
    '--mp-leading-body': typographyPreset.line_heights.body,
    '--mp-leading-label': typographyPreset.line_heights.label,

    '--mp-tracking-display': typographyPreset.letter_spacing.display,
    '--mp-tracking-heading': typographyPreset.letter_spacing.heading,
    '--mp-tracking-body': typographyPreset.letter_spacing.body,
    '--mp-tracking-label': typographyPreset.letter_spacing.label,

    '--mp-space-section-y': 'clamp(3.5rem, 8vw, 7rem)',
    '--mp-space-section-tight': 'clamp(2rem, 5vw, 4rem)',
    '--mp-container-max': '72rem',
    '--mp-gutter': 'clamp(1.25rem, 3vw, 2.5rem)',
    '--mp-mobile-safe-x': '1.25rem',
    '--mp-mobile-safe-bottom': 'max(1.5rem, env(safe-area-inset-bottom, 0px))',

    '--mp-motion-duration': `${tokens.motion.duration_ms}ms`,
    '--mp-motion-duration-fast': `${durationFast}ms`,
    '--mp-motion-duration-slow': `${durationSlow}ms`,
    '--mp-motion-easing': tokens.motion.easing,
    '--mp-motion-distance': MOTION_DISTANCE_BY_INTENSITY[tokens.motion.intensity],
    '--mp-reduced-motion-fallback': tokens.motion.reduced_motion_fallback,
  };
}

export function generateReducedMotionCss(
  selector = ':root',
  fallback: ReducedMotionFallback = 'fade',
): string {
  const reducedDuration = fallback === 'instant' ? '1ms' : '120ms';
  return [
    '@media (prefers-reduced-motion: reduce) {',
    `  ${selector} {`,
    `    --mp-motion-duration: ${reducedDuration};`,
    `    --mp-motion-duration-fast: ${reducedDuration};`,
    `    --mp-motion-duration-slow: ${reducedDuration};`,
    '    --mp-motion-easing: linear;',
    '    --mp-motion-distance: 0px;',
    '  }',
    '}',
  ].join('\n');
}

export function generateCssBlock(tokens: DesignTokensV1, selector = ':root'): string {
  const variables = generateCssVariables(tokens);
  const declarations = Object.entries(variables).map(([name, value]) => `  ${name}: ${value};`);
  const baseBlock = `${selector} {\n${declarations.join('\n')}\n}`;
  const reducedMotionBlock = generateReducedMotionCss(
    selector,
    tokens.motion.reduced_motion_fallback,
  );
  return `${baseBlock}\n\n${reducedMotionBlock}`;
}
