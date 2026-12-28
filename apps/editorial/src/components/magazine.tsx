'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger';
import {
  VISUAL_PACING_MOTION,
  optimizeUnsplashUrl,
  withUnsplashAttributionUtm,
} from '@maruplanner/design-tokens';
import { buildTokenCssVariables } from '@/lib/design-tokens';
import {
  studioOrigin,
  compose,
  previewUpdate,
  sample,
  type Access,
  type Core,
} from '@/lib/magazine';
import './magazine.css';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const photos = {
  cover: [
    '1706857918368-cd56b0063586',
    'Stephanie Hernandez',
    'whitecanvascreative',
    'Pasangan pengantin di depan dinding berukir',
  ],
  portrait: ['1567051181435-c9c9647c9cd4', 'Jonathan Borba', 'jonathanborba', 'Potret pernikahan'],
  detail: ['1551468133-32ed0f9d86f1', 'Kerri Shaver', 'kaerieann', 'Detail hari pernikahan'],
  venue: ['1620549146396-9024d914cd99', 'Mario La Pergola', 'mlapergolaphoto', 'Lanskap Magelang'],
  horizon: ['1612065460245-81407b175d79', 'Lucas Mendes', 'lucasmendesph', 'Cakrawala di kejauhan'],
} as const;

function Photo({ slot }: { slot: keyof typeof photos }) {
  const [id, , , alt] = photos[slot];
  return (
    <figure className={slot}>
      <Image
        unoptimized
        fill
        priority={slot === 'cover'}
        alt={alt}
        src={optimizeUnsplashUrl('https://images.unsplash.com/photo-' + id)}
      />
    </figure>
  );
}

function Rsvp() {
  const [error, setError] = useState('');
  const [reply, setReply] = useState('');
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const name = String(fields.get('name')).trim();
        setReply('');
        if (!/\p{L}/u.test(name)) {
          setError('Masukkan nama Anda.');
          event.currentTarget.querySelector('input')?.focus();
          return;
        }
        setError('');
        setReply(name + ' · ' + fields.get('attendance') + ' · ' + fields.get('wish'));
      }}
    >
      <h2>Konfirmasi hadir</h2>
      <p>Simulasi undangan. Jawaban hanya tampil di halaman ini.</p>
      <label>
        Nama
        <input name="name" maxLength={80} aria-invalid={!!error} aria-describedby="name-error" />
      </label>
      <p id="name-error" role="alert">
        {error}
      </p>
      <label>
        Kehadiran
        <select name="attendance">
          <option>Hadir</option>
          <option>Berhalangan</option>
        </select>
      </label>
      <label>
        Doa untuk kami
        <textarea name="wish" maxLength={300} />
      </label>
      <button className="action">
        Tampilkan jawaban <span>→</span>
      </button>
      <output>{reply}</output>
    </form>
  );
}

function Account({ account }: { account: string }) {
  const [feedback, setFeedback] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(account);
      setFeedback('Nomor contoh tersalin.');
    } catch {
      setFeedback('Pilih nomor di atas lalu salin secara manual.');
    }
  }
  return (
    <div>
      <p>{account}</p>
      <button className="action" type="button" onClick={copy} aria-label={'Salin ' + account}>
        Salin nomor <span>↓</span>
      </button>
      <p role="status">{feedback}</p>
    </div>
  );
}

const secondSample = {
  ...sample,
  visual_pacing: 'bold_kinetic',
  motion: VISUAL_PACING_MOTION.bold_kinetic,
  event_format: 'grand_celebration',
} as const;

