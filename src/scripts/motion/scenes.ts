/**
 * Reusable scene templates (prompt §9). Each one adds tweens to a chapter
 * timeline whose total duration is 100, so every position below is a percent of
 * the chapter's scroll. All tweens are linear (the timeline is scrubbed) and use
 * explicit from → to values so scrubbing backwards is exact.
 *
 *   PointDive     dive into a point, bloom, grow the next object from centre
 *   ExplodedView  tilt a layer stack, separate, label, collapse
 *   ScreenDive    scale a device until its screen fills the frame; hand off to a
 *                 full-screen UI at matched size
 *   StateCycle    ring colour + sequential text swaps + log-line highlight
 *   AppZoomOut    start inside an app screen, pull out to the device, turn
 *   ScrubbedValue a number tied to scroll (piecewise linear), plus thresholds
 */
import { gsap } from 'gsap';

type TL = gsap.core.Timeline;
type El = gsap.TweenTarget;

const F = { immediateRender: false } as const;

/** fromTo that never renders early — states are set up front with gsap.set */
export function ft(tl: TL, el: El, from: gsap.TweenVars, to: gsap.TweenVars, start: number, end: number) {
  tl.fromTo(el, { ...from }, { ...to, ...F, duration: Math.max(0.0001, end - start) }, start);
}

/** Caption in/out (§5.1 #5): in over the first 25 %, hold 50 %, out over the last 25 %. */
export function caption(
  tl: TL,
  el: El,
  start: number,
  end: number,
  opts: { dist?: number; visibleAtStart?: boolean; holdToEnd?: boolean; outFrom?: number } = {},
) {
  const { dist = 24, visibleAtStart = false, holdToEnd = false } = opts;
  const q = (end - start) * 0.25;
  if (!visibleAtStart) ft(tl, el, { autoAlpha: 0, y: dist }, { autoAlpha: 1, y: 0 }, start, start + q);
  if (!holdToEnd) {
    const outStart = opts.outFrom ?? end - q;
    ft(tl, el, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -dist }, outStart, end);
  }
}

/** Sequential text swap halves (§5.1 #4): old moves up and fades, then new rises in. */
export function swapOut(tl: TL, el: El, start: number, end: number, dist = 16) {
  ft(tl, el, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -dist }, start, end);
}
export function swapIn(tl: TL, el: El, start: number, end: number, dist = 16) {
  ft(tl, el, { autoAlpha: 0, y: dist }, { autoAlpha: 1, y: 0 }, start, end);
}

/** Piecewise-linear tween of one property through [position, value] points. */
export function piecewise(tl: TL, el: El, prop: string, points: [number, number][], extra?: gsap.TweenVars) {
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, v0] = points[i];
    const [p1, v1] = points[i + 1];
    ft(tl, el, { [prop]: v0 }, { [prop]: v1, ...extra }, p0, p1);
  }
}

// ---------------------------------------------------------------------------

export interface PointDiveOpts {
  source: Element; // the object we dive into (its transform-origin = the point)
  point: { x: number; y: number }; // the point's offset from the anchor, px
  scale: number;
  bloom: Element;
  target: Element; // the next object, grown from the anchor
  /** target px per source px, when the two sit in differently scaled wrappers (mobile) */
  targetRatio?: number;
  at: {
    diveStart: number;
    diveEnd: number;
    fadeStart: number;
    bloomStart: number;
    bloomPeak: number;
    bloomEnd: number;
    growStart: number;
    growOpaque: number;
    growEnd: number;
  };
}
export function PointDive(tl: TL, o: PointDiveOpts) {
  const { at } = o;
  gsap.set(o.bloom, { scale: 0.2, opacity: 0 });
  gsap.set(o.target, { scale: 0.04, opacity: 0 });
  // translate the point to the anchor while magnifying around it
  ft(tl, o.source, { x: 0, y: 0, scale: 1 }, { x: -o.point.x, y: -o.point.y, scale: o.scale }, at.diveStart, at.diveEnd);
  ft(tl, o.source, { opacity: 1 }, { opacity: 0 }, at.fadeStart, at.diveEnd);
  // the glow hides the swap
  ft(tl, o.bloom, { scale: 0.2, opacity: 0 }, { scale: 1, opacity: 1 }, at.bloomStart, at.bloomPeak);
  ft(tl, o.bloom, { scale: 1, opacity: 1 }, { scale: 2.4, opacity: 0 }, at.bloomPeak, at.bloomEnd);
  // the next object is born from the light: it starts centred on the point (which is
  // still travelling to the anchor) and rides with it until the dive ends
  const travelled = (at.growStart - at.diveStart) / (at.diveEnd - at.diveStart);
  const r = o.targetRatio ?? 1;
  const ox = o.point.x * (1 - travelled) * r;
  const oy = o.point.y * (1 - travelled) * r;
  gsap.set(o.target, { x: ox, y: oy });
  ft(tl, o.target, { x: ox, y: oy }, { x: 0, y: 0 }, at.growStart, at.diveEnd);
  ft(tl, o.target, { scale: 0.04 }, { scale: 1 }, at.growStart, at.growEnd);
  ft(tl, o.target, { opacity: 0 }, { opacity: 1 }, at.growStart, at.growOpaque);
}

