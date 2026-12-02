/**
 * The desk hub's animatable state and camera poses — plain numbers, no three.js,
 * so the scroll timeline can be built before the 3D scene has loaded.
 * All positions are CAD coordinates in mm (X right, Y away from the viewer, Z up).
 */
export interface HubState {
  yaw: number; // deg, 0 = straight on
  pitch: number; // deg, camera elevation
  logd: number; // ln(distance in mm) — tweened in log space so zooms feel even
  tx: number; // camera target (CAD mm)
  ty: number;
  tz: number;
  fov: number;
  cx: number; // where the target lands horizontally (0.5 = centre)
  cy: number; // where the target lands vertically on the stage (0.5 = centre)
  explode: number; // 0 assembled → 1 exploded
  dialClock: number; // 0 = status ring face, 1 = watch face
  app: number; // big-screen app index
  l1: string; // status light colours
  l2: string;
  l3: string;
  glow: number; // light intensity 0..1
  visible: number; // 0 = scene hidden (nothing to render)
}

export const createHubState = (): HubState => ({
  yaw: 0, pitch: 60, logd: Math.log(140), tx: 0, ty: 0, tz: 0, fov: 30, cx: 0.5, cy: 0.56,
  explode: 0, dialClock: 0, app: 0, l1: '#F5F5F7', l2: '#FF9F0A', l3: '#F5F5F7', glow: 0, visible: 0,
});

// --- mounting points from the CAD (buddy_b11 / buddy_v7 / picase) ---
export const CAD = {
  P0: [112.9, -20.0, 54.6] as const, // Dial panel centre
  N_AX: [0, -0.5, 0.8660254] as const, // Dial axis (30° tilt)
  DIAL_TOP: 14.5, // Dial face above the panel
  DIAL_FACE_D: 33.2, // round screen + glass
  LENS_C: [0, 1.41, 94.99] as const, // screen glass front, centre
  LENS_N: [0, -0.9397, 0.342] as const, // screen normal (20° recline)
  LENS_UP: [0, 0.342, 0.9397] as const,
  DISP_W: 110.4, // Touch Display 2 (5") active area
  DISP_H: 62.1,
  DISP_DX: -5.35, // the active area sits left of the glass centre
  HUB_W: 236, // overall width of the dock
  HUB_C: [36, 4, 62] as const, // a good look-at point for the whole hub
};

export const focalPx = (h: number, fov: number) => h / 2 / Math.tan(((fov * Math.PI) / 180) / 2);

type Pose = Pick<HubState, 'yaw' | 'pitch' | 'logd' | 'tx' | 'ty' | 'tz' | 'cx' | 'cy'>;

/** straight down the Dial's axis, with the 120-px status ring drawn `px` wide on screen */
export function dialPose(h: number, fov: number, px: number, cy: number): Pose {
  const ringMm = CAD.DIAL_FACE_D * (120 / 240);
  const d = (ringMm * focalPx(h, fov)) / px;
  const [x, y, z] = CAD.P0;
  const [nx, ny, nz] = CAD.N_AX;
  return { yaw: 0, pitch: 60, logd: Math.log(d), tx: x + nx * CAD.DIAL_TOP, ty: y + ny * CAD.DIAL_TOP, tz: z + nz * CAD.DIAL_TOP, cx: 0.5, cy };
}

/** straight at the big screen, with its active area `px` wide on screen */
export function screenPose(h: number, fov: number, px: number, cy: number, cx = 0.5): Pose {
  const d = (CAD.DISP_W * focalPx(h, fov)) / px;
  const [x, y, z] = CAD.LENS_C;
  return { yaw: 0, pitch: 20, logd: Math.log(d), tx: x + CAD.DISP_DX, ty: y, tz: z, cx, cy };
}

/** the whole hub, about `px` wide on screen */
export function hubPose(h: number, fov: number, px: number, yaw: number, pitch: number, cy: number, dz = 0, cx = 0.5): Pose {
  const d = (CAD.HUB_W * focalPx(h, fov)) / px;
  const [x, y, z] = CAD.HUB_C;
  return { yaw, pitch, logd: Math.log(d), tx: x, ty: y, tz: z + dz, cx, cy };
}
