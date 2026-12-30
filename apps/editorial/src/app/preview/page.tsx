'use client';

import Image from 'next/image';
import { useEffect, useState, type CSSProperties } from 'react';
import { z } from 'zod';
import {
  DesignTokensV1Schema,
  generateCssVariables,
  identifySample,
  isSessionId,
  validateTokenContrast,
} from '@maruplanner/design-tokens';
import { studioOrigin } from '@/lib/magazine';
import './live.css';

const session = z.object({
  id: z.string(),
  status: z.literal('generated'),
  converted_at: z.null(),
  expires_at: z.string().datetime({ offset: true }),
  design_tokens: DesignTokensV1Schema.strict(),
});

async function load(signal: AbortSignal) {
  const ids = new URLSearchParams(location.search).getAll('session');
  const id = ids[0];
  const api = process.env.NEXT_PUBLIC_API_URL;
  if (!studioOrigin || !api || ids.length !== 1 || !id || !isSessionId(id)) return null;
  const response = await fetch(new URL('/v1/studio/quiz-sessions/' + id, api), {
    signal,
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'error',
  });
  if (!response.ok) return null;
  const data = session.parse(await response.json());
  const tokens = data.design_tokens;
  if (
    data.id !== id ||
    Date.parse(data.expires_at) <= Date.now() ||
    tokens.art_direction !== 'editorial_magazine' ||
    !validateTokenContrast(tokens).pass
  )
    return null;
  return { id, tokens };
}

export default function Preview() {
  const [result, setResult] = useState<Awaited<ReturnType<typeof load>>>();
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal)
      .catch(() => null)
      .then((value) => {
        if (!controller.signal.aborted) setResult(value);
      });
    return () => controller.abort();
  }, []);
  if (result === undefined)
    return (
      <main className="live notice" role="status">
        Membuka undangan…
      </main>
    );
  if (!result || !studioOrigin)
    return (
      <main className="live notice">
        <h1>Pratinjau belum tersedia atau sudah berakhir.</h1>
        {studioOrigin && <a href={studioOrigin}>Buat undangan baru</a>}
      </main>
    );
  const { id, tokens } = result;
  const sample = identifySample(tokens.palette);
  const { copy } = tokens;
  // The free reader has a fixed section list and no CMS message listener.
  return (
    <main className="live" style={generateCssVariables(tokens) as CSSProperties}>
      <header>
        Maruplanner <span>Pratinjau undangan</span>
      </header>
      <section id="cover">
        {sample && (
          <Image
            unoptimized
            width={960}
            height={1200}
            src={studioOrigin + '/quiz/' + sample + '.webp'}
            alt=""
          />
        )}
        <div>
          {copy.cover_eyebrow}
          <h1>
            Nadia <em>&amp; Aris</em>
          </h1>
          <p>{copy.tagline || copy.opening_note}</p>
          <p>
            Minggu, 14 Februari 2027
            <br />
            Amanjiwo, Magelang
          </p>
          <a href="#bride_groom">Buka undangan ↓</a>
        </div>
      </section>
      <section id="bride_groom">
        <h2>Mempelai</h2>
        <div>
          <p>
            Nadia
            <br />
            <small>Putri keluarga Pradana</small>
          </p>
          <p>
            Aris
            <br />
            <small>Putra keluarga Wicaksono</small>
          </p>
        </div>
      </section>
      <section id="story">
        <h2>Kisah kami</h2>
        <blockquote>{copy.story_intro || copy.opening_note}</blockquote>
      </section>
      <section id="akad_resepsi">
        <h2>Rangkaian acara</h2>
        <p>
          Minggu, 14 Februari 2027
          <br />
          Amanjiwo, Magelang
        </p>
        <dl>
          <dt>Akad nikah</dt>
          <dd>09.00 WIB</dd>
          <dt>Resepsi</dt>
          <dd>11.00 WIB</dd>
        </dl>
      </section>
      <aside>
        <h2>Ingin melanjutkan undangan ini?</h2>
        <p>Pilih paket untuk melengkapi undangan dan membagikannya kepada tamu.</p>
        <a href={studioOrigin + '/checkout?quiz_session_id=' + id}>Lihat 3 paket undangan</a>
        <a href={studioOrigin + '/?resume=' + id}>Ubah pilihan</a>
      </aside>
    </main>
  );
}
