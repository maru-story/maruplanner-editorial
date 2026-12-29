import { HEX_COLOR_REGEX, type DesignTokensV1, type PaletteTokens, type WcagLevel } from './schema.js';

export const WCAG_CONTRAST_THRESHOLDS = {
  text_aa: 4.5,
  text_aaa: 7.0,
  accent_aa: 3.0,
} as const;

export type ContrastPairKey =
  | 'text_on_background'
  | 'text_on_surface'
  | 'accent_on_background';

export interface ContrastFailure {
  pair: ContrastPairKey;
  actual: number;
  minimum: number;
  foreground: string;
  background: string;
}

export interface ContrastValidationResult {
  pass: boolean;
  wcag_level: WcagLevel | 'FAIL';
  ratios: Record<ContrastPairKey, number>;
  failures: ContrastFailure[];
}

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export function parseHexRgb(hex: string): RgbColor {
  if (!HEX_COLOR_REGEX.test(hex)) {
    throw new Error(`Invalid 6-digit hex color: ${hex}`);
  }
  const value = Number.parseInt(hex.slice(1), 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

function linearizeChannel(channel255: number): number {
  const srgb = channel255 / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

export function computeRelativeLuminance(hex: string): number {
  const { r, g, b } = parseHexRgb(hex);
  return 0.2126 * linearizeChannel(r) + 0.7152 * linearizeChannel(g) + 0.0722 * linearizeChannel(b);
}

function rawContrastRatio(fgHex: string, bgHex: string): number {
  const fgLum = computeRelativeLuminance(fgHex);
  const bgLum = computeRelativeLuminance(bgHex);
  const lighter = Math.max(fgLum, bgLum);
  const darker = Math.min(fgLum, bgLum);
  return (lighter + 0.05) / (darker + 0.05);
}

export function primaryLabelColor(primary: string) {
  return rawContrastRatio('#FFFFFF', primary) >= rawContrastRatio('#1C1917', primary)
    ? '#FFFFFF'
    : '#1C1917';
}

export function computeContrastRatio(fgHex: string, bgHex: string): number {
  const raw = rawContrastRatio(fgHex, bgHex);
  return Math.round(raw * 100) / 100;
}

function collectContrastFailures(
  palette: PaletteTokens,
  ratios: Record<ContrastPairKey, number>,
): ContrastFailure[] {
  const pairs: Array<[ContrastPairKey, number, string, string]> = [
    ['text_on_background', WCAG_CONTRAST_THRESHOLDS.text_aa, palette.text_primary, palette.background],
    ['text_on_surface', WCAG_CONTRAST_THRESHOLDS.text_aa, palette.text_primary, palette.surface],
    ['accent_on_background', WCAG_CONTRAST_THRESHOLDS.accent_aa, palette.accent, palette.background],
  ];

  const failures: ContrastFailure[] = [];
  for (const [pair, minimum, foreground, background] of pairs) {
    if (ratios[pair] < minimum) {
      failures.push({ pair, actual: ratios[pair], minimum, foreground, background });
    }
  }
  return failures;
}

export function validateTokenContrast(
  input: Pick<DesignTokensV1, 'palette'> | PaletteTokens,
): ContrastValidationResult {
  const palette = 'palette' in input ? input.palette : input;
  const ratios: Record<ContrastPairKey, number> = {
    text_on_background: computeContrastRatio(palette.text_primary, palette.background),
    text_on_surface: computeContrastRatio(palette.text_primary, palette.surface),
    accent_on_background: computeContrastRatio(palette.accent, palette.background),
  };

  const failures = collectContrastFailures(palette, ratios);
  const pass = failures.length === 0;
  const isAaa =
    pass &&
    ratios.text_on_background >= WCAG_CONTRAST_THRESHOLDS.text_aaa &&
    ratios.text_on_surface >= WCAG_CONTRAST_THRESHOLDS.text_aaa;

  return {
    pass,
    wcag_level: !pass ? 'FAIL' : isAaa ? 'AAA' : 'AA',
    ratios,
    failures,
  };
}
