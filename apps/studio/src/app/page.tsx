'use client';
import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { DM_Sans, Instrument_Serif } from 'next/font/google';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { useCopy } from './studio';
import { compress } from '../lib/photo';
import { quizCopy } from '../lib/quiz-copy';
import {
  samples,
  QuizError,
  createDraft,
  extract,
  payload,
  handoff,
  type Photo,
  type Sample,
  type Answers,
} from '../lib/quiz';
import { primaryLabelColor } from '@maruplanner/design-tokens';
import { editorialPreview, readPreview, saveRecovery, savePreview, webpUrl } from '../lib/resume';
import { marketConfig } from '../lib/market-config';
import './quiz.css';

const display = Instrument_Serif({
  weight: '400',
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--display',
});
const body = DM_Sans({ subsets: ['latin'], variable: '--body' });
const pace = ['quiet_timeless', 'warm_intimate', 'bold_kinetic'] as const;
const event = ['intimate_modern', 'grand_celebration', 'modern_heritage'] as const;
const demos = {
  quiet_timeless: { duration: 0.95, y: 8, ease: 'power2.out', stagger: 0 },
  warm_intimate: { duration: 0.68, y: 16, ease: 'power3.out', stagger: 0.14 },
  bold_kinetic: { duration: 0.42, y: 28, ease: 'expo.out', stagger: 0.05 },
};
const sampleUrl = (s: Sample) => '/quiz/' + s[0] + '.webp';

function Highlight({ photo }: { photo: Photo }) {
  const root = useRef<HTMLElement>(null);
  const { locale } = useCopy();
  const [phase, setPhase] = useState(0);
  useGSAP(
    () => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setPhase(1);
        return;
      }
      gsap.from('i', { scaleX: 0, stagger: 0.12, duration: 0.36, delay: 0.25 });
      gsap.delayedCall(1.05, () => setPhase(1));
    },
    { scope: root },
  );
  return (
    <main ref={root} className={'highlight ' + display.variable + ' ' + body.variable}>
      <Image fill unoptimized src={photo.url} alt="" />
      Editorial Magazine
      <h1>
        Nadia <em>&amp; Aris</em>
      </h1>
      <div aria-hidden="true">
        {photo.colors.map((background, i) => (
          <i key={i} style={{ background }} />
        ))}
      </div>
      <span role="status">{quizCopy[locale].loading[phase]}</span>
    </main>
  );
}

