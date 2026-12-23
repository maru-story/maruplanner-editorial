import type { CSSProperties } from 'react';
import {
  DEFAULT_DESIGN_TOKENS_V1,
  DesignTokensV1Schema,
  type DesignTokensV1,
} from '@maruplanner/design-tokens';

export function getDefaultDesignTokens(): DesignTokensV1 {
  return DesignTokensV1Schema.parse(DEFAULT_DESIGN_TOKENS_V1);
}

export function buildTokenCssVariables(tokens: DesignTokensV1): CSSProperties {
  return {
    '--mp-dominant': tokens.palette.dominant,
    '--mp-accent': tokens.palette.accent,
    '--mp-surface': tokens.palette.surface,
    '--mp-text': tokens.palette.text,
    '--mp-font-display': `"${tokens.typography.displayFont}", "Iowan Old Style", Georgia, serif`,
    '--mp-font-body': `"${tokens.typography.bodyFont}", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`,
    '--mp-font-accent': `"${tokens.typography.accentFont}", ui-monospace, SFMono-Regular, Menlo, monospace`,
    '--mp-motion-fast': `${tokens.motion.durationFastMs}ms`,
    '--mp-motion-base': `${tokens.motion.durationBaseMs}ms`,
    '--mp-motion-slow': `${tokens.motion.durationSlowMs}ms`,
    '--mp-motion-easing': tokens.motion.easing,
  } as CSSProperties;
}

export function formatSlugLabel(rawSlug: string): string {
  const decoded = decodeURIComponent(rawSlug).trim();
  return decoded
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
