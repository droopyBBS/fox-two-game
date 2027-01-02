// The paint on the AIM-9X, AIM-120C and AGM-88C: one picture per missile, drawn by code, wrapped round the
// body (missile-us.js). It holds the colours, warning bands, section joints, screws, access panels
// and stencilled lettering, plus a strip underneath for the fins and small parts.
// Distances are in metres back from the nose tip. Matched to photos of the real missiles.
import * as THREE from 'three';

export const SKIN = { width: 2048, height: 512, body: 384 }; // the body wraps the top `body` rows
// Where each small part takes its colour from: [x, y, width, height] in the picture.
export const PATCH = { front: [0, 392, 256, 112], tail: [272, 392, 256, 112] };
export const SWATCH = { paint: 560, steel: 624, nozzle: 688, soot: 752, dark: 816 }; // x of each 48 px square at y 424

const LOOK = {
  harm: {
    paint: '#d6d5cc', front: '#cbcbc3', tail: '#c6c7bf', seed: 88,
    sections: [[0, 0.205, '#e4e2d8'], [2.105, 4.17, '#d0cfc6']],
    bands: [[0.765, 0.82, '#d8ae25'], [2.105, 2.14, '#7d4f2a'], [3.64, 3.655, '#a5281f']], // explosive, motor, tail
    joints: [0.205, 0.70, 1.285, 1.82, 1.865, 2.10, 2.22, 2.42, 3.02, 3.16, 3.70],
    panels: [[1.52, 0.11, 0.06], [3.30, 0.14, 0.05]],
    stencils: [
      [0.40, 0.012, ['NO HOLD']],
      [0.87, 0.021, ['AGM-88C  HARM', 'GUIDED MISSILE, AIR']],
      [1.36, 0.012, ['WARHEAD SECTION', 'WDU-37/B', 'SER NO 04417']],
      [1.90, 0.011, ['NO HOLD']],
      [2.55, 0.018, ['ROCKET MOTOR', 'SR113-TC-1', 'LOT ATK08C002']],
      [3.76, 0.024, ['HM04417']],
    ],
  },
  aim9: {
    paint: '#d3d5d2', front: '#6b6c69', tail: '#a19e95',
    // [from, to, colour] sections along the body
    sections: [[0, 0.055, '#2a2430'], [0.055, 0.34, '#85827a'], [0.34, 0.40, '#b9bbb8'], [0.78, 0.98, '#a7a9a4'], [2.9, 3.0, '#8d8f8e']],
    bands: [[0.70, 0.74, '#d8ae25'], [1.31, 1.35, '#8a5a2c'], [0.98, 0.995, '#b39a55']],
    joints: [0.055, 0.09, 0.30, 0.345, 0.40, 0.78, 0.98, 2.62, 2.90],
    panels: [[0.63, 0.05, 0.05],[1.55, 0.07, 0.035], [2.48, 0.09, 0.04]], // [from, long, wide]
    stencils: [ // [from, size, text lines]
      [0.415, 0.011, ['AIM-9X', 'GUIDANCE CONTROL SECTION', 'PART NO 3263000-10', 'SER NO 05183']],
      [1.08, 0.017, ['AIM-9X  SIDEWINDER']],
      [1.95, 0.012, ['PROPULSION SECTION MK139', 'ROCKET MOTOR MK36 MOD 11', 'LOT RAY05J001-014', 'MFD 06/21']],
      [2.52, 0.012, ['NO LIFT']],
    ],
  },
  aim120: {
    paint: '#b9bec0', front: '#aeb3b6', tail: '#a7acaf',
    sections: [[0, 0.52, '#e3e2da'], [0.52, 1.05, '#b3b8bb'], [1.36, 2.02, '#bfc2c1'], [3.56, 3.66, '#878b8d']],
    bands: [[1.43, 1.475, '#d8ae25'], [2.27, 2.31, '#8a5a2c'], [3.08, 3.12, '#8a5a2c']],
    joints: [0.52, 1.05, 1.36, 2.02, 3.30, 3.56],
    panels: [[0.95, 0.07, 0.05], [1.80, 0.11, 0.05], [2.90, 0.08, 0.04]],
    stencils: [
      [0.545, 0.014, ['NO LIFT']],
      [0.66, 0.021, ['82577-3819650-103']],
      [1.11, 0.012, ['NO LIFT', 'SER 021456']],
      [1.53, 0.012, ['WARHEAD SECTION', 'WDU-41/B']],
      [2.52, 0.019, ['AIM-120C', 'GUIDED MISSILE, AIR', 'PROPULSION SECTION']],
      [3.33, 0.011, ['KEEP CLEAR', 'CONTROL SURFACES']],
    ],
  },
};

