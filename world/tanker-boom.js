// The flying boom, built pointing straight aft from the pivot (+Z): the fixed tube with its two
// V-shaped steering vanes, and the sliding tube with its colour bands and the nozzle.
import * as THREE from 'three';
import { TANKER_MODEL as M } from '../config/tanker-model.js';
import { turned, loft, solid, bar } from './tanker-geo.js';

const B = M.boom;

// One vane from the housing out along +X, then tipped up to its side.
function vane(side) {
  const { at, length, chord, angle } = B.vane;
  const a = THREE.MathUtils.degToRad(angle);
  const out = new THREE.Vector3(side * Math.cos(a), Math.sin(a), 0);
  const across = new THREE.Vector3(-Math.sin(a), side * Math.cos(a), 0).multiplyScalar(side); // the vane's "up"
  const section = [[1, 0], [0.6, 0.065], [0.25, 0.09], [0.05, 0.05], [0, 0], [0.05, -0.05], [0.25, -0.09], [0.6, -0.065], [1, 0]];
  const ring = (d, grow, lean) => section.map(([c, t]) => {
    const p = out.clone().multiplyScalar(d).addScaledVector(across, t * chord * grow);
    return [p.x, p.y, at + lean + c * chord * grow];
  });
  const reach = 0.25 + length;
  const rings = [ring(0.22, 1.05, 0), ring(0.55, 1, 0), ring(reach - 0.12, 1, 0.16), ring(reach, 0.86, 0.23), ring(reach + 0.04, 0.5, 0.36)];
  return [
    loft(rings, { hex: M.paint.black, flip: side < 0 }),
    // A pale leading edge and the root fitting.
    bar([out.x * 0.55, out.y * 0.55, at], [out.x * (reach - 0.12), out.y * (reach - 0.12), at + 0.16], 0.022, M.paint.metal),
    bar([out.x * 0.1, out.y * 0.1, at + 0.3], [out.x * 0.5, out.y * 0.5, at + 0.3], 0.085, M.paint.grey, 8),
  ];
}

export function buildBoomFixed() {
  const { grey, dark, metal } = M.paint;
  const last = B.tube[B.tube.length - 1];
  return [
    turned(B.tube.map(([z, r]) => [z, r]), { hex: grey, segments: 18 }),
    solid(new THREE.SphereGeometry(0.21, 14, 10), dark),
    // Joint rings along the tube.
    ...[1.7, 3.9, 6.3].map((z) => turned([[z, 0.2], [z + 0.02, 0.245], [z + 0.1, 0.245], [z + 0.12, 0.2]], { hex: metal, segments: 18 })),
    turned([[last[0], last[1]], [last[0] + 0.02, B.innerRadius + 0.02]], { hex: dark, segments: 18 }), // the mouth
    // The hoist fitting on top and the small lamp under the end that lights the receiver.
    solid(new THREE.BoxGeometry(0.08, 0.14, 0.3), dark, [0, 0.27, 5.4]),
    solid(new THREE.SphereGeometry(0.06, 8, 6), 0xfff2c8, [0, -0.34, 7.85]),
    ...vane(-1), ...vane(1),
  ];
}

export function buildBoomInner() {
  const tip = B.retracted, r = B.innerRadius, parts = [];
  // The bands, each a short length of tube.
  let from = 0.3;
  for (const [to, hex] of B.bands) {
    parts.push(turned([[tip - to, r], [tip - from, r]], { hex, segments: 14 }));
    // A thin dark ring between bands.
    parts.push(turned([[tip - to, r + 0.004], [tip - to + 0.05, r + 0.004]], { hex: M.paint.dark, segments: 14 }));
    from = to;
  }
  // The nozzle: collar, neck and the ball that seats in the receiver.
  const { metal, dark } = M.paint;
  parts.push(turned([[tip - 0.34, r], [tip - 0.3, r + 0.045], [tip - 0.22, r + 0.045], [tip - 0.2, 0.065], [tip - 0.13, 0.065]], { hex: metal, segments: 14 }));
  parts.push(turned([[tip - 0.13, 0.065], [tip - 0.09, 0.095], [tip - 0.04, 0.085], [tip, 0.03], [tip, 0.001]], { hex: dark, segments: 14 }));
  return parts;
}
