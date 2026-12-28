'use client';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useCopy, Field } from '../../studio';
import { marketConfig } from '../../../lib/market-config';
import { ApiError, setPassword, type Access } from '../../../lib/studio-api';
export default function Password() {
  const { t } = useCopy();
  const params = useSearchParams();
  const token = params.get('token');
  const [password, change] = useState('');
  const [confirm, repeat] = useState('');
  const [submitted, submit] = useState(false);
  const [state, set] = useState<'idle' | 'busy' | 'gone' | 'error'>('idle');
  const [access, grant] = useState<Access>();
  const cms = process.env.NEXT_PUBLIC_CMS_URL;
  if (state === 'gone' || !token)
    return (
      <>
        <h1>410</h1>
        <p role="alert">{t.gone}</p>
        <Link className="cta" href="/checkout">
          {t.back}
        </Link>
      </>
    );
  if (access)
    return (
      <>
        <h1>{t.done}</h1>
        <div className="summary">
          {!cms && marketConfig.gateway === 'dev_mock' && <strong>{t.handoff}</strong>}
          <p>tenant_id {access.tenant_id}</p>
          <p>event_id {access.event_id}</p>
          {cms && (
            <a className="cta" href={cms}>
              {t.open}
            </a>
          )}
        </div>
      </>
    );
  return (
    <>
      <h1>{t.setup}</h1>
      <p>maruplanner.my.id/{params.get('slug')}</p>
      <form
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          submit(true);
          if (password.length < 8 || password !== confirm || state === 'busy') return;
          set('busy');
          try {
            grant(await setPassword(token, password));
          } catch (error) {
            set(error instanceof ApiError && error.status === 410 ? 'gone' : 'error');
          }
        }}
      >
        <Field
          name="password"
          type="password"
          autoComplete="new-password"
          label={t.password}
          value={password}
          onChange={(e) => change(e.target.value)}
          error={submitted && password.length < 8 ? t.short : undefined}
        />
        <Field
          name="confirm"
          type="password"
          autoComplete="new-password"
          label={t.confirm}
          value={confirm}
          onChange={(e) => repeat(e.target.value)}
          error={submitted && password !== confirm ? t.mismatch : undefined}
        />
        {state === 'error' && <p role="alert">{t.error}</p>}
        <button className="cta" disabled={state === 'busy'}>
          {state === 'busy' ? t.busy : t.save}
        </button>
      </form>
    </>
  );
}
