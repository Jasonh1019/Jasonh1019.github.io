/**
 * Claude Buddy desk hub — a real-time product render.
 *
 * Geometry: the dock's actual printed parts, exported from the CadQuery source
 * (PiCase v11) to public/models/dock.glb, in CAD coordinates (mm; X right,
 * Y away from the viewer, Z up). The Dial, the live screens and the status
 * lights are added here at the CAD's own mounting points.
 *
 * The scroll timeline never touches three.js directly: it tweens the plain
 * `HubState` object and the scene re-renders when that object changes.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { dialClock, dialStatus, hubApps, svgToCanvas } from './screens';

import type { HubState } from './state';
export type { HubState };

// --- mounting points from the CAD (buddy_b11 / buddy_v7 / picase) ---
const P0 = new THREE.Vector3(112.9, -20.0, 54.6); // Dial panel centre
const N_AX = new THREE.Vector3(0, -0.5, 0.8660254); // Dial axis
const Y_L = new THREE.Vector3(0, 0.8660254, 0.5); // up-slope on the Dial panel
const DIAL_TOP = 14.5; // Dial face height above the panel
const LENS_C = new THREE.Vector3(0, 1.41, 94.99); // screen glass front, centre
const LENS_N = new THREE.Vector3(0, -0.9397, 0.342); // screen normal (20° recline)
const LENS_UP = new THREE.Vector3(0, 0.342, 0.9397);
const DISP_W = 110.4; // Touch Display 2 (5") active area
const DISP_H = 62.1;
const DISP_DX = -5.35; // active area sits left of the glass centre
const HEAD = new THREE.Vector3(112.9, 28.0, 107.2); // light-window row centre
const WIN_PITCH = 14;
const SSD = { x: -9, y: 75.9, z0: 66.97, l: 106.9, w: 43.9, t: 10.3 };

/** CAD (x, y, z) → three.js world (x, z, -y) */
export const cadToWorld = (v: THREE.Vector3) => new THREE.Vector3(v.x, v.z, -v.y);

type Group = 'tray' | 'deck' | 'shell' | 'lens' | 'module' | 'pi' | 'cooler' | 'dial' | 'post' | 'face' | 'back' | 'ssd';
// exploded offsets (CAD mm)
const EXPLODE: Record<Group, [number, number, number]> = {
  tray: [0, 0, -40],
  deck: [0, 0, -14],
  shell: [0, 26, 40],
  lens: [0, -58, 20],
  module: [0, -40, 16],
  pi: [0, -16, 10],
  cooler: [0, -4, 16],
  dial: [10, -14, 44],
  post: [14, -12, 22],
  face: [14, -34, 22],
  back: [14, 14, 22],
  ssd: [-112, 20, 66],
};
const NODE_GROUP: Record<string, Group> = {
  tray: 'tray', deck: 'deck', shell: 'shell', button: 'shell', wedge: 'deck',
  fs: 'post', bs: 'back', face: 'face', diffuser: 'face',
  hw_lens: 'lens', hw_module: 'module', hw_pi: 'pi', hw_cooler: 'cooler',
};

export interface Anchor {
  key: string;
  group: Group;
  at: THREE.Vector3; // CAD point (assembled); explode offset is added
}
export const LABEL_ANCHORS: Anchor[] = [
  { key: 'display', group: 'lens', at: new THREE.Vector3(-60, -14, 120) },
  { key: 'pi', group: 'pi', at: new THREE.Vector3(-40, 20, 70) },
  { key: 'dial', group: 'dial', at: P0.clone().addScaledVector(N_AX, DIAL_TOP).add(new THREE.Vector3(24, 0, 0)) },
  { key: 'lights', group: 'face', at: HEAD.clone().add(new THREE.Vector3(24, 0, 6)) },
  { key: 'ssd', group: 'ssd', at: new THREE.Vector3(SSD.x - SSD.l / 2 + 20, SSD.y - SSD.t / 2, SSD.z0) },
  { key: 'dock', group: 'deck', at: new THREE.Vector3(-70, -60, 17) },
];

