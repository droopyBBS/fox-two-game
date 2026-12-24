// The Hornet's wings: the skin with the leading-edge flap, flap and aileron cut out of it, the
// moving pieces themselves, the wingtip rail and the roundel. Each side is built into its own
// solids so the wing can come off.
import * as THREE from 'three';
import { block } from '../cockpit/parts.js';
import { foil } from '../cockpit/exterior-shapes.js';
import { hinged, fit } from '../cockpit/control-surfaces.js';
import { F18 } from './exterior-numbers.js';
import { PAINT } from './shapes.js';

const { hinge: HINGE, lef: LEF, lefHinge: LEF_HINGE } = F18;
const FLAP = F18.flap, AILERON = F18.aileron;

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
    solids.add(w.patch(0, 1, LEF_HINGE, HINGE, face), paint);
    solids.add(w.patch(0, LEF[0], 0, LEF_HINGE, face), paint);
    solids.add(w.patch(LEF[1], 1, 0, LEF_HINGE, face), paint);
    for (const [s0, s1] of behind) solids.add(w.patch(s0, s1, HINGE, 1, face), paint);
  }
  solids.add(w.web([FLAP[0], HINGE], [AILERON[1], HINGE]), PAINT.inside);
  solids.add(w.web([LEF[0], LEF_HINGE], [LEF[1], LEF_HINGE]), PAINT.inside);
  fit(solids, movers, `flap${edge}`, trailing(w, FLAP, side));
  fit(solids, movers, `aileron${edge}`, trailing(w, AILERON, side));
  fit(solids, movers, `lef${edge}`, leading(w, side));
  solids.add(w.stripe([LEF[0], LEF_HINGE], [LEF[1], LEF_HINGE], [0, -0.012], 1), PAINT.line);
  solids.add(w.stripe([FLAP[0], HINGE], [AILERON[1], HINGE], [0, -0.014], 1), PAINT.line);
  solids.add(w.stripe([0.04, 0.46], [0.96, 0.46], [0, 0.006], 1), PAINT.line);
  solids.add(w.stripe([0.5, 0.2], [0.5, 0.74], [0.004, 0], 1), PAINT.line); // the fold line
  solids.add(w.web([1, 0], [1, 1]), PAINT.side); // the wingtip end
  roundel(solids, w.point(0.55, 0.42, 1, 0.012));
}

// A flap or aileron: the back edge of the wing between s0 and s1. A positive angle puts its back
// edge down on both wings (the axis points towards the right on either side).
function trailing(w, [s0, s1], side) {
  const parts = [];
  for (const [face, paint] of [[1, PAINT.top], [-1, PAINT.belly]]) parts.push([w.patch(s0, s1, HINGE, 1, face), paint]);
  parts.push([w.web([s0, HINGE + 0.0015], [s1, HINGE + 0.0015]), PAINT.side]);
  for (const s of [s0, s1]) parts.push([w.web([s, HINGE], [s, 1]), PAINT.side]);
  const root = w.point(s0, HINGE, 0), tip = w.point(s1, HINGE, 0);
  const axis = tip.map((v, i) => v - root[i]);
  if (axis[0] < 0) axis.forEach((v, i) => { axis[i] = -v; });
  return hinged(parts, root, axis, side < 0 ? 'left' : 'right');
}

// The leading-edge flap: a positive angle drops the front edge, so the axis points towards the left.
function leading(w, side) {
  const parts = [];
  for (const [face, paint] of [[1, PAINT.top], [-1, PAINT.belly]]) parts.push([w.patch(LEF[0], LEF[1], 0, LEF_HINGE, face), paint]);
  parts.push([w.web([LEF[0], LEF_HINGE - 0.0015], [LEF[1], LEF_HINGE - 0.0015]), PAINT.side]);
  for (const s of LEF) parts.push([w.web([s, 0], [s, LEF_HINGE]), PAINT.side]);
  const root = w.point(LEF[0], LEF_HINGE, 0), tip = w.point(LEF[1], LEF_HINGE, 0);
  const axis = tip.map((v, i) => v - root[i]);
  if (axis[0] > 0) axis.forEach((v, i) => { axis[i] = -v; });
  return hinged(parts, root, axis, side < 0 ? 'left' : 'right');
}

// A blue disc with a white star, lying flat on the wing.
function roundel(solids, [x, y, z]) {
  const flat = [-Math.PI / 2, 0, 0];
  const star = new THREE.Shape(Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.085 : 0.21;
    return new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r);
  }));
  solids.add(new THREE.CircleGeometry(0.27, 32), PAINT.blue, [x, y, z], flat);
  solids.add(new THREE.ShapeGeometry(star), PAINT.white, [x, y + 0.003, z], flat);
}

// The empty missile rail on the wingtip, with a navigation light on its outer end.
function rail(solids, side) {
  const r = F18.rail, along = [Math.PI / 2, 0, 0];
  solids.add(block(0.1, 0.13, r.length), PAINT.side, [side * r.x, r.y, r.z]);
  solids.add(new THREE.CylinderGeometry(0.01, 0.065, 0.3, 12), PAINT.side, [side * r.x, r.y, r.z - r.length / 2 - 0.1], along);
  solids.add(block(0.03, 0.06, 0.12), side < 0 ? PAINT.red : PAINT.green, [side * (r.x + 0.06), r.y, r.z - 0.5]);
}
