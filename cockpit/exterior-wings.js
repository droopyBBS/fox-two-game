// Wings with their flap joins and markings, wingtip rails, missiles and lights.
import * as THREE from 'three';
import { block, cylinder } from './parts.js';
import { PAINT, foil } from './exterior-shapes.js';
import { hinged, fit } from './control-surfaces.js';

const HINGE = 0.73;        // the flaperon hinge, as a share of the chord from the front
const FLAP = [0.03, 0.73]; // the flaperon runs from here to here along the wing, root to tip
const LEF_HINGE = 0.18;    // the leading-edge flap hinge, as a share of the chord from the front
const LEF = [0.06, 0.97];  // and it runs from here to here along the wing

// apart: { left, right }, solids to build each wing (with its rail and missile) into, so it can come
// off on its own. Left out, everything goes into solids.
// movers: collects the flaperons so they can move (control-surfaces.js). Left out, they stay fixed.
// tipMissiles: false leaves the wingtip missiles out, for a jet whose loadout draws them (world/jet-stores.js).
export function buildWings(solids, apart = {}, movers, tipMissiles = true) {
  for (const side of [-1, 1]) {
    const into = (side < 0 ? apart.left : apart.right) ?? solids;
    wing(into, side, movers);
    wingtip(into, side, tipMissiles);
  }
}

function wing(solids, side, movers) {
  const w = foil([
    { at: [side * 1.15, -1.07], lead: 2.5, trail: 6.2, thick: 0.15 },
    { at: [side * 4.66, -1.07], lead: 5.38, trail: 6.45, thick: 0.05 },
  ]);
  // The skin with the flaperon cut out of its back edge, the cove behind it, then the flaperon itself.
  for (const [face, paint] of [[1, PAINT.top], [-1, PAINT.belly]]) {
    solids.add(w.patch(0, 1, LEF_HINGE, HINGE, face), paint);
    solids.add(w.patch(0, LEF[0], 0, LEF_HINGE, face), paint);
    solids.add(w.patch(LEF[1], 1, 0, LEF_HINGE, face), paint);
    solids.add(w.patch(0, FLAP[0], HINGE, 1, face), paint);
    solids.add(w.patch(FLAP[1], 1, HINGE, 1, face), paint);
  }
  solids.add(w.web([FLAP[0], HINGE], [FLAP[1], HINGE]), PAINT.inside);
  solids.add(w.web([LEF[0], LEF_HINGE], [LEF[1], LEF_HINGE]), PAINT.inside);
  fit(solids, movers, side < 0 ? 'flaperonL' : 'flaperonR', flaperon(w, side));
  fit(solids, movers, side < 0 ? 'lefL' : 'lefR', leadingFlap(w, side));
  solids.add(w.stripe([LEF[0], LEF_HINGE], [LEF[1], LEF_HINGE], [0, -0.012], 1), PAINT.line); // leading edge flap hinge
  solids.add(w.stripe([FLAP[0], HINGE], [FLAP[1], HINGE], [0, -0.014], 1), PAINT.line); // flaperon hinge, on the fixed side
  for (const s of [0.3, 0.55]) solids.add(w.stripe([s, 0.19], [s, 0.73], [0.004, 0], 1), PAINT.line);
  solids.add(w.stripe([0.03, 0.46], [0.97, 0.46], [0, 0.007], 1), PAINT.line);
  insignia(solids, w.point(0.55, 0.45, 1, 0.012));
}

