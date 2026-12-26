import type { CSSProperties } from 'react';
import {
  DEFAULT_DESIGN_TOKENS_V1,
  DesignTokensV1Schema,
  generateCssVariables,
  type DesignTokensV1,
} from '@maruplanner/design-tokens';

export function getDefaultDesignTokens(): DesignTokensV1 {
  return DesignTokensV1Schema.parse(DEFAULT_DESIGN_TOKENS_V1);
}

export function buildTokenCssVariables(tokens: DesignTokensV1): CSSProperties {
  return generateCssVariables(tokens) as CSSProperties;
}

export function formatSlugLabel(rawSlug: string): string {
  const decoded = decodeURIComponent(rawSlug).trim();
  return decoded
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
