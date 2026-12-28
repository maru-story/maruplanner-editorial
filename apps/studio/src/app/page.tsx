'use client';
import Link from 'next/link';
import { useCopy } from './studio';
export default function Home() {
  const { t } = useCopy();
  return (
    <>
      <h1>{t.home}</h1>
      <Link className="cta" href="/checkout">
        {t.choose}
      </Link>
    </>
  );
}
