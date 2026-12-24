// The Su-27's two engines, set wide apart under the body: the slanted rectangular intakes under the
// root extensions, the ducts and engine bays that turn round towards the back, and the dark ends.
// The nozzles themselves move (nozzles.js).
import { CircleGeometry } from 'three';
import { smooth } from '../cockpit/exterior-shapes.js';
import { SU27 } from '../config/su27-model.js';
import { ring, skin } from './shapes.js';

const P = SU27.paint, E = SU27.engine;

export function buildSu27Engines(solids) {
  const rows = smooth(E.sections, 4);
  for (const side of [-1, 1]) {
    // [z, y, half width, half height, squareness] to a ring; the mouth leans back towards the bottom.
    const loop = ([z, y, w, h, n], k = 1) => ring([z, w * k, y + h * k, y - h * k, n], 0, side * E.x);
    const slanted = (row, k) => loop(row, k).map(([x, y, z]) => [x, y, z + E.lipSlant * (row[1] + row[3] - y) / (2 * row[3])]);
    const rings = rows.map((r, i) => (i === 0 ? slanted(r) : loop(r)));
    solids.add(skin(rings.map((p) => p.slice(0, 9))), P.top);
    solids.add(skin(rings.map((p) => p.slice(24))), P.top);
    solids.add(skin(rings.map((p) => p.slice(8, 25))), P.belly);
    // The mouth: a metal lip, then a dark duct.
    const lip = slanted(E.sections[0], 0.93);
    const deep = loop([E.sections[0][0] + 1.3, ...E.sections[0].slice(1)], 0.8);
    solids.add(skin([slanted(E.sections[0]), lip]), P.metal);
    solids.add(skin([lip, deep]), P.inside);
    solids.add(skin([deep, deep.map(() => [side * E.x, E.sections[0][1], E.sections[0][0] + 1.5])]), P.inside);
    // The back of the engine, seen up the nozzle.
    const n = E.nozzle;
    solids.add(new CircleGeometry(n.front - 0.04, 24), P.inside, [side * E.x, n.y, n.z + 0.02]);
  }
}
