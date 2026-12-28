const market = process.env.NEXT_PUBLIC_MARKET_CODE || 'ID';
if (market !== 'ID') throw new Error('Only ID is supported');

export function devMockAllowed() {
  const app = process.env.NEXT_PUBLIC_APP_ENV;
  const vercel = process.env.VERCEL_ENV;
  if (app === 'production' || vercel === 'production') return false;
  if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test') return true;
  return (
    process.env.NEXT_PUBLIC_ALLOW_DEV_MOCK === 'true' && (app === 'preview' || vercel === 'preview')
  );
}
export const marketConfig = {
  market_code: market,
  currency: 'IDR',
  gateway: devMockAllowed() ? 'dev_mock' : 'doku',
  localFallback: devMockAllowed() && !process.env.NEXT_PUBLIC_API_URL,
} as const;
export const tiers = {
  lite: { name: 'Lite', amount_due: 99000, days: 90, guests: 150, watermark_enabled: true },
  editorial: {
    name: 'Editorial',
    amount_due: 229000,
    days: 365,
    guests: 500,
    watermark_enabled: false,
  },
  signature: {
    name: 'Signature',
    amount_due: 349000,
    days: 365,
    guests: 1500,
    watermark_enabled: false,
  },
} as const;
export type Tier = keyof typeof tiers;
export const rupiah = (value: number) => 'Rp' + value.toLocaleString('id-ID');
