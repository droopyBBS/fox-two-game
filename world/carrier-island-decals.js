// One picture with every small fitted thing on the island: doors, hatches, vents, ladders, railings,
// mast lattice, radar faces, signs, the hull number, and soft soot and rust runs. 160 pixels to the metre
// unless noted. Cells are [x, y, width, height] in pixels; empty space is see-through.
import { toTexture, rng } from './carrier-island-textures.js';

export const ATLAS = { w: 2048, h: 1024 };
export const CELLS = {
  door: [0, 0, 128, 256], door2: [128, 0, 128, 256], hatch: [256, 0, 192, 192], vent: [448, 0, 256, 160],
  fan: [704, 0, 160, 160], stripe: [864, 0, 256, 48], ladder: [1120, 0, 96, 384], rail: [1216, 0, 400, 176],
  lattice: [1616, 0, 128, 512], array: [0, 512, 480, 480], bedspring: [480, 512, 448, 224],
  sign: [928, 512, 320, 128], number: [928, 640, 512, 256], cables: [928, 896, 512, 96],
  soot: [1440, 512, 256, 256], drip: [1696, 512, 128, 256], lamp: [1824, 512, 64, 64], grating: [1248, 512, 160, 128],
};

export function decalTexture() {
  const random = rng(53);
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS.w; canvas.height = ATLAS.h;
  const g = canvas.getContext('2d');
  const cell = (name, fn) => { const [x, y, w, h] = CELLS[name]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(w, h); g.restore(); };
  const fill = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const dirt = (w, h, n, a = 0.18) => { for (let i = 0; i < n; i++) fill(`rgba(60,40,24,${random() * a})`, random() * w, random() * h * 0.5, 1 + random() * 3, 8 + random() * h * 0.5); };
  const line = (c, lw, x0, y0, x1, y1) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };

  // Watertight doors: heavy frame, raised panel, dogs down both sides, a hand wheel, hinges.
  for (const [name, paint, label] of [['door', '#79838a', '#b0302a'], ['door2', '#6e7a82', '#d2ae2c']]) cell(name, (w, h) => {
    fill('#3d4448', 0, 0, w, h); fill('#59626a', 5, 5, w - 10, h - 5);
    fill(paint, 10, 10, w - 20, h - 10); fill('rgba(255,255,255,0.12)', 10, 10, w - 20, 4); fill('rgba(0,0,0,0.25)', 10, h - 4, w - 20, 4);
    for (const y of [30, 90, 150, 210]) for (const x of [18, w - 18]) { dot(x, y, 6, '#2c3236'); dot(x - 1, y - 1, 3.5, '#8a9298'); }
    for (const y of [24, h - 40]) fill('#2a2f33', 0, y, 8, 22);
    dot(w / 2, 110, 22, '#2d3337'); dot(w / 2, 110, 17, '#80888d'); line('#2d3337', 4, w / 2 - 17, 110, w / 2 + 17, 110); line('#2d3337', 4, w / 2, 93, w / 2, 127);
    fill(label, w / 2 - 20, 40, 40, 14); fill('rgba(255,255,255,0.8)', w / 2 - 18, 43, 36, 3);
    fill('rgba(30,32,34,0.45)', 12, h - 40, w - 24, 30); // scuffed kick plate
    for (let i = 0; i < 22; i++) fill(`rgba(190,190,180,${0.2 + random() * 0.3})`, 12 + random() * (w - 30), h - 42 + random() * 30, 2 + random() * 5, 1 + random() * 2);
    fill('rgba(0,0,0,0.6)', 0, 0, w, 7); fill('rgba(0,0,0,0.5)', 0, 0, 7, h); fill('rgba(255,255,255,0.18)', w - 4, 0, 4, h);
    dirt(w, h, 14, 0.3);
  });
  // A square access hatch with eight clamps and a stencilled label.
  cell('hatch', (w, h) => {
    fill('#394045', 0, 0, w, h); fill('#6c767d', 8, 8, w - 16, h - 16); fill('rgba(255,255,255,0.1)', 8, 8, w - 16, 3);
    for (let i = 0; i < 4; i++) { const p = 24 + i * (w - 48) / 3; for (const q of [[p, 16], [p, h - 16]]) dot(q[0], q[1], 5, '#262b2e'); }
    for (let i = 1; i < 3; i++) { const p = 24 + i * (h - 48) / 3; dot(16, p, 5, '#262b2e'); dot(w - 16, p, 5, '#262b2e'); }
    fill('#262b2e', w / 2 - 22, h / 2 - 5, 44, 10); fill('#9aa2a6', w / 2 - 20, h / 2 - 4, 40, 3);
    fill('rgba(228,226,215,0.7)', 40, 36, w - 80, 14); fill('rgba(0,0,0,0.6)', 0, 0, w, 7); fill('rgba(0,0,0,0.5)', 0, 0, 7, h); dirt(w, h, 10);
  });
  // Louvre vent: frame, slats each throwing a shadow on the next, dark behind.
  cell('vent', (w, h) => {
    fill('#394045', 0, 0, w, h); fill('#0f1315', 8, 8, w - 16, h - 16);
    for (let y = 12; y < h - 14; y += 12) { fill('#68727a', 8, y, w - 16, 7); fill('rgba(255,255,255,0.25)', 8, y, w - 16, 1.5); fill('rgba(0,0,0,0.5)', 8, y + 7, w - 16, 3); }
    fill('rgba(110,64,34,0.35)', 8, h - 18, w - 16, 10); dirt(w, h, 12, 0.35);
  });
  cell('fan', (w, h) => {
    dot(w / 2, h / 2, 78, '#394045'); dot(w / 2, h / 2, 70, '#0f1315');
    for (const r of [64, 48, 32, 18]) { g.strokeStyle = '#6a747b'; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, h / 2, r, 0, 7); g.stroke(); }
    for (let a = 0; a < 8; a++) line('#6a747b', 3, w / 2, h / 2, w / 2 + Math.cos(a * 0.785) * 70, h / 2 + Math.sin(a * 0.785) * 70);
  });
  cell('stripe', (w, h) => {
    fill('#d1ac2a', 0, 0, w, h);
    g.fillStyle = '#16181a';
    for (let x = -h; x < w; x += 40) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 20, h); g.lineTo(x + 20 + h, 0); g.lineTo(x + h, 0); g.fill(); }
    for (let i = 0; i < 90; i++) fill(`rgba(120,118,108,${0.2 + random() * 0.4})`, random() * w, random() * h, 1 + random() * 4, 1 + random() * 3);
  });
  // Vertical ladder with a safety cage seen from the front: rails, rungs, hoops.
  cell('ladder', (w, h) => {
    for (const x of [18, w - 24]) { fill('#33393d', x, 0, 6, h); fill('rgba(255,255,255,0.25)', x, 0, 2, h); }
    for (let y = 8; y < h; y += 24) { fill('#2b3033', 18, y, w - 36, 5); fill('rgba(255,255,255,0.3)', 18, y, w - 36, 1.5); }
    for (let y = 40; y < h; y += 96) { fill('#464d52', 6, y, w - 12, 4); }
    fill('#464d52', 3, 0, 4, h); fill('#464d52', w - 7, 0, 4, h); fill('#464d52', w / 2 - 2, 0, 4, h);
  });
  // Safety railing: posts, top bar, middle bar, toe board; two bays wide so the tile is not obvious.
  cell('rail', (w, h) => {
    const bars = (x0, x1) => { fill('#2d3337', x0, 12, x1 - x0, 7); fill('#2d3337', x0, 76, x1 - x0, 5); fill('#2d3337', x0, 128, x1 - x0, 4); fill('#4a5156', x0, h - 22, x1 - x0, 20); fill('rgba(255,255,255,0.3)', x0, 12, x1 - x0, 2); };
    bars(0, w);
    for (const x of [4, w / 2, w - 6]) { fill('#2d3337', x - 4, 12, 8, h - 12); fill('rgba(255,255,255,0.3)', x - 4, 12, 2, h - 12); }
    for (let i = 0; i < 20; i++) fill(`rgba(110,64,34,${0.3 + random() * 0.3})`, random() * w, 16 + random() * 150, 2, 3 + random() * 6);
  });
  // Lattice mast section: two legs and crossing diagonals.
  cell('lattice', (w, h) => {
    for (const x of [4, w - 12]) { fill('#33393d', x, 0, 8, h); fill('rgba(255,255,255,0.22)', x, 0, 2, h); }
    for (let y = 0; y < h; y += 128) {
      fill('#3a4146', 4, y, w - 8, 5);
      line('#363d41', 4, 8, y, w - 8, y + 128); line('#363d41', 4, w - 8, y, 8, y + 128);
    }
    for (let i = 0; i < 24; i++) fill(`rgba(110,64,34,${0.3 + random() * 0.3})`, random() * w, random() * h, 3, 4 + random() * 10);
  });
  // Flat radar array: a grid of little elements in a thick frame, with a maker plate.
  cell('array', (w, h) => {
    fill('#59626a', 0, 0, w, h); fill('#343b40', 14, 14, w - 28, h - 28);
    for (let x = 22; x < w - 30; x += 18) for (let y = 22; y < h - 30; y += 18) { fill('#4b545a', x, y, 14, 14); fill('rgba(255,255,255,0.12)', x, y, 14, 2); }
    fill('rgba(228,226,215,0.8)', 200, h - 12, 80, 8); dirt(w, h, 30);
  });
  // Rotating search radar "bedspring": a lattice of ribs and wires, see-through between.
  cell('bedspring', (w, h) => {
    for (let x = 6; x < w; x += 28) fill('#3a4146', x, 4, 4, h - 8);
    for (let y = 6; y < h; y += 9) fill('rgba(70,78,84,0.9)', 4, y, w - 8, 2);
    fill('#59626a', 0, 0, w, 8); fill('#59626a', 0, h - 8, w, 8); fill('#59626a', 0, 0, 8, h); fill('#59626a', w - 8, 0, 8, h);
    line('#59626a', 5, 0, 0, w, h); line('#59626a', 5, w, 0, 0, h);
  });
  // A hazard sign: bold stencil on pale paint with a red band.
  cell('sign', (w, h) => {
    fill('#cfcfc4', 0, 0, w, h); fill('#a8322a', 0, 0, w, 36); fill('#1a1c1e', 4, 40, w - 8, h - 44);
    g.textAlign = 'center'; g.fillStyle = '#e8e6da'; g.font = 'bold 30px Arial, sans-serif'; g.fillText('DANGER', w / 2, 28);
    g.fillStyle = '#d8b833'; g.font = 'bold 26px Arial, sans-serif'; g.fillText('STAY CLEAR', w / 2, 80); g.fillText('OF EXHAUST', w / 2, 112);
    for (let i = 0; i < 40; i++) fill(`rgba(150,150,140,${0.3 + random() * 0.3})`, random() * w, random() * h, 1 + random() * 3, 1 + random() * 3);
  });
  // The hull number, big and white, chipped and streaked.
  cell('number', (w, h) => {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 250px Arial, Helvetica, sans-serif';
    g.fillStyle = '#e4e6e0'; g.fillText('78', w / 2, h / 2 + 12);
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${0.4 + random() * 0.6})`; g.fillRect(random() * w, random() * h, 1 + random() * 5, 1 + random() * 4); }
    for (let i = 0; i < 40; i++) { const gr = g.createLinearGradient(0, 0, 0, 60); gr.addColorStop(0, 'rgba(0,0,0,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.save(); g.translate(random() * w, 40 + random() * 150); g.fillRect(0, 0, 2 + random() * 4, 60); g.restore(); }
    g.globalCompositeOperation = 'source-over';
  });
  // Cable run: a bundle of cables with ties.
  cell('cables', (w, h) => {
    for (let y = 8; y < h - 8; y += 9) fill(['#1c1f21', '#2b3033', '#3a2f28'][(y / 9 | 0) % 3], 0, y, w, 8);
    for (let x = 20; x < w; x += 70) fill('#8a9296', x, 4, 6, h - 8);
    fill('rgba(255,255,255,0.15)', 0, 6, w, 2);
  });
  cell('grating', (w, h) => { for (let x = 0; x < w; x += 10) fill('#2b3033', x, 0, 3, h); for (let y = 0; y < h; y += 20) fill('#2b3033', 0, y, w, 3); });
  cell('lamp', (w, h) => { dot(w / 2, h / 2, 26, '#2c3236'); dot(w / 2, h / 2, 19, '#d9dccf'); dot(w / 2 - 6, h / 2 - 6, 6, '#ffffff'); });
  // Soft things: soot from the stack (dark at the top, streaking down) and rust drips under fittings.
  cell('soot', (w, h) => {
    for (let x = 0; x < w; x += 3) { const len = h * (0.35 + random() * 0.65), gr = g.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, `rgba(8,8,8,${0.5 + random() * 0.3})`); gr.addColorStop(1, 'rgba(8,8,8,0)'); g.fillStyle = gr; g.fillRect(x, 0, 3.2, len); }
  });
  cell('drip', (w, h) => {
    for (let n = 0; n < 9; n++) { const x = 8 + random() * (w - 16), len = h * (0.4 + random() * 0.6), gr = g.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, `rgba(105,58,30,${0.4 + random() * 0.3})`); gr.addColorStop(1, 'rgba(105,58,30,0)'); g.fillStyle = gr; g.fillRect(x, 0, 3 + random() * 8, len); }
  });
  return toTexture(canvas, false);
}
