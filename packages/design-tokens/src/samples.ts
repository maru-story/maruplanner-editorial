import type { PaletteTokens } from './schema.js';

// MAR-21 offline sample palettes, wedding-ecosystem 77afb3a, studio.test.ts.
const rows = [
  [
    'L29XFVmRAKc',
    '#0e0d0d',
    '#191716',
    '#332e2b',
    '#a4a2a0',
    '#cdccc9',
    '#979794',
    12.08,
    11.12,
    7.63,
  ],
  [
    'mLIurLmSRAY',
    '#faf8f7',
    '#f3efeb',
    '#d2bea6',
    '#766b5f',
    '#664a32',
    '#806956',
    7.66,
    7.09,
    4.91,
  ],
  [
    'SiniLJkXhMc',
    '#0d0d0c',
    '#161614',
    '#272921',
    '#a2a3a0',
    '#cbcac8',
    '#969594',
    11.87,
    11.06,
    7.67,
  ],
  [
    'IfjHaIoAoqE',
    '#f7f7f6',
    '#edeceb',
    '#bebdb8',
    '#6c6a65',
    '#3e3427',
    '#726a61',
    11.35,
    10.32,
    5.04,
  ],
] as const;

export const samplePalettes = rows.map(
  ([
    id,
    background,
    surface,
    primary,
    accent,
    text_primary,
    text_muted,
    text_on_background,
    text_on_surface,
    accent_on_background,
  ]) => ({
    id,
    palette: {
      source: 'sample_photo',
      background,
      surface,
      primary,
      accent,
      text_primary,
      text_muted,
      contrast: { text_on_background, text_on_surface, accent_on_background, wcag_level: 'AA' },
    } satisfies PaletteTokens,
  }),
);

export function identifySample(p: PaletteTokens) {
  if (p.source !== 'sample_photo') return;
  const colors = [
    'background',
    'surface',
    'primary',
    'accent',
    'text_primary',
    'text_muted',
  ] as const;
  const matches = samplePalettes.filter(({ palette }) =>
    colors.every((k) => palette[k] === p[k].toLowerCase()),
  );
  return matches.length === 1 ? matches[0]?.id : undefined;
}
