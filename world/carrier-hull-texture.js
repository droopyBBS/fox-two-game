// Pictures for the carrier's hull and the underside of its deck, all seeded so every run is the same.
// Hull side: long horizontal strakes (plates 2.8 m high and 11 m long, laid in staggered rows), thin welded
// seams, a slight tint per plate, rust running down from the deck edge and scuppers, big soft patches of grime,
// and a dark stained boot-topping at the waterline. One picture covers 44 m along the ship and the whole 16.8 m
// of hull height, so nothing visibly repeats at a distance. Everything wraps, so tiles meet without a seam.
import * as THREE from 'three';
import { rng, grain, toTexture } from './carrier-island-textures.js';

export const HULL_TILE = { along: 44, down: 16.8 };

export function hullTexture() {
  const W = 2048, H = 1024, random = rng(77), cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const px = W / HULL_TILE.along, py = H / HULL_TILE.down;
  const wrap = (fn) => { for (const dx of [0, -W]) { g.save(); g.translate(dx, 0); fn(); g.restore(); } };
  g.fillStyle = '#7a858d'; g.fillRect(0, 0, W, H);
  const rowH = 2.8 * py, plateW = 11 * px;
  for (let row = 0; row < 6; row++) {
    const y = row * rowH, off = (row % 3) * 3.7 * px;
    for (let k = 0; k < 4; k++) {
      const x = k * plateW + off, t = random() - 0.5;
      wrap(() => {
        g.fillStyle = t > 0 ? `rgba(225,232,232,${t * 0.07})` : `rgba(10,14,18,${-t * 0.1})`; g.fillRect(x, y, plateW, rowH);
        g.fillStyle = 'rgba(18,22,26,0.5)'; g.fillRect(x - 1, y, 2, rowH);                       // upright seam
        for (let n = 0; n < 14; n++) { g.fillStyle = 'rgba(215,215,205,0.18)'; g.fillRect(x + 1 + random() * 2, y + random() * rowH, 1, 3); } // weld spatter
      });
    }
    g.fillStyle = 'rgba(16,20,24,0.62)'; g.fillRect(0, y - 1, W, 3);                          // long seam under each strake
    g.fillStyle = 'rgba(230,235,235,0.14)'; g.fillRect(0, y + 2, W, 2);
    for (let x = 0; x < W; x += 9) { g.fillStyle = 'rgba(14,16,18,0.28)'; g.fillRect(x, y + 6, 2, 2); } // bolt line
  }
  // Large soft patches: faded paint, dirt, patched paint.
  for (let n = 0; n < 40; n++) {
    const x = random() * W, y = random() * H, r = 120 + random() * 420, dark = random() < 0.6;
    wrap(() => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, dark ? 'rgba(25,28,28,0.12)' : 'rgba(215,220,215,0.1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.scale(2.2, 1); g.fillStyle = gr; g.fillRect((x - r) / 2.2, y - r, r * 2 / 2.2, r * 2); g.restore(); });
  }
  // Rust runs: long from the deck edge and from scuppers, short everywhere else.
  for (let n = 0; n < 260; n++) {
    const fromTop = n < 130, x = random() * W, y = fromTop ? random() * 20 : random() * H * 0.8, len = fromTop ? 120 + random() * 520 : 30 + random() * 160, w = 2 + random() * 8;
    wrap(() => { const gr = g.createLinearGradient(0, y, 0, y + len); gr.addColorStop(0, random() < 0.7 ? `rgba(120,66,34,${0.2 + random() * 0.25})` : 'rgba(25,24,22,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, w, len); });
  }
  for (let n = 0; n < 24; n++) { const x = random() * W, y = 40 + random() * 600; wrap(() => { g.fillStyle = 'rgba(12,14,16,0.85)'; g.fillRect(x, y, 22, 8); }); } // scuppers
  // Waterline: stained band, dark boot-topping, ragged top edge, then green growth.
  const wl = H - 2.4 * py, band = g.createLinearGradient(0, wl, 0, H);
  band.addColorStop(0, 'rgba(70,60,48,0)'); band.addColorStop(0.45, 'rgba(62,48,38,0.55)'); band.addColorStop(0.7, 'rgba(48,30,26,0.9)'); band.addColorStop(1, 'rgba(24,42,36,0.95)');
  g.fillStyle = band; g.fillRect(0, wl, W, H - wl);
  for (let x = 0; x < W; x += 4) { const h = 20 + random() * 110; g.fillStyle = `rgba(52,44,34,${0.25 + random() * 0.35})`; g.fillRect(x, H - 0.9 * py - h * 0.5, 4, h); }
  grain(g, W, H, 12, random);
  const t = toTexture(cv, true);
  t.repeat.set(1 / HULL_TILE.along, 1 / HULL_TILE.down);
  t.offset.y = -1 / HULL_TILE.down; // the side faces count v as 1 minus the depth
  return t;
}

// The underside of the flight deck: dark, with cross girders every 2.5 m and long beams, rust and grime. 10 m a tile.
export function undersideTexture() {
  const S = 512, random = rng(91), cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  g.fillStyle = '#35393d'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 4; i++) {
    const x = i * 128; g.fillStyle = '#23272a'; g.fillRect(x, 0, 22, S); g.fillStyle = 'rgba(190,195,195,0.2)'; g.fillRect(x + 22, 0, 2, S); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - 6, 0, 6, S);
  }
  for (const y of [0, 256]) { g.fillStyle = '#2a2e31'; g.fillRect(0, y, S, 18); g.fillStyle = 'rgba(190,195,195,0.15)'; g.fillRect(0, y + 18, S, 2); }
  for (let n = 0; n < 90; n++) { const x = random() * S, y = random() * S; const gr = g.createLinearGradient(0, y, 0, y + 90); gr.addColorStop(0, 'rgba(110,62,32,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, 3 + random() * 5, 90); }
  grain(g, S, S, 12, random);
  const t = toTexture(cv, true);
  t.repeat.set(30, 7.6);
  return t;
}

// Safety net along the deck edge: a small square mesh, see-through between the cords.
export function netTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  g.strokeStyle = '#2c3034'; g.lineWidth = 5;
  g.beginPath(); for (let i = 0; i <= 64; i += 32) { g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); } g.stroke();
  const t = toTexture(cv, true);
  return t;
}
