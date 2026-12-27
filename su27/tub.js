// Everything below the sills, so nowhere in the cockpit shows daylight: the forward side walls, the
// bulkhead and deck ahead of the panel, and the footwell with its ribbed trays, studded pedals,
// stick casting, ducts and wiring. Colours are light because the footwell's shading is deep.
import { block, cylinder, rounded } from '../cockpit/parts.js';
import { rod } from './rod.js';
import { hose, bevel } from './hardware.js';

const WALL = 0x7f9a9c, DARK = 0x222628, TRAY = 0xb9bfb4, RIB = 0xdde0d6, METAL = 0xd2d6d8, GREEN = 0x6faa74, HOSE = 0x77797a;
const DECK = -0.505, FLOOR = -1.14;

export function buildSu27Tub(solids) {
  for (const s of [-1, 1]) {
    // The side walls close in towards the nose.
    const dx = 0.13, dz = 0.51, turn = Math.atan2(dx, dz) * s;
    solids.add(block(0.018, DECK - FLOOR, Math.hypot(dx, dz)), WALL, [s * 0.405, (DECK + FLOOR) / 2, -0.995], [0, turn, 0]);
    footwell(solids, s);
  }
  aft(solids);
  // The bulkhead with its boxes, and the black deck that runs forward under the coaming.
  solids.add(block(0.72, DECK - FLOOR, 0.03), WALL, [0, (DECK + FLOOR) / 2, -1.26]);
  for (const [x, y, w, h] of [[-0.23, -0.74, 0.11, 0.13], [0.2, -0.7, 0.14, 0.09], [0.24, -0.9, 0.08, 0.14], [0, -0.68, 0.12, 0.1], [-0.05, -0.93, 0.16, 0.07]]) {
    solids.add(bevel(w, h, 0.07, 0.006), 0x9aacae, [x, y, -1.21]);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) solids.add(cylinder(0.006, 0.006, 0.006, 8), METAL, [x + sx * (w / 2 - 0.012), y + sy * (h / 2 - 0.012), -1.172], [Math.PI / 2, 0, 0]);
  }
  // The strips overlap: every other one sits 1 mm lower, or their shared faces flicker.
  [[0.9, -0.805], [0.85, -0.93], [0.79, -1.06], [0.74, -1.17]].forEach(([w, z], i) => solids.add(block(w, 0.012, 0.14), DARK, [0, DECK - (i % 2) * 0.001, z]));

  // The stick's green floor casting, bolted down, and the push rods under the panel.
  solids.add(rounded(0.12, 0.05, 0.19, 0.015), GREEN, [0, -1.1, -0.37]);
  solids.add(rounded(0.07, 0.035, 0.32, 0.01), GREEN, [0, -1.115, -0.6]);
  for (const x of [-0.045, 0.045]) for (const z of [-0.445, -0.3]) solids.add(cylinder(0.009, 0.009, 0.012, 8), METAL, [x, -1.072, z]);
  solids.add(cylinder(0.085, 0.105, 0.045, 24), 0x2b2e30, [0, -1.075, -0.36]);
  rod(solids, [-0.03, -1.09, -0.42], [-0.06, -0.86, -0.95], 0.011, METAL);
  rod(solids, [0.03, -1.09, -0.42], [0.07, -0.8, -1.0], 0.008, GREEN);
  rod(solids, [-0.28, -0.99, -1.05], [0.28, -0.99, -1.05], 0.016, METAL);
  for (let i = 0; i < 4; i++) {
    const x = -0.11 + i * 0.07;
    hose(solids, [[x, DECK - 0.03, -0.76], [x + 0.03, -0.68, -0.92], [x - 0.02, -0.82, -1.1], [x + 0.06 * (i - 1.5), -1.05, -1.2]], 0.009 + (i % 2) * 0.004, i % 2 ? HOSE : 0x35393a, i % 2 ? 26 : 0, 26);
  }
}

