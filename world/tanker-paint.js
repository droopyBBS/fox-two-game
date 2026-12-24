// The tanker's paint, drawn by code into one picture: panel lines, rivets, doors, windows, the
// markings on the fuselage, and the belly's lining-up stripe.
import * as THREE from 'three';
import { TANKER_MODEL as M } from '../config/tanker-model.js';
import { ATLAS, REGION } from './tanker-geo.js';
import { paintSurfaces, star } from './tanker-paint-wings.js';

const NOSE = M.fuselage[0][0], TAIL = M.fuselage[M.fuselage.length - 1][0];
const [, , WIDE, TALL] = REGION.body;
const X = (z) => ((z - NOSE) / (TAIL - NOSE)) * WIDE;
const Y = (v) => v * TALL;            // v: 0 top, 0.25 left side, 0.5 belly, 0.75 right side
const PX = WIDE / (TAIL - NOSE);      // pixels per metre along
const PY = TALL / 17.5;               // and about, round the middle

// A seeded random, so the paint is the same every time.
function dice(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

function body(g) {
  const random = dice(7);
  g.fillStyle = M.paint.body;
  g.fillRect(0, 0, WIDE, TALL);
  g.fillStyle = M.paint.belly;
  g.fillRect(0, Y(0.36), WIDE, Y(0.28));
  // Slightly different skin panels and grime.
  for (let k = 0; k < 420; k++) {
    g.fillStyle = random() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(20,25,30,0.045)';
    g.fillRect(random() * WIDE, random() * TALL, 20 + random() * 80, 10 + random() * 40);
  }
  for (let k = 0; k < 90; k++) { // streaks running aft under the belly
    g.fillStyle = 'rgba(35,30,25,0.07)';
    g.fillRect(X(-22 + random() * 20), Y(0.4 + random() * 0.2), 20 + random() * 140, 1 + random() * 2);
  }
  // Frames round the body and lap joints along it, with rivet rows beside them.
  const line = (x1, y1, x2, y2, dark = 0.3, width = 1.4) => {
    g.strokeStyle = `rgba(25,30,36,${dark})`; g.lineWidth = width;
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  };
  for (let z = -30; z < 8; z += 1.55) {
    line(X(z), 0, X(z), TALL, 0.24);
    for (let y = 4; y < TALL; y += 9) { g.fillStyle = 'rgba(30,35,40,0.28)'; g.fillRect(X(z) + 4, y, 1.6, 1.6); }
  }
  for (const v of [0.07, 0.16, 0.3, 0.39, 0.455, 0.545, 0.61, 0.7, 0.84, 0.93]) {
    line(X(-31), Y(v), X(8), Y(v), 0.3);
    for (let x = X(-31); x < X(8); x += 9) { g.fillStyle = 'rgba(30,35,40,0.25)'; g.fillRect(x, Y(v) + 3.5, 1.6, 1.6); }
  }
  // Hatches and access panels, mostly under the belly.
  const hatch = (z, v, long, round, dark = 0.55) => {
    g.strokeStyle = `rgba(22,26,32,${dark})`; g.lineWidth = 2;
    g.beginPath(); g.roundRect(X(z), Y(v) - (round * PY) / 2, long * PX, round * PY, 5); g.stroke();
    g.fillStyle = 'rgba(30,35,40,0.5)';
    for (const [dx, dy] of [[4, 4], [long * PX - 6, 4], [4, round * PY - 6], [long * PX - 6, round * PY - 6]]) g.fillRect(X(z) + dx, Y(v) - (round * PY) / 2 + dy, 2.5, 2.5);
  };
  for (let k = 0; k < 46; k++) hatch(-28 + random() * 27, 0.38 + random() * 0.24, 0.25 + random() * 0.7, 0.2 + random() * 0.55, 0.4);
  hatch(-30.2, 0.482, 2.4, 0.42); hatch(-30.2, 0.518, 2.4, 0.42);       // nose wheel doors
  for (const v of [0.455, 0.545]) hatch(-17.4, v, 4.6, 1.25, 0.65);     // main wheel doors
  hatch(-26.3, 0.33, 2.9, 2.2, 0.45);                                   // the big cargo door, left side
  hatch(-27.6, 0.3, 0.9, 1.7);                                          // crew door, low left
  for (const v of [0.24, 0.76]) hatch(-14.2, v, 0.55, 1.1, 0.7);        // over-wing exits
  // The stripe down the belly the receiver lines up on, with tick marks.
  g.fillStyle = '#1c1e20';
  g.fillRect(X(-29.5), Y(0.5) - 9, X(-4.6) - X(-29.5), 18);
  g.fillStyle = '#d9b53a';
  g.fillRect(X(-29.5), Y(0.5) - 5, X(-4.6) - X(-29.5), 10);
  for (let z = -21; z < -5; z += 2.2) { g.fillStyle = '#d9b53a'; g.fillRect(X(z), Y(0.5) - 26, 6, 52); }
  // Black radome, flight deck windows and the few cabin windows.
  g.fillStyle = '#17181a';
  g.fillRect(0, 0, X(-31.45), TALL);
  g.fillStyle = '#101820';
  for (const side of [1, -1]) {
    for (const [z, v, long, deep] of [[-30.55, 0.02, 0.62, 0.052], [-30.2, 0.082, 0.66, 0.052], [-29.75, 0.142, 0.7, 0.05], [-29.3, 0.05, 0.5, 0.032]]) {
      const at = side > 0 ? v : 1 - v - deep;
      g.beginPath(); g.roundRect(X(z), Y(at), long * PX, Y(deep), 7); g.fill();
    }
  }
  for (const v of [0.215, 0.785]) for (const z of [-24.5, -19.5, -9.5, -7]) { g.beginPath(); g.ellipse(X(z), Y(v), 7, 9, 0, 0, 7); g.fill(); }
  // The two round ports low on each side behind the wing, ringed in brass.
  for (const v of [0.335, 0.665]) for (const z of [-8.4, -7.75]) {
    g.fillStyle = '#b49a62'; g.beginPath(); g.ellipse(X(z), Y(v), 13, 15, 0, 0, 7); g.fill();
    g.fillStyle = '#15161a'; g.beginPath(); g.ellipse(X(z), Y(v), 8, 10, 0, 0, 7); g.fill();
  }
  // Words and stars, turned on the right side so they read from there.
  for (const side of ['left', 'right']) {
    const mark = (z, v, draw) => {
      g.save();
      g.translate(X(z), Y(side === 'left' ? v : 1 - v));
      if (side === 'right') g.rotate(Math.PI);
      g.scale(1, PY / PX); // square on the skin
      draw();
      g.restore();
    };
    g.fillStyle = '#14161a';
    mark(-24.6, 0.262, () => { g.font = `bold ${0.78 * PX}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('U.S. AIR FORCE', 0, 0); });
    mark(-4.6, 0.27, () => star(g, 0.8 * PX, '#2a2e34'));
  }
  // Ground-crew stencils.
  g.fillStyle = 'rgba(20,22,26,0.7)';
  g.font = '11px Arial';
  for (let k = 0; k < 26; k++) g.fillText(['NO STEP', 'FUEL VENT', 'DANGER', 'GROUND HERE', 'ACCESS'][k % 5], X(-27 + random() * 26), Y(0.4 + random() * 0.2));
}

export function paintTanker() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = ATLAS;
  const g = canvas.getContext('2d');
  g.fillStyle = M.paint.body;
  g.fillRect(0, 0, ATLAS, ATLAS);
  body(g);
  paintSurfaces(g);
  g.fillStyle = '#ffffff';
  g.fillRect(...REGION.white);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
