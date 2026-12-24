// The A-10's tail: a wide flat tailplane with elevators, and a fin with a rudder at each end of it.
import { foil } from '../cockpit/exterior-shapes.js';
import { hinged, fit } from '../cockpit/control-surfaces.js';
import { A10 } from '../config/a10-model.js';
import { between } from './shapes.js';

const P = A10.paint;

// A surface with its trailing edge cut out between from and to (shares of the span) as a mover.
function flying(solids, movers, key, stations, normal, [from, to], hinge, axisSign, colours) {
  const f = foil(stations, normal);
  for (const [i, face] of [1, -1].entries()) {
    const colour = colours[i];
    solids.add(f.patch(0, 1, 0, hinge, face), colour);
    if (from > 0.001) solids.add(f.patch(0, from, hinge, 1, face), colour);
    if (to < 0.999) solids.add(f.patch(to, 1, hinge, 1, face), colour);
    solids.add(f.stripe([0, 0.3], [1, 0.3], [0, 0.01], face), P.line);
  }
  solids.add(f.web([0, hinge], [1, hinge]), P.inside);
  const a = f.point(from, hinge, 0), b = f.point(to, hinge, 0);
  const axis = [b[0] - a[0], b[1] - a[1], b[2] - a[2]].map((v) => v * axisSign);
  fit(solids, movers, key, hinged([1, -1].map((face, i) =>
    [f.patch(from + 0.005, to - 0.005, hinge + 0.008, 1, face), colours[i]]), a, axis));
  return f;
}

export function buildA10Tail(solids, movers) {
  const { tail, fin } = A10;
  for (const [side, k] of [[-1, 'L'], [1, 'R']]) {
    const stations = tail.stations.map(([x, y, lead, trail, thick]) => ({ at: [side * x, y], lead, trail, thick }));
    // The elevator's hinge must point to +x on both sides.
    flying(solids, movers, `elevator${k}`, stations, 'y', tail.elevator, tail.hinge, side, [P.top, P.belly]);

    // The fin in three pieces, so the rudder's ends are square: below the rudder, beside it, above it.
    const at = (y) => { const [, lead, trail, thick] = between(fin.stations, y); return { at: [side * fin.x, y], lead, trail, thick }; };
    const [low, high] = fin.rudder;
    const ys = fin.stations.map((s) => s[0]);
    const whole = (a, b) => {
      const f = foil([at(a), at(b)], 'x');
      for (const face of [1, -1]) solids.add(f.side(face), P.side);
    };
    whole(ys[0], low);
    whole(high, ys[2]);
    whole(ys[2], ys[3]);
    // The hinge points down, so a positive angle swings the back edge to the left.
    flying(solids, movers, `rudder${k}`, [at(low), at(high)], 'x', [0, 1], fin.hinge, -1, [P.side, P.side]);
  }
}