// Beside and behind the seat: the walls aft of the consoles, a box shelf each side, and the deck
// behind the rear wall with the canopy's hinge gear.
function aft(solids) {
  for (const s of [-1, 1]) {
    solids.add(block(0.018, DECK + 0.02 - FLOOR, 0.5), WALL, [s * 0.4705, (DECK + 0.02 + FLOOR) / 2, 0.57]);
    solids.add(block(0.2, 0.3, 0.5), 0x66898d, [s * 0.36, -0.95, 0.55]);
    for (const z of [0.43, 0.6]) {
      solids.add(bevel(0.14, 0.05, 0.13, 0.006), DARK, [s * 0.365, -0.775, z]);
      for (const dx of [-0.04, 0, 0.04]) solids.add(cylinder(0.011, 0.012, 0.012, 10), METAL, [s * (0.365 + dx), -0.745, z]);
    }
    hose(solids, [[s * 0.45, -0.52, 0.34], [s * 0.42, -0.62, 0.55], [s * 0.36, -0.72, 0.74], [s * 0.25, -0.7, 0.78]], 0.018, 0x35393a, 22);
  }
  solids.add(block(0.95, 0.02, 0.62), 0x55696d, [0, DECK - 0.01, 1.1]);
  for (const [x, z, w, d] of [[-0.27, 0.95, 0.2, 0.18], [0.25, 1.0, 0.24, 0.22], [0, 1.22, 0.3, 0.14]]) solids.add(bevel(w, 0.05, d, 0.008), DARK, [x, DECK + 0.015, z]);
  for (const x of [-0.14, 0.14]) rod(solids, [x, DECK + 0.02, 0.86], [x, DECK + 0.02, 1.34], 0.014, METAL);
}

function footwell(solids, s) {
  const x = s * 0.165;
  solids.add(rounded(0.14, 0.014, 0.66, 0.005), TRAY, [x, -1.11, -0.6]);
  for (const dx of [-0.045, -0.015, 0.015, 0.045]) solids.add(bevel(0.011, 0.008, 0.5, 0.002), RIB, [x + dx, -1.1, -0.55]);
  for (const dx of [-0.068, 0.068]) solids.add(block(0.01, 0.028, 0.662), METAL, [x + dx, -1.098, -0.6]);
  for (let z = -0.9; z < -0.28; z += 0.12) for (const dx of [-0.068, 0.068]) solids.add(cylinder(0.0045, 0.0045, 0.005, 8), DARK, [x + dx, -1.082, z]);

  // The pedal: a studded plate with a toe lip and a heel bar, hung on its crank.
  const px = s * 0.17, tilt = -0.6;
  const on = (dx, up, out) => [px + dx, -1.015 + up * Math.cos(tilt) - out * Math.sin(tilt), -0.72 + up * Math.sin(tilt) + out * Math.cos(tilt)];
  solids.add(bevel(0.098, 0.125, 0.018, 0.004), METAL, on(0, 0, 0), [tilt, 0, 0]);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) solids.add(block(0.008, 0.008, 0.006), 0x3a3f42, on(-0.03 + i * 0.02, -0.042 + j * 0.017, 0.011), [tilt, 0, Math.PI / 4]);
  solids.add(rounded(0.104, 0.016, 0.03, 0.006), RIB, on(0, 0.066, 0.008), [tilt, 0, 0]);
  solids.add(cylinder(0.008, 0.008, 0.12, 10), DARK, on(0, -0.068, 0.014), [0, 0, Math.PI / 2]);
  rod(solids, on(0, 0, -0.02), [px, -1.09, -0.86], 0.014, 0x54595c);
  rod(solids, [px - s * 0.05, -1.09, -0.86], [px + s * 0.07, -1.09, -0.86], 0.011, METAL);

  // The inner face of the console: a kick plate, a small box, clips and a bundle of wires.
  solids.add(bevel(0.008, 0.17, 0.3, 0.002), 0x93abad, [s * 0.245, -0.92, -0.36]);
  for (const y of [-0.85, -0.99]) for (const z of [-0.49, -0.36, -0.23]) solids.add(cylinder(0.005, 0.005, 0.005, 8), METAL, [s * 0.239, y, z], [0, 0, Math.PI / 2]);
  solids.add(bevel(0.022, 0.055, 0.085, 0.004), DARK, [s * 0.236, -0.83, -0.52]);
  hose(solids, [[s * 0.243, -0.775, 0.1], [s * 0.238, -0.8, -0.2], [s * 0.232, -0.86, -0.5], [s * 0.27, -0.9, -0.75], [s * 0.34, -0.78, -1.0]], 0.011, 0x2c2f30);
  hose(solids, [[s * 0.245, -0.79, 0.1], [s * 0.236, -0.83, -0.22], [s * 0.234, -1.02, -0.52], [s * 0.3, -1.05, -0.9]], 0.007, 0x587a56);
  // A ribbed air duct low on the outer wall.
  hose(solids, [[s * 0.34, -0.76, -0.76], [s * 0.32, -0.88, -0.87], [s * 0.3, -1.02, -0.96], [s * 0.24, -1.09, -1.12]], 0.022, 0x55595b, 26, 26);
}
