// The Hornet's tail: a stabilator on each side (all-moving, a little anhedral) and the twin
// vertical fins, each canted outwards, with their rudders and the antenna pods on the tips.
import * as THREE from 'three';
import { block } from '../cockpit/parts.js';
import { foil } from '../cockpit/exterior-shapes.js';
import { hinged, fit } from '../cockpit/control-surfaces.js';
import { F18 } from './exterior-numbers.js';
import { PAINT } from './shapes.js';

const RAD = Math.PI / 180;

export function buildTail(solids, movers) {
  for (const side of [-1, 1]) {
    stabilator(solids, movers, side);
    fin(solids, movers, side);
  }
}

// The whole stabilator turns about a line across its root (it is the elevator).
function stabilator(solids, movers, side) {
  const [a, b] = F18.stab;
  const s = foil([
    { at: [side * a[0], a[1]], lead: a[2], trail: a[3], thick: a[4] },
    { at: [side * b[0], b[1]], lead: b[2], trail: b[3], thick: b[4] },
  ]);
  const root = s.point(0, F18.pivot, 0);
  fit(solids, movers, side < 0 ? 'stabL' : 'stabR', hinged([
    [s.side(1), PAINT.top], [s.side(-1), PAINT.belly],
    [s.stripe([0.05, 0.03], [0.05, 0.97], [0.02, 0], 1), PAINT.line],
  ], root, [1, 0, 0]));
}

// A fin is built standing straight, then tilted outwards about its root.
function fin(solids, movers, side) {
  const { root, length, cant, tip, thick } = F18.fin;
  const f = foil([
    { at: [0, 0], lead: root[2], trail: root[3], thick: thick[0] },
    { at: [0, length], lead: tip[0], trail: tip[1], thick: thick[1] },
  ], 'x');
  const turn = new THREE.Matrix4().makeTranslation(side * root[0], root[1], 0)
    .multiply(new THREE.Matrix4().makeRotationZ(-side * cant * RAD));
  const place = (g) => g.applyMatrix4(turn);
  const point = (s, t) => new THREE.Vector3(...f.point(s, t, 0)).applyMatrix4(turn);
  const [r0, r1] = F18.rudder, hinge = F18.rudderHinge;

  const moving = [];
  for (const face of [-1, 1]) {
    solids.add(place(f.patch(0, 1, 0, hinge, face)), PAINT.side);
    solids.add(place(f.patch(0, r0, hinge, 1, face)), PAINT.side);
    solids.add(place(f.patch(r1, 1, hinge, 1, face)), PAINT.side);
    moving.push([place(f.patch(r0, r1, hinge, 1, face)), PAINT.side]);
    solids.add(place(f.stripe([r0, hinge], [r1, hinge], [0, -0.02], face)), PAINT.line);
    solids.add(place(f.stripe([0.82, 0.05], [0.82, 0.95], [0.03, 0], face)), PAINT.yellow); // unit band
  }
  solids.add(place(f.web([r0, hinge], [r1, hinge])), PAINT.inside);
  moving.push([place(f.web([r0, hinge + 0.0015], [r1, hinge + 0.0015])), PAINT.side]);
  for (const s of F18.rudder) moving.push([place(f.web([s, hinge], [s, 1])), PAINT.side]);
  // The axis runs down the hinge, so a positive angle swings the back edge to the left.
  const upper = point(r1, hinge), lower = point(r0, hinge);
  fit(solids, movers, side < 0 ? 'rudderL' : 'rudderR', hinged(moving, lower.toArray(), lower.clone().sub(upper).toArray()));

  // The antenna pod on the tip, standing along the fin.
  const pod = block(0.1, 0.13, 0.7).applyMatrix4(new THREE.Matrix4().makeTranslation(0, length + 0.03, (tip[0] + tip[1]) / 2));
  solids.add(place(pod), PAINT.dark);
}
