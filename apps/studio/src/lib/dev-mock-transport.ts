import { devMockAllowed, tiers } from './market-config';
import type { Checkout, Order, Pending, Outcome } from './studio-api';
export function assertDevMockAllowed() {
  if (!devMockAllowed()) throw new Error('DevMock disabled');
}
type RecordEntry = {
  key: string;
  initial: Pending;
  order: Order;
  setup?: string;
  validUntil?: number;
};
const failure = (status: number, error: string) =>
  Response.json({ error, message: error }, { status });
const uuid = () => crypto.randomUUID();
function create(body: Checkout, key: string): RecordEntry {
  const { tier, buyer_email, couple_name, desired_slug } = body;
  const order: Order = {
    tier,
    buyer_email,
    couple_name,
    desired_slug,
    order_id: uuid(),
    amount_due: tiers[tier].amount_due,
    currency: 'IDR',
    status: 'pending',
  };
  const order_receipt_token = uuid();
  return {
    key,
    order,
    initial: {
      ...order,
      status: 'pending',
      order_receipt_token,
      payment_url:
        '/checkout/simulator?order_id=' + order.order_id + '&token=' + order_receipt_token,
      expires_at: new Date(Date.now() + 1800000).toISOString(),
    },
  };
}
function transition(entry: RecordEntry, outcome: Outcome) {
  const { order } = entry;
  if (order.status !== 'pending' || !['PAID', 'FAILED', 'EXPIRED'].includes(outcome))
    return failure(409, 'INVALID_TRANSITION');
  order.status = outcome.toLowerCase() as Lowercase<Outcome>;
  if (order.status === 'paid') {
    order.tenant_id = uuid();
    order.event_id = uuid();
  }
  return Response.json({
    order_id: order.order_id,
    status: order.status,
    updated_at: new Date().toISOString(),
  });
}
function dispatch(entries: RecordEntry[], path: string, init: RequestInit) {
  const headers = new Headers(init.headers);
  const body = JSON.parse(String(init.body ?? '{}'));
  if (path === '/v1/studio/checkout') {
    const key = headers.get('Idempotency-Key');
    if (!key) return failure(400, 'MISSING_KEY');
    const previous = entries.find((e) => e.key === key);
    if (previous) return Response.json(previous.initial);
    const entry = create(body, key);
    entries.push(entry);
    return Response.json(entry.initial);
  }
  if (path === '/v1/auth/set-password') {
    const entry = entries.find((e) => body.token && e.setup === body.token);
    if (!entry?.validUntil || Date.now() >= entry.validUntil)
      return failure(410, 'TOKEN_EXPIRED_OR_USED');
    delete entry.setup;
    return Response.json({
      tenant_id: entry.order.tenant_id,
      event_id: entry.order.event_id,
      access_token: uuid(),
      redirect_path: '/login',
    });
  }
  const url = new URL(path, 'http://localhost');
  const simulate = path === '/v1/payments/dev-mock/simulate';
  const id = simulate
    ? body.order_id
    : url.pathname.match(/^\/v1\/studio\/orders\/([^/]+)\/status$/)?.[1];
  const token = simulate
    ? body.order_receipt_token
    : (headers.get('x-order-receipt-token') ?? url.searchParams.get('token'));
  const entry = entries.find(
    (e) => e.order.order_id === id && e.initial.order_receipt_token === token,
  );
  if (!entry) return failure(404, 'ORDER_NOT_FOUND');
  if (entry.order.status === 'pending' && Date.parse(entry.initial.expires_at) <= Date.now())
    entry.order.status = 'expired';
  if (simulate) return transition(entry, body.outcome);
  if (entry.order.status === 'paid' && !entry.validUntil) {
    entry.setup = uuid();
    entry.validUntil = Date.now() + 900000;
    return Response.json({ ...entry.order, set_password_token: entry.setup });
  }
  return Response.json(entry.order);
}
export function mockRequest(path: string, init: RequestInit) {
  assertDevMockAllowed();
  // Keep read, consumption and persistence synchronous in this tab.
  const entries = JSON.parse(sessionStorage.getItem('mock:orders') ?? '[]');
  const response = dispatch(entries, path, init);
  sessionStorage.setItem('mock:orders', JSON.stringify(entries));
  return response;
}
