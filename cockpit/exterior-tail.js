// Tailplanes, the tall fin with its rudder join and code letters, and the belly fins.
import { block } from './parts.js';
import { PAINT, foil } from './exterior-shapes.js';
import { hinged, fit } from './control-surfaces.js';
import { SURFACES } from '../config/surfaces.js';

const HINGE = 0.72;         // the rudder hinge, as a share of the fin chord from the front
const RUDDER = [0.52, 0.98]; // the rudder runs from here to here up the fin

// movers: collects the tailplanes and rudder so they can move (control-surfaces.js). Left out, they stay fixed.
export function buildTail(solids, movers) {
  for (const side of [-1, 1]) {
    shelf(solids, side);

    const plane = foil([
      { at: [side * 1.0, -1.1], lead: 7.45, trail: 9.95, thick: 0.1 },
      { at: [side * 2.85, -1.1], lead: 8.9, trail: 9.9, thick: 0.035 },
    ]);
    // The whole tailplane turns about a line across its root (it is the elevator).
    const root = plane.point(0, SURFACES.tailPivot, 0);
    fit(solids, movers, side < 0 ? 'tailL' : 'tailR', hinged([
      [plane.side(1), PAINT.top],
      [plane.side(-1), PAINT.belly],
      [plane.stripe([0.04, 0.02], [0.04, 0.98], [0.02, 0], 1), PAINT.line],
    ], root, [1, 0, 0]));

    // The root reaches up inside the belly, so no daylight shows above the fin.
    const ventral = foil([
      { at: [0, 0.32], lead: 6.05, trail: 7.62, thick: 0.045 },
      { at: [0, 0.05], lead: 6.2, trail: 7.6, thick: 0.04 },
      { at: [0, -0.52], lead: 6.7, trail: 7.5, thick: 0.015 },
    ], 'x');
    for (const face of [-1, 1]) solids.add(ventral.side(face), PAINT.side, [side * 0.62, -1.58, 0], [0, 0, side * 0.45]);
  }
  fin(solids, movers);
}

// The flat extension of the body beside the engine that carries a tailplane. Its inner edge is
// buried in the body, and it stops halfway along the tailplane: the back half stands free.
function shelf(solids, side) {
  const s = foil([
    { at: [side * 0.3, -1.08], lead: 5.6, trail: 8.7, thick: 0.3 },
    { at: [side * 0.72, -1.09], lead: 6.3, trail: 8.7, thick: 0.18 },
    { at: [side * 1.03, -1.1], lead: 7.15, trail: 8.7, thick: 0.11 },
  ]);
  solids.add(s.side(1), PAINT.top);
  solids.add(s.side(-1), PAINT.belly);
}

function fin(solids, movers) {
  const f = foil([
    { at: [0, -0.35], lead: 6.1, trail: 9.35, thick: 0.16 },
    { at: [0, 0.33], lead: 7.05, trail: 9.35, thick: 0.12 },
    { at: [0, 2.28], lead: 9.2, trail: 10.2, thick: 0.05 },
  ], 'x');
  // The rudder: the back edge of the fin, hinged along a swept line and turning both sides together.
  const rudder = [];
  for (const face of [-1, 1]) {
    solids.add(f.patch(0, 1, 0, HINGE, face), PAINT.side);
    solids.add(f.patch(0, RUDDER[0], HINGE, 1, face), PAINT.side);
    solids.add(f.patch(RUDDER[1], 1, HINGE, 1, face), PAINT.side);
    rudder.push([f.patch(RUDDER[0], RUDDER[1], HINGE, 1, face), PAINT.side]);
    solids.add(f.stripe([RUDDER[0], HINGE], [RUDDER[1], HINGE], [0, -0.02], face), PAINT.line); // rudder hinge, on the fixed side
    rudder.push([f.stripe([RUDDER[0], HINGE], [RUDDER[0], 1], [0.008, 0], face), PAINT.line]);
    solids.add(f.stripe([0.9, 0], [0.9, HINGE], [0.035, 0], face), PAINT.yellow);
    rudder.push([f.stripe([0.9, HINGE], [0.9, 1], [0.035, 0], face), PAINT.yellow]);
    // Made-up unit letters "FT", reading front to back on each side.
    const read = -face; // the direction along the jet that reads left to right
    const box = (along, up, w, h) => solids.add(block(0.006, h, w), PAINT.dark, [face * 0.062, 0.95 + up, 8.82 + read * along]);
    box(-0.25, 0, 0.07, 0.42); box(-0.16, 0.175, 0.2, 0.07); box(-0.18, 0.01, 0.16, 0.07); // F
    box(0.17, 0.175, 0.3, 0.07); box(0.17, -0.035, 0.07, 0.35);                             // T
  }
  solids.add(f.web([RUDDER[0], HINGE], [RUDDER[1], HINGE]), PAINT.inside); // the cove
  const top = f.point(RUDDER[0], HINGE, 0), bottom = f.point(RUDDER[1], HINGE, 0);
  rudder.push([f.web([RUDDER[0], HINGE + 0.0015], [RUDDER[1], HINGE + 0.0015]), PAINT.side]); // its front
  for (const s of RUDDER) rudder.push([f.web([s, HINGE], [s, 1]), PAINT.side]);              // its ends
  // The axis runs down the hinge, so a positive angle swings the back edge to the left.
  fit(solids, movers, 'rudder', hinged(rudder, top, top.map((v, i) => v - bottom[i])));
  solids.add(block(0.03, 0.05, 0.5), PAINT.dark, [0, 2.31, 9.85]); // aerial on the tip
}
