// The Hornet's tail: a stabilator on each side (all-moving, a little anhedral) and the twin
// vertical fins, each canted outwards, with their rudders, the root straps, the aerial fairings at
// the top, formation light strips and tail letters.
import * as THREE from 'three';
import { block } from '../cockpit/parts.js';
import { foil } from '../cockpit/exterior-shapes.js';
import { hinged, fit } from '../cockpit/control-surfaces.js';
import { F18 } from './exterior-numbers.js';
import { PAINT } from './shapes.js';
import { write } from './exterior-markings.js';

const RAD = Math.PI / 180;

export function buildTail(solids, movers) {
  for (const side of [-1, 1]) {
    stabilator(solids, movers, side);
    fin(solids, movers, side);
  }
}

// The whole stabilator turns about a line across its root (it is the elevator).
function stabilator(solids, movers, side) {
  const s = foil(F18.stab.map((a) => ({ at: [side * a[0], a[1]], lead: a[2], trail: a[3], thick: a[4] })));
  const root = s.point(0, F18.pivot, 0);
  const parts = [[s.side(1), PAINT.top], [s.side(-1), PAINT.belly], [s.web([1, 0], [1, 1]), PAINT.side]];
  for (const face of [-1, 1]) {
    parts.push([s.stripe([0.02, 0.1], [0.96, 0.1], [0, 0.008], face), PAINT.line]);
    parts.push([s.stripe([0.02, 0.62], [0.5, 0.62], [0, 0.006], face), PAINT.line]);
  }
  fit(solids, movers, side < 0 ? 'stabL' : 'stabR', hinged(parts, root, [1, 0, 0]));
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
  const point = (s, t, face = 0, lift = 0) => new THREE.Vector3(...f.point(s, t, face, lift)).applyMatrix4(turn);
  const [r0, r1] = F18.rudder, hinge = F18.rudderHinge;

  const moving = [];
  for (const face of [-1, 1]) {
    solids.add(place(f.patch(0, 1, 0, hinge, face)), PAINT.side);
    solids.add(place(f.patch(0, r0, hinge, 1, face)), PAINT.side);
    solids.add(place(f.patch(r1, 1, hinge, 1, face)), PAINT.top);
    moving.push([place(f.patch(r0, r1, hinge, 1, face)), PAINT.side]);
    solids.add(place(f.stripe([r0, hinge], [1, hinge], [0, -0.012], face)), PAINT.line);
    solids.add(place(f.stripe([0.06, 0.09], [0.98, 0.09], [0, 0.012], face)), PAINT.line); // leading edge joint
    solids.add(place(f.stripe([0.86, 0.1], [0.86, 0.98], [0.008, 0], face)), PAINT.line);
    solids.add(place(f.stripe([0.93, 0.1], [0.93, 0.98], [0.028, 0], face)), PAINT.mark); // unit band
    solids.add(place(f.stripe([0.4, 0.44], [0.54, 0.56], [0.018, -0.02], face)), PAINT.light); // formation strip
  }
  // Outer face only: the straps that stiffen the root, and the tail letters.
  for (const [s0, t0, s1, t1] of [[0.1, 0.3, 0.33, 0.42], [0.1, 0.55, 0.36, 0.62]]) {
    solids.add(place(f.stripe([s0, t0], [s1, t1], [0, 0.035], side)), PAINT.mark);
  }
  write(solids, 'AJ', (u, v) => {
    const s = 0.62 + v / length;
    const lead = root[2] + (tip[0] - root[2]) * s, chord = root[3] + (tip[1] - root[3]) * s - lead;
    const z = lead + chord * 0.45 - side * u; // reads forwards on the right, backwards on the left
    return point(s, (z - lead) / chord, side, 0.008).toArray();
  }, 0.46, { centre: true });

  solids.add(place(f.web([r0, hinge], [r1, hinge])), PAINT.inside);
  moving.push([place(f.web([r0, hinge + 0.0015], [r1, hinge + 0.0015])), PAINT.side]);
  for (const s of F18.rudder) moving.push([place(f.web([s, hinge], [s, 1])), PAINT.line]);
  solids.add(place(f.web([1, 0], [1, 1])), PAINT.side);
  // The axis runs down the hinge, so a positive angle swings the back edge to the left.
  const upper = point(r1, hinge), lower = point(r0, hinge);
  fit(solids, movers, side < 0 ? 'rudderL' : 'rudderR', hinged(moving, lower.toArray(), lower.clone().sub(upper).toArray()));

  // Aerial fairings at the top: a cap on the tip and pods sticking back from the trailing edge.
  const cap = block(0.075, 0.07, tip[1] - tip[0]).translate(0, length + 0.03, (tip[0] + tip[1]) / 2);
  solids.add(place(cap), PAINT.dark);
  const chordEnd = (s) => root[3] + (tip[1] - root[3]) * s;
  for (const [s, r, long] of [[0.95, 0.055, 0.3], [0.84, 0.065, 0.24], [0.74, 0.045, 0.16]]) {
    const pod = new THREE.CapsuleGeometry(r, long, 3, 8).rotateX(Math.PI / 2).translate(0, s * length, chordEnd(s) + long * 0.3);
    solids.add(place(pod), PAINT.side);
  }
}
