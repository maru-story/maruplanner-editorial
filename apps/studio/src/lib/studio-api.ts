import { marketConfig, type Tier } from './market-config';
import { assertDevMockAllowed, mockRequest } from './dev-mock-transport';
import type { Locale } from './i18n';

export type Checkout = {
  tier: Tier;
  buyer_email: string;
  couple_name: string;
  desired_slug: string;
  market_code: 'ID';
  locale: Locale;
  quiz_session_id?: string;
};
export type Outcome = 'PAID' | 'FAILED' | 'EXPIRED';
export type Receipt = { order_id: string; order_receipt_token: string };
export type Order = Pick<Checkout, 'tier' | 'buyer_email' | 'couple_name' | 'desired_slug'> & {
  order_id: string;
  status: 'pending' | Lowercase<Outcome>;
  amount_due: number;
  currency: 'IDR';
  tenant_id?: string;
  event_id?: string;
  set_password_token?: string;
};
export type Pending = Order &
  Receipt & { status: 'pending'; payment_url: string; expires_at: string };
type Access = { access_token: string; tenant_id: string; event_id: string; redirect_path?: string };
export class ApiError extends Error {
  constructor(
    public status: number,
    public error: string,
    message: string,
  ) {
    super(message);
  }
}
async function request<T>(
  path: string,
  body?: object,
  headers: Record<string, string> = {},
): Promise<T> {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');
  const init: RequestInit = {
    method: body ? 'POST' : 'GET',
    cache: 'no-store',
    ...(path === '/v1/auth/set-password' && { credentials: 'include', redirect: 'error' }),
    headers: body ? { 'Content-Type': 'application/json', ...headers } : headers,
    body: JSON.stringify(body),
  };
  if (!base && !marketConfig.localFallback) throw new Error('Missing API URL');
  const response = base ? await fetch(base + path, init) : mockRequest(path, init);
  const data = await response.json();
  if (!response.ok) throw new ApiError(response.status, data.error, data.message);
  return data;
}
export function checkout(body: Checkout, key: string = crypto.randomUUID()) {
  return request<Pending>('/v1/studio/checkout', body, { 'Idempotency-Key': key });
}
export function simulate(receipt: Receipt, outcome: Outcome) {
  assertDevMockAllowed();
  return request<{ order_id: string; status: Lowercase<Outcome>; updated_at: string }>(
    '/v1/payments/dev-mock/simulate',
    { ...receipt, outcome },
  );
}
export async function orderStatus({ order_id, order_receipt_token }: Receipt, query = false) {
  const path = '/v1/studio/orders/' + encodeURIComponent(order_id) + '/status';
  const order = await request<Order>(
    query ? path + '?token=' + encodeURIComponent(order_receipt_token) : path,
    undefined,
    query ? {} : { 'x-order-receipt-token': order_receipt_token },
  );
  // The simulator can receive the only copy before the success page mounts.
  if (order.status === 'paid') {
    const key = 'setup:' + order_id + ':' + order_receipt_token;
    if (order.set_password_token) sessionStorage.setItem(key, order.set_password_token);
    else order.set_password_token = sessionStorage.getItem(key) ?? undefined;
  }
  return order;
}

function destination(raw: string) {
  if (
    typeof raw !== 'string' ||
    !raw ||
    raw.trim() !== raw ||
    raw.startsWith('//') ||
    /[\\\s]/.test(raw)
  )
    return;
  if (!raw.startsWith('/') && !/^https:\/\//i.test(raw) && !raw.startsWith(location.origin + '/'))
    return;
  try {
    const url = new URL(raw, location.origin);
    if (!url.username && !url.password && !url.hash && ['http:', 'https:'].includes(url.protocol))
      return url;
  } catch {
    return;
  }
}

export function paymentDestination(order: Pending) {
  const url = destination(order.payment_url);
  if (!url || order.status !== 'pending') throw new Error('Invalid payment URL');
  if (['https://checkout.doku.com', 'https://checkout-sandbox.doku.com'].includes(url.origin))
    return url.href;
  if (url.origin === location.origin && url.pathname === '/checkout/simulator') {
    assertDevMockAllowed();
    if (
      url.searchParams.size === 2 &&
      url.searchParams.get('order_id') === order.order_id &&
      url.searchParams.get('token') === order.order_receipt_token
    )
      return url.href;
  }
  throw new Error('Untrusted payment URL');
}

function cmsDestination(path?: string) {
  const configured = destination(process.env.NEXT_PUBLIC_CMS_URL || '');
  const trusted =
    configured && (configured.protocol === 'https:' || configured.origin === location.origin)
      ? configured
      : undefined;
  const target = destination(path || '');
  if (target && target.origin === location.origin && !target.search) return target.href;
  return trusted?.href;
}

export async function setPassword(token: string, password: string) {
  const access = await request<Access>('/v1/auth/set-password', { token, password });
  if (!access.access_token?.trim()) throw new Error('Missing access token');
  // Cross-document authentication relies on the API's HttpOnly cookie. Never forward the bearer.
  const cms = cmsDestination(access.redirect_path);
  if (cms && decodeURIComponent(cms).includes(access.access_token)) return { cms: undefined };
  return { cms };
}
