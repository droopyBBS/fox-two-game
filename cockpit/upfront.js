// Keypad unit under the HUD: recessed green window, real keys and round buttons.
import * as THREE from 'three';
import { COLORS as C, rounded, cylinder } from './parts.js';
import { section, SPOTS } from './panel-section.js';
import * as face from './faces.js';

export function buildUpfront(solids, decals) {
  const s = section(solids, decals, [0, -0.371, -0.688], [0, 0, 0]);
  s.parent.multiply(new THREE.Matrix4().makeScale(1.07, 1.07, 1.07));
  s.add(rounded(0.19, 0.142, 0.05), C.bezel, [0, 0, -0.025]);

  ['COM1', 'COM2', 'IFF', 'LIST', 'A-A', 'A-G'].forEach((name, i) => {
    const x = -0.07 + i * 0.028;
    s.add(cylinder(0.01, 0.011, 0.018, 16), C.panel, [x, 0.052, 0.009], [Math.PI / 2, 0, 0]);
    s.decal(0.017, 0.017, face.key(name), [x, 0.052, 0.0195], { round: true, density: 3600 });
  });

  s.frame(0, 0.014, 0.148, 0.052, 0.132, 0.042, 0.013, C.panel);
  SPOTS.ded = s.spot(0.132, 0.042, [0, 0.014, 0.012]); // the text window, forward in its frame: live-displays.js

  ['1', '2', '3', 'RCL', '4', '5', '6', 'ENTR', '7', '8', '9', '0'].forEach((name, i) => {
    const x = -0.049 + (i % 4) * 0.027, y = -0.026 - Math.floor(i / 4) * 0.018;
    s.add(rounded(0.022, 0.015, 0.018, 0.003), C.black, [x, y, 0.009]);
    s.decal(0.019, 0.012, face.key(name), [x, y, 0.0195], { density: 3600 });
  });
  for (const y of [-0.028, -0.046, -0.064]) {
    s.add(cylinder(0.007, 0.008, 0.016, 12), C.black, [0.07, y, 0.008], [Math.PI / 2, 0, 0]);
  }
  // Thumb wheels on each side.
  for (const x of [-0.092, 0.092]) {
    for (const y of [0.022, -0.043]) {
      if (x > 0 && y > 0) continue; // the HUD SYM wheel turns: start-switches.js
      s.add(cylinder(0.018, 0.018, 0.012, 20), 0xb9ad8c, [x, y, 0], [0, 0, Math.PI / 2]);
    }
  }
}
