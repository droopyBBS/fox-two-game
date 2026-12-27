// The Hornet's two intakes and engine bays: a squared-off duct under each leading-edge extension,
// standing off the fuselage behind a splitter plate, that turns into the round engine bay and ends
// where the nozzle flaps begin. Also what is seen down the duct and up the jet pipe.
import * as THREE from 'three';
import { block } from '../cockpit/parts.js';
import { F18 } from './exterior-numbers.js';
import { PAINT, skin } from './shapes.js';
import { TRUNK, rowAt, around, loft, tone, seam, trunkPoint } from './loft.js';

const SIDES = 32;
const I = F18.intake;
const { clamp } = THREE.MathUtils;

export function buildIntakes(solids) {
  for (const side of [-1, 1]) {
    trunk(solids, side);
    mouth(solids, side);
    splitter(solids, side);
    jetPipe(solids, side);
    seams(solids, side);
  }
}

// The lip stands further back at the top than at the bottom.
function leaned(z, y, bottom) {
  const first = TRUNK[0][0];
  return z + I.lean * (y - bottom) * Math.max(0, 1 - (z - first) / I.leanLength);
}

function section(z, shrink = 1) {
  const [, cx, half, top, bottom, n] = rowAt(TRUNK, z);
  const mid = (top + bottom) / 2, h = (top - bottom) / 2 * shrink;
  return Array.from({ length: SIDES + 1 }, (_, i) =>
    around((i / SIDES) * Math.PI * 2, cx, half * shrink, mid + h, mid - h, n));
}

function trunk(solids, side) {
  const rows = TRUNK.map(([z, , , , bottom]) => section(z).map(([x, y]) => [side * x, y, leaned(z, y, bottom)]));
  loft(solids, rows, (r, c) => {
    const up = Math.cos(((c + 0.5) / SIDES) * Math.PI * 2);
    return tone(up > 0.6 ? PAINT.top : up < -0.6 ? PAINT.belly : PAINT.side, Math.floor(TRUNK[r][0] / 1.1) + 7, Math.floor(c / 4));
  });
}

// The rounded lip, the duct going back into the dark, and the engine's face at the end of it.
function mouth(solids, side) {
  const z0 = TRUNK[0][0], bottom = TRUNK[0][4];
  const place = (z, shrink, back = 0) => section(z, shrink).map(([x, y]) => [side * x, y, leaned(z0, y, bottom) + back]);
  // Inside the lip the duct is flattened top and bottom.
  const duct = (z, shrink, back) => place(z, shrink, back).map(([x, y, at]) => [x, clamp(y, I.floor, I.ceiling), at]);
  const outer = place(z0, 1), nose = place(z0, 0.93, -0.035), inner = duct(z0, I.rim);
  loft(solids, [outer, nose], () => PAINT.metal);
  loft(solids, [nose, inner], () => PAINT.side);
  const throat = duct(z0, 0.74, 0.5), deep = duct(z0, 0.6, I.depth);
  loft(solids, [inner, throat], () => PAINT.duct);
  loft(solids, [throat, deep], () => PAINT.inside);
  const heights = deep.map((p) => p[1]);
  const mid = [side * TRUNK[0][1], (Math.min(...heights) + Math.max(...heights)) / 2, deep[SIDES / 2][2]];
  solids.add(skin([deep, deep.map(() => mid)]), PAINT.inside);
  for (let i = 0; i < 9; i++) { // the fan's blades, only just catching the light
    solids.add(block(0.022, 0.36, 0.008), PAINT.duct, [mid[0], mid[1], mid[2] - 0.02], [0, 0, (i / 9) * Math.PI]);
  }
  solids.add(new THREE.ConeGeometry(0.07, 0.16, 10), PAINT.metal, [mid[0], mid[1], mid[2] - 0.09], [-Math.PI / 2, 0, 0]);
}

// The plate that splits the slow air beside the fuselage off from the intake, with its two braces.
function splitter(solids, side) {
  const [z0, , , top, bottom] = TRUNK[0];
  const x = side * I.splitter;
  const edge = [[z0 - 0.3, -1.0], [z0 - 0.3, -1.45], [z0 - 0.02, bottom + 0.05], [z0 + 0.8, bottom + 0.05], [z0 + 0.8, top], [z0 + 0.05, top]];
  const middle = [z0 + 0.3, (top + bottom) / 2];
  solids.add(skin([
    [...edge, edge[0]].map(([z, y]) => [x, y, z]),
    [...edge, edge[0]].map(() => [x, middle[1], middle[0]]),
  ]), PAINT.side);
  for (const y of [top - 0.1, bottom + 0.12]) solids.add(block(0.07, 0.03, 0.4), PAINT.line, [x + side * 0.02, y, z0 + 0.3]);
}

// Behind the nozzle flaps: the dark liner, the flame holder rings and the turbine cone.
function jetPipe(solids, side) {
  const x = side * F18.engineX, y = F18.engineY, z = F18.nozzle.front;
  const circle = (r, at) => Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return [x + Math.sin(a) * r, y + Math.cos(a) * r, at];
  });
  solids.add(skin([circle(0.47, z), circle(0.4, z + 0.02)]), PAINT.metal);
  solids.add(skin([circle(0.4, z + 0.02), circle(0.34, z - 0.23)]), PAINT.nozzleDark);
  solids.add(new THREE.CircleGeometry(0.36, 24), PAINT.inside, [x, y, z - 0.22]);
  for (const r of [0.13, 0.25]) solids.add(new THREE.TorusGeometry(r, 0.014, 5, 20), PAINT.nozzle, [x, y, z - 0.15]);
  for (let i = 0; i < 6; i++) solids.add(block(0.012, 0.66, 0.012), PAINT.nozzleDark, [x, y, z - 0.17], [0, 0, (i / 6) * Math.PI]);
  solids.add(new THREE.ConeGeometry(0.1, 0.3, 12), PAINT.nozzleDark, [x, y, z - 0.08], [Math.PI / 2, 0, 0]);
}

function seams(solids, side) {
  const flip = (p) => [side * p[0], p[1], p[2]];
  for (const z of [4.3, 6.2, 8.1, 9.55, 10.25]) {
    seam(solids, (t) => flip(trunkPoint(z, Math.PI * 2 * t, 0.004)), [0, 0, z > 9 ? 0.02 : 0.012], PAINT.line, 32);
  }
  for (const a of [1.45, 2.3, 3.4]) seam(solids, (t) => flip(trunkPoint(4.3 + 5.25 * t, a, 0.004)), [0, 0.009, 0], PAINT.line, 30);
}