// The flaperon: back edge of the wing, near the body. It turns about the hinge line, which is
// swept, so its axis is not square to the body. The axis points towards the right on either side,
// so a positive angle puts the back edge down on both.
function flaperon(w, side) {
  const parts = [];
  for (const [face, paint] of [[1, PAINT.top], [-1, PAINT.belly]]) parts.push([w.patch(FLAP[0], FLAP[1], HINGE, 1, face), paint]);
  parts.push([w.web([FLAP[0], HINGE + 0.0015], [FLAP[1], HINGE + 0.0015]), PAINT.side]); // its front
  for (const s of FLAP) parts.push([w.web([s, HINGE], [s, 1]), PAINT.side]);               // its ends
  FLAP.forEach((s, i) => parts.push([w.stripe([s, HINGE], [s, 1], [i ? -0.006 : 0.006, 0], 1), PAINT.line]));
  const root = w.point(FLAP[0], HINGE, 0), tip = w.point(FLAP[1], HINGE, 0);
  const axis = tip.map((v, i) => v - root[i]);
  if (axis[0] < 0) axis.forEach((v, i) => { axis[i] = -v; }); // towards the right
  return hinged(parts, root, axis, side < 0 ? 'left' : 'right');
}

// The leading-edge flap: the front of the wing outboard of the strake. A positive angle drops the
// front edge, so its axis points towards the left (the reverse of the flaperon's).
function leadingFlap(w, side) {
  const parts = [];
  for (const [face, paint] of [[1, PAINT.top], [-1, PAINT.belly]]) parts.push([w.patch(LEF[0], LEF[1], 0, LEF_HINGE, face), paint]);
  parts.push([w.web([LEF[0], LEF_HINGE - 0.0015], [LEF[1], LEF_HINGE - 0.0015]), PAINT.side]); // its back
  for (const s of LEF) parts.push([w.web([s, 0], [s, LEF_HINGE]), PAINT.side]);                 // its ends
  const root = w.point(LEF[0], LEF_HINGE, 0), tip = w.point(LEF[1], LEF_HINGE, 0);
  const axis = tip.map((v, i) => v - root[i]);
  if (axis[0] > 0) axis.forEach((v, i) => { axis[i] = -v; });
  return hinged(parts, root, axis, side < 0 ? 'left' : 'right');
}

// A roundel with a star, lying flat on the wing.
function insignia(solids, [x, y, z]) {
  const flat = [-Math.PI / 2, 0, 0];
  const star = new THREE.Shape(Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.095 : 0.23;
    return new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r);
  }));
  solids.add(new THREE.CircleGeometry(0.29, 32), PAINT.line, [x, y, z], flat);
  solids.add(new THREE.CircleGeometry(0.245, 32), PAINT.side, [x, y + 0.002, z], flat);
  solids.add(new THREE.ShapeGeometry(star), PAINT.dark, [x, y + 0.004, z], flat);
}

function wingtip(solids, side, missile) {
  const along = [Math.PI / 2, 0, 0];
  solids.add(cylinder(0.055, 0.055, 2.3, 12), PAINT.side, [side * 4.7, -1.07, 5.55], along); // rail
  solids.add(cylinder(0.01, 0.055, 0.25, 12), PAINT.side, [side * 4.7, -1.07, 4.28], along);
  solids.add(block(0.03, 0.035, 0.12), side < 0 ? PAINT.red : PAINT.green, [side * 4.745, -1.035, 4.55]);
  if (!missile) return;

  // Missile: body, seeker nose, coloured bands and two sets of fins.
  const x = side * 4.87;
  solids.add(cylinder(0.085, 0.085, 3.0, 16), PAINT.white, [x, -1.07, 5.55], along);
  solids.add(cylinder(0.006, 0.085, 0.42, 16), PAINT.side, [x, -1.07, 3.84], along);
  solids.add(cylinder(0.07, 0.085, 0.1, 16), PAINT.dark, [x, -1.07, 7.1], along);
  for (const [z, color] of [[4.55, PAINT.yellow], [6.3, PAINT.nozzle]]) solids.add(cylinder(0.087, 0.087, 0.06, 16), color, [x, -1.07, z], along);
  for (const [z, span, chord] of [[4.95, 0.36, 0.22], [6.85, 0.44, 0.3]]) {
    for (const turn of [Math.PI / 4, -Math.PI / 4]) solids.add(block(span, 0.012, chord), PAINT.white, [x, -1.07, z], [0, 0, turn]);
  }
}
