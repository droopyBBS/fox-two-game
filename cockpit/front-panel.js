// Glareshield and instrument panel, laid out like the newest F-16 version (large screen
// between the knees). The whole panel is one flat face; screens sit down inside raised
// surrounds, and buttons, keys and switches stand out from it.
import * as THREE from 'three';
import { COLORS as C, rounded, cylinder, tube } from './parts.js';
import { section, SPOTS } from './panel-section.js';
import { buildUpfront } from './upfront.js';
import { CENTRE } from './centre-screen.js';
import * as face from './faces.js';

export function buildFrontPanel(solids, decals) {
  // Back plate, set well behind the instruments.
  solids.add(rounded(0.68, 0.34, 0.02), C.panel, [0, -0.47, -0.765]);
  for (const side of [-1, 1]) solids.add(rounded(0.17, 0.3, 0.02), C.panel, [side * 0.38, -0.47, -0.755]);
  // Deep footwell behind the knees.
  solids.add(rounded(0.92, 0.55, 0.02), C.black, [0, -0.88, -1.09]);
  for (const side of [-1, 1]) solids.add(rounded(0.03, 0.34, 0.42), C.panel, [side * 0.125, -0.79, -0.9]);

  buildGlareshield(solids);
  for (const side of [-1, 1]) {
    const s = section(solids, decals, [side * 0.092, -0.455, -0.715], [0, 0, 0]);
    s.add(rounded(0.265, 0.32, 0.024), C.face, [side * 0.133, 0, -0.012]);
    screen(s, side);
    above(s, side);
    if (side < 0) leftSwitches(s);
    else rightGauges(s);
  }
  solids.add(rounded(0.19, 0.19, 0.024), C.face, [0, -0.39, -0.729]); // behind the keypad
  buildUpfront(solids, decals);
  centreScreen(solids, decals);
}

// Rounded hood with a lip that overhangs the instruments.
function buildGlareshield(solids) {
  const hood = new THREE.Shape();
  hood.moveTo(-0.34, 0.667);
  hood.quadraticCurveTo(0, 0.652, 0.34, 0.667);
  hood.quadraticCurveTo(0.34, 0.77, 0.17, 0.91);
  hood.lineTo(-0.17, 0.91);
  hood.quadraticCurveTo(-0.34, 0.77, -0.34, 0.667);
  const shape = new THREE.ExtrudeGeometry(hood, {
    depth: 0.016, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3,
  });
  shape.rotateX(-Math.PI / 2); // shape y becomes -z
  solids.add(shape, C.hood, [0, -0.28, 0]);
  // Pale edge along the lip.
  solids.add(tube([[-0.34, -0.272, -0.668], [0, -0.272, -0.655], [0.34, -0.272, -0.668]], 0.0035), C.bezel);
}

// Square screen, deep in its surround, with 20 real buttons.
function screen(s, side) {
  const x = side * 0.096, y = 0.01;
  s.frame(x, y, 0.142, 0.144, 0.1, 0.1, 0.026, C.bezel);
  s.frame(x, y, 0.108, 0.108, 0.098, 0.098, 0.009, C.black);
  // Left: the stores page (live-displays.js), forward of the lip like the right one (pod-screen.js).
  if (side < 0) SPOTS.sms = s.spot(0.1, 0.1, [x, y, 0.023]);
  for (let i = -2; i <= 2; i++) {
    for (const edge of [-1, 1]) {
      s.button(x + i * 0.019, y + edge * 0.061, 0.026);
      s.button(x + edge * 0.06, y + i * 0.019, 0.026);
    }
  }
}

// Warning scope (left) or stand-by display (right), and the slanted row of warning lights.
function above(s, side) {
  const x = side * 0.05, y = 0.114;
  s.frame(x, y, 0.076, 0.058, 0.056, 0.046, 0.022, C.black);
  if (side < 0) SPOTS.rwr = s.spot(0.044, 0.044, [x, y, 0.004]);
  else SPOTS.standby = s.spot(0.056, 0.046, [x, y, 0.012]); // forward, so the surround hides less

  const tilt = side * 0.6;
  const cx = side * 0.232, cy = 0.118;
  s.add(rounded(0.042, 0.15, 0.05, 0.014), C.black, [cx, cy, 0.012], [0, 0, tilt]);
  for (let i = 0; i < 4; i++) {
    const up = -0.045 + i * 0.03;
    s.add(rounded(0.024, 0.026, 0.012, 0.003), C.grey,
      [cx - Math.sin(tilt) * up, cy + Math.cos(tilt) * up, 0.04], [0, 0, tilt]);
  }
}

// Arming switches. Higher than they look on the real panel would need, to keep them clear of the
// gear handle below (tests/gear-reach.test.mjs): move them with their touch points (config/switches.js).
function leftSwitches(s) {
  s.add(rounded(0.064, 0.175, 0.012, 0.003), C.panel, [-0.2, 0.013, 0.006]);
  s.decal(0.058, 0.17, face.armPanel(), [-0.2, 0.013, 0.0135]);
  // Kept low, so neither hides an arming switch's label from the pilot's eye.
  s.add(rounded(0.024, 0.02, 0.014, 0.004), C.red, [-0.2, 0.067, 0.019], [0.3, 0, 0]);
  s.add(cylinder(0.008, 0.008, 0.005, 12), C.red, [-0.19, 0.008, 0.016], [Math.PI / 2, 0, 0]);
  // The LASER ARM and MASTER ARM levers move: arm-switches.js.
}

// Five small engine gauges, each in its own housing.
function rightGauges(s) {
  [['OIL-PSI', '55'], ['FLOW-PPH', '85'], ['RPM-%', '88'], ['TEMP-C', '830'], ['NOZ-%', '19']].forEach(([name, value], i) => {
    const y = 0.062 - i * 0.033;
    s.frame(0.2, y, 0.056, 0.031, 0.048, 0.027, 0.016, C.black);
    // The live readings are drawn by start-switches.js.
  });
}

// Large centre screen, tilted, with side buttons. The readout sits on its bottom strip.
function centreScreen(solids, decals) {
  const s = section(solids, decals, CENTRE.position, CENTRE.rotation);
  s.add(rounded(0.204, 0.25, 0.03), C.black, [0, -0.12, -0.016]);
  s.frame(0, -0.12, 0.204, 0.25, 0.156, 0.22, 0.024, C.face);
  s.frame(0, -0.12, 0.16, 0.224, 0.15, 0.214, 0.009, C.black);
  s.decal(0.152, 0.146, face.mapScreen(), [0, -0.083, 0.004], { glow: 'mfd' });
  s.decal(0.152, 0.07, face.storesStrip(), [0, -0.19, 0.004], { glow: 'mfd' });
  for (let i = 0; i < 9; i++) {
    for (const x of [-0.09, 0.09]) s.button(x, -0.025 - i * 0.024, 0.024);
  }
  for (let i = -2; i <= 2; i++) {
    for (const y of [-0.003, -0.237]) s.button(i * 0.028, y, 0.024, 0.014, 0.007);
  }
}