export default function Quiz() {
  const { locale, t } = useCopy();
  const q = quizCopy[locale];
  const [step, setStep] = useState(0);
  const [photo, setPhoto] = useState<Photo>();
  const [answers, setAnswers] = useState<Answers>({
    visual_pacing: 'warm_intimate',
    event_format: 'intimate_modern',
    copy: { tagline: '', couple_song_hint: '' },
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [replay, play] = useState(0);
  const [last, setLast] = useState<{ id: string; left: number }>();
  const draft = useRef('');
  const seen = useRef(new Set<string>());
  const current = useRef<AbortController | null>(null);
  const names = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => () => current.current?.abort(), []);
  const generating = useRef(false);
  const navigating = useRef(false);
  useEffect(() => {
    function returned(event: PageTransitionEvent) {
      if (!event.persisted) return;
      generating.current = navigating.current = false;
      setBusy(false);
    }
    window.addEventListener('pageshow', returned);
    return () => window.removeEventListener('pageshow', returned);
  }, []);
  useEffect(() => {
    const snapshot = readPreview();
    if (!snapshot) return;
    draft.current = snapshot.id ?? '';
    setAnswers(snapshot.answers);
    setPhoto(snapshot.photo);
    if (snapshot.id) setLast({ id: snapshot.id, left: snapshot.left });
    else setError(snapshot.photo ? q.restart : q.reselect);
    setStep(snapshot.photo ? 4 : 1);
  }, []);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step]);
  useGSAP(
    () => {
      if (step === 2 && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        gsap.from('span', { opacity: 0, ...demos[answers.visual_pacing] });
    },
    { scope: names, dependencies: [step, replay, answers.visual_pacing], revertOnUpdate: true },
  );
  function go(index: number) {
    current.current?.abort();
    setBusy(false);
    setError('');
    setStep(index);
  }
  async function run(task: (signal: AbortSignal) => Promise<void>) {
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;
    const { signal } = controller;
    setBusy(true);
    setError('');
    try {
      await task(signal);
    } catch (e) {
      if (signal.aborted) return;
      const status = e instanceof QuizError ? e.status : 0;
      if ([404, 409, 410].includes(status)) {
        draft.current = '';
        seen.current.clear();
        setLast(undefined);
        const local = photo && { ...photo, source: undefined };
        setPhoto(local);
        saveRecovery(answers, local);
        if (step === 4 && local) {
          setError(q.restart);
          return;
        }
        setStep(1);
      } else if (step === 4) {
        if (status === 429 && last && last.id === draft.current) {
          setLast({ ...last, left: 0 });
          setError(q.exhausted);
        } else setError(status === 429 ? q.limit : q.error);
        return;
      }
      setError(
        status === 409
          ? q.converted
          : [404, 410].includes(status)
            ? q.expired
            : status === 429
              ? q.limit
              : status === 503
                ? q.unavailable
                : status === 422
                  ? q.invalid
                  : e instanceof Error && e.message === 'size'
                    ? q.large
                    : q.error,
      );
    } finally {
      if (!signal.aborted && !navigating.current) setBusy(false);
    }
  }
  function choose(input: File | Sample) {
    void run(async (signal) => {
      let image: Blob | Sample = input;
      if (input instanceof File) {
        try {
          image = await compress(input, signal);
        } catch (e) {
          if (e instanceof Error && e.message === 'size') throw e;
          throw new QuizError(422);
        }
      }
      signal.throwIfAborted();
      const id = draft.current || (await createDraft(locale, signal));
      signal.throwIfAborted();
      draft.current = id;
      const url = image instanceof Blob ? await webpUrl(image) : sampleUrl(image);
      const result = await extract(id, image, url, signal);
      signal.throwIfAborted();
      setPhoto(result);
    });
  }
  function advance() {
    if (step < 4) return go(step + 1);
    if (!photo || generating.current) return;
    generating.current = true;
    void run(async (signal) => {
      if (!marketConfig.localFallback && !preview) throw new QuizError(503);
      let bound = photo;
      if (!photo.source) {
        let input: Sample | Blob;
        try {
          input = photo.sample ?? (await (await fetch(photo.url, { signal })).blob());
          if (input instanceof Blob && (!input.size || input.type !== 'image/webp'))
            throw new Error();
        } catch {
          if (signal.aborted) return;
          setPhoto(undefined);
          saveRecovery(answers);
          setStep(1);
          setError(q.reselect);
          return;
        }
        const fresh = draft.current || (await createDraft(locale, signal));
        signal.throwIfAborted();
        draft.current = fresh;
        bound = await extract(fresh, input, photo.url, signal);
        signal.throwIfAborted();
        setPhoto(bound);
      }
      const id = draft.current;
      if (!id || !bound.source) throw new QuizError(422);
      const left = await handoff(
        id,
        payload(answers, locale, bound.source, bound.palette_source),
        signal,
        seen.current,
      );
      signal.throwIfAborted();
      setLast({ id, left });
      if (!marketConfig.localFallback && preview) {
        savePreview({ id, left, answers, photo: bound });
        window.location.assign(preview + '?session=' + encodeURIComponent(id));
        navigating.current = true;
      }
    }).finally(() => {
      if (!navigating.current) generating.current = false;
    });
  }
  const cover = photo ? photo.sample : samples[0];
  const rhythm = step === 2;
  const preview = editorialPreview();
  if (step === 4 && busy && photo) return <Highlight photo={photo} />;
  const primary = photo?.colors[1];
  return (
    <>
      <div className={'quiz ' + display.variable + ' ' + body.variable}>
        <header>
          Maruplanner
          <div>
            {q.step} {step + 1} {q.of} 5{' '}
            <div className="segments">
              {q.titles.map((label, i) => (
                <i key={label} data-on={i <= step} />
              ))}
            </div>
          </div>
        </header>
        <main>
          <div className="cover">
            <Image
              unoptimized
              priority
              fill
              src={photo?.url ?? sampleUrl(samples[0])}
              alt={q.titles[1] ?? ''}
              style={{ objectPosition: '50% ' + (cover?.[2] ?? 50) + '%' }}
            />
            <div ref={names} className="names">
              <span>Nadia</span>{' '}
              <span>
                <em>&amp;</em>
              </span>{' '}
              <span>
                <em>Aris</em>
              </span>
            </div>
            <time dateTime="2027-02-14">{q.date}</time>
          </div>
          <div className="panel">
            <h1 ref={heading} tabIndex={-1}>
              {q.titles[step]}
            </h1>
            <p>{q.intro[step]}</p>
            {step === 0 && (
              <>
                <div className="selected">
                  Editorial Magazine <small>✓ {q.chosen}</small>
                </div>
                {['Modern Gallery', 'Cinema', 'Music / Vinyl'].map((name, i) => (
                  <details key={name}>
                    <summary>
                      {name}
                      <small>{q.soon}</small>
                    </summary>
                    <p>{q.styles[i]}</p>
                  </details>
                ))}
              </>
            )}
            {step === 1 && (
              <>
                <input
                  hidden
                  ref={file}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) choose(f);
                    e.target.value = '';
                  }}
                />
                <button
                  className="upload"
                  onClick={() => file.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const files = e.dataTransfer.files;
                    if (files.length === 1) choose(files[0]!);
                    else setError(q.invalid);
                  }}
                >
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    stroke="currentColor"
                    fill="none"
                    strokeWidth="1.5"
                  >
                    <path d="M2 15v6h20v-6M12 16V2m-8 8 8-8 8 8" />
                  </svg>
                  {photo ? q.change : q.upload}
                  <small>JPG, PNG, WebP</small>
                </button>
                <button
                  className="link"
                  onClick={() =>
                    choose(samples[(samples.findIndex((s) => s === photo?.sample) + 1) % 4]!)
                  }
                >
                  {q.sample}
                </button>
                <div className="samples">
                  {samples.map((s, i) => (
                    <button
                      key={s[0]}
                      aria-pressed={photo?.sample === s}
                      aria-label={s[1] + ' · ' + (i + 1)}
                      onClick={() => choose(s)}
                    >
                      <Image
                        fill
                        unoptimized
                        alt=""
                        src={sampleUrl(s)}
                        style={{ objectPosition: '50% ' + s[2] + '%' }}
                      />
                    </button>
                  ))}
                </div>
                <div role="status" className="credit">
                  {photo ? q.palette : q.empty}
                  {photo?.sample && (
                    <a href={'https://unsplash.com/photos/' + photo.sample[0]}>{photo.sample[1]}</a>
                  )}
                </div>
                {photo && (
                  <div className="swatch">
                    {photo.colors.map((color, i) => (
                      <i key={i} style={{ backgroundColor: color }} />
                    ))}
                  </div>
                )}
              </>
            )}
            {(rhythm || step === 3) && (
              <div role="radiogroup" aria-label={q.titles[step]}>
                {(rhythm
                  ? ['Quiet & Timeless', 'Warm & Intimate', 'Bold & Kinetic']
                  : ['Intimate Modern', 'Grand Celebration', 'Modern Heritage (Adat)']
                ).map((name, i) => (
                  <label key={name} className="choice">
                    <div>
                      {name}
                      <small>{(rhythm ? q.pace : q.event)[i]}</small>
                    </div>
                    <input
                      type="radio"
                      name="choice"
                      checked={
                        rhythm
                          ? answers.visual_pacing === pace[i]
                          : answers.event_format === event[i]
                      }
                      onClick={() => play((n) => n + 1)}
                      onChange={() =>
                        setAnswers(
                          rhythm
                            ? { ...answers, visual_pacing: pace[i]! }
                            : { ...answers, event_format: event[i]! },
                        )
                      }
                    />
                  </label>
                ))}
              </div>
            )}
            {step === 4 && (
              <>
                {(['tagline', 'couple_song_hint'] as const).map((key) => (
                  <label key={key}>
                    {key === 'tagline' ? q.tagline : q.song}
                    <input
                      disabled={busy}
                      maxLength={key === 'tagline' ? 120 : undefined}
                      placeholder={key === 'tagline' ? '' : q.hint}
                      value={answers.copy[key]}
                      onChange={(e) =>
                        setAnswers({ ...answers, copy: { ...answers.copy, [key]: e.target.value } })
                      }
                    />
                  </label>
                ))}
                <p role="status">{last ? q.left + ' ' + last.left : q.quota}</p>
                {last && (
                  <div className="result">
                    {preview && (
                      <a href={preview + '?session=' + encodeURIComponent(last.id)}>{q.view}</a>
                    )}
                    <a href={'/checkout?quiz_session_id=' + encodeURIComponent(last.id)}>
                      {q.plans}
                    </a>
                  </div>
                )}
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <div className="actions">
              {step > 0 && (
                <button className="link" onClick={() => go(step - 1)}>
                  {q.back}
                </button>
              )}
              <button
                style={
                  primary && !busy
                    ? { background: primary, color: primaryLabelColor(primary) }
                    : undefined
                }
                disabled={busy || (step === 1 && !photo)}
                onClick={advance}
              >
                {busy ? q.busy : step === 4 && error ? q.retry : q.next[step]}
                <svg
                  aria-hidden="true"
                  width="23"
                  height="14"
                  viewBox="0 0 26 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path d="M0 8H24M17 1l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        </main>
      </div>
      {!last && (
        <Link className="directCheckout" href="/checkout">
          {t.choose}
        </Link>
      )}
      {last && step !== 4 && (
        <Link
          className="directCheckout"
          href={'/checkout?quiz_session_id=' + encodeURIComponent(last.id)}
        >
          {t.choose}
        </Link>
      )}
    </>
  );
}
