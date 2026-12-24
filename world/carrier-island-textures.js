// Painted pictures for the carrier island: the plating (tiles over every wall) and the window strip.
// Everything is drawn with a seeded random, so every run looks the same. Wall pictures wrap round their
// edges so the tiles join without a visible seam.
import * as THREE from 'three';

export const WALL_TILE = 6;    // metres of wall in one wall picture (4 panels across, 3 down)
export const GLASS_W = 12;     // metres of window strip in the glass picture (8 panes)
export const GLASS_H = 1.5;    // metres tall

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function toTexture(canvas, repeat) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Fine grain over a finished picture: brightness noise, a little of it coloured.
export function grain(g, w, h, amount, random) {
  const img = g.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (random() - 0.5) * amount;
    d[i] += n; d[i + 1] += n * 0.95; d[i + 2] += n * 0.9;
  }
  g.putImageData(img, 0, 0);
}

export function wallTexture() {
  const S = 1024, PPM = S / WALL_TILE, random = rng(11);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = S;
  const g = canvas.getContext('2d');
  // Draw a thing at its place and at the wrapped places, so tile edges join.
  const wrap = (fn) => { for (const dx of [0, -S]) for (const dy of [0, -S]) { g.save(); g.translate(dx, dy); fn(); g.restore(); } };
  g.fillStyle = '#868f96';
  g.fillRect(0, 0, S, S);
  const cols = 4, rows = 3, pw = S / cols, ph = S / rows;
  // Each panel a slightly different shade, and a little darker towards its bottom edge (run-off).
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const lift = random() - 0.5;
    g.fillStyle = lift > 0 ? `rgba(255,255,250,${lift * 0.2})` : `rgba(20,25,30,${-lift * 0.24})`;
    g.fillRect(i * pw, j * ph, pw, ph);
    const fade = g.createLinearGradient(0, j * ph, 0, (j + 1) * ph);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(1, 'rgba(25,22,18,0.10)');
    g.fillStyle = fade;
    g.fillRect(i * pw, j * ph, pw, ph);
    // Faint stiffener ribs behind the plate, every half metre.
    for (let x = i * pw + PPM * 0.5; x < (i + 1) * pw - 8; x += PPM * 0.5) {
      g.fillStyle = 'rgba(0,0,0,0.045)'; g.fillRect(x, j * ph + 10, 3, ph - 20);
      g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x + 3, j * ph + 10, 2, ph - 20);
    }
  }
  // Big soft patches of faded and darker paint.
  for (let n = 0; n < 46; n++) {
    const x = random() * S, y = random() * S, r = 40 + random() * 140, dark = random() < 0.55;
    wrap(() => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, dark ? 'rgba(30,30,28,0.09)' : 'rgba(235,235,225,0.08)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    });
  }
  // Touch-up paint: patches a little newer or older than their panel, with hard edges.
  for (let n = 0; n < 26; n++) {
    const x = random() * S, y = random() * S, w = 40 + random() * 160, h = 50 + random() * 200, lift = random() - 0.5;
    wrap(() => { g.fillStyle = lift > 0 ? `rgba(215,222,225,${lift * 0.16})` : `rgba(30,34,38,${-lift * 0.2})`; g.fillRect(x, y, w, h); });
  }
  // Seams: a dark groove, a light lip beside it, and a bead of weld spatter.
  const seam = (x, y, w, h, vertical) => wrap(() => {
    g.fillStyle = 'rgba(28,32,36,0.62)'; g.fillRect(x - 1.5, y - 1.5, vertical ? 3 : w, vertical ? h : 3);
    g.fillStyle = 'rgba(235,238,235,0.22)'; g.fillRect(vertical ? x + 1.5 : x, vertical ? y : y + 1.5, vertical ? 1.5 : w, vertical ? h : 1.5);
  });
  for (let i = 0; i < cols; i++) seam(i * pw, 0, 0, S, true);
  for (let j = 0; j < rows; j++) seam(0, j * ph, S, 0, false);
  for (let n = 0; n < 2200; n++) {
    const onV = random() < 0.5, t = random() * S, o = (random() - 0.5) * 7;
    const x = onV ? Math.floor(random() * cols) * pw + o : t, y = onV ? t : Math.floor(random() * rows) * ph + o;
    wrap(() => { g.fillStyle = random() < 0.5 ? 'rgba(30,30,28,0.35)' : 'rgba(215,215,205,0.25)'; g.fillRect(x, y, 1.6, 1.6); });
  }
  // Bolt heads in a row just inside the edge of each panel.
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x0 = i * pw + 13, y0 = j * ph + 13, x1 = (i + 1) * pw - 13, y1 = (j + 1) * ph - 13;
    const bolt = (x, y) => wrap(() => {
      g.fillStyle = 'rgba(20,22,24,0.45)'; g.fillRect(x - 1.5, y - 0.5, 4, 3.5);
      g.fillStyle = 'rgba(235,235,230,0.5)'; g.fillRect(x - 1.5, y - 1.5, 3, 2.5);
    });
    for (let x = x0; x <= x1; x += 21.3) { bolt(x, y0); bolt(x, y1); }
    for (let y = y0 + 21; y < y1; y += 21.3) { bolt(x0, y); bolt(x1, y); }
  }
  // Rust and grime running down from seams and bolts.
  for (let n = 0; n < 110; n++) {
    const x = random() * S, y = (Math.floor(random() * rows) + random() * 0.04) * ph, len = 50 + random() * 230, w = 2 + random() * 8;
    const rust = random() < 0.6;
    wrap(() => {
      const gr = g.createLinearGradient(0, y, 0, y + len);
      gr.addColorStop(0, rust ? `rgba(118,66,34,${0.18 + random() * 0.2})` : 'rgba(34,32,28,0.2)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x, y, w, len);
    });
  }
  // Chipped paint: little rusty bare spots with a lighter edge, mostly near seams.
  for (let n = 0; n < 260; n++) {
    const nearSeam = random() < 0.7;
    const x = nearSeam ? Math.floor(random() * cols) * pw + (random() - 0.5) * 30 : random() * S;
    const y = random() * S, r = 1 + random() * 3.5;
    wrap(() => {
      g.fillStyle = 'rgba(205,205,198,0.28)'; g.fillRect(x - r - 1, y - r - 1, r * 2 + 2, r * 1.4 + 2);
      g.fillStyle = random() < 0.5 ? 'rgba(88,52,30,0.7)' : 'rgba(40,42,44,0.65)'; g.fillRect(x - r, y - r, r * 2, r * 1.4);
    });
  }
  grain(g, S, S, 14, random);
  return toTexture(canvas, true);
}

