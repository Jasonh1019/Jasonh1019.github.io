/**
 * Chapter timelines (prompt §5.4, §5.5). One GSAP timeline of total duration 100
 * per chapter, scrubbed by ScrollTrigger from "top top" to "bottom bottom", so
 * every number below is a percent of the chapter's scroll.
 */
import { gsap } from 'gsap';
import {
  AppZoomOut,
  caption,
  ExplodedView,
  ft,
  piecewise,
  PointDive,
  ScreenDive,
  ScrubbedValue,
  StateCycle,
  swapIn,
  swapOut,
} from './scenes';
import { hubAct } from './hubAct';

const $ = <T extends Element = HTMLElement>(root: ParentNode, sel: string) => root.querySelector(sel) as T;
const $$ = <T extends Element = HTMLElement>(root: ParentNode, sel: string) => Array.from(root.querySelectorAll(sel)) as T[];

function chapterTimeline(section: Element) {
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.6,
      invalidateOnRefresh: true,
    },
  });
  return tl;
}
/** cleanups for things gsap.matchMedia can't revert by itself (observers, ticker callbacks) */
export const cleanups: (() => void)[] = [];
const padTo = (tl: gsap.core.Timeline, end: number) => tl.to({}, { duration: 0.0001 }, end - 0.0001);

// ===========================================================================
// Chapter 1 — Claude Buddy
// ===========================================================================
export function claudeBuddy(section: HTMLElement, { mobile }: { mobile: boolean }) {
  const kb = $(section, '[data-kb]');
  const bloom = $(section, '[data-bloom]');
  const device = $(section, '[data-device]');
  const rig = $(section, '[data-rig]');
  const layer = (n: string) => $(rig, `[data-layer="${n}"]`);
  const labels = $(section, '[data-labels]');
  const ui = $(section, '[data-ui]');
  const core = $(section, '[data-core]');
  const cols = $$(section, '[data-col]');
  const smallUI = section.querySelector('[data-small-ui]');
  const cap = (k: string) => $(section, `[data-cap="${k}"]`);
  const state = (k: string) => $(section, `[data-state="${k}"]`);
  const log = (k: string) => $(section, `[data-log="${k}"]`);

  // starting states (set from JS so nothing is hidden when motion is off)
  gsap.set(cap('c1'), { autoAlpha: 1, y: 0 });
  gsap.set([cap('c2'), cap('c3'), cap('c4'), cap('c5')], { autoAlpha: 0, y: 24 });
  gsap.set(kb, { x: 0, y: 0, scale: 1, opacity: 1 });
  gsap.set(cols, { autoAlpha: 0 });

  const tl = chapterTimeline(section);

  // 0 → 18  C1 visible from the start, holds to ~10, then leaves upward
  caption(tl, cap('c1'), 0, 18, { visibleAtStart: true, outFrom: 11 });

  // 12 → 38  PointDive: keyboard → Caps Lock LED → bloom → desk device
  PointDive(tl, {
    source: kb,
    point: { x: -220, y: -16 },
    scale: 10,
    bloom,
    target: device,
    targetRatio: mobile ? 0.72 / 0.8 : 1, // keyboard and device wrappers scale differently on phones
    at: {
      diveStart: 15.6,
      diveEnd: 30,
      fadeStart: 27.3,
      bloomStart: 24,
      bloomPeak: 29.4,
      bloomEnd: 36,
      growStart: 27,
      growOpaque: 31.4,
      growEnd: 38,
    },
  });

  // 28 → 42  C2 — enters once the magnified keyboard has gone (≥ 30), so it never
  // lands on the zooming keys (principle 3); leaves on schedule at 42.
  caption(tl, cap('c2'), 30.5, 42);

  // 38 → 72  ExplodedView (labels 46 → 66, desktop only)
  ExplodedView(tl, {
    rig,
    layers: [
      { el: layer('housing'), z0: 0, z1: 0 },
      { el: layer('board'), z0: 2, z1: 70 },
      { el: layer('ring'), z0: 4, z1: 140 },
      { el: layer('display'), z0: 6, z1: 210 },
      { el: layer('glass'), z0: 8, z1: 280 },
    ],
    tilt: { rotationX: 58, y: 110 },
    at: { start: 38, open: 48.2, close: 61.8, end: 72 },
    labels: mobile ? undefined : labels,
    labelsAt: [46, 66],
  });

  // 44 → 68  C3
  caption(tl, cap('c3'), 44, 68);

  // 72 → 86  ScreenDive: the device scales 1 → 13 until its display fills the stage
  ScreenDive(tl, {
    device,
    scale: 13,
    smallUI,
    fullUI: ui,
    core,
    coreFrom: 0.375, // 320 px ring × .375 = the 120 px ring on the small display
    at: { start: 72, end: 86, smallOut: 74, fullIn: 75.5 },
  });

  // 76 → 88  C4 · 80 → 88 side columns
  caption(tl, cap('c4'), 76, 88);
  if (!mobile) ft(tl, cols, { autoAlpha: 0 }, { autoAlpha: 1 }, 80, 88);

  // 86 → 100  StateCycle: Writing → Needs you → Done
  StateCycle(tl, {
    colorTarget: core,
    dim: '#8E8E93',
    states: [
      { el: state('writing'), color: '#0A84FF', line: log('writing'), lineColor: '#64B5FF' },
      { el: state('needs'), color: '#FF9F0A', line: log('needs'), lineColor: '#FF9F0A' },
      { el: state('done'), color: '#30D158', line: log('done'), lineColor: '#30D158' },
    ],
    steps: [
      { out: [86, 88], color: [86, 88.8], in: [88, 90], lineOff: [86.6, 88.2], lineOn: [86.6, 88.2] },
      { out: [93, 95], color: [93, 95.8], in: [95, 97], lineOff: [93, 95], lineOn: [95.3, 96.9] },
    ],
  });
  gsap.set(log('thinking'), { color: '#8E8E93' });

  // 88 → 100  C5 — and the side columns — are gone before the pull-back moves anything
  caption(tl, cap('c5'), 88, 100, { outFrom: 97.5 });
  if (!mobile) ft(tl, cols, { autoAlpha: 1 }, { autoAlpha: 0 }, 97.5, 100);

  // 100 → 262  Act 2: out of the Dial's screen to the whole desk hub (3D, from the CAD)
  ft(tl, device, { opacity: 1 }, { opacity: 0 }, 100, 104);
  cleanups.push(hubAct(tl, section, { mobile, ui, cap }));

  padTo(tl, 262);
  return tl;
}

