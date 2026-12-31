// The A-10's fixed windscreen: a flat narrow centre pane with a rounded top, two broad riveted
// strips beside it that join over its top, a curved side pane each side, the heavy leaning arch, the
// sill frames and the skirt that closes the fuselage up to them. Numbers: config/a10-canopy.js.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { A10 } from '../config/a10-model.js';
import { A10_CANOPY as C } from '../config/a10-canopy.js';
import { rod, skin, between } from './shapes.js';
import { arch, archPoint, band, rivets, lerp, shift } from './canopy-shape.js';
import { glassMesh } from './canopy-glass.js';
import { sillPoint } from './sill-line.js';

const S = C.screen;
// The plane of the centre pane, from its front to the top of the arch: s 0..1, x across.
const onSlope = (x, s) => [x, S.front.y + (S.arch.top - S.front.y) * s, S.front.z + (S.arch.apex - S.front.z) * s];
const UP = (() => { // square to that plane, away from the pilot
  const dy = S.arch.top - S.front.y, dz = S.arch.apex - S.front.z, length = Math.hypot(dy, dz);
  return [0, dz / length, -dy / length];
})();

// The centre pane's edge, front left, over the rounded top, to front right; and the strips' outer
// edge, point for point.
function outlines() {
  const { front, back, shoulder, end } = S.centre;
  const edgeX = back + S.strip;                                          // the strips' outer edge at the arch
  const a0 = Math.asin((edgeX / S.arch.half) ** (1 / 0.82));
  const corner = front + S.strip;
  const sideSteps = 6, topSteps = 12;
  const inner = [], outer = [];
  for (const s of [-1, 1]) {
    const up = Array.from({ length: sideSteps }, (_, i) => i / sideSteps);
    const side = up.map((f) => [
      onSlope(s * (front + (back - front) * f), shoulder * f),
      lerp(onSlope(s * corner, 0), archPoint(S.arch, s * a0), f),
    ]);
    if (s > 0) side.reverse();
    if (s > 0) {
      // the round top, before the right side comes down
      for (let i = 0; i <= topSteps; i++) {
        const t = -Math.PI / 2 + Math.PI * (i / topSteps);
        const round = (v) => Math.sign(v) * Math.abs(v) ** 0.6;
        inner.push(onSlope(round(Math.sin(t)) * back, shoulder + (end - shoulder) * round(Math.cos(t))));
        outer.push(archPoint(S.arch, a0 * (i / topSteps * 2 - 1)));
      }
    }
    for (const [i, o] of side) { inner.push(i); outer.push(o); }
  }
  return { inner, outer, a0, corner };
}

// A side pane: cross sections from the strip's edge out and down to the sill, ending as the arch.
function sidePane(s, a0) {
  const x0 = Math.abs(archPoint(S.arch, a0)[0]);
  const top = archPoint(S.arch, s * a0), tip = sillPoint(0, s);
  const up0 = Math.cos(a0) ** 0.82;
  return skin(Array.from({ length: 13 }, (_, r) => {
    const t = r / 12;
    const a = lerp(tip, top, t), b = sillPoint(t, s);
    return Array.from({ length: 11 }, (_, i) => {
      const angle = a0 + (Math.PI / 2 - a0) * (i / 10);
      const across = (Math.abs(archPoint(S.arch, angle)[0]) - x0) / (S.arch.half - x0);
      const up = Math.max(0, Math.cos(angle)) ** 0.82 / up0;
      return [a[0] + (b[0] - a[0]) * across, b[1] + (a[1] - b[1]) * up, b[2] + (a[2] - b[2]) * up];
    });
  }));
}

function strips(solids, { inner, outer }) {
  for (const [lift, colour] of [[0.007, C.paint], [-0.007, C.black]]) {
    solids.add(skin(inner.map((p, i) => [shift(p, UP, lift), shift(outer[i], UP, lift)])), colour);
  }
  for (const line of [inner, outer]) solids.add(skin(line.map((p) => [shift(p, UP, 0.007), shift(p, UP, -0.007)])), C.black);
  for (const f of [0.2, 0.8]) rivets(solids, inner.map((p, i) => shift(lerp(p, outer[i], f), UP, 0.008)));
  // The thin amber seal round the centre pane.
  const seal = inner.map((p) => shift(p, UP, 0.008));
  for (let i = 1; i < seal.length; i++) rod(solids, seal[i - 1], seal[i], S.seal, C.amber, 5);
  rod(solids, seal[0], seal[seal.length - 1], S.seal, C.amber, 5);
}