// A strip of eight bridge windows, each different: bright sky glare, dark room, lit console, blinds half down,
// an open dark pane. Frames with mullions, bolts and rust.
export function glassTexture() {
  const W = 2048, H = 256, random = rng(29);
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  g.fillStyle = '#6b747b';
  g.fillRect(0, 0, W, H);
  const kinds = ['dark', 'dark', 'dark', 'lit', 'dark', 'blinds', 'dark', 'dark'];
  for (let i = 0; i < 8; i++) {
    const x = i * 256 + 16, y = 14, w = 224, h = 220, kind = kinds[i];
    const sky = g.createLinearGradient(0, y, 0, y + h);
    if (kind === 'bright') { sky.addColorStop(0, '#c4d4df'); sky.addColorStop(0.45, '#9fb3c3'); sky.addColorStop(0.7, '#5f7284'); sky.addColorStop(1, '#2a3640'); }
    else if (kind === 'open') { sky.addColorStop(0, '#0b0f12'); sky.addColorStop(1, '#050709'); }
    else if (kind === 'dark') { sky.addColorStop(0, '#46586a'); sky.addColorStop(0.5, '#1c262f'); sky.addColorStop(1, '#0b1015'); }
    else { sky.addColorStop(0, '#8498aa'); sky.addColorStop(0.45, '#4a5c6c'); sky.addColorStop(0.55, '#1f2a33'); sky.addColorStop(1, '#0d1217'); }
    g.fillStyle = sky; g.fillRect(x, y, w, h);
    if (kind !== 'open') for (let k = 0; k < 5; k++) { g.fillStyle = `rgba(8,10,12,${0.5 + random() * 0.4})`; g.fillRect(x + random() * w * 0.8, y + h * (0.62 + random() * 0.2), 30 + random() * 70, 14 + random() * 40); }
    if (kind === 'lit') { g.fillStyle = 'rgba(255,190,90,0.55)'; g.fillRect(x + 40, y + h * 0.7, 70, 10); g.fillStyle = 'rgba(120,255,160,0.5)'; g.fillRect(x + 140, y + h * 0.74, 24, 6); }
    if (kind === 'blinds') for (let yy = y; yy < y + h * 0.55; yy += 9) { g.fillStyle = 'rgba(190,190,175,0.7)'; g.fillRect(x, yy, w, 6); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, yy + 6, w, 3); }
    if (kind !== 'open' && kind !== 'dark') { g.fillStyle = 'rgba(255,255,255,0.13)'; g.beginPath(); g.moveTo(x + w * 0.1, y); g.lineTo(x + w * 0.38, y); g.lineTo(x + w * 0.1, y + h * 0.7); g.lineTo(x - 5, y + h * 0.7); g.fill(); }
    for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(40,40,36,${0.05 + random() * 0.1})`; g.fillRect(x + random() * w, y, 1 + random() * 3, h * (0.2 + random() * 0.7)); }
    g.fillStyle = 'rgba(240,242,240,0.35)'; g.fillRect(x - 16, 0, w + 32, 3);
    g.fillStyle = 'rgba(10,12,14,0.65)'; g.fillRect(x, y, w, 4); g.fillRect(x, y, 4, h); g.fillRect(x + w - 3, y, 3, h);
    g.fillStyle = 'rgba(210,212,205,0.4)'; g.fillRect(x, y + h - 3, w, 3);
    for (const [bx, by] of [[x - 8, 7], [x + w + 8, 7], [x - 8, H - 7], [x + w + 8, H - 7]]) { g.fillStyle = 'rgba(30,32,34,0.7)'; g.fillRect(bx - 2, by - 2, 5, 5); }
  }
  for (let n = 0; n < 80; n++) { g.fillStyle = `rgba(110,64,34,${0.1 + random() * 0.18})`; g.fillRect(random() * W, H - 40 * random(), 2 + random() * 4, 14 + random() * 26); }
  grain(g, W, H, 10, random);
  return toTexture(canvas, true);
}
