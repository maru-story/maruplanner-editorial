import { afterEach, it, expect, vi } from 'vitest';
import { assertDevMockAllowed, mockRequest } from './dev-mock-transport';
import { devMockAllowed } from './market-config';
import { cmsLogin, checkout, orderStatus, setPassword, simulate } from './studio-api';
const body = {
  tier: 'signature',
  market_code: 'ID',
  locale: 'id',
  couple_name: 'test',
  buyer_email: 'test@example.com',
  desired_slug: 'test',
} as const;
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it.each(['NEXT_PUBLIC_APP_ENV', 'VERCEL_ENV', 'NODE_ENV'])('blocks production via %s', (key) => {
  vi.stubEnv(key, 'production');
  vi.stubEnv('NEXT_PUBLIC_ALLOW_DEV_MOCK', key === 'NODE_ENV' ? 'false' : 'true');
  expect(assertDevMockAllowed).toThrow('disabled');
  expect(() => mockRequest('/v1/auth/set-password', {})).toThrow('disabled');
  expect(() => simulate({ order_id: '', order_receipt_token: '' }, 'PAID')).toThrow('disabled');
});
it('blocks a production build that only opts in to DevMock', () => {
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('NEXT_PUBLIC_ALLOW_DEV_MOCK', 'true');
  vi.stubEnv('NEXT_PUBLIC_APP_ENV', undefined);
  vi.stubEnv('VERCEL_ENV', undefined);
  expect(devMockAllowed()).toBe(false);
});
it('deduplicates orders, issues once and rejects concurrent replay with 410', async () => {
  const store = new Map<string, string>();
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => store.get(key),
    setItem: (key: string, value: string) => store.set(key, value),
  });
  vi.stubEnv('NEXT_PUBLIC_API_URL', '');

  const initial = await checkout(body, 'attempt');
  expect(await checkout(body, 'attempt')).toEqual(initial);
  expect(initial.amount_due).toBe(349000);
  const { order_id, order_receipt_token } = initial;
  const receipt = { order_id, order_receipt_token };
  await expect(orderStatus({ ...receipt, order_receipt_token: 'invalid' })).rejects.toMatchObject({
    status: 404,
  });
  await simulate(receipt, 'PAID');
  const { set_password_token: token } = await orderStatus(receipt, true);
  expect(token).toBeTruthy();
  expect(
    await mockRequest('/v1/studio/orders/' + order_id + '/status', {
      headers: { 'x-order-receipt-token': order_receipt_token },
    }).json(),
  ).not.toHaveProperty('set_password_token');
  const results = await Promise.allSettled([
    setPassword(token!, 'abcdefgh'),
    setPassword(token!, 'abcdefgh'),
  ]);
  expect(results[0].status).toBe('fulfilled');
  expect(results[1]).toMatchObject({
    status: 'rejected',
    reason: { status: 410, error: 'TOKEN_EXPIRED_OR_USED' },
  });
});
it('uses the live API with snake_case, UUID and receipt headers', async () => {
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.example.com/');
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ order_id: '123' }))
    .mockResolvedValueOnce(Response.json({ status: 'pending' }));
  vi.stubGlobal('fetch', fetch);
  await checkout(body);
  expect(fetch).toHaveBeenCalledWith(
    'https://api.example.com/v1/studio/checkout',
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify(body),
      headers: expect.objectContaining({
        'Idempotency-Key': expect.stringMatching(/^[\da-f-]{36}$/),
      }),
    }),
  );
  await orderStatus({ order_id: '123', order_receipt_token: 'receipt' });
  expect(fetch).toHaveBeenCalledWith(
    'https://api.example.com/v1/studio/orders/123/status',
    expect.objectContaining({ method: 'GET', headers: { 'x-order-receipt-token': 'receipt' } }),
  );
});

it('builds login from only a configured HTTPS origin', () => {
  for (const raw of ['', '/login', '//evil.invalid', 'javascript:void(0)', 'http://cms.test',
    'https://user@cms.test', 'https:///evil.invalid', 'https://bad host', 'https://cms.test:bad'])
    expect(cmsLogin(raw)).toBeUndefined();
  expect(cmsLogin('https://cms.test/start?next=other#fragment')).toBe('https://cms.test/login');
});
