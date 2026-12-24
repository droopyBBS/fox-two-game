// Ground work for the flight deck pictures: the tile layout, the non-skid grey with its worn and
// repainted patches, the line helpers, and the last pass of grain. Everything is drawn in metres of
// deck coordinates (x forward from the middle of the deck, y to starboard), seeded so every run is the same.
import { CARRIER } from '../config/carrier.js';
import { rng } from './carrier-island-textures.js';

const { length, outline } = CARRIER;
export const Y0 = -50, Y1 = 38;                       // the picture's across range (the deck never goes past it)
export const TILES = [-length / 2, -length / 6, length / 6, length / 2]; // three pictures side by side along the deck
export const MARGIN = 0.8;                            // each tile is painted this far past its edges so the joins have no seam
export const SIZE = { w: 2048, h: 1024 };
export const OUTLINE = outline;

// A new tile: a canvas whose drawing units are metres. x0 to x1 is the stretch of deck it covers.
export function startTile(x0, x1) {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE.w;
  canvas.height = SIZE.h;
  const g = canvas.getContext('2d');
  const sx = SIZE.w / (x1 - x0), sy = SIZE.h / (Y1 - Y0);
  g.setTransform(sx, 0, 0, sy, -x0 * sx, -Y0 * sy);
  return { canvas, g, sx, sy, x0, x1 };
}

// Big soft patches of faded and repainted non-skid, the same over the whole deck so tiles join.
const PATCHES = (() => {
  const random = rng(5), list = [];
  for (let i = 0; i < 160; i++) list.push({ x: (random() - 0.5) * length, y: Y0 + random() * (Y1 - Y0), r: 3 + random() * 11, dark: random() < 0.55, a: 0.04 + random() * 0.07, k: 0.25 + random() * 0.6 });
  return list;
})();

export function baseGrey(t) {
  const { g } = t;
  g.fillStyle = '#4e5358';
  g.fillRect(t.x0, Y0, t.x1 - t.x0, Y1 - Y0);
  for (const p of PATCHES) {
    if (p.x + p.r * 2 < t.x0 || p.x - p.r * 2 > t.x1) continue;
    g.save();
    g.translate(p.x, p.y);
    g.scale(1, p.k);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, p.r * 2);
    gr.addColorStop(0, p.dark ? `rgba(22,25,28,${p.a})` : `rgba(150,156,158,${p.a})`);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(-p.r * 2, -p.r * 2, p.r * 4, p.r * 4);
    g.restore();
  }
}

// The deck edge polygon moved inwards by d metres (mitred corners).
export function inset(poly, d) {
  let area = 0;
  poly.forEach(([x, y], i) => { const [x2, y2] = poly[(i + 1) % poly.length]; area += x * y2 - x2 * y; });
  const left = area > 0, n = poly.length, out = [];
  const normal = (a, b) => { const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty); return left ? [-ty / l, tx / l] : [ty / l, -tx / l]; };
  for (let i = 0; i < n; i++) {
    const a = poly[(i + n - 1) % n], v = poly[i], b = poly[(i + 1) % n];
    const n1 = normal(a, v), n2 = normal(v, b), k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
    out.push([v[0] + (n1[0] + n2[0]) * k, v[1] + (n1[1] + n2[1]) * k]);
  }
  return out;
}

export function pathOf(poly) {
  const p = new Path2D();
  poly.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}

// Work in the landing strip's own measures: x along it, y across (to starboard), in metres.
export function inStrip(g, strip, origin, fn) {
  g.save();
  g.transform(strip.ux, strip.uy, strip.rx, strip.ry, origin.x, origin.y);
  fn();
  g.restore();
}

// Text laid on the deck, upright for someone looking towards the bow: its top points forward. (x, y) is the middle.
export function paintNumber(g, text, x, y, size, color) {
  g.save();
  g.translate(x, y);
  g.transform(0, 1, -1, 0, 0, 0); // letters' right is starboard, their up is forward
  g.font = `bold ${size}px Arial, Helvetica, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(text, 0, 0);
  g.restore();
}

// The last pass on a finished tile: fine non-skid grit as light and dark specks, then film grain.
export function grit(t, tile) {
  const { g, canvas } = t, random = rng(900 + tile), W = canvas.width, H = canvas.height;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 26000; i++) {
    g.fillStyle = random() < 0.5 ? `rgba(18,20,22,${0.12 + random() * 0.2})` : `rgba(150,156,158,${0.1 + random() * 0.16})`;
    g.fillRect(random() * W, random() * H, 1 + random() * 2.2, 1 + random() * 2.2);
  }
  const img = g.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (random() - 0.5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n * 1.05; }
  g.putImageData(img, 0, 0);
  g.restore();
}
