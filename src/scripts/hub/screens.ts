/**
 * The desk hub's screens.
 *  - big screen: real screenshots of buddy-hub's kiosk UI (textures on the 3D screen and the app tour)
 *  - Dial: two small faces drawn as SVG and rasterised onto the round screen (240 × 240)
 */
const F = `-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter Variable', Inter, system-ui, sans-serif`;
const ORANGE = '#FF9F0A';
const W = '#F5F5F7';
const G3 = '#636366';

const svg = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="${F}">` +
  `<rect width="${w}" height="${h}" fill="#000"/>${body}</svg>`;

const t = (x: number, y: number, s: string, size: number, fill = W, weight = 600, anchor = 'start', extra = '') =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" ${extra}>${s}</text>`;

function analog(cx: number, cy: number, r: number, hh: number, mm: number, ss: number, face = '#000') {
  let ticks = '';
  for (let i = 0; i < 60; i++) {
    const a = (i * 6 * Math.PI) / 180;
    const long = i % 5 === 0;
    const r1 = r - (long ? r * 0.16 : r * 0.07);
    ticks += `<line x1="${cx + Math.sin(a) * r1}" y1="${cy - Math.cos(a) * r1}" x2="${cx + Math.sin(a) * (r - 4)}" y2="${cy - Math.cos(a) * (r - 4)}" stroke="${long ? W : G3}" stroke-width="${long ? 4 : 2}" stroke-linecap="round"/>`;
  }
  const hand = (deg: number, len: number, w: number, c: string) => {
    const a = (deg * Math.PI) / 180;
    return `<line x1="${cx}" y1="${cy}" x2="${cx + Math.sin(a) * len}" y2="${cy - Math.cos(a) * len}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  };
  return (
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${face}"/>` +
    ticks +
    hand(((hh % 12) + mm / 60) * 30, r * 0.5, 9, W) +
    hand(mm * 6, r * 0.78, 6, W) +
    hand(ss * 6, r * 0.86, 3, ORANGE) +
    `<circle cx="${cx}" cy="${cy}" r="7" fill="${ORANGE}"/>`
  );
}

// ---------------------------------------------------------------- big screen apps
// Real screenshots of buddy-hub's kiosk UI (1280 × 720), rendered on a Mac from a
// sanitized copy of the hub's state (fake Wi-Fi name, city and station names).
export interface HubApp {
  key: string;
  name: string;
  sub: string;
  img: string;
}

export const hubApps: HubApp[] = [
  { key: 'clock', name: 'Clock', sub: 'The time, the lunar date, a second time zone, sunrise and the next alarm.', img: '/images/hub-ui/clock.webp' },
  { key: 'assistant', name: 'Assistant', sub: 'Whether Claude is working, waiting for me or done, on the Mac and on the Pi, and how much of my usage is left.', img: '/images/hub-ui/assistant.webp' },
  { key: 'home', name: 'Home', sub: 'Lamps, the purifier, the plug, the miner and the air, through Home Assistant and Matter.', img: '/images/hub-ui/home.webp' },
  { key: 'radar', name: 'Flight radar', sub: 'Planes overhead from my USB antenna and an online feed, nearest first. Military and rare types are flagged.', img: '/images/hub-ui/radar.webp' },
  { key: 'rail', name: 'Rail crossing', sub: 'When the next train reaches the crossing, from live positions projected onto the track.', img: '/images/hub-ui/rail.webp' },
  { key: 'weather', name: 'Weather', sub: 'Now, the next 24 hours and the days ahead, and whether rain is coming in the next two hours.', img: '/images/hub-ui/weather.webp' },
  { key: 'air', name: 'Air', sub: 'Temperature, humidity and particles from a sensor, with the purifier’s modes right beside them.', img: '/images/hub-ui/air.webp' },
];

// ---------------------------------------------------------------- Dial faces (240 × 240)
export function dialStatus(word: string, color: string) {
  return svg(
    240,
    240,
    `<circle cx="120" cy="120" r="60" fill="none" stroke="${color}" stroke-width="4"/>` +
      `<circle cx="120" cy="120" r="60" fill="none" stroke="${color}" stroke-opacity=".25" stroke-width="14"/>` +
      t(120, 126, word, 16, W, 700, 'middle'),
  );
}
export function dialClock() {
  return svg(240, 240, analog(120, 120, 104, 18, 18, 41, '#0B1220') + t(120, 92, 'Tue 1', 15, W, 700, 'middle'));
}

// ---------------------------------------------------------------- rasterise for WebGL
export function svgToCanvas(markup: string, w: number, h: number, scale = 1): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = w * scale;
      c.height = h * scale;
      const g = c.getContext('2d')!;
      g.drawImage(img, 0, 0, c.width, c.height);
      resolve(c);
    };
    img.onerror = reject;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup);
  });
}
