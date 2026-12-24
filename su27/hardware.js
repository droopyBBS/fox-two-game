// The small solid things on the Su-27's consoles and walls: keys with painted legends, toggles,
// rotary knobs, red guards and ribbed hoses. Looks only.
import * as THREE from 'three';
import { TOP } from '../config/su27-layout.js';
import { block, cylinder, rounded, tube } from '../cockpit/parts.js';
import { sheet, INK } from './panel-kit.js';

export const FLAT = [-Math.PI / 2, 0, 0];
const METAL = 0xbcc2c5, KEY = 0x2a2e30;

// A box with its sides sloping in to the top (or front): reads as a bevelled edge for a few
// triangles, where a rounded box costs hundreds.
export function bevel(w, h, d, slope = 0.0022) {
  const g = new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).toNonIndexed();
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const top = p.getY(i) > 0 ? slope : 0;
    p.setXYZ(i, p.getX(i) * (w - 2 * top), p.getY(i) * h, p.getZ(i) * (d - 2 * top));
  }
  g.computeVertexNormals();
  return g;
}

// Keys are remembered and their legends painted last, so they pack tightly after the big faces.
export function createKeys(solids, atlas) {
  const legends = [];
  return {
    // A square key on a console top. edge: a coloured rim.
    key(x, z, w, d, label, edge) {
      if (edge) solids.add(block(w + 0.004, 0.005, d + 0.004), edge, [x, TOP + 0.0035, z]);
      solids.add(bevel(w, 0.012, d), KEY, [x, TOP + 0.005, z]);
      if (label) legends.push([x, z, w - 0.0035, d - 0.0035, String(label)]);
    },
    paint() {
      for (const [x, z, w, d, label] of legends) {
        sheet(atlas, { left: x - w / 2, right: x + w / 2, top: z - d / 2, bottom: z + d / 2 }, [x, TOP + 0.0113, z], FLAT, (c) => {
          c.fill(x, z, w, d, '#1d2022');
          const lines = label.split(' ');
          lines.forEach((t, i) => c.text(t, x, z + (i - (lines.length - 1) / 2) * d * 0.44, d * (lines.length > 1 ? 0.4 : 0.62), INK, w * 0.95));
        }, 2400);
      }
    },
  };
}

// A toggle standing on a console top, leaning back, with its tip colour.
export function toggle(solids, x, z, tip = 0x3a86d8, lean = 0.4) {
  solids.add(cylinder(0.0062, 0.0068, 0.0035, 10), 0x9aa1a4, [x, TOP + 0.0018, z]);
  solids.add(cylinder(0.0024, 0.0032, 0.017, 8), METAL, [x, TOP + 0.01, z + Math.sin(lean) * 0.006], [lean, 0, 0]);
  solids.add(cylinder(0.0042, 0.0036, 0.007, 8), tip, [x, TOP + 0.02, z + Math.sin(lean) * 0.014], [lean, 0, 0]);
}
// A rotary knob on a console top: skirt, fluted body, white pointer turned by `turn`.
export function knob(solids, x, z, r = 0.01, turn = 0, colour = 0x202426) {
  solids.add(cylinder(r * 1.22, r * 1.3, 0.004, 16), 0x3b4245, [x, TOP + 0.002, z]);
  solids.add(cylinder(r * 0.82, r, 0.014, 10), colour, [x, TOP + 0.011, z], [0, turn, 0]);
  solids.add(block(r * 0.28, 0.0016, r * 1.25), 0xeef0e8, [x - Math.sin(turn) * r * 0.3, TOP + 0.0185, z - Math.cos(turn) * r * 0.3], [0, turn, 0]);
}
// A red hinged guard, shut over its switch.
export function guard(solids, x, z) {
  solids.add(bevel(0.016, 0.016, 0.026, 0.003), 0xc23a2c, [x, TOP + 0.009, z]);
  solids.add(cylinder(0.002, 0.002, 0.018, 6), METAL, [x, TOP + 0.004, z - 0.014], [0, 0, Math.PI / 2]);
}
// A hose or cable through points, ribbed if `ribs` rings are asked for.
export function hose(solids, points, radius, colour, ribs = 0, segments = 40) {
  solids.add(tube(points, radius, segments), colour);
  if (!ribs) return;
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const q = new THREE.Quaternion(), e = new THREE.Euler(), z = new THREE.Vector3(0, 0, 1);
  for (let i = 1; i < ribs; i++) {
    const at = curve.getPointAt(i / ribs);
    e.setFromQuaternion(q.setFromUnitVectors(z, curve.getTangentAt(i / ribs)));
    solids.add(new THREE.TorusGeometry(radius * 1.02, radius * 0.22, 4, 8), colour, at.toArray(), [e.x, e.y, e.z]);
  }
}
