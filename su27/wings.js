// The Su-27's wings: 42 degrees of sweep, drooping very slightly, with leading-edge flaps along the
// front, one flaperon at the back of each, and an empty launcher on each tip. Each wing is built
// into its own solids, so it can come off.
import { block, cylinder } from '../cockpit/parts.js';
import { foil } from '../cockpit/exterior-shapes.js';
import { hinged, fit } from '../cockpit/control-surfaces.js';
import { SU27 } from '../config/su27-model.js';
import { star } from './shapes.js';

const P = SU27.paint, W = SU27.wing;
const paintFor = (face) => (face > 0 ? P.top : P.belly);
const station = (side, [x, y, lead, trail, thick]) => ({ at: [side * x, y], lead, trail, thick });

function panel(solids, movers, side, k, host, rows, flaperon) {
  const wing = foil(rows.map((s) => station(side, s)));
  const front = flaperon ? W.slat : 0;
  const [from, to] = flaperon ?? [1, 1];
  for (const face of [1, -1]) {
    if (!flaperon) solids.add(wing.side(face), paintFor(face));
    else {
      solids.add(wing.patch(0, 1, front, W.hinge, face), paintFor(face));
      solids.add(wing.patch(0, from, W.hinge, 1, face), paintFor(face));
      solids.add(wing.patch(to, 1, W.hinge, 1, face), paintFor(face));
    }
  }
  if (!flaperon) return;
  solids.add(wing.web([0, front], [1, front]), P.inside);
  solids.add(wing.web([0, W.hinge], [1, W.hinge]), P.inside);
  const axis = (a, b, sign) => [0, 1, 2].map((i) => (b[i] - a[i]) * side * sign);
  // Leading-edge flap: a positive angle lowers its front edge, so its axis points to -x.
  let a = wing.point(0, front, 0), b = wing.point(1, front, 0);
  fit(solids, movers, `lef${k}`, hinged([1, -1].map((f) => [wing.patch(0, 1, 0, front - 0.004, f), paintFor(f)]), a, axis(a, b, -1), host));
  // Flaperon: a positive angle lowers its back edge.
  a = wing.point(from, W.hinge, 0); b = wing.point(to, W.hinge, 0);
  const parts = [1, -1].map((f) => [wing.patch(from + 0.006, to - 0.006, W.hinge + 0.006, 1, f), paintFor(f)]);
  for (const s of [from + 0.006, to - 0.006]) parts.push([wing.web([s, W.hinge + 0.006], [s, 0.99]), P.line]);
  fit(solids, movers, `flaperon${k}`, hinged(parts, a, axis(a, b, 1), host));
}

export function buildSu27Wings(solids, wings, movers) {
  const [inner, root, tip] = W.stations;
  for (const [side, name, k] of [[-1, 'left', 'L'], [1, 'right', 'R']]) {
    const into = wings?.[name] ?? solids;
    panel(into, movers, side, k, name, [inner, root]);
    panel(into, movers, side, k, name, [root, tip], W.flaperon);
    const { x, z, length } = W.rail;
    into.add(block(0.1, 0.12, length), P.metal, [side * x, tip[1] - 0.02, z]);
    into.add(cylinder(0.005, 0.06, 0.25, 8), P.dielectric, [side * x, tip[1] - 0.02, z - length / 2 - 0.12], [Math.PI / 2, 0, 0]);
    into.add(block(0.04, 0.06, 0.18), side < 0 ? P.red : P.green, [side * (x + 0.06), tip[1], tip[2] + 0.2]);
    star(into, 0.62, [side * 4.9, -1.0, 8.2]);
  }
}
