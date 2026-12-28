'use client';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useCopy, Field } from '../../studio';
import { ApiError, setPassword } from '../../../lib/studio-api';
export default function Password() {
  const { t } = useCopy();
  const params = useSearchParams();
  const token = params.get('token');
  const [password, change] = useState('');
  const [confirm, repeat] = useState('');
  const [submitted, submit] = useState(false);
  const [state, set] = useState<'idle' | 'busy' | 'gone' | 'error'>('idle');
  const [access, grant] = useState<{ cms?: string }>();
  const [details, showDetails] = useState(false);
  const slug = params.get('slug');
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
          <strong>{t.home}</strong>
          {slug && (
            <p>
              {t.slug} · maruplanner.my.id/{slug}
            </p>
          )}
          {access.cms ? (
            <a className="cta" href={access.cms} referrerPolicy="no-referrer">
              {t.open}
            </a>
          ) : (
            <>
              <button className="cta" aria-expanded={details} onClick={() => showDetails(!details)}>
                {t.handoff}
              </button>
              {details && <p role="status">{t.cmsHelp}</p>}
            </>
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
            change('');
            repeat('');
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
