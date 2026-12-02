/**
 * Site-wide behaviour: motion setup (three gsap.matchMedia branches), chapter
 * timelines, hero load-in / scroll-out, scroll reveals, word-by-word highlight,
 * nav theme, and the /projects/ filter.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { claudeBuddy, cleanups, sayWhere } from './motion/chapters';
import { sayso } from './motion/soAct';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
// dev-only handles for screenshot checks at exact scroll points
if (import.meta.env.DEV) Object.assign(window, { gsap, ScrollTrigger });

const html = document.documentElement;
const REDUCED = '(prefers-reduced-motion: reduce)';
// entrance ease cubic-bezier(.2,.7,.1,1) (§3 motion tokens)
const ENTER_EASE_FN = bezier(0.2, 0.7, 0.1, 1);

// ---------------------------------------------------------------------------
// motion on/off (no JS or reduced motion → static storyboards, nothing hidden)
// ---------------------------------------------------------------------------
const reduceMq = window.matchMedia(REDUCED);
function syncMotionClass() {
  html.classList.toggle('motion-on', !reduceMq.matches);
}
syncMotionClass();
reduceMq.addEventListener('change', () => {
  syncMotionClass();
  requestAnimationFrame(() => ScrollTrigger.refresh());
});
clearTimeout((window as any).__motionTimer);
html.setAttribute('data-motion-ready', '');

const mm = gsap.matchMedia();
const DESKTOP = '(min-width: 761px) and (prefers-reduced-motion: no-preference)';
const MOBILE = '(max-width: 760px) and (prefers-reduced-motion: no-preference)';

mm.add({ desktop: DESKTOP, mobile: MOBILE }, (ctx) => {
  const { desktop, mobile } = ctx.conditions as { desktop: boolean; mobile: boolean };
  if (!desktop && !mobile) return; // reduced motion → static storyboards, no tweens

  document.querySelectorAll<HTMLElement>('[data-chapter="claude-buddy"]').forEach((s) => claudeBuddy(s, { mobile }));
  document.querySelectorAll<HTMLElement>('[data-chapter="sayso"]').forEach((s) => cleanups.push(sayso(s, { mobile })));
  document.querySelectorAll<HTMLElement>('[data-chapter="say-where"]').forEach((s) => sayWhere(s, { mobile }));

  hero();
  reveals();
  bento();
  aboutWords();
  return () => cleanups.splice(0).forEach((f) => f());
});

// ---------------------------------------------------------------------------
// Hero (§5.2)
// ---------------------------------------------------------------------------
function hero() {
  const root = document.querySelector<HTMLElement>('[data-hero]');
  if (!root) return;
  const inner = root.querySelector('[data-hero-inner]')!;
  const groups = ['eyebrow', 'title', 'sub', 'visual'].map((k) =>
    Array.from(root.querySelectorAll(`[data-load="${k}"]`)),
  );
  const delays = [0, 0.12, 0.26, 0.4];
  groups.forEach((els, i) =>
    gsap.fromTo(els, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 1, delay: delays[i], ease: ENTER_EASE_FN }),
  );

  // scroll-out: the whole hero scales to .94 and fades (10 % → 100 % of its exit)
  const exit = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: root, start: 'top top', end: 'bottom top', scrub: 0.6 },
  });
  exit.fromTo(inner, { scale: 1, opacity: 1 }, { scale: 0.94, opacity: 0, duration: 0.9, immediateRender: false }, 0.1);
  exit.to({}, { duration: 0.0001 }, 0.9999);

  // the two products split apart and head to their own chapters (30 % → 90 % of their travel)
  const visual = root.querySelector<HTMLElement>('[data-hero-visual]');
  const dev = root.querySelector('[data-hero-device]');
  const ph = root.querySelector('[data-hero-phone]');
  if (visual && dev && ph) {
    const travel = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: visual,
        // never start "already split" on tall screens: begin at whichever is later
        start: () => Math.max(0, visual.getBoundingClientRect().top + window.scrollY - window.innerHeight),
        end: 'bottom top',
        scrub: 0.6,
        invalidateOnRefresh: true,
      },
    });
    travel.fromTo(dev, { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1 },
      { x: -160, y: -40, rotation: -10, scale: 0.9, opacity: 0, duration: 0.6, immediateRender: false }, 0.3);
    travel.fromTo(ph, { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1 },
      { x: 160, y: -40, rotation: 8, scale: 0.9, opacity: 0, duration: 0.6, immediateRender: false }, 0.3);
    travel.to({}, { duration: 0.0001 }, 0.9999);
  }
}

// ---------------------------------------------------------------------------
// Fade-up reveals (§5.3): scrubbed from entry to 30 % up the viewport
// ---------------------------------------------------------------------------
function reveals() {
  document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
    const dist = Number(el.dataset.reveal) || 48;
    gsap.fromTo(
      el,
      { opacity: 0, y: dist },
      {
        opacity: 1,
        y: 0,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 70%', scrub: 0.6 },
      },
    );
  });
}

// Bento tiles: start at y 64 / scale .93 / opacity 0; 2nd and 3rd tile of each row start later
function bento() {
  const grid = document.querySelector<HTMLElement>('[data-bento]');
  if (!grid) return;
  const tiles = Array.from(grid.querySelectorAll<HTMLElement>('[data-tile]'));
  const rows = new Map<number, HTMLElement[]>();
  tiles.forEach((t) => {
    const top = Math.round(t.offsetTop);
    rows.set(top, [...(rows.get(top) ?? []), t]);
  });
  rows.forEach((row) => {
    row.sort((a, b) => a.offsetLeft - b.offsetLeft);
    row.forEach((t, i) => {
      const lag = Math.min(i, 2) * 0.1;
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: t, start: 'top bottom', end: 'top 62%', scrub: 0.6 },
      });
      tl.fromTo(t, { y: 64, scale: 0.93, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 1 - lag }, lag);
    });
  });
}

// About paragraph: word-by-word colour, #D2D2D7 → ink between 28 % and 42 % of travel
function aboutWords() {
  document.querySelectorAll<HTMLElement>('[data-words] .w').forEach((w) => {
    gsap.fromTo(
      w,
      { color: '#D2D2D7' },
      { color: '#1D1D1F', ease: 'none', scrollTrigger: { trigger: w, start: 'top 72%', end: 'top 58%', scrub: 0.6 } },
    );
  });
}

// ---------------------------------------------------------------------------
// Nav theme (§4.1): dark while a dark chapter (or a dark surface such as the
// zoomed-in phone) is under it.
// ---------------------------------------------------------------------------
const nav = document.querySelector<HTMLElement>('[data-nav]');
function updateNav() {
  if (!nav) return;
  const vh = window.innerHeight;
  const navH = nav.offsetHeight;
  let dark = false;
  document.querySelectorAll<HTMLElement>('[data-nav-theme="dark"]').forEach((s) => {
    const r = s.getBoundingClientRect();
    if (r.top <= vh * 0.28 && r.bottom > navH) dark = true;
  });
  if (!dark && html.classList.contains('motion-on')) {
    document.querySelectorAll<HTMLElement>('[data-nav-surface="dark"]').forEach((s) => {
      const r = s.getBoundingClientRect();
      const covered = Math.max(0, Math.min(r.right, window.innerWidth) - Math.max(r.left, 0));
      if (r.top < navH * 0.5 && r.bottom > navH && covered >= window.innerWidth * 0.5) dark = true;
    });
  }
  const t = dark ? 'dark' : 'light';
  if (nav.dataset.theme !== t) nav.dataset.theme = t;
}
let navQueued = false;
const queueNav = () => {
  if (navQueued) return;
  navQueued = true;
  requestAnimationFrame(() => {
    navQueued = false;
    updateNav();
  });
};
window.addEventListener('scroll', queueNav, { passive: true });
window.addEventListener('resize', queueNav);
ScrollTrigger.addEventListener('refresh', queueNav);
// the phone keeps zooming for a moment after scrolling stops (scrub smoothing)
if (document.querySelector('[data-nav-surface="dark"]')) {
  gsap.ticker.add(() => {
    if (html.classList.contains('motion-on')) queueNav();
  });
}
updateNav();

// ---------------------------------------------------------------------------
// /projects/ filter
// ---------------------------------------------------------------------------
const filterBar = document.querySelector<HTMLElement>('[data-filter-bar]');
if (filterBar) {
  const items = Array.from(document.querySelectorAll<HTMLElement>('[data-kinds]'));
  filterBar.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-filter]');
    if (!btn) return;
    const f = btn.dataset.filter!;
    filterBar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    items.forEach((it) => {
      const kinds = (it.dataset.kinds || '').split('|');
      it.hidden = !(f === 'All' || kinds.includes(f));
    });
    document.querySelectorAll<HTMLElement>('[data-filter-group]').forEach((g) => {
      g.hidden = !g.querySelector('[data-kinds]:not([hidden])');
    });
  });
}

// ---------------------------------------------------------------------------
// cubic-bezier easing for the time-based entrances
// ---------------------------------------------------------------------------
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    let t = x;
    for (let i = 0; i < 6; i++) {
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= (sx(t) - x) / d;
    }
    t = Math.min(1, Math.max(0, t));
    return sy(t);
  };
}