export class HubScene {
  state: HubState;
  ready: Promise<void>;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 5, 20000);
  private cad = new THREE.Group(); // holds everything in CAD coordinates
  private groups = {} as Record<Group, THREE.Group>;
  private dialStatusMat?: THREE.MeshBasicMaterial;
  private dialClockMat?: THREE.MeshBasicMaterial;
  private appTextures: THREE.Texture[] = [];
  private screenMat?: THREE.MeshBasicMaterial;
  private lights: { mat: THREE.MeshBasicMaterial; glow: THREE.Sprite }[] = [];
  private dirty = true;
  private w = 1;
  private h = 1;
  onRender?: () => void;

  constructor(private canvas: HTMLCanvasElement, state: HubState, opts: { dpr?: number } = {}) {
    this.state = state;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(opts.dpr ?? window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setSize(canvas.clientWidth || 1, canvas.clientHeight || 1, false);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    const key = new THREE.DirectionalLight(0xffffff, 1.25);
    key.position.set(-300, 700, 500);
    const rim = new THREE.DirectionalLight(0xffffff, 0.9);
    rim.position.set(400, 300, -600);
    this.scene.add(key, rim, new THREE.AmbientLight(0xffffff, 0.15));

    this.cad.rotation.x = -Math.PI / 2;
    this.scene.add(this.cad);
    (Object.keys(EXPLODE) as Group[]).forEach((g) => {
      const grp = new THREE.Group();
      grp.name = g;
      this.groups[g] = grp;
      this.cad.add(grp);
    });
    this.ready = this.build();
  }

  private async build() {
    const grey = new THREE.MeshStandardMaterial({ color: 0x75777c, roughness: 0.74, metalness: 0 });
    const black = new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.62, metalness: 0 });
    const glass = new THREE.MeshPhysicalMaterial({ color: 0x030304, roughness: 0.5, metalness: 0, specularIntensity: 0.25, envMapIntensity: 0.15 });
    const pcb = new THREE.MeshStandardMaterial({ color: 0x1d5c34, roughness: 0.55 });
    const alu = new THREE.MeshStandardMaterial({ color: 0x3a3b3f, roughness: 0.35, metalness: 0.6 });
    const mats: Record<string, THREE.Material> = {
      tray: black, deck: grey, shell: grey, button: grey, wedge: grey, fs: black, bs: grey, face: black,
      diffuser: new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: 0.9 }),
      hw_lens: glass, hw_module: black, hw_pi: pcb, hw_cooler: alu,
    };

    const gltf = await new GLTFLoader().loadAsync('/models/dock.glb');
    const nodes: THREE.Mesh[] = [];
    gltf.scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) nodes.push(o as THREE.Mesh);
    });
    for (const m of nodes) {
      const name = m.name || m.parent?.name || '';
      const key = Object.keys(NODE_GROUP).find((k) => name === k || name.startsWith(k + '_') || name.startsWith(k + '.')) ?? name;
      m.geometry.computeVertexNormals();
      m.material = mats[key] ?? grey;
      m.position.set(0, 0, 0);
      m.rotation.set(0, 0, 0);
      m.scale.set(1, 1, 1);
      const g = NODE_GROUP[key];
      if (g) this.groups[g].add(m);
    }

    // big screen: a plane on the glass, textured with the app UIs
    const loader = new THREE.TextureLoader();
    this.appTextures = await Promise.all(hubApps.map((a) => loader.loadAsync(a.img)));
    this.appTextures.forEach((tx) => {
      tx.colorSpace = THREE.SRGBColorSpace;
      tx.anisotropy = 8;
    });
    this.screenMat = new THREE.MeshBasicMaterial({ map: this.appTextures[0], toneMapped: false });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(DISP_W, DISP_H), this.screenMat);
    const xAxis = new THREE.Vector3(1, 0, 0);
    screen.matrixAutoUpdate = false;
    screen.matrix.makeBasis(xAxis, LENS_UP, LENS_N).setPosition(LENS_C.clone().add(new THREE.Vector3(DISP_DX, 0, 0)).addScaledVector(LENS_N, 0.25));
    this.groups.lens.add(screen);

    // the Dial (M5Stack Dial), built at the CAD's mounting point
    const dial = new THREE.Group();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), N_AX);
    dial.quaternion.copy(q);
    dial.position.copy(P0);
    const knurl = new THREE.Mesh(this.knurlGeometry(24.65, 11, 72), new THREE.MeshStandardMaterial({ color: 0x48484c, roughness: 0.5, metalness: 0.15 }));
    knurl.position.z = DIAL_TOP - 11 - 0.6 - 0.4; // top (incl. bevel) sits 0.4 mm below the face
    // inside the knurled ring: a dark well, then the orange bezel and the round screen
    const well = new THREE.Mesh(new THREE.CircleGeometry(22.3, 96), new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.6 }));
    well.position.z = DIAL_TOP - 9;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(16.6, 22.2, 96),
      new THREE.MeshStandardMaterial({ color: 0xf2560a, roughness: 0.5 }),
    );
    ring.position.z = DIAL_TOP - 1.55;
    const ringSide = new THREE.Mesh(
      new THREE.CylinderGeometry(22.4, 22.4, 1.6, 96, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xf2560a, roughness: 0.5, side: THREE.DoubleSide }),
    );
    ringSide.rotation.x = Math.PI / 2;
    ringSide.position.z = DIAL_TOP - 2.35;
    const [statusCanvas, clockCanvas] = await Promise.all([
      svgToCanvas(dialStatus('Done', '#30D158'), 240, 240, 2),
      svgToCanvas(dialClock(), 240, 240, 2),
    ]);
    const tex = (c: HTMLCanvasElement) => {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    this.dialStatusMat = new THREE.MeshBasicMaterial({ map: tex(statusCanvas), toneMapped: false, transparent: true });
    this.dialClockMat = new THREE.MeshBasicMaterial({ map: tex(clockCanvas), toneMapped: false, transparent: true, opacity: 0 });
    const face = (mat: THREE.Material, dz: number) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(16.6, 96), mat);
      m.position.z = DIAL_TOP - 1.5 + dz;
      // texture "up" = up-slope of the panel (local +Y after the axis rotation)
      return m;
    };
    const dialGlass = new THREE.Mesh(
      new THREE.CircleGeometry(16.6, 96),
      new THREE.MeshPhysicalMaterial({ color: 0x000000, transparent: true, opacity: 0.15, roughness: 0.05, clearcoat: 1 }),
    );
    dialGlass.position.z = DIAL_TOP - 1.4;
    dial.add(knurl, well, ringSide, ring, face(this.dialStatusMat, 0.02), face(this.dialClockMat, 0.04), dialGlass);
    // align the local +Y of the face with the panel's up-slope direction
    const localUp = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    const twist = Math.atan2(localUp.clone().cross(Y_L).dot(N_AX), localUp.dot(Y_L));
    dial.rotateZ(twist);
    this.groups.dial.add(dial);

    // status lights: three emitters behind the face-plate windows, plus soft glows
    const glowTex = this.glowTexture();
    for (let i = -1; i <= 1; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
      const disc = new THREE.Mesh(new THREE.CircleGeometry(5.5, 48), mat);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(HEAD.x + i * WIN_PITCH, 28.4, HEAD.z);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
      glow.scale.set(26, 26, 1);
      glow.position.set(HEAD.x + i * WIN_PITCH, 24, HEAD.z);
      this.groups.face.add(disc, glow);
      this.lights.push({ mat, glow });
    }

    // the USB SSD on its stand at the back
    const ssd = new THREE.Mesh(
      this.roundedBox(SSD.l, SSD.t, SSD.w, 3),
      new THREE.MeshStandardMaterial({ color: 0xe8e6e1, roughness: 0.6 }),
    );
    ssd.position.set(SSD.x, SSD.y, SSD.z0 + SSD.w / 2);
    this.groups.ssd.add(ssd);

    this.dirty = true;
  }

  private knurlGeometry(r: number, h: number, ribs: number, inner = 22.2) {
    const shape = new THREE.Shape();
    const n = ribs * 2;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = i % 2 === 0 ? r : r - 0.55;
      const x = Math.cos(a) * rr;
      const y = Math.sin(a) * rr;
      i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y);
    }
    const hole = new THREE.Path();
    hole.absarc(0, 0, inner, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: true, bevelThickness: 0.6, bevelSize: 0.5, bevelSegments: 3, curveSegments: 64 });
    g.computeVertexNormals();
    return g;
  }

  private roundedBox(w: number, d: number, h: number, r: number) {
    const s = new THREE.Shape();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    g.rotateX(Math.PI / 2);
    g.translate(0, d / 2, 0);
    return g;
  }

  private glowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,0.9)');
    grd.addColorStop(0.25, 'rgba(255,255,255,0.35)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  /** world-space point for a CAD anchor, including the explode offset */
  anchorWorld(a: Anchor) {
    const o = EXPLODE[a.group];
    const e = this.state.explode;
    const p = a.at.clone().add(new THREE.Vector3(o[0] * e, o[1] * e, o[2] * e));
    return cadToWorld(p);
  }

  /** project a world point to stage pixels */
  project(world: THREE.Vector3) {
    const v = world.clone().project(this.camera);
    return { x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h, behind: v.z > 1 };
  }

  /** stage pixels for a named label anchor */
  labelPoint(key: string) {
    const a = LABEL_ANCHORS.find((x) => x.key === key);
    return a ? this.project(this.anchorWorld(a)) : null;
  }

  /** stage pixels for a CAD point */
  projectCad(x: number, y: number, z: number) {
    return this.project(cadToWorld(new THREE.Vector3(x, y, z)));
  }

  /** stage-pixel rectangle of the big screen's active area (for HTML hand-off) */
  screenRect() {
    const o = EXPLODE.lens;
    const e = this.state.explode;
    const c = LENS_C.clone().add(new THREE.Vector3(DISP_DX + o[0] * e, o[1] * e, o[2] * e));
    const xs = new THREE.Vector3(1, 0, 0).multiplyScalar(DISP_W / 2);
    const ys = LENS_UP.clone().multiplyScalar(DISP_H / 2);
    const tl = this.project(cadToWorld(c.clone().sub(xs).add(ys)));
    const br = this.project(cadToWorld(c.clone().add(xs).sub(ys)));
    return { left: tl.x, top: tl.y, width: br.x - tl.x, height: br.y - tl.y };
  }

  /** focal length in pixels for the current stage height */
  focal() {
    return this.h / 2 / Math.tan(THREE.MathUtils.degToRad(this.state.fov) / 2);
  }

  /** camera pose that looks straight at the big screen with its width = `px` pixels, centred at (cx, cy) fractions */
  screenPose(px: number, cyFrac: number): Partial<HubState> {
    const f = this.h / 2 / Math.tan(THREE.MathUtils.degToRad(this.state.fov) / 2);
    const dist = (DISP_W * f) / px;
    const c = LENS_C.clone().add(new THREE.Vector3(DISP_DX, 0, 0));
    return { yaw: 0, pitch: 20, logd: Math.log(dist), tx: c.x, ty: c.y, tz: c.z, cy: cyFrac };
  }

  /** camera pose that looks straight down the Dial's axis with its status ring `px` wide */
  dialPose(px: number, cyFrac: number): Partial<HubState> {
    const f = this.h / 2 / Math.tan(THREE.MathUtils.degToRad(this.state.fov) / 2);
    const ringMm = 33.2 * (120 / 240); // ring diameter on the 240-px face
    const dist = (ringMm * f) / px;
    const c = P0.clone().addScaledVector(N_AX, DIAL_TOP);
    return { yaw: 0, pitch: 60, logd: Math.log(dist), tx: c.x, ty: c.y, tz: c.z, cy: cyFrac };
  }

  setSize(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.renderer.setSize(w, h, false);
    this.dirty = true;
  }

  set(s: Partial<HubState>) {
    Object.assign(this.state, s);
    this.dirty = true;
  }
  invalidate() {
    this.dirty = true;
  }

  /** render if anything changed; returns true when a frame was drawn */
  frame() {
    if (!this.dirty || this.state.visible <= 0.001) return false;
    this.dirty = false;
    const s = this.state;
    const cam = this.camera;
    cam.fov = s.fov;
    cam.aspect = this.w / this.h;
    // move the principal point so the target lands at `cy` of the stage height
    cam.setViewOffset(this.w, this.h, (0.5 - s.cx) * this.w, (0.5 - s.cy) * this.h, this.w, this.h);
    const target = cadToWorld(new THREE.Vector3(s.tx, s.ty, s.tz));
    const yaw = THREE.MathUtils.degToRad(s.yaw);
    const pitch = THREE.MathUtils.degToRad(s.pitch);
    const dist = Math.exp(s.logd);
    cam.position.set(
      target.x + dist * Math.sin(yaw) * Math.cos(pitch),
      target.y + dist * Math.sin(pitch),
      target.z + dist * Math.cos(yaw) * Math.cos(pitch),
    );
    cam.up.set(0, 1, 0);
    cam.lookAt(target);
    cam.updateProjectionMatrix();

    (Object.keys(EXPLODE) as Group[]).forEach((g) => {
      const o = EXPLODE[g];
      this.groups[g].position.set(o[0] * s.explode, o[1] * s.explode, o[2] * s.explode);
    });
    if (this.dialClockMat) this.dialClockMat.opacity = s.dialClock;
    if (this.dialStatusMat) this.dialStatusMat.opacity = 1 - s.dialClock;
    if (this.screenMat && this.appTextures.length) {
      const i = Math.max(0, Math.min(this.appTextures.length - 1, Math.round(s.app)));
      if (this.screenMat.map !== this.appTextures[i]) {
        this.screenMat.map = this.appTextures[i];
        this.screenMat.needsUpdate = true;
      }
    }
    [s.l1, s.l2, s.l3].forEach((c, i) => {
      const l = this.lights[i];
      if (!l) return;
      const col = new THREE.Color(c);
      l.mat.color.copy(col).multiplyScalar(0.18 + 0.62 * s.glow);
      (l.glow.material as THREE.SpriteMaterial).color.copy(col);
      (l.glow.material as THREE.SpriteMaterial).opacity = 0.5 * s.glow;
    });
    this.renderer.render(this.scene, cam);
    this.onRender?.();
    return true;
  }

  toDataURL(type = 'image/webp', q = 0.9) {
    this.dirty = true;
    this.frame();
    return this.renderer.domElement.toDataURL(type, q);
  }
}