// The same speckles every time.
function random(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

export function paintSkin(kind, length, radius) {
  const look = LOOK[kind], rand = random(look.seed ?? (kind === 'aim9' ? 91 : 120));
  const canvas = document.createElement('canvas');
  canvas.width = SKIN.width; canvas.height = SKIN.height;
  const g = canvas.getContext('2d');
  const along = SKIN.width / length, round = SKIN.body / (2 * Math.PI * radius); // pixels per metre
  const x = (m) => m * along;
  const box = (x0, y0, w, h, colour) => { g.fillStyle = colour; g.fillRect(x0, y0, w, h); };
  const screw = (sx, sy) => {
    g.fillStyle = 'rgba(40,42,44,0.75)';
    g.beginPath(); g.ellipse(sx, sy, 0.0042 * along, 0.0042 * round, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(235,238,240,0.55)';
    g.fillRect(sx - 1, sy - 2, 2, 1);
  };

  box(0, 0, SKIN.width, SKIN.height, look.paint);
  for (const [a, b, colour] of look.sections) box(x(a), 0, x(b - a), SKIN.body, colour);
  // Wear: faint blotches and speckles, a little more grime on some than others.
  for (let k = 0; k < 2600; k++) {
    const big = k < 90;
    g.fillStyle = rand() < 0.62 ? `rgba(60,55,45,${big ? 0.035 : 0.09})` : `rgba(255,255,255,${big ? 0.05 : 0.1})`;
    g.beginPath();
    g.ellipse(rand() * SKIN.width, rand() * SKIN.body, big ? 10 + rand() * 45 : 1 + rand() * 2, big ? 6 + rand() * 20 : 1, 0, 0, Math.PI * 2);
    g.fill();
  }
  for (const [a, b, colour] of look.bands) box(x(a), 0, Math.max(3, x(b - a)), SKIN.body, colour);
  // Section joints: a dark gap with a light lip, and a ring of screws beside it.
  look.joints.forEach((j, n) => {
    box(x(j) - 1.5, 0, 3, SKIN.body, 'rgba(35,38,40,0.7)');
    box(x(j) + 1.5, 0, 1.5, SKIN.body, 'rgba(255,255,255,0.35)');
    for (let k = 0; k < 10; k++) screw(x(j) + (n % 2 ? -0.014 : 0.014) * along, ((k + 0.3) / 10) * SKIN.body);
  });
  // Access panels on the four quarters.
  for (const [from, long, wide] of look.panels) {
    for (const at of [0.18, 0.69]) {
      const y = at * SKIN.body, w = x(long), h = wide * round;
      g.strokeStyle = 'rgba(45,48,50,0.6)'; g.lineWidth = 1.5;
      g.strokeRect(x(from), y - h / 2, w, h);
      for (const sx of [x(from) + 7, x(from) + w - 7]) for (const sy of [y - h / 2 + 7, y + h / 2 - 7]) screw(sx, sy);
    }
  }
  // Lettering on both sides. Round the body: quarter is the right side, three quarters the left.
  for (const [from, size, lines] of look.stencils) {
    for (const right of [true, false]) {
      g.save();
      g.font = 'bold 40px "Arial Narrow", Arial, sans-serif';
      g.textBaseline = 'middle';
      const wide = Math.max(...lines.map((t) => g.measureText(t).width)) * (size / 30);
      // On the right side the nose is to the reader's right, so the picture holds it upside down.
      g.translate(x(right ? from + wide : from), (right ? 0.25 : 0.75) * SKIN.body);
      if (right) g.rotate(Math.PI);
      g.scale((size / 30) * along, (size / 30) * round);
      g.fillStyle = '#26282a';
      lines.forEach((t, k) => g.fillText(t, 0, (k - (lines.length - 1) / 2) * 38));
      g.restore();
    }
  }

  // The fins: paint, a bare leading edge, a hinge line and root screws. Left is forward, bottom the root.
  for (const [name, [px, py, w, h]] of Object.entries(PATCH)) {
    box(px - 8, py - 8, w + 16, h + 16, look[name]);
    for (let k = 0; k < 120; k++) box(px + rand() * w, py + rand() * h, 1 + rand() * 6, 1, 'rgba(50,48,42,0.14)');
    g.strokeStyle = 'rgba(40,42,44,0.5)'; g.lineWidth = 2;
    g.strokeRect(px + w * 0.06, py + h * 0.06, w * 0.88, h * 0.86);
    for (let k = 0; k < 5; k++) box(px + w * (0.12 + k * 0.17), py + h - 14, 4, 5, 'rgba(40,42,44,0.8)');
  }
  const swatches = { paint: look.paint, steel: '#8e9497', nozzle: '#3b3734', soot: '#171311', dark: '#55595c' };
  for (const [name, sx] of Object.entries(SWATCH)) box(sx - 8, 416, 64, 64, swatches[name]);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
