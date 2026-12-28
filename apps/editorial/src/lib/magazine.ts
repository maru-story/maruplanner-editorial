import {
  DEFAULT_DESIGN_TOKENS_V1,
  DesignTokensV1Schema,
  EventFormatSchema,
  HexColorSchema,
  VisualPacingSchema,
  VISUAL_PACING_MOTION,
  validateTokenContrast,
  computeContrastRatio,
  type DesignTokensV1,
  type SectionType,
} from '@maruplanner/design-tokens';
import { z } from 'zod';

const core = [
  'cover',
  'bride_groom',
  'story',
  'akad_resepsi',
  'gallery',
  'rsvp',
  'closing',
] as const;
export type Core = (typeof core)[number];
export type Access = { preview: boolean; watermark_enabled: boolean };

function coreOrder(order: SectionType[]) {
  const sections = order.filter((s): s is Core => s !== 'gift' && s !== 'messages');
  return sections.length === core.length && new Set(sections).size === core.length
    ? sections
    : [...core];
}

const pacing = {
  quiet_timeless: { rhythm: 'open', duration: 1.05, ease: 'power2.out', scale: 1.045, travel: 3.5 },
  warm_intimate: { rhythm: 'steady', duration: 0.76, ease: 'power3.out', scale: 1.075, travel: 6 },
  bold_kinetic: { rhythm: 'tight', duration: 0.52, ease: 'expo.out', scale: 1.11, travel: 9.5 },
};
const formats = {
  intimate_modern: { cover: 'right', story: 'text-first' },
  grand_celebration: { cover: 'left', story: 'image-first' },
  modern_heritage: { cover: 'right', story: 'image-first' },
};

export function compose(tokens: DesignTokensV1, access: Access) {
  const sections = coreOrder(tokens.sections_order);
  const pace = VisualPacingSchema.catch('warm_intimate').parse(tokens.visual_pacing);
  const format = EventFormatSchema.catch('intimate_modern').parse(tokens.event_format);
  return {
    ...formats[format],
    ...pacing[pace],
    sections: access.preview ? sections.slice(0, 4) : sections,
    paywall: access.preview,
    watermark: access.watermark_enabled,
  };
}

const defaults = DEFAULT_DESIGN_TOKENS_V1;
const palette = {
  ...defaults.palette,
  background: '#F5F2EB',
  surface: '#ECE7DC',
  primary: '#1F2621',
  accent: '#7A5C3E',
  text_primary: '#1F2621',
  text_muted: '#525852',
};
export const sample = DesignTokensV1Schema.parse({
  ...defaults,
  visual_pacing: 'warm_intimate',
  motion: VISUAL_PACING_MOTION.warm_intimate,
  palette: {
    ...palette,
    contrast: { ...validateTokenContrast(palette).ratios, wcag_level: 'AAA' },
  },
  copy: {
    ...defaults.copy,
    cover_eyebrow: 'Undangan Pernikahan',
    opening_note:
      'Dengan penuh syukur, kami mengundang Bapak, Ibu, dan sahabat terkasih untuk hadir merayakan akad dan jamuan pernikahan kami di kaki Perbukitan Menoreh.',
    story_intro:
      'Pertama kali kami bertemu, hujan menahan kami di sebuah kedai kecil di Magelang. Dua cangkir kopi dan tiga jam kemudian, kami lupa bahwa hujan sudah lama reda.',
    tagline: 'Di antara bukit dan kabut pagi, kami memilih pulang ke tempat yang sama.',
  },
});

const fields = DesignTokensV1Schema.shape;
const update = z
  .object({
    type: z.literal('CMS_PREVIEW_UPDATE'),
    payload: DesignTokensV1Schema.extend({
      art_direction: z.literal('editorial_magazine'),
      copy: fields.copy
        .strict()
        .refine((copy) => Object.values(copy).every((v) => !v || !/[<>]/.test(v))),
      typography: fields.typography
        .strict()
        .refine((t) => Object.values(t).every((v) => /^[\w -]+$/.test(v))),
      motion: fields.motion
        .strict()
        .refine((m) =>
          /^(linear|ease(-in|-out|-in-out)?|cubic-bezier\([\d., -]+\))$/.test(m.easing),
        ),
      palette: fields.palette
        .strict()
        .refine(
          // Zod v3 still runs refine when a child hex fails, and the contrast helpers throw on bad hex.
          (p) =>
            [p.background, p.surface, p.primary, p.accent, p.text_primary, p.text_muted].every(
              (c) => HexColorSchema.safeParse(c).success,
            ) &&
            validateTokenContrast(p).pass &&
            [p.primary, p.text_muted, p.accent].every(
              (c) => computeContrastRatio(c, p.background) >= 4.5,
            ),
        ),
    }).strict(),
  })
  .strict();

function configuredOrigin(setting: string | undefined) {
  if (!setting || !/^https?:\/\//.test(setting)) return false;
  try {
    const url = new URL(setting);
    return !url.username &&
      !url.password &&
      (url.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(url.hostname))
      ? url.origin
      : null;
  } catch {
    return false;
  }
}

export function previewUpdate(
  event: Pick<MessageEvent, 'origin' | 'data'>,
  preview: boolean,
  current: DesignTokensV1,
) {
  if (
    !preview ||
    ![process.env.NEXT_PUBLIC_STUDIO_URL, process.env.NEXT_PUBLIC_CMS_URL].some(
      (url) => configuredOrigin(url) === event.origin,
    )
  )
    return current;
  const result = update.safeParse(event.data);
  if (!result.success) return current;
  const next = result.data.payload;
  // Reordering must never move a locked section into the preview.
  return coreOrder(next.sections_order).join() === coreOrder(current.sections_order).join()
    ? next
    : current;
}

export const studioOrigin = configuredOrigin(process.env.NEXT_PUBLIC_STUDIO_URL);
