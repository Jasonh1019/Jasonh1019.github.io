/**
 * Chapter 2 — Sayso timeline (positions 0 → 150, scrubbed).
 *
 *   0–12   a MacBook keyboard; the Option key is held (glow)
 *  12–28   PointDive into the key → a blue bloom → the voice wave is born from it
 *  26–42   the wave "talks" and the words arrive as they were spoken (grey)
 *  42–54   fillers strike out and collapse; capitals and punctuation arrive (ink)
 *  56–76   the sentence flies into an app window; Record → Transcribe → Polish → Paste, 0.88 s
 *  76–100  the same sentence in Mail, Messages and Terminal (tone per app)
 * 100–122  the benchmark draws itself: formatting 73.2 → 79.9 → 81.7
 * 122–150  the Mac window becomes the iPhone app: the Today board, then Flow (real screens)
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { caption, ft, PointDive, ScrubbedValue, swapIn, swapOut } from './scenes';

type TL = gsap.core.Timeline;

export function sayso(section: HTMLElement, { mobile }: { mobile: boolean }) {
  const q = <T extends Element = HTMLElement>(s: string) => section.querySelector(s) as T;
  const qa = <T extends Element = HTMLElement>(s: string) => Array.from(section.querySelectorAll(s)) as T[];
  const stage = q('[data-stage]');
  const scaleEl = q('[data-so-scale]');
  const kb = q('[data-kb]');
  const talk = q('[data-talk]');
  const talkGlow = q('[data-talk-glow]');
  const bloom = q('[data-bloom]');
  const wave = q('[data-wave]');
  const bars = qa('[data-wave] span');
  const text = q('[data-text]');
  const words = qa('[data-text] .so-w');
  const fillers = words.filter((w) => w.hasAttribute('data-f'));
  const changed = words.filter((w) => w.hasAttribute('data-pol'));
  const win = q('[data-window]');
  const names = (k: string) => q(`[data-appname="${k}"]`);
  const body = (k: string) => q(`[data-body="${k}"]`);
  const pipe = q('[data-pipe]');
  const steps = qa('[data-step]');
  const counter = q('[data-counter]');
  const tones = q('[data-tones]');
  const tone = (k: string) => q(`[data-tone="${k}"]`);
  const chart = q('[data-chart]');
  const line = q('[data-line]');
  const points = qa('[data-point]');
  const score = q('[data-score]');
  const phone = q('[data-phone]');
  const phone2 = q('[data-phone2]');
  const cap = (k: string) => q(`[data-cap="${k}"]`);

  // one uniform scale for the whole scene, so the composition fits any width
  const fit = () => {
    const w = stage.clientWidth || window.innerWidth;
    const h = stage.clientHeight || window.innerHeight;
    const s = mobile ? Math.min(0.5, (w - 20) / 780) : Math.min(1, (w - 64) / 900, (h - 260) / 600);
    scaleEl.style.setProperty('--so-s', String(s));
  };
  fit();
  ScrollTrigger.addEventListener('refreshInit', fit);

  // ---- starting states ----
  gsap.set(cap('s1'), { autoAlpha: 1, y: 0 });
  gsap.set(['s2', 's3', 's4', 's5', 's6', 'end'].map(cap), { autoAlpha: 0, y: 24 });
  gsap.set(kb, { x: 0, y: 0, scale: 1, opacity: 1 });
  gsap.set(talk, { y: 0 });
  gsap.set(talkGlow, { opacity: 0 });
  gsap.set(wave, { scale: 0.05, opacity: 0, y: 0 });
  gsap.set(words, { autoAlpha: 0, y: 10, color: '#86868B' });
  gsap.set(qa('.so-w__pol'), { opacity: 0 });
  changed.forEach((w) => gsap.set(w, { width: (w.querySelector('.so-w__raw') as HTMLElement).offsetWidth }));
  gsap.set(fillers, { '--s': 0 });
  gsap.set(text, { x: 0, y: 0, scale: 1 });
  gsap.set(win, { autoAlpha: 0, scale: 0.94 });
  gsap.set(['notes', 'mail', 'messages', 'terminal'].map(names), { autoAlpha: 0, y: 8 });
  gsap.set(names('notes'), { autoAlpha: 1, y: 0 });
  gsap.set(['mail', 'messages', 'terminal'].map(body), { autoAlpha: 0 });
  gsap.set([pipe, tones], { autoAlpha: 0, y: 16 });
  gsap.set(chart, { autoAlpha: 0, x: 40 });
  gsap.set(line, { attr: { 'stroke-dashoffset': 1 } });
  gsap.set(points, { opacity: 0 });
  gsap.set([phone, phone2], { autoAlpha: 0 });
  gsap.set(phone, { scale: 0.7 });
  gsap.set(phone2, { x: 60, scale: 0.86 });

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
  });

  // 0 → 14  S1; the talk key is pressed and lights up
  caption(tl, cap('s1'), 0, 14, { visibleAtStart: true, outFrom: 10 });
  ft(tl, talk, { y: 0 }, { y: 3 }, 6, 9);
  ft(tl, talkGlow, { opacity: 0 }, { opacity: 1 }, 6, 10);

  // 12 → 28  dive into the key; the wave is born from it
  PointDive(tl, {
    source: kb,
    point: { x: -28, y: 72 },
    scale: 9,
    bloom,
    target: wave,
    at: { diveStart: 12, diveEnd: 24, fadeStart: 21, bloomStart: 18, bloomPeak: 22.5, bloomEnd: 28, growStart: 21, growOpaque: 24, growEnd: 28 },
  });

  // 26 → 42  the wave talks; words arrive as spoken
  const ws = { t: 0 };
  const drawWave = () => {
    const t = ws.t;
    const env = Math.min(1, t * 6) * Math.min(1, (1 - t) * 6);
    bars.forEach((b, i) => {
      const v = 0.12 + 0.88 * env * Math.abs(Math.sin(i * 0.63 + t * 38) * Math.cos(i * 0.21 - t * 23));
      b.style.transform = `scaleY(${v.toFixed(3)})`;
    });
  };
  tl.fromTo(ws, { t: 0 }, { t: 1, duration: 16, immediateRender: false, onUpdate: drawWave }, 26);
  ft(tl, wave, { y: 0 }, { y: -120 }, 28, 32);
  words.forEach((w, i) => {
    const t0 = 29 + (i * 11) / words.length;
    ft(tl, w, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0 }, t0, t0 + 1.2);
  });
  ft(tl, wave, { opacity: 1 }, { opacity: 0 }, 42, 45);

  // 42 → 54  what you meant: strike, collapse, capitals and punctuation
  caption(tl, cap('s2'), 43, 58);
  ft(tl, fillers, { '--s': 0 }, { '--s': 1 }, 44, 47);
  ft(tl, fillers, { width: (_i: number, el: HTMLElement) => el.scrollWidth, marginRight: '0.26em', opacity: 1 }, { width: 0, marginRight: 0, opacity: 0 }, 47.5, 52);
  const rawW = (w: HTMLElement) => (w.querySelector('.so-w__raw') as HTMLElement).offsetWidth;
  const polW = (w: HTMLElement) => (w.querySelector('.so-w__pol') as HTMLElement).offsetWidth;
  changed.forEach((w) => ft(tl, w, { width: () => rawW(w) }, { width: () => polW(w) }, 48, 50.5));
  ft(tl, changed.map((w) => w.querySelector('.so-w__raw')), { opacity: 1 }, { opacity: 0 }, 48, 50.5);
  ft(tl, changed.map((w) => w.querySelector('.so-w__pol')), { opacity: 0 }, { opacity: 1 }, 48, 50.5);
  ft(tl, words, { color: '#86868B' }, { color: '#1D1D1F' }, 49, 53);

  // 56 → 76  into the app window, in 0.88 s
  ft(tl, win, { autoAlpha: 0, scale: 0.94 }, { autoAlpha: 1, scale: 1 }, 56, 62);
  ft(tl, text, { x: 0, y: 0, scale: 1 }, { x: 32, y: -86, scale: 0.5 }, 56, 66);
  caption(tl, cap('s3'), 60, 76);
  ft(tl, pipe, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0 }, 58, 61);
  steps.forEach((s, i) =>
    ft(tl, s, { backgroundColor: '#E8E8ED', color: '#616166' }, { backgroundColor: '#0A84FF', color: '#FFFFFF' }, 61 + i * 1.5, 62 + i * 1.5),
  );
  ScrubbedValue(tl, { el: counter, points: [[61, 0], [67, 0.88]], format: (v) => `${v.toFixed(2)} s` });
  ft(tl, pipe, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -16 }, 74, 76.5);

  // 76 → 100  the right tone for every app
  caption(tl, cap('s4'), 76, 100);
  ft(tl, tones, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0 }, 76.5, 79);
  ft(tl, tone('notes'), { backgroundColor: '#E8E8ED', color: '#616166' }, { backgroundColor: '#1D1D1F', color: '#FFFFFF' }, 77, 78);
  const seq = ['notes', 'mail', 'messages', 'terminal'];
  for (let i = 1; i < seq.length; i++) {
    const T = 72 + i * 8; // 80, 88, 96
    const a = seq[i - 1];
    const b = seq[i];
    swapOut(tl, names(a), T - 2, T, 8);
    swapIn(tl, names(b), T, T + 2, 8);
    if (a === 'notes') ft(tl, [text, body('notes')], { autoAlpha: 1 }, { autoAlpha: 0 }, T - 2, T);
    else ft(tl, body(a), { autoAlpha: 1 }, { autoAlpha: 0 }, T - 2, T);
    ft(tl, body(b), { autoAlpha: 0 }, { autoAlpha: 1 }, T, T + 2);
    ft(tl, tone(a), { backgroundColor: '#1D1D1F', color: '#FFFFFF' }, { backgroundColor: '#E8E8ED', color: '#616166' }, T - 1, T);
    ft(tl, tone(b), { backgroundColor: '#E8E8ED', color: '#616166' }, { backgroundColor: '#1D1D1F', color: '#FFFFFF' }, T, T + 1);
  }

  // 100 → 122  the benchmark draws itself
  caption(tl, cap('s5'), 100, 122);
  ft(tl, tones, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -16 }, 99, 101);
  if (mobile) ft(tl, win, { autoAlpha: 1 }, { autoAlpha: 0 }, 100, 103);
  else ft(tl, win, { x: 0, scale: 1, opacity: 1 }, { x: -330, scale: 0.62, opacity: 0.45 }, 100, 106);
  gsap.set(chart, { left: mobile ? -260 : 40 });
  ft(tl, chart, { autoAlpha: 0, x: 40 }, { autoAlpha: 1, x: 0 }, 103, 107);
  ft(tl, line, { attr: { 'stroke-dashoffset': 1 } }, { attr: { 'stroke-dashoffset': 0 } }, 106, 116);
  points.forEach((p, i) => ft(tl, p, { opacity: 0 }, { opacity: 1 }, 105.5 + i * 5, 107 + i * 5));
  ScrubbedValue(tl, { el: score, points: [[106, 73.2], [111, 79.9], [116, 81.7]], format: (v) => v.toFixed(1) });

  // 122 → 150  then it left the Mac
  ft(tl, chart, { autoAlpha: 1 }, { autoAlpha: 0 }, 122, 125);
  if (!mobile) ft(tl, win, { x: -330, scale: 0.62, opacity: 0.45 }, { x: -120, scale: 0.4, opacity: 0 }, 123, 129);
  ft(tl, phone, { autoAlpha: 0, scale: 0.7 }, { autoAlpha: 1, scale: 0.86 }, 126, 132);
  caption(tl, cap('s6'), 126, 146);
  ft(tl, phone2, { autoAlpha: 0, x: 60 }, { autoAlpha: 1, x: 0 }, 132, 137);
  caption(tl, cap('end'), 140, 150, { holdToEnd: true });

  tl.to({}, { duration: 0.0001 }, 149.9999);
  drawWave();

  return () => ScrollTrigger.removeEventListener('refreshInit', fit);
}
