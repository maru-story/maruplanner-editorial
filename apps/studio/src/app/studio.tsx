'use client';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useRef, useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { CURATED_UNSPLASH_SAMPLE_PHOTOS, optimizeUnsplashUrl } from '@maruplanner/design-tokens';
import { copy, type Locale } from '../lib/i18n';
import { tiers, type Tier } from '../lib/market-config';

gsap.registerPlugin(useGSAP);
const language = createContext<Locale>('id');
export function useCopy() {
  const locale = useContext(language);
  return { locale, t: copy[locale] };
}
const photo = CURATED_UNSPLASH_SAMPLE_PHOTOS[0]!;
export function Studio({ children }: { children: React.ReactNode }) {
  const [locale, set] = useState<Locale>('id');
  const t = copy[locale];
  const scope = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        gsap.from('section', { opacity: 0, y: 8, duration: 0.32, clearProps: 'opacity,transform' });
    },
    { scope },
  );
  useEffect(() => {
    if (sessionStorage.getItem('language') === 'en') set('en');
  }, []);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  const next = locale === 'id' ? 'en' : 'id';
  if (usePathname() === '/')
    return (
      <language.Provider value={locale}>
        {children}
        <footer className="quizFooter">
          <Link href="/checkout">{t.choose}</Link>
          <button
            lang={next}
            onClick={() => {
              sessionStorage.setItem('language', next);
              set(next);
            }}
          >
            {next === 'en' ? 'English' : 'Indonesia'}
          </button>
        </footer>
      </language.Provider>
    );
  return (
    <language.Provider value={locale}>
      <header>
        <Link href="/">Maruplanner</Link>
        <button
          lang={next}
          onClick={() => {
            sessionStorage.setItem('language', next);
            set(next);
          }}
        >
          {next === 'en' ? 'English' : 'Indonesia'}
        </button>
      </header>
      <main ref={scope}>
        <aside>
          <Image
            unoptimized
            priority
            src={optimizeUnsplashUrl(photo.raw_image_url)}
            alt={t.alt}
            width={800}
            height={1200}
          />
        </aside>
        <section>
          <Suspense fallback={<p>{t.loading}</p>}>{children}</Suspense>
        </section>
      </main>
      <footer>
        {t.photo} <a href={photo.photographer_url}>{photo.photographer_name}</a> {t.via}{' '}
        <a href={photo.unsplash_url}>Unsplash</a>
      </footer>
    </language.Provider>
  );
}
export function Benefits({ tier }: { tier: Tier }) {
  const { t } = useCopy();
  const plan = tiers[tier];
  return (
    <span className="benefits">
      {plan.days} {t.days} · {plan.guests.toLocaleString('id-ID')} {t.guests}
      <br />
      {plan.watermark_enabled ? t.lite : t.full}
      {tier === 'signature' && (
        <>
          <br />
          {t.qr}
        </>
      )}
    </span>
  );
}
export function Field({
  name,
  label,
  error,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { name: string; label: string; error?: string }) {
  return (
    <label>
      {label}
      <input
        name={name}
        required
        aria-invalid={!!error}
        aria-describedby={error ? name + '-error' : undefined}
        {...props}
      />
      {error && (
        <small id={name + '-error'} role="alert">
          {error}
        </small>
      )}
    </label>
  );
}
