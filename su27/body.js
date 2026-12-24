// The Su-27's body: the long drooped nose with its radome and pitot boom, the sensor ball ahead of
// the windscreen, the root extensions, the flat centre section, the hump and spine, the tail boom
// ("stinger") and the two booms that carry the tail.
import { SphereGeometry } from 'three';
import { block, cylinder } from '../cockpit/parts.js';
import { smooth } from '../cockpit/exterior-shapes.js';
import { SU27 } from '../config/su27-model.js';
import { ring, lathe, skin, star } from './shapes.js';

const P = SU27.paint;

function forward(solids) {
  const O = SU27.opening, R = SU27.radomeBack;
  const rows = smooth(SU27.nose, 4);
  const part = (from, to, gap, top) => {
    const list = rows.filter((r) => r[0] >= from - 0.01 && r[0] <= to + 0.01);
    if (list.length < 2) return;
    const rings = list.map((r) => ring(r, gap));
    // Top half painted (camouflaged), the belly lighter.
    solids.add(skin(rings.map((p) => p.slice(0, 11))), top);
    solids.add(skin(rings.map((p) => p.slice(22))), top);
    solids.add(skin(rings.map((p) => p.slice(10, 23))), top === P.radome ? top : P.belly);
  };
  const near = (z) => rows.reduce((best, r) => (Math.abs(r[0] - z) < Math.abs(best - z) ? r[0] : best), 99);
  const r = near(R), a = near(O.from), b = near(O.to);
  part(rows[0][0], r, 0, P.radome);
  part(r, a, 0, P.top);
  part(a, b, O.half, P.top);
  part(b, rows[rows.length - 1][0], 0, P.top);
  const [z, , top, bottom] = SU27.nose[0];
  solids.add(cylinder(0.012, 0.03, SU27.pitot, 8), P.metal, [0, (top + bottom) / 2, z - SU27.pitot / 2 + 0.05], [Math.PI / 2, 0, 0]);
}

function sensor(solids) {
  const s = SU27.irst;
  solids.add(cylinder(s.radius * 1.15, s.radius * 1.35, 0.08, 16), P.line, [0, s.y - 0.06, s.z]);
  solids.add(new SphereGeometry(s.radius, 16, 12), P.sensor, [0, s.y, s.z]);
}

function extensions(solids) {
  const rows = smooth(SU27.lerx, 3);
  for (const side of [-1, 1]) {
    const sheet = (lift, inner) => skin(rows.map(([z, x, y]) => [0, 0.5, 1].map((t) =>
      [side * (inner + (x - inner) * t), y + lift * (1 - t * t), z])));
    solids.add(sheet(0.14, 0.55), P.top);
    solids.add(sheet(-0.08, 0.55), P.belly);
  }
  // The GSh-30-1's port on top of the right one, a dark slot with a scorched trough ahead of it.
  solids.add(block(0.07, 0.03, 0.3), P.inside, [0.78, -0.665, -0.6]);
  solids.add(block(0.09, 0.012, 0.36), P.scorched, [0.79, -0.668, -0.9]);
}

function centre(solids) {
  const rings = smooth(SU27.centre, 3).map((r) => ring(r));
  solids.add(skin(rings.map((p) => p.slice(0, 11))), P.top);
  solids.add(skin(rings.map((p) => p.slice(22))), P.top);
  solids.add(skin(rings.map((p) => p.slice(10, 23))), P.belly);
  solids.add(skin([rings[rings.length - 1], rings[rings.length - 1].map(() => [0, -1.05, SU27.centre.at(-1)[0] + 0.3])]), P.top);
}

function spine(solids) {
  const rows = smooth(SU27.spine, 4);
  solids.add(skin(rows.map((r) => ring(r))), P.top);
  solids.add(skin([ring(rows[0]).map(() => [0, -0.25, rows[0][0]]), ring(rows[0])]), P.frame);
}

function stinger(solids) {
  const rows = SU27.stinger, [z, r] = rows[rows.length - 1];
  solids.add(lathe(rows, 0, SU27.stingerY), P.top);
  solids.add(lathe([[z, r], [z + 0.02, 0.005]], 0, SU27.stingerY), P.dielectric);
}

function booms(solids) {
  const b = SU27.boom;
  for (const side of [-1, 1]) solids.add(lathe(b.rows, side * b.x, b.y), P.top);
}

export function buildSu27Body(solids) {
  forward(solids);
  sensor(solids);
  extensions(solids);
  centre(solids);
  spine(solids);
  stinger(solids);
  booms(solids);
  star(solids, 0.28, [-0.835, -0.9, 2.6], [0, 0, Math.PI / 2]);
  star(solids, 0.28, [0.835, -0.9, 2.6], [0, 0, -Math.PI / 2]);
}