export function Magazine({
  preview,
  watermark_enabled,
  slug,
}: Access & { slug: 'nadia-aris' | 'ayu-bima' }) {
  const second = slug === 'ayu-bima';
  const [bride, groom] = second ? ['Ayu', 'Bima'] : ['Nadia', 'Aris'];
  const calendar = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Maruplanner//Wedding//ID',
    'BEGIN:VEVENT',
    'UID:' + slug + '-20270214@maruplanner.my.id',
    'DTSTAMP:20261228T000000Z',
    'DTSTART:20270214T010000Z',
    'DTEND:20270214T060000Z',
    'SUMMARY:Pernikahan ' + bride + ' dan ' + groom,
    'LOCATION:Amanjiwo Magelang',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');

  const [tokens, setTokens] = useState<typeof sample>(second ? secondSample : sample);
  const [menu, setMenu] = useState(false);
  const root = useRef<HTMLElement>(null);
  const plan = compose(tokens, { preview, watermark_enabled });
  const { duration, ease, scale, travel } = plan;
  useEffect(() => {
    if (!preview) return;
    const receive = (event: MessageEvent) =>
      setTokens((current) => previewUpdate(event, preview, current));
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [preview]);

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const select = gsap.utils.selector(root);
        gsap
          .timeline({ defaults: { duration, ease } })
          .set(select('.curtain'), { display: 'grid' })
          .from(select('.curtain b'), { yPercent: 105 })
          .from(select('.curtain i'), { scaleX: 0 }, '<')
          .to(select('.curtain'), { clipPath: 'inset(0% 0% 100% 0%)' })
          .set(select('.curtain'), { display: 'none' })
          .from(select('.cover img'), { scale }, '<');
        for (const frame of select('.diptych figure')) {
          gsap.fromTo(
            frame.querySelector('img'),
            { yPercent: -travel },
            {
              yPercent: travel,
              ease: 'none',
              scrollTrigger: {
                trigger: frame,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            },
          );
        }
      });
      return () => media.revert();
    },
    {
      scope: root,
      dependencies: [duration, ease, scale, travel, plan.story],
      revertOnUpdate: true,
    },
  );

  const { copy } = tokens;
  const sections: Record<Core, React.ReactNode> = {
    cover: (
      <>
        <Photo slot="cover" />
        <div className="welcome">
          <div className="eyebrow">
            {copy.cover_eyebrow}
            <span>Magelang, Jawa Tengah</span>
          </div>
          <h1>
            {bride} <em>&amp; {groom}</em>
          </h1>
          <p>{copy.opening_note}</p>
          <dl>
            <div>
              <dt>Hari &amp; Tanggal</dt>
              <dd>Minggu, 14 Februari 2027</dd>
            </div>
            <div>
              <dt>Tempat</dt>
              <dd>Amanjiwo, Magelang</dd>
            </div>
          </dl>
          <a className="action" href="#bride_groom">
            Buka undangan <span>↓</span>
          </a>
        </div>
      </>
    ),
    bride_groom: (
      <>
        <h2>Mempelai</h2>
        <div>
          <h3>{bride}</h3>
          <p>Putri keluarga Pranoto</p>
        </div>
        <div>
          <h3>{groom}</h3>
          <p>Putra keluarga Wicaksono</p>
        </div>
      </>
    ),
    story: (
      <>
        <div className="intro">
          <h2>Kisah kami</h2>
          <p>{copy.story_intro}</p>
        </div>
        <div className="diptych">
          <Photo slot="portrait" />
          <Photo slot="detail" />
        </div>
        <blockquote>{copy.tagline}</blockquote>
      </>
    ),
    akad_resepsi: (
      <>
        <h2>Rangkaian acara</h2>
        <div className="schedule">
          <div>
            <strong>14</strong>Minggu, 14 Februari 2027
          </div>
          <div>
            <p>
              Akad nikah <time>08.00 WIB</time>
            </p>
            <p>
              Resepsi <time>11.00 WIB</time>
            </p>
            <h3>Amanjiwo, Magelang</h3>
            <a href="https://www.google.com/maps/search/?api=1&query=Amanjiwo+Magelang">
              Buka Google Maps ↗
            </a>
            <a
              download={slug + '.ics'}
              href={'data:text/calendar;charset=utf-8,' + encodeURIComponent(calendar)}
            >
              Simpan ke kalender ↓
            </a>
          </div>
        </div>
        <Photo slot="venue" />
      </>
    ),
    gallery: (
      <>
        <h2>Galeri</h2>
        <div className="gallery">
          <Photo slot="detail" />
          <Photo slot="cover" />
          <Photo slot="portrait" />
        </div>
      </>
    ),
    rsvp: (
      <>
        <Rsvp />
        <div className="envelope">
          <h2>Amplop Digital</h2>
          <p>Rekening fiktif untuk contoh. Jangan melakukan transfer.</p>
          <Account account={'DEMO-001-' + bride} />
          <Account account={'DEMO-002-' + groom} />
        </div>
      </>
    ),
    closing: (
      <>
        <Photo slot="horizon" />
        <h2>Terima kasih</h2>
        <p>{copy.closing_note}</p>
      </>
    ),
  };

  return (
    <main
      ref={root}
      className="magazine"
      style={buildTokenCssVariables(tokens)}
      data-cover={plan.cover}
      data-story={plan.story}
      data-rhythm={plan.rhythm}
    >
      <div className="curtain" aria-hidden="true">
        <div>
          <b>
            {bride[0]} &amp; {groom[0]}
          </b>
          <i />
        </div>
      </div>
      <header>
        <a href="#cover">
          {bride} &amp; {groom}
        </a>
        <small>
          <span>Edisi 01 / 14.02.2027</span>
          <span>14.02.27</span>
        </small>
        <button aria-expanded={menu} aria-controls="contents" onClick={() => setMenu(!menu)}>
          Menu
        </button>
        <nav id="contents" data-open={menu} onClick={() => setMenu(false)}>
          <a href="#story">Kisah</a>
          <a href="#akad_resepsi">Rangkaian acara</a>
          {!preview && (
            <>
              <a href="#gallery">Galeri</a>
              <a href="#rsvp">Konfirmasi hadir</a>
            </>
          )}
        </nav>
      </header>
      {plan.sections.map((id) => (
        <section key={id} id={id}>
          {sections[id]}
        </section>
      ))}
      {plan.paywall && (
        <aside>
          <h2>Lanjutkan undangan</h2>
          <p>Pilih paket untuk membuka galeri, konfirmasi hadir, dan penutup.</p>
          <a
            className="action"
            target="_top"
            href={(studioOrigin || 'https://studio.maruplanner.my.id') + '/checkout'}
          >
            Pilih paket <span>→</span>
          </a>
        </aside>
      )}
      <footer>
        Foto di <a href={withUnsplashAttributionUtm('https://unsplash.com')}>Unsplash</a>
        {Object.entries(photos)
          .filter(([key]) => !preview || key !== 'horizon')
          .map(([key, [, name, user]]) => (
            <a key={key} href={withUnsplashAttributionUtm('https://unsplash.com/@' + user)}>
              {name}
            </a>
          ))}
        {plan.watermark && <small>Dibuat dengan Maruplanner</small>}
      </footer>
    </main>
  );
}