// ===========================================================================
// Chapter 2 — Say Where
// ===========================================================================
export function sayWhere(section: HTMLElement, { mobile }: { mobile: boolean }) {
  const stage = $(section, '[data-stage]');
  const phone = $(section, '[data-phone]');
  const panel = $(section, '[data-panel]');
  const counter = $(section, '[data-counter]');
  const road = $(section, '[data-road]');
  const lanes = $$(section, '[data-lane]');
  const screen = (k: string) => $(section, `[data-screen="${k}"]`);
  const ptext = (k: string) => $(section, `[data-ptext="${k}"]`);
  const q1 = $(section, '[data-cap="q1"]');
  const q2 = $(section, '[data-cap="q2"]');

  // Start inside the app: the screen (258 × 558 px) must overfill the stage.
  // Desktop: at least 6× (more on very wide screens). Phones: just enough to fill the
  // screen — at 6× a 375 px phone shows only fragments of the sentence ("2120 O…"),
  // while filling the screen keeps the whole sentence readable, which is the intent.
  const startScale = () =>
    mobile
      ? Math.max(stage.clientWidth / 258, stage.clientHeight / 558) * 1.04
      : Math.max(6, (stage.clientWidth / 258) * 1.04);

  gsap.set([q1, q2], { autoAlpha: 0, y: 24 });
  gsap.set(panel, { autoAlpha: 0, x: mobile ? 0 : 40, y: mobile ? 40 : 0 });
  gsap.set(screen('foot'), { autoAlpha: 1, y: 0 });
  gsap.set([screen('streets'), screen('highway')], { autoAlpha: 0, y: 20 });
  gsap.set(ptext('foot'), { autoAlpha: 1, y: 0 });
  gsap.set([ptext('streets'), ptext('highway')], { autoAlpha: 0, y: 20 });
  gsap.set(road, { autoAlpha: 0 });
  gsap.set(lanes, { x: 0 });

  const tl = chapterTimeline(section);

  // 0 → 38  AppZoomOut: held inside the app, pull out to the phone, turn to the panel
  const rest = mobile ? 0.8 : 1;
  AppZoomOut(tl, {
    phone,
    startScale,
    restScale: rest,
    at: { hold: 5, zoomEnd: 28, turnEnd: 38 },
    turn: mobile ? { y: -130, scale: 0.6 } : { x: -240, rotationY: 18 },
  });

  // 26 → 42  Q1 — only once the phone is nearly at rest
  caption(tl, q1, 26, 42);

  // 36 → 92  speed panel in / hold / out
  ft(tl, panel, { autoAlpha: 0, x: mobile ? 0 : 40, y: mobile ? 40 : 0 }, { autoAlpha: 1, x: 0, y: 0 }, 36, 42.7);
  ft(tl, panel, { autoAlpha: 1 }, { autoAlpha: 0 }, 84.2, 92);

  // 38 → 84  ScrubbedValue: 0 → 70 mph
  ScrubbedValue(tl, {
    el: counter,
    points: [
      [38, 0],
      [51.8, 4],
      [53.6, 9],
      [69.3, 43],
      [70.7, 47],
      [84, 70],
    ],
  });

  // thresholds — phone screen and panel text swap together
  const swap = (a: string, b: string, outAt: [number, number], inAt: [number, number]) => {
    swapOut(tl, [screen(a), ptext(a)], outAt[0], outAt[1], 20);
    swapIn(tl, [screen(b), ptext(b)], inAt[0], inAt[1], 20);
  };
  swap('foot', 'streets', [51, 53], [53, 55]); // counter passes 4.5
  swap('streets', 'highway', [69, 71], [71, 73]); // counter passes 45

  // road band + lanes accelerating like a car speeding up
  if (!mobile) {
    ft(tl, road, { autoAlpha: 0 }, { autoAlpha: 1 }, 38, 44);
    ft(tl, road, { autoAlpha: 1 }, { autoAlpha: 0 }, 86, 92);
    piecewise(tl, lanes, 'x', [
      [38, 0],
      [52.4, -40],
      [62, -500],
      [71.6, -1600],
      [86, -4800],
    ]);
  }

  // 84 → 96  phone returns to centre and faces front
  // (phones stop 28 px high so the end line below never touches the phone)
  if (mobile) ft(tl, phone, { y: -130, scale: 0.6 }, { y: -28, scale: 0.8 }, 84, 96);
  else ft(tl, phone, { x: -240, rotationY: 18 }, { x: 0, rotationY: 0 }, 84, 96);

  // 90 → 100  Q2 end line
  caption(tl, q2, 90, 100, { holdToEnd: true });

  padTo(tl, 100);
  return tl;
}
