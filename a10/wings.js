// The A-10's wings: broad and nearly straight, the inner panels flat and the outer ones angled up
// with drooped tips; the main wheel pods, the pylons, the flaps and the ailerons. Each wing is built
// into its own solids, so it can come off. The ailerons are in two halves, which open apart as the
// speed brake.
import { block, cylinder } from '../cockpit/parts.js';
import { foil } from '../cockpit/exterior-shapes.js';
import { hinged, fit } from '../cockpit/control-surfaces.js';
import { A10 } from '../config/a10-model.js';
import { lathe, skin } from './shapes.js';

const P = A10.paint;
const station = (side, [x, y, lead, trail, thick]) => ({ at: [side * x, y], lead, trail, thick });
const paintFor = (face) => (face > 0 ? P.top : P.belly);

// The height of the wing's middle at x from the centre line.
function heightAt(x) {
  const [a, b] = A10.wing.outer;
  return x <= a[0] ? a[1] : a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
}

// One panel with its moving pieces cut out of the trailing edge. pieces: [{ key, from, to, halves }].
function panel(solids, movers, side, host, stations, pieces) {
  const wing = foil(stations.map((s) => station(side, s)));
  const h = A10.wing.hinge;
  for (const face of [1, -1]) {
    solids.add(wing.patch(0, 1, 0, h, face), paintFor(face));
    let at = 0;
    for (const { from, to } of [...pieces, { from: 1, to: 1 }]) {
      if (from - at > 0.001) solids.add(wing.patch(at, from, h, 1, face), paintFor(face));
      at = to;
    }
    solids.add(wing.stripe([0, 0.16], [1, 0.16], [0, 0.008], face), P.line);
    solids.add(wing.stripe([0, 0.46], [1, 0.46], [0, 0.008], face), P.line);
  }
  solids.add(wing.web([0, h], [1, h]), P.inside);
  for (const { key, from, to, halves } of pieces) {
    const a = wing.point(from, h, 0), b = wing.point(to, h, 0);
    const axis = [b[0] - a[0], b[1] - a[1], b[2] - a[2]].map((v) => (side < 0 ? -v : v)); // points to +x
    const face = (f) => [wing.patch(from + 0.006, to - 0.006, h + 0.006, 1, f), paintFor(f)];
    const ends = [from + 0.006, to - 0.006].map((s) => [wing.web([s, h + 0.006], [s, 0.99]), P.line]);
    if (halves) {
      fit(solids, movers, `${key}Up`, hinged([face(1), ...ends], a, axis, host));
      fit(solids, movers, `${key}Lo`, hinged([face(-1)], a, axis, host));
    } else fit(solids, movers, key, hinged([face(1), face(-1), ...ends], a, axis, host));
  }
  return wing;
}

function tip(solids, side) {
  const [x, y, lead, trail, thick] = A10.wing.outer[1];
  const { drop, out } = A10.wing.tip;
  const end = foil([station(side, [x, y, lead, trail, thick]),
    station(side, [x + out * 0.75, y - drop * 0.35, lead + 0.08, trail, thick * 0.8]),
    station(side, [x + out, y - drop, lead + 0.3, trail - 0.1, 0.03])]);
  for (const face of [1, -1]) solids.add(end.side(face), paintFor(face));
  // Navigation light, red on the left and green on the right.
  solids.add(cylinder(0.035, 0.045, 0.1, 8), side < 0 ? P.red : P.green, [side * (x + out * 0.75), y - drop * 0.35, lead + 0.12], [Math.PI / 2, 0, 0]);
}

// The long pod the main wheel folds into: the wheel stays half showing underneath.
function pod(solids, side) {
  const { x, y, front, back, radius: r } = A10.pod;
  const rows = [[front, 0.02], [front + 0.12, r * 0.55], [front + 0.45, r * 0.88], [front + 1.2, r], [back - 1.1, r * 0.9], [back - 0.4, r * 0.55], [back, 0.02]];
  solids.add(lathe(rows, side * x, y), P.side);
}

// top: where it starts, just inside the skin above it.
function pylon(solids, x, top) {
  solids.add(block(0.09, 0.24, 0.9), P.belly, [x, top - 0.12, 4.55]);
  solids.add(block(0.1, 0.07, 1.6), P.line, [x, top - 0.25, 4.5]);
}

// solids: the jet's; wings: { left, right } to build each wing on its own; movers: collects the
// flaps and ailerons to move them, else they are fixed.
export function buildA10Wings(solids, wings, movers) {
  const w = A10.wing;
  for (const [side, name, k] of [[-1, 'left', 'L'], [1, 'right', 'R']]) {
    const into = wings?.[name] ?? solids;
    panel(into, movers, side, name, w.inner, [{ key: `flapIn${k}`, from: w.flapIn[0], to: w.flapIn[1] }]);
    const outer = panel(into, movers, side, name, w.outer, [
      { key: `flapOut${k}`, from: w.flapOut[0], to: w.flapOut[1] },
      { key: `aileron${k}`, from: w.aileron[0], to: w.aileron[1], halves: true },
    ]);
    into.add(skin([outer.point(0.82, 0.12, 1, 0.004), outer.point(0.9, 0.12, 1, 0.004)].map((p, i) =>
      [p, outer.point(i ? 0.9 : 0.82, 0.3, 1, 0.004)])), P.roundel);
    tip(into, side);
    pod(into, side);
    for (const x of A10.pylons) pylon(into, side * x, heightAt(x) - 0.12);
  }
  for (const x of A10.bellyPylons.x) pylon(solids, x, A10.bellyPylons.y); // on the body, not a wing
  // The long pitot boom on the right tip.
  const [x, y, lead] = w.outer[1];
  solids.add(cylinder(0.012, 0.02, 1.0, 6), P.metal, [x - 0.1, y, lead - 0.45], [Math.PI / 2, 0, 0]);
}
