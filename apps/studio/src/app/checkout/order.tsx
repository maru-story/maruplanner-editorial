'use client';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { orderStatus, simulate, type Order, type Outcome } from '../../lib/studio-api';
import { marketConfig, tiers, rupiah } from '../../lib/market-config';
import { Benefits, useCopy } from '../studio';

export function OrderView({ simulator = false }: { simulator?: boolean }) {
  const params = useSearchParams();
  return <OrderDetails key={params.toString()} simulator={simulator} />;
}
function OrderDetails({ simulator }: { simulator: boolean }) {
  const { t } = useCopy();
  const params = useSearchParams();
  const router = useRouter();
  const id = params.get('order_id') || '';
  const token = params.get('token') || params.get('order_receipt_token') || '';
  const blocked = simulator && marketConfig.gateway !== 'dev_mock';
  const [order, set] = useState<Order>();
  const [failed, fail] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (blocked) return;
    if (!id || !token) {
      fail(true);
      return;
    }
    let active = true;
    orderStatus({ order_id: id, order_receipt_token: token })
      .then((data) => {
        if (active) set(data);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [id, token, blocked]);
  async function pay(outcome: Outcome) {
    setBusy(true);
    const receipt = { order_id: id, order_receipt_token: token };
    try {
      await simulate(receipt, outcome);
      const updated = await orderStatus(receipt);
      if (updated.status === 'paid') router.replace('/checkout/success?' + params);
      else set(updated);
    } catch {
      fail(true);
    } finally {
      setBusy(false);
    }
  }
  const retry = (
    <Link className="cta" href="/checkout">
      {t.retry}
    </Link>
  );
  if (blocked) return <h1>{t.blocked}</h1>;
  if (failed)
    return (
      <>
        <p role="alert">{t.error}</p>
        {retry}
      </>
    );
  if (!order) return <p role="status">{t.loading}</p>;
  const setup = new URLSearchParams({
    token: order.set_password_token || '',
    slug: order.desired_slug,
  });
  return (
    <>
      <h1>{simulator ? t.simulator : t[order.status]}</h1>
      {simulator && <p role="status">{t[order.status]}</p>}
      <h2>{order.couple_name}</h2>
      <p>maruplanner.my.id/{order.desired_slug}</p>
      <div className="summary">
        <strong>
          {tiers[order.tier].name} · {rupiah(order.amount_due)}
        </strong>
        <Benefits tier={order.tier} />
      </div>
      <p>ID {order.order_id}</p>
      {order.status === 'pending' &&
        simulator &&
        (['PAID', 'FAILED', 'EXPIRED'] as const).map((outcome) => (
          <button key={outcome} disabled={busy} className="cta" onClick={() => pay(outcome)}>
            {outcome}
          </button>
        ))}
      {order.status === 'paid' &&
        (order.set_password_token ? (
          <Link className="cta" href={'/auth/set-password?' + setup}>
            {t.setup}
          </Link>
        ) : (
          <p>{t.missing}</p>
        ))}
      {(order.status === 'failed' || order.status === 'expired') && (
        <>
          <p>{t.again}</p>
          {retry}
        </>
      )}
      {!simulator && order.status === 'pending' && (
        <button className="cta" onClick={() => window.location.reload()}>
          {t.retry}
        </button>
      )}
    </>
  );
}
