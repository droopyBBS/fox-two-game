// Four CFM56 engines on their pylons: fat fan cowl with a bright lip, fan and spinner in the
// mouth, narrower core behind and the pointed exhaust plug.
import * as THREE from 'three';
import { TANKER_MODEL as M } from '../config/tanker-model.js';
import { turned, loft, solid, panel } from './tanker-geo.js';

function engine() {
  const r = M.engine.radius, { grey, metal, hot, dark, black } = M.paint;
  const parts = [
    turned([[0.3, r * 0.985], [0.8, r], [1.7, r * 0.975], [2.75, r * 0.85]], { hex: grey }),     // fan cowl
    turned([[0, r * 0.87], [0.04, r * 0.93], [0.14, r * 0.965], [0.3, r * 0.985]], { hex: metal }), // lip
    turned([[0, r * 0.87], [0.1, r * 0.81], [0.75, r * 0.8]], { hex: 0x6b7077, inside: true }),     // inlet duct
    turned([[2.75, r * 0.85], [2.75, r * 0.79]], { hex: dark }),                                    // fan exit lip
    turned([[2.3, r * 0.6], [2.75, r * 0.79]], { hex: black, inside: true }),                       // fan exit duct
    turned([[2.3, r * 0.6], [2.9, r * 0.62], [3.9, r * 0.45]], { hex: 0x6e7278 }),                  // core cowl
    turned([[3.9, r * 0.45], [3.9, r * 0.36]], { hex: black }),
    turned([[3.6, r * 0.33], [3.95, r * 0.34], [M.engine.length, 0.04]], { hex: hot }),             // exhaust plug
    solid(new THREE.CircleGeometry(r * 0.81, 24), black, [0, 0, 0.78], [0, Math.PI, 0]),
    turned([[0.3, 0.02], [0.5, r * 0.17], [0.76, r * 0.25]], { hex: 0xb8bcc0 }),                   // spinner
  ];
  for (let k = 0; k < 24; k++) { // fan blades
    const a = (k / 24) * Math.PI * 2, at = (d, turn) => [Math.cos(a + turn) * r * d, Math.sin(a + turn) * r * d, 0];
    const lift = (p, z) => [p[0], p[1], z];
    parts.push(panel([lift(at(0.22, -0.05), 0.7), lift(at(0.22, 0.09), 0.76), lift(at(0.79, 0.14), 0.75), lift(at(0.79, -0.02), 0.66)], 0x50555c));
  }
  return parts;
}

export function buildEngines() {
  const parts = [], w = M.wing;
  for (const side of [-1, 1]) {
    for (const at of M.engines) {
      for (const g of engine()) { g.translate(side * at.x, at.y, at.z); parts.push(g); }
      // The pylon: from the top of the cowl up and back to under the wing.
      const station = at.x <= w.kink.x ? [w.root, w.kink] : [w.kink, w.tip];
      const t = (at.x - station[0].x) / (station[1].x - station[0].x);
      const wing = (k) => THREE.MathUtils.lerp(station[0][k], station[1][k], t);
      const x = side * at.x, top = wing('y') - wing('thick') * 0.2, front = wing('z'), low = at.y + M.engine.radius * 0.8;
      const ring = (dx) => [[x + dx, low, at.z + 0.9], [x + dx, low - 0.1, at.z + 3.6], [x + dx, top - 0.1, front + wing('chord') * 0.45], [x + dx, top, front + 0.1]];
      const l = ring(-0.11), r = ring(0.11);
      parts.push(loft([[...l, l[0]], [...r, r[0]]], { hex: M.paint.grey }));
      parts.push(panel([...l].reverse(), M.paint.grey), panel(r, M.paint.grey));
    }
  }
  return parts;
}
