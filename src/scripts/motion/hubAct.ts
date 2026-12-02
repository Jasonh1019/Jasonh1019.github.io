/**
 * Chapter 1, act 2 (timeline positions 100 → 262): the desk hub.
 *
 *  100–114  ScreenPullBack  out of the Dial's screen (matched to the CSS ring) to the whole hub
 *  112–128  turntable + "Then it grew into a desk hub."
 *  128–155  ExplodedView    the printed dock comes apart; parts labelled from the 3D model
 *  155–167  ScreenDive      into the big screen; hand off to crisp HTML at the same rectangle
 *  167–224  StateCycle-like app tour (7 apps, sequential swaps, captions above)
 *  224–262  pull back; the hub's sources draw in around it; "One hub. Everything at a glance."
 *
 * The timeline tweens a plain state object; three.js (loaded lazily) renders it.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { caption, ft, swapIn, swapOut } from './scenes';
import { CAD, createHubState, dialPose, hubPose, screenPose, type HubState } from '../hub/state';
import type { HubScene } from '../hub/scene';

type TL = gsap.core.Timeline;
type Pose = Pick<HubState, 'yaw' | 'pitch' | 'logd' | 'tx' | 'ty' | 'tz' | 'cx' | 'cy'>;
const KEYS = ['yaw', 'pitch', 'logd', 'tx', 'ty', 'tz', 'cx', 'cy'] as const;

interface Entry {
  state: HubState;
  hub?: HubScene;
  loading?: Promise<void>;
  sync?: () => void;
}
const entries = new WeakMap<HTMLCanvasElement, Entry>();

export function hubAct(tl: TL, section: HTMLElement, o: { mobile: boolean; ui: HTMLElement; cap: (k: string) => HTMLElement }) {
  const { mobile, ui, cap } = o;
  const q = <T extends Element = HTMLElement>(s: string) => section.querySelector(s) as T;
  const qa = <T extends Element = HTMLElement>(s: string) => Array.from(section.querySelectorAll(s)) as T[];
  const stage = q('[data-stage]');
  const canvas = q<HTMLCanvasElement>('[data-hub-canvas]');
  const labelsEl = q('[data-hub-labels]');
  const labels = qa('[data-hub-label]');
  const appsEl = q('[data-hub-apps]');
  const apps = qa('[data-hub-app]');
  const appcaps = qa('[data-appcap]');
  const sysEl = q('[data-hub-sys]');
  const nodes = qa('[data-hub-node]');
  const linesSvg = q<SVGSVGElement>('[data-hub-lines]');
  const labelLines = qa<SVGLineElement>('[data-hub-label-lines] line');

  let entry = entries.get(canvas);
  if (!entry) {
    entry = { state: createHubState() };
    entries.set(canvas, entry);
  }
  const E = entry;
  if (import.meta.env.DEV) (window as any).__hub = E;
  const S = E.state;
  const W = () => stage.clientWidth || window.innerWidth;
  const H = () => stage.clientHeight || window.innerHeight;
  const fov = S.fov;

  // ---- poses (functions, so they follow the stage size on refresh) ----
  const heroPx = () => (mobile ? 0.9 * W() : Math.min(0.56 * W(), 1.15 * H()));
  // desktop: the device sits right of centre and the app captions take the left column
  const appPx = () => (mobile ? 0.92 * W() : Math.min(0.54 * W(), ((0.62 * H()) * 16) / 9));
  const cyHero = mobile ? 0.63 : 0.6;
  const P = {
    dial: () => dialPose(H(), fov, 320 * (mobile ? 0.8 : 1), 0.56),
    hero: () => hubPose(H(), fov, heroPx(), 26, 15, cyHero),
    turn: () => hubPose(H(), fov, heroPx(), -22, 11, cyHero),
    exploded: () => hubPose(H(), fov, heroPx() * (mobile ? 0.56 : 0.7), -32, 24, mobile ? 0.6 : 0.61, 10),
    front: () => hubPose(H(), fov, heroPx(), -6, 14, cyHero),
    screen: () => screenPose(H(), fov, appPx(), mobile ? 0.56 : 0.54, mobile ? 0.5 : 0.63),
    idea: () => hubPose(H(), fov, heroPx() * (mobile ? 0.62 : 0.46), 16, 14, mobile ? 0.5 : 0.58),
  };
  let dirty = true;
  const mark = () => (dirty = true);
  const pose = (a: () => Pose, b: () => Pose, t0: number, t1: number) => {
    const from: gsap.TweenVars = {};
    const to: gsap.TweenVars = {};
    KEYS.forEach((k) => {
      from[k] = () => a()[k];
      to[k] = () => b()[k];
    });
    ft(tl, S, from, { ...to, onUpdate: mark }, t0, t1);
  };
  const val = (vars: gsap.TweenVars, to: gsap.TweenVars, t0: number, t1: number) =>
    ft(tl, S, vars, { ...to, onUpdate: mark }, t0, t1);

  // ---- starting states ----
  Object.assign(S, P.dial(), { explode: 0, dialClock: 0, app: 0, glow: 0, visible: 0 });
  gsap.set(canvas, { autoAlpha: 0 });
  gsap.set([labelsEl, appsEl, sysEl], { autoAlpha: 0 });
  gsap.set(apps, { autoAlpha: 0, x: 40 });
  gsap.set(apps[0], { autoAlpha: 1, x: 0 });
  gsap.set(appcaps, { autoAlpha: 0, y: 24 });
  gsap.set([cap('c6'), cap('c7'), cap('c9')], { autoAlpha: 0, y: 24 });
  gsap.set(nodes, { autoAlpha: 0, y: 12 });

  // ---- 100 → 114  pull back out of the Dial's screen ----
  // the swap happens with both cameras still: the 3D Dial screen sits exactly where the
  // CSS ring is, at the same size, so the crossfade is invisible; then the pull-back starts
  ft(tl, canvas, { autoAlpha: 0 }, { autoAlpha: 1 }, 100, 102);
  val({ visible: 0 }, { visible: 1 }, 99.5, 100.5);
  ft(tl, ui, { autoAlpha: 1 }, { autoAlpha: 0 }, 100, 102);
  pose(P.dial, P.hero, 102, 114);
  val({ dialClock: 0 }, { dialClock: 1 }, 104, 109);
  val({ glow: 0 }, { glow: 1 }, 109, 117);

  // ---- 112 → 128  turntable ----
  caption(tl, cap('c6'), 112, 127);
  pose(P.hero, P.turn, 114, 128);

  // ---- 128 → 155  exploded hub ----
  pose(P.turn, P.exploded, 128, 137);
  val({ explode: 0 }, { explode: 1 }, 128, 137);
  caption(tl, cap('c7'), 131, 151);
  if (!mobile) caption(tl, labelsEl, 135, 149);
  val({ explode: 1 }, { explode: 0 }, 147, 155);
  pose(P.exploded, P.front, 147, 155);

  // ---- 155 → 167  dive into the big screen ----
  pose(P.front, P.screen, 155, 166);
  ft(tl, appsEl, { autoAlpha: 0 }, { autoAlpha: 1 }, 164, 166.5);

  // ---- 167 → 224  app tour ----
  ft(tl, appcaps[0], { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0 }, 165, 168);
  for (let i = 1; i < apps.length; i++) {
    const T = 168 + 8 * i;
    ft(tl, apps[i - 1], { autoAlpha: 1, x: 0 }, { autoAlpha: 0, x: -40 }, T - 2, T);
    ft(tl, apps[i], { autoAlpha: 0, x: 40 }, { autoAlpha: 1, x: 0 }, T, T + 2);
    swapOut(tl, appcaps[i - 1], T - 2, T, 20);
    swapIn(tl, appcaps[i], T, T + 2, 20);
    val({ app: i - 1 }, { app: i }, T - 0.01, T);
  }
  const tourEnd = 168 + 8 * (apps.length - 1) + 6; // 222
  ft(tl, appcaps[apps.length - 1], { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -24 }, tourEnd, tourEnd + 2);
  ft(tl, appsEl, { autoAlpha: 1 }, { autoAlpha: 0 }, tourEnd + 1, tourEnd + 3.5);

  // ---- 224 → 262  how it fits together ----
  pose(P.screen, P.idea, 224, 238);
  caption(tl, cap('c9'), 238, 262, { holdToEnd: true });
  ft(tl, sysEl, { autoAlpha: 0 }, { autoAlpha: 1 }, 236, 237);
  nodes.forEach((n, i) => ft(tl, n, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0 }, 238 + i * 1.4, 241 + i * 1.4));

  // connection lines (desktop): one path per node, drawn from the node to the hub
  const paths = nodes.map((n) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('pathLength', '1');
    p.setAttribute('stroke-dasharray', '1');
    p.dataset.node = n.dataset.hubNode;
    linesSvg.appendChild(p);
    return p;
  });
  gsap.set(paths, { attr: { 'stroke-dashoffset': 1 } });
  if (!mobile) paths.forEach((p, i) => ft(tl, p, { attr: { 'stroke-dashoffset': 1 } }, { attr: { 'stroke-dashoffset': 0 } }, 239 + i * 1.4, 244 + i * 1.4));

  // ---- keep the HTML overlays glued to the 3D model ----
  E.sync = () => {
    const hub = E.hub;
    if (!hub) return;
    if (Number(gsap.getProperty(appsEl, 'autoAlpha')) > 0) {
      const r = hub.screenRect();
      appsEl.style.left = `${r.left}px`;
      appsEl.style.top = `${r.top}px`;
      appsEl.style.width = `${r.width}px`;
      appsEl.style.height = `${r.height}px`;
    }
    if (!mobile && Number(gsap.getProperty(labelsEl, 'autoAlpha')) > 0) {
      // dots sit on the parts; text sits in a column left or right of the model, joined by a leader line
      const w = W();
      const mid = w / 2;
      const leftEdge = Math.max(190, mid - 430);
      const rightEdge = Math.min(w - 190, mid + 430);
      const pts = labels
        .map((el) => ({ el, p: hub.labelPoint(el.dataset.hubLabel!) }))
        .filter((x) => x.p) as { el: HTMLElement; p: { x: number; y: number } }[];
      for (const side of ['left', 'right'] as const) {
        const group = pts.filter((x) => (side === 'left' ? x.p.x < mid : x.p.x >= mid)).sort((a, b) => a.p.y - b.p.y);
        let lastY = -Infinity;
        group.forEach(({ el, p }) => {
          const ty = Math.max(p.y, lastY + 54);
          lastY = ty;
          const tx = side === 'left' ? Math.min(p.x - 36, leftEdge) : Math.max(p.x + 36, rightEdge);
          const dot = el.querySelector<HTMLElement>('.hub-label__dot')!;
          const text = el.querySelector<HTMLElement>('.hub-label__text')!;
          dot.style.left = `${p.x}px`;
          dot.style.top = `${p.y}px`;
          text.style.left = `${tx}px`;
          text.style.top = `${ty}px`;
          el.classList.toggle('hub-label--left', side === 'left');
          const line = labelLines.find((l) => l.dataset.line === el.dataset.hubLabel);
          if (line) {
            line.setAttribute('x1', String(p.x));
            line.setAttribute('y1', String(p.y));
            line.setAttribute('x2', String(tx + (side === 'left' ? 8 : -8)));
            line.setAttribute('y2', String(ty));
          }
        });
      }
    }
    if (!mobile && Number(gsap.getProperty(sysEl, 'autoAlpha')) > 0) {
      const c = hub.projectCad(CAD.HUB_C[0], CAD.HUB_C[1], CAD.HUB_C[2] + 10);
      const sr = stage.getBoundingClientRect();
      linesSvg.setAttribute('viewBox', `0 0 ${W()} ${H()}`);
      paths.forEach((p) => {
        const n = nodes.find((x) => x.dataset.hubNode === p.dataset.node)!;
        const r = n.getBoundingClientRect();
        const left = r.left - sr.left;
        const x = left + r.width / 2 < c.x ? left + r.width + 8 : left - 8;
        const y = r.top - sr.top + r.height / 2;
        const mx = (x + c.x) / 2;
        p.setAttribute('d', `M${x} ${y} C ${mx} ${y}, ${mx} ${c.y}, ${c.x} ${c.y}`);
      });
    }
  };

  // ---- lazy-load the 3D scene when the chapter gets close ----
  const load = () => {
    if (E.loading) return;
    E.loading = import('../hub/scene').then(async ({ HubScene }) => {
      const hub = new HubScene(canvas, S, { dpr: mobile ? 1.5 : 2 });
      E.hub = hub;
      hub.setSize(W(), H());
      hub.onRender = () => E.sync?.();
      await hub.ready;
      hub.invalidate();
    });
  };
  const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && load(), { rootMargin: '150% 0px' });
  io.observe(section);

  const tick = () => {
    const hub = E.hub;
    if (!hub) return;
    if (dirty) {
      dirty = false;
      hub.invalidate();
    }
    hub.frame();
  };
  gsap.ticker.add(tick);
  const onRefresh = () => {
    E.hub?.setSize(W(), H());
    dirty = true;
  };
  ScrollTrigger.addEventListener('refresh', onRefresh);

  // undo on matchMedia change (gsap.matchMedia reverts tweens, we clean up the rest)
  return () => {
    io.disconnect();
    gsap.ticker.remove(tick);
    ScrollTrigger.removeEventListener('refresh', onRefresh);
    paths.forEach((p) => p.remove());
  };
}
