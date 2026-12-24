// The KC-135R's fuselage, the belly fairing at the wing, aerials, lamps and the boom's mounting.
import * as THREE from 'three';
import { TANKER_MODEL as M } from '../config/tanker-model.js';
import { loft, solid, bar, uvIn, REGION } from './tanker-geo.js';

const SEGMENTS = 36;
export const NOSE = M.fuselage[0][0], TAIL = M.fuselage[M.fuselage.length - 1][0];

// The fuselage section at z: half width, top and bottom, curved smoothly between the stations.
export function section(z) {
  const s = M.fuselage;
  let i = s.findIndex((p) => p[0] > z) - 1;
  if (i < 0) i = z < s[0][0] ? 0 : s.length - 2;
  const a = s[i], b = s[i + 1], before = s[i - 1] ?? a, after = s[i + 2] ?? b;
  const t = THREE.MathUtils.clamp((z - a[0]) / (b[0] - a[0]), 0, 1);
  // A spline that never overshoots on the long straight middle.
  const at = (k) => {
    const d = b[0] - a[0], slope = (b[k] - a[k]) / d;
    const tangent = (p, q) => {
      const other = (q[k] - p[k]) / (q[0] - p[0] || 1);
      return other * slope <= 0 ? 0 : (2 * other * slope) / (other + slope);
    };
    const m0 = before === a ? slope : tangent(before, a), m1 = after === b ? slope : tangent(b, after);
    const t2 = t * t, t3 = t2 * t;
    return a[k] * (2 * t3 - 3 * t2 + 1) + b[k] * (-2 * t3 + 3 * t2) + d * (m0 * (t3 - 2 * t2 + t) + m1 * (t3 - t2));
  };
  return { half: at(1), top: at(2), bottom: at(3) };
}

function fuselage() {
  const stations = [];
  for (let i = 0; i < M.fuselage.length - 1; i++) {
    const a = M.fuselage[i][0], b = M.fuselage[i + 1][0], steps = Math.max(2, Math.round((b - a) / 1.3));
    for (let k = 0; k < steps; k++) stations.push(a + ((b - a) * k) / steps);
  }
  stations.push(TAIL);
  const rings = stations.map((z) => {
    const { half, top, bottom } = section(z), mid = (top + bottom) / 2, tall = (top - bottom) / 2;
    return Array.from({ length: SEGMENTS + 1 }, (_, i) => {
      const a = (i / SEGMENTS) * Math.PI * 2; // from the top, down the left side first
      return [-Math.sin(a) * half, mid + Math.cos(a) * tall, z, ...uvIn(REGION.body, (z - NOSE) / (TAIL - NOSE), i / SEGMENTS)];
    });
  });
  return loft(rings, { closed: true });
}

// The bulge under the middle that holds the wing roots and the wheels.
function wingFairing() {
  const from = -23.5, to = -9, rings = [];
  for (let k = 0; k <= 16; k++) {
    const z = from + ((to - from) * k) / 16, full = Math.sin(Math.PI * (k / 16)) ** 0.55;
    const half = 1.2 + 1.05 * full, deep = -0.55 - 0.6 * full;
    rings.push(Array.from({ length: 17 }, (_, i) => {
      const a = Math.PI * 0.5 + (i / 16) * Math.PI; // left side, under, right side
      const x = -Math.sin(a) * half, y = 0.15 + Math.cos(a) * (0.15 - deep);
      return [x, y, z, ...uvIn(REGION.body, (z - NOSE) / (TAIL - NOSE), 0.32 + 0.36 * (i / 16))];
    }));
  }
  return loft(rings);
}

export function buildBody() {
  const parts = [fuselage(), wingFairing()];
  const blade = (z, y, tall, long, hex = M.paint.grey) => parts.push(loft([
    [[0.02, y, z], [0.02, y, z + long], [-0.02, y, z + long], [-0.02, y, z], [0.02, y, z]],
    [[0.01, y - tall, z + long * 0.6], [0.01, y - tall, z + long], [-0.01, y - tall, z + long], [-0.01, y - tall, z + long * 0.6], [0.01, y - tall, z + long * 0.6]],
  ], { hex, flip: true }));
  // Blade aerials along the belly, clear of the director lights.
  for (const [z, tall] of [[-29.3, 0.34], [-8.2, 0.42], [-6.1, 0.3], [-4.9, 0.22]]) blade(z, section(z).bottom + 0.03, tall, 0.5);
  blade(-20.0, -1.13, 0.3, 0.55);
  // Red beacon domes, belly and back.
  const dome = () => new THREE.SphereGeometry(0.14, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  parts.push(solid(dome(), 0xb02018, [0, -1.14, -14.5], [Math.PI, 0, 0]));
  parts.push(solid(dome(), 0xb02018, [0, 3.74, -15], [0, 0, 0]));
  // Fuel drain masts and vents under the back end.
  for (const [x, z] of [[-0.5, -6.8], [0.55, -5.6]]) parts.push(bar([x, -0.7, z], [x * 1.05, -0.98, z + 0.28], 0.035, M.paint.metal));
  // The aerial wire from the fin to the back of the flight deck.
  parts.push(bar([0, 3.74, -26], [0, 11.4, 3.6], 0.012, M.paint.dark, 4));
  // The boom's mounting: a yoke under the tail.
  for (const side of [-1, 1]) {
    parts.push(solid(new THREE.BoxGeometry(0.1, 0.42, 0.5), M.paint.dark, [side * 0.3, 0.06, 0]));
    parts.push(solid(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 12), M.paint.metal, [side * 0.37, 0, 0], [0, 0, Math.PI / 2]));
  }
  parts.push(solid(new THREE.BoxGeometry(0.7, 0.14, 0.7), M.paint.grey, [0, 0.26, -0.05], [-0.26, 0, 0]));
  return parts;
}
