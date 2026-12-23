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
    '--mp-background': tokens.palette.background,
    '--mp-surface': tokens.palette.surface,
    '--mp-primary': tokens.palette.primary,
    '--mp-accent': tokens.palette.accent,
    '--mp-text-primary': tokens.palette.text_primary,
    '--mp-text-muted': tokens.palette.text_muted,
    '--mp-font-heading': `"${tokens.typography.heading_family}", "Iowan Old Style", Georgia, serif`,
    '--mp-font-body': `"${tokens.typography.body_family}", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`,
    '--mp-motion-duration': `${tokens.motion.duration_ms}ms`,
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
