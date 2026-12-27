// The Hornet's wings: the skin with the leading-edge flap, flap and aileron cut out of it, the
// moving pieces themselves, the fold joint, the wingtip rail and the insignia. Each side is built
// into its own solids so the wing can come off.
import * as THREE from 'three';
import { block } from '../cockpit/parts.js';
import { foil } from '../cockpit/exterior-shapes.js';
import { hinged, fit } from '../cockpit/control-surfaces.js';
import { F18 } from './exterior-numbers.js';
import { PAINT } from './shapes.js';
import { insignia } from './exterior-markings.js';
import { tone } from './loft.js';

const { hinge: HINGE, lef: LEF, lefHinge: LEF_HINGE } = F18;
const FLAP = F18.flap, AILERON = F18.aileron;
const FOLD = 0.645; // where the outer wing folds, along the wing

export function buildWings(solids, apart = {}, movers) {
  for (const side of [-1, 1]) {
    const into = (side < 0 ? apart.left : apart.right) ?? solids;
    wing(into, side, movers);
    rail(into, side);
  }
}

function wing(solids, side, movers) {
  const [a, b] = F18.wing;
  const w = foil([
    { at: [side * a[0], a[1]], lead: a[2], trail: a[3], thick: a[4] },
    { at: [side * b[0], b[1]], lead: b[2], trail: b[3], thick: b[4] },
  ]);
  const edge = side < 0 ? 'L' : 'R';
  const behind = [[0, FLAP[0]], [AILERON[1], 1]]; // where the back edge is fixed skin
  for (const [face, paint] of [[1, PAINT.top], [-1, PAINT.belly]]) {
    solids.add(w.patch(0, FOLD, LEF_HINGE, HINGE, face), paint);
    solids.add(w.patch(FOLD, 1, LEF_HINGE, HINGE, face), face > 0 ? tone(PAINT.top, 4, 9) : paint);
    solids.add(w.patch(0, LEF[0], 0, LEF_HINGE, face), paint);
    solids.add(w.patch(LEF[1], 1, 0, LEF_HINGE, face), paint);
    for (const [s0, s1] of behind) solids.add(w.patch(s0, s1, HINGE, 1, face), paint);
    // Panel joints, and the fold.
    for (const t of [0.38, 0.55]) solids.add(w.stripe([0.02, t], [0.97, t], [0, 0.0035], face), PAINT.line);
    for (const s of [0.18, 0.4, 0.82]) solids.add(w.stripe([s, LEF_HINGE], [s, HINGE], [0.0025, 0], face), PAINT.line);
    solids.add(w.stripe([FOLD, LEF_HINGE], [FOLD, HINGE], [0.006, 0], face), PAINT.mark);
  }
  solids.add(w.web([FLAP[0], HINGE], [AILERON[1], HINGE]), PAINT.inside);
  solids.add(w.web([LEF[0], LEF_HINGE], [LEF[1], LEF_HINGE]), PAINT.inside);
  fit(solids, movers, `flap${edge}`, trailing(w, FLAP, side));
  fit(solids, movers, `aileron${edge}`, trailing(w, AILERON, side));
  fit(solids, movers, `lef${edge}`, leading(w, side));
  solids.add(w.web([1, 0], [1, 1]), PAINT.side); // the wingtip end
  // The fold hinge's fairing, sticking out behind the wing.
  const [fx, fy, fz] = w.point(FOLD, HINGE, -1);
  solids.add(new THREE.CapsuleGeometry(0.045, 0.6, 3, 8), PAINT.belly, [fx, fy - 0.02, fz], [Math.PI / 2, 0, 0]);
  // US Navy habit: the star on top of the left wing and under the right one.
  const face = side < 0 ? 1 : -1;
  insignia(solids, (u, v) => {
    const s = 0.4 + u * side / (b[0] - a[0]);
    const lead = a[2] + (b[2] - a[2]) * s, chord = a[3] + (b[3] - a[3]) * s - lead;
    const z = lead + chord * 0.45 - v;
    return w.point(s, (z - lead) / chord, face, 0.006);
  }, 0.25);
}

// A flap or aileron: the back edge of the wing between s0 and s1. A positive angle puts its back
// edge down on both wings (the axis points towards the right on either side).
function trailing(w, [s0, s1], side) {
  const parts = [];
  for (const [face, paint] of [[1, PAINT.top], [-1, PAINT.belly]]) {
    parts.push([w.patch(s0, s1, HINGE, 1, face), paint]);
    parts.push([w.stripe([s0 + 0.004, HINGE + 0.012], [s1 - 0.004, HINGE + 0.012], [0, 0.005], face), PAINT.line]);
  }
  parts.push([w.web([s0, HINGE + 0.0015], [s1, HINGE + 0.0015]), PAINT.side]);
  for (const s of [s0, s1]) parts.push([w.web([s, HINGE], [s, 1]), PAINT.line]);
  const root = w.point(s0, HINGE, 0), tip = w.point(s1, HINGE, 0);
  const axis = tip.map((v, i) => v - root[i]);
  if (axis[0] < 0) axis.forEach((v, i) => { axis[i] = -v; });
  return hinged(parts, root, axis, side < 0 ? 'left' : 'right');
}

// The leading-edge flap: a positive angle drops the front edge, so the axis points towards the left.
function leading(w, side) {
  const parts = [];
  for (const [face, paint] of [[1, PAINT.top], [-1, PAINT.belly]]) {
    parts.push([w.patch(LEF[0], LEF[1], 0, LEF_HINGE, face), paint]);
    parts.push([w.stripe([LEF[0], LEF_HINGE - 0.012], [LEF[1], LEF_HINGE - 0.012], [0, 0.006], face), PAINT.line]);
  }
  parts.push([w.web([LEF[0], LEF_HINGE - 0.0015], [LEF[1], LEF_HINGE - 0.0015]), PAINT.side]);
  for (const s of LEF) parts.push([w.web([s, 0], [s, LEF_HINGE]), PAINT.line]);
  const root = w.point(LEF[0], LEF_HINGE, 0), tip = w.point(LEF[1], LEF_HINGE, 0);
  const axis = tip.map((v, i) => v - root[i]);
  if (axis[0] > 0) axis.forEach((v, i) => { axis[i] = -v; });
  return hinged(parts, root, axis, side < 0 ? 'left' : 'right');
}

// The empty missile rail on the wingtip: the long launcher, its nose, and a navigation light.
function rail(solids, side) {
  const r = F18.rail, along = [Math.PI / 2, 0, 0];
  const x = side * r.x;
  solids.add(block(0.09, 0.12, r.length), PAINT.side, [x, r.y, r.z]);
  solids.add(block(0.14, 0.05, 1.6), PAINT.belly, [x, r.y - 0.01, r.z + 0.1]);
  solids.add(new THREE.CylinderGeometry(0.008, 0.062, 0.32, 10), PAINT.side, [x, r.y, r.z - r.length / 2 - 0.15], [-along[0], 0, 0]);
  solids.add(new THREE.CylinderGeometry(0.062, 0.035, 0.14, 10), PAINT.dark, [x, r.y, r.z + r.length / 2 + 0.06], along);
  solids.add(block(0.025, 0.05, 0.16), side < 0 ? PAINT.red : PAINT.green, [side * (r.x + 0.055), r.y, r.z - 0.55]);
}
