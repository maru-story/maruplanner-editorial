'use client';
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Benefits, Field, useCopy } from '../studio';
import { tiers, rupiah, marketConfig, type Tier } from '../../lib/market-config';
import { checkout } from '../../lib/studio-api';

export default function CheckoutPage() {
  const { locale, t } = useCopy();
  const router = useRouter();
  const [tier, select] = useState<Tier>('editorial');
  const [email, setEmail] = useState('');
  const [couple, setCouple] = useState('');
  const [slug, setSlug] = useState('');
  const [submitted, submit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, fail] = useState(false);
  const attempt = useRef({ payload: '', key: '' });
  const invalidEmail = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const invalidSlug = !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug);
  async function pay(event: React.FormEvent) {
    event.preventDefault();
    submit(true);
    if (busy || invalidEmail || invalidSlug || !couple.trim()) return;
    setBusy(true);
    fail(false);
    try {
      const body = {
        tier,
        buyer_email: email.trim(),
        couple_name: couple.trim(),
        desired_slug: slug,
        market_code: marketConfig.market_code,
        locale,
      };
      const payload = JSON.stringify(body);
      if (attempt.current.payload !== payload)
        attempt.current = { payload, key: crypto.randomUUID() };
      const order = await checkout(body, attempt.current.key);
      const params = new URLSearchParams({
        order_id: order.order_id,
        token: order.order_receipt_token,
      });
      router.push(
        '/checkout/' +
          (marketConfig.gateway === 'dev_mock' ? 'simulator' : 'success') +
          '?' +
          params,
      );
    } catch {
      fail(true);
      setBusy(false);
    }
  }
  return (
    <>
      <h1>{t.choose}</h1>
      <form noValidate onSubmit={pay}>
        <div className="plans">
          {(Object.keys(tiers) as Tier[]).map((id) => (
            <button key={id} type="button" aria-pressed={tier === id} onClick={() => select(id)}>
              <strong>{tiers[id].name}</strong>
              <span>{rupiah(tiers[id].amount_due)}</span>
              <Benefits tier={id} />
            </button>
          ))}
        </div>
        <Field
          name="buyer_email"
          type="email"
          autoComplete="email"
          label={t.email}
          placeholder={t.emailHint}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={submitted && invalidEmail ? t.invalidEmail : undefined}
        />
        <Field
          name="couple_name"
          label={t.couple}
          placeholder={t.coupleHint}
          value={couple}
          onChange={(e) => setCouple(e.target.value)}
          error={submitted && !couple.trim() ? t.invalidCouple : undefined}
        />
        <Field
          name="desired_slug"
          label={t.slug}
          placeholder={t.slugHint}
          autoCapitalize="none"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          error={(submitted || slug) && invalidSlug ? t.invalidSlug : undefined}
        />
        <output>maruplanner.my.id/{slug}</output>
        {failed && <p role="alert">{t.error}</p>}
        <button className="cta" disabled={busy}>
          {busy ? t.busy : t.pay + ' ' + rupiah(tiers[tier].amount_due)}
        </button>
      </form>
    </>
  );
}
