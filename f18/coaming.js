// The glareshield: the anti-glare deck with its lip over the panel, the hood that wraps down round
// both ends of it, and what hangs on it: the light box above the keypad, the standby compass on the
// right and the striped canopy jettison handle on the left.
import * as THREE from 'three';
import { rounded, cylinder } from '../cockpit/parts.js';
import { HORNET as C, COAMING } from './cockpit-numbers.js';
import { at } from './panel-kit.js';
import { sheet, T, R } from './panel-faces.js';

// A flat piece of dark deck with the given outline (x, distance ahead of the eye). slope: how far
// it falls per metre ahead past z -0.95, so the deck can run down to the windscreen.
function deck(solids, outline, slope = 0) {
  const shape = new THREE.Shape();
  outline.forEach(([x, z], i) => (i ? shape.lineTo(x, z) : shape.moveTo(x, z)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.016, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 });
  g.rotateX(-Math.PI / 2); // shape y becomes -z
  if (slope) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.min(0, p.getZ(i) - COAMING.flatTo) * slope);
  }
  solids.add(g, C.hood, [0, COAMING.height, 0]);
}

// The front of the hood: one padded arch over the panel that sweeps down round both ends. Its
// underside stays at the old lip's height so the knobs along the tops of the displays show.
function hood(solids) {
  const s = new THREE.Shape();
  s.moveTo(-0.372, -0.47);
  s.lineTo(-0.372, -0.34);
  s.quadraticCurveTo(-0.37, -0.278, -0.3, -0.27);
  s.quadraticCurveTo(0, -0.256, 0.3, -0.27);
  s.quadraticCurveTo(0.37, -0.278, 0.372, -0.34);
  s.lineTo(0.372, -0.47);
  s.lineTo(0.336, -0.47);
  s.lineTo(0.336, -0.34);
  s.quadraticCurveTo(0.334, -0.288, 0.29, -0.284);
  s.lineTo(-0.29, -0.284);
  s.quadraticCurveTo(-0.334, -0.288, -0.336, -0.34);
  s.lineTo(-0.336, -0.47);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.058, curveSegments: 10, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.008, bevelSegments: 3 });
  solids.add(g, C.hood, [0, 0, -0.712]);
}

export function buildCoaming(solids, decals) {
  const { half, flatFrom, flatTo, slopeTo, slopeDrop } = COAMING;
  const a = -flatFrom, b = -flatTo, c = -slopeTo; // distances ahead of the eye
  deck(solids, [[-half, a], [half, a], [half, b], [-half, b]]);
  const slope = slopeDrop / (c - b);
  deck(solids, [[-half, b], [half, b], [half * 0.85, (b + c) / 2], [0.1, c], [-0.1, c], [-half * 0.85, (b + c) / 2]], slope);
  hood(solids);
  // Light box on the lip above the up-front control (GO and NO GO).
  solids.add(rounded(0.15, 0.018, 0.026, 0.004), 0x2b2e31, [0, -0.272, -0.644]);
  for (const [x, color] of [[0.046, 0x1f7a34], [0.06, 0xb89a1c]]) solids.add(cylinder(0.0045, 0.0045, 0.004, 12), color, [x, -0.272, -0.63], [Math.PI / 2, 0, 0]);
  // Standby compass.
  solids.add(rounded(0.052, 0.032, 0.03, 0.006), C.black, [0.358, -0.352, -0.63]);
  at(solids, decals, 0.358, -0.352, -0.6145).decal(0.042, 0.018, sheet(0.042, 0.018, '#101214', [
    T('33   N   3', 0, 0.002, 0.007), R(0, -0.006, 0.001, 0.005, '#e6e6e0'),
  ]), [0, 0, 0], { density: 3400 });
  // Canopy jettison handle: a yellow bar with black bands.
  for (let i = 0; i < 9; i++) solids.add(rounded(0.017, 0.0125, 0.017, 0.003), i % 2 ? 0x111111 : 0xd8b21a, [-0.352, -0.455 - i * 0.012, -0.632 + i * 0.001]);
  solids.add(cylinder(0.014, 0.014, 0.02, 12), 0xd8b21a, [-0.352, -0.565, -0.632], [Math.PI / 2, 0, 0]);
}