// The height of the fuselage's skin at x out from the middle (the same oval as a10/shapes.js ring).
function hull(x, z) {
  const [, half, top, bottom, n] = between(A10.body, z);
  return (top + bottom) / 2 + (1 - Math.min(1, Math.abs(x) / half) ** n) ** (1 / n) * (top - bottom) / 2;
}

// The skirt from the sill down to the fuselage, and the deck outside each side pane. Ahead of the
// canopy opening it narrows to the windscreen's point.
function skirt(solids, corner) {
  const K = C.skirt;
  const edge = (z) => { // at z: the ledge's x and y, and the foot's x
    const f = Math.min(1, (z - S.front.z) / (A10.opening.front - S.front.z));
    const mix = (a, b) => a + (b - a) * f;
    return { x: mix(corner + 0.02, K.ledge), y: mix(S.front.y, K.top), foot: mix(corner + 0.035, K.foot) };
  };
  const along = [S.front.z, -1.38, A10.opening.front, -0.9, -0.5, 0.4, 1, K.back];
  for (const s of [-1, 1]) {
    const deck = Array.from({ length: 13 }, (_, i) => {
      const sill = sillPoint(i / 12, s);
      const { x, y } = edge(sill[2]);
      return [sill, [s * x, y, sill[2]]];
    });
    solids.add(skin(deck), C.paint);
    solids.add(skin(along.map((z) => {
      const { x, y, foot } = edge(z);
      return [[s * x, y, z], [s * foot, hull(foot, z) - 0.01, z]];
    })), C.paint);
    // Behind the arch the ledge runs in to the sill.
    solids.add(skin([S.arch.base, 0.4, 1, K.back].map((z) => [[s * S.arch.half, C.sill, z], [s * K.ledge, K.top, z]])), C.paint);
    rivets(solids, along.map((z) => { const { x, y } = edge(z); return [s * x, y + 0.004, z]; }), 0.09);
  }
  // The lip under the point, down to the nose.
  const nose = corner + 0.035;
  solids.add(skin([-1, -0.5, 0, 0.5, 1].map((s) => [
    [s * corner, S.front.y, S.front.z], [s * nose, hull(s * nose, S.front.z - 0.03) - 0.008, S.front.z - 0.03],
  ])), C.paint);
}

// The fixed windscreen: frame into `solids` (before lowering), and its glass as a group.
export function createA10Windscreen(solids) {
  const lines = outlines();
  const { inner, a0, corner } = lines;
  strips(solids, lines);

  const bow = arch(S.arch, -Math.PI / 2, Math.PI / 2, 30);
  band(solids, bow, { width: S.archWidth, thick: S.archThick });
  rivets(solids, bow.map((p) => shift(p, [0, 0.014, 0], 1)));

  // The bar across the foot of the centre pane, and the side sills.
  band(solids, [onSlope(-corner, 0), onSlope(corner, 0)], { width: S.sillWidth, thick: S.sillThick, across: () => [0, 0, 1], out: () => [0, 1, 0] });
  for (const s of [-1, 1]) {
    const sill = Array.from({ length: 13 }, (_, i) => sillPoint(i / 12, s));
    band(solids, sill, { width: S.sillWidth, thick: S.sillThick, across: () => [1, 0, 0], out: () => [0, 1, 0] });
    rivets(solids, sill.map((p) => shift(p, [0, 0.012, 0], 1)));
  }
  skirt(solids, corner);

  // The centre pane pairs each point of its left half with the matching one on the right.
  const half = Math.ceil(inner.length / 2);
  const front = skin(inner.slice(0, half).map((p, i) => [p, inner[inner.length - 1 - i]]));
  const group = new THREE.Group();
  group.position.y = -COCKPIT.railDrop;
  for (const pane of [front, sidePane(-1, a0), sidePane(1, a0)]) group.add(glassMesh(pane, C.windscreen));
  return group;
}
