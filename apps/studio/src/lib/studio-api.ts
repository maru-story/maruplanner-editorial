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
  Receipt & { status: 'pending'; simulator_url: string; expires_at: string };
export type Access = { access_token: string; tenant_id: string; event_id: string };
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
export function setPassword(token: string, password: string) {
  return request<Access>('/v1/auth/set-password', { token, password });
}