export interface ExplodedViewOpts {
  rig: Element;
  layers: { el: Element; z0: number; z1: number }[];
  tilt: { rotationX: number; y: number };
  at: { start: number; open: number; close: number; end: number };
  labels?: Element;
  labelsAt?: [number, number];
}
export function ExplodedView(tl: TL, o: ExplodedViewOpts) {
  const { at, tilt } = o;
  gsap.set(o.rig, { rotationX: 0, y: 0 });
  o.layers.forEach((l) => gsap.set(l.el, { z: l.z0 }));
  ft(tl, o.rig, { rotationX: 0, y: 0 }, { rotationX: tilt.rotationX, y: tilt.y }, at.start, at.open);
  ft(tl, o.rig, { rotationX: tilt.rotationX, y: tilt.y }, { rotationX: 0, y: 0 }, at.close, at.end);
  o.layers.forEach((l) => {
    ft(tl, l.el, { z: l.z0 }, { z: l.z1 }, at.start, at.open);
    ft(tl, l.el, { z: l.z1 }, { z: l.z0 }, at.close, at.end);
  });
  if (o.labels && o.labelsAt) {
    gsap.set(o.labels, { autoAlpha: 0, y: 24 });
    caption(tl, o.labels, o.labelsAt[0], o.labelsAt[1]);
  }
}

export interface ScreenDiveOpts {
  device: Element;
  scale: number;
  smallUI: Element | null;
  fullUI: Element;
  core: Element;
  coreFrom: number; // full-UI scale that matches the small UI at the hand-off
  at: { start: number; end: number; smallOut: number; fullIn: number };
}
export function ScreenDive(tl: TL, o: ScreenDiveOpts) {
  const { at } = o;
  gsap.set(o.fullUI, { autoAlpha: 0 });
  gsap.set(o.core, { scale: o.coreFrom });
  ft(tl, o.device, { scale: 1 }, { scale: o.scale }, at.start, at.end);
  if (o.smallUI) ft(tl, o.smallUI, { opacity: 1 }, { opacity: 0 }, at.start, at.smallOut);
  ft(tl, o.fullUI, { autoAlpha: 0 }, { autoAlpha: 1 }, at.start, at.fullIn);
  ft(tl, o.core, { scale: o.coreFrom }, { scale: 1 }, at.start, at.end);
}

export interface StateCycleOpts {
  colorTarget: Element; // element that owns the --ring custom property
  states: { el: Element; color: string; line?: Element | null; lineColor?: string }[];
  steps: {
    out: [number, number];
    color: [number, number];
    in: [number, number];
    lineOff?: [number, number];
    lineOn?: [number, number];
  }[];
  dim: string;
  dist?: number;
}
export function StateCycle(tl: TL, o: StateCycleOpts) {
  const dist = o.dist ?? 16;
  o.states.forEach((s, i) => gsap.set(s.el, i === 0 ? { autoAlpha: 1, y: 0 } : { autoAlpha: 0, y: dist }));
  gsap.set(o.colorTarget, { '--ring': o.states[0].color });
  o.states.forEach((s, i) => {
    if (s.line) gsap.set(s.line, { color: i === 0 ? s.lineColor : o.dim });
  });
  o.steps.forEach((step, i) => {
    const a = o.states[i];
    const b = o.states[i + 1];
    swapOut(tl, a.el, step.out[0], step.out[1], dist);
    swapIn(tl, b.el, step.in[0], step.in[1], dist);
    ft(tl, o.colorTarget, { '--ring': a.color }, { '--ring': b.color }, step.color[0], step.color[1]);
    if (a.line && step.lineOff) ft(tl, a.line, { color: a.lineColor }, { color: o.dim }, step.lineOff[0], step.lineOff[1]);
    if (b.line && step.lineOn) ft(tl, b.line, { color: o.dim }, { color: b.lineColor }, step.lineOn[0], step.lineOn[1]);
  });
}

export interface AppZoomOutOpts {
  phone: Element;
  startScale: () => number;
  restScale: number;
  at: { hold: number; zoomEnd: number; turnEnd: number };
  turn: gsap.TweenVars; // pose after the turn, e.g. { x: -240, rotationY: 18 }
}
export function AppZoomOut(tl: TL, o: AppZoomOutOpts) {
  gsap.set(o.phone, { scale: o.startScale, x: 0, y: 0, rotationY: 0 });
  ft(tl, o.phone, { scale: o.startScale }, { scale: o.restScale }, o.at.hold, o.at.zoomEnd);
  const from: gsap.TweenVars = {};
  Object.keys(o.turn).forEach((k) => (from[k] = k === 'scale' ? o.restScale : 0));
  ft(tl, o.phone, from, o.turn, o.at.zoomEnd, o.at.turnEnd);
}

export interface ScrubbedValueOpts {
  el: Element;
  points: [number, number][];
  format?: (v: number) => string;
}
export function ScrubbedValue(tl: TL, o: ScrubbedValueOpts) {
  const state = { v: o.points[0][1] };
  const fmt = o.format ?? ((v: number) => String(Math.round(v)));
  const write = () => {
    const t = fmt(state.v);
    if (o.el.textContent !== t) o.el.textContent = t;
  };
  for (let i = 0; i < o.points.length - 1; i++) {
    const [p0, v0] = o.points[i];
    const [p1, v1] = o.points[i + 1];
    tl.fromTo(state, { v: v0 }, { v: v1, duration: p1 - p0, ...F, onUpdate: write }, p0);
  }
  write();
}

export interface ScreenPullBackOpts {
  /** Final-size photo, positioned by CSS relative to the anchor (its offsetParent). */
  photo: HTMLElement;
  /** Centre of the device's screen inside the photo, as fractions of its width/height. */
  point: { fx: number; fy: number };
  /** Diameter of that screen as a fraction of the photo's width. */
  screenFrac: number;
  /** On-screen diameter of the UI being handed off (px). */
  fromDiameter: number;
  ui: Element; // full-screen UI layer that fades out
  core: Element; // its ring, which rides along until it has faded
  wrapScale: number; // static scale of the wrapper around `core` (mobile)
  at: { start: number; cross: number; end: number };
}
/**
 * The reverse of ScreenDive: start inside a screen and pull back until the real
 * device (a photo) is revealed. At `start` the photo is scaled so its screen is
 * exactly the size and position of the UI ring, so the swap hides in a crossfade.
 */
export function ScreenPullBack(tl: TL, o: ScreenPullBackOpts) {
  const { at } = o;
  const W = o.photo.offsetWidth;
  const H = o.photo.offsetHeight;
  const px = o.photo.offsetLeft + o.point.fx * W; // screen centre at rest, from the anchor
  const py = o.photo.offsetTop + o.point.fy * H;
  const s0 = o.fromDiameter / (o.screenFrac * W);
  gsap.set(o.photo, {
    transformOrigin: `${o.point.fx * 100}% ${o.point.fy * 100}%`,
    x: -px,
    y: -py,
    scale: s0,
    autoAlpha: 0,
  });
  ft(tl, o.photo, { x: -px, y: -py, scale: s0 }, { x: 0, y: 0, scale: 1 }, at.start, at.end);
  ft(tl, o.photo, { autoAlpha: 0 }, { autoAlpha: 1 }, at.start, at.cross);
  // the ring shrinks and travels with the photo's screen while it dissolves
  const f = (at.cross - at.start) / (at.end - at.start);
  const sAt = s0 + (1 - s0) * f;
  ft(
    tl,
    o.core,
    { scale: 1, x: 0, y: 0 },
    { scale: sAt / s0, x: (px * f) / o.wrapScale, y: (py * f) / o.wrapScale },
    at.start,
    at.cross,
  );
  ft(tl, o.ui, { autoAlpha: 1 }, { autoAlpha: 0 }, at.start, at.cross);
}
