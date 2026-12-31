// The A-10C's front panel: the painted face, the two display surrounds, the flight instruments'
// cases and the warning scope. The sides and centre column are panel-left.js, panel-right.js and
// panel-centre.js; what stands on the glareshield is glareshield.js. Faces are painted
// (panel-kit.js); bezels, rims, keys and handles stand out from them.
import * as THREE from 'three';
import { PANEL, MFCD, GAUGES } from '../config/a10-layout.js';
import { block, cylinder, rounded } from '../cockpit/parts.js';
import { sheet } from './panel-kit.js';
import { paintDials } from './dials.js';
import { housing, knob, BEZEL, BUTTON, BLACK, CASE } from './panel-shapes.js';
import { paintLeft, leftHardware } from './panel-left.js';
import { paintCentre, centreHardware } from './panel-centre.js';
import { paintRight, rightHardware } from './panel-right.js';
import { buildA10Glareshield } from './glareshield.js';

// The painted face of the whole panel.
function paint(c) {
  c.fill(0, -0.495, 0.73, 0.36, '#6f757a'); // grey structure between the black units
  c.panel(...MFCD.left, 0.17, 0.168);
  c.panel(...MFCD.right, 0.17, 0.168);
  c.panel(-0.127, -0.392, 0.082, 0.15);
  c.panel(-0.144, -0.537, 0.118, 0.122);
  c.panel(0.126, -0.402, 0.086, 0.174);
  paintCentre(c);
  paintLeft(c);
  paintRight(c);
  paintDials(c);
  c.text('STEERING', GAUGES.airspeed[0] + 0.028, -0.467, 0.0034, '#2f6b45');
}

// A colour display's surround: four raised sides round a dark lip, five keys each, and the corner
// rockers with their names.
function surround(solids, decals, [x, y]) {
  const half = MFCD.bezel / 2, open = MFCD.screen / 2, border = half - open;
  for (const s of [-1, 1]) {
    solids.add(block(MFCD.bezel, border, 0.015), BEZEL, [x, y + s * (open + border / 2), PANEL + 0.0075]);
    solids.add(block(border, MFCD.screen, 0.015), BEZEL, [x + s * (open + border / 2), y, PANEL + 0.0075]);
    solids.add(block(MFCD.screen + 0.004, 0.002, 0.018), BLACK, [x, y + s * open, PANEL + 0.009]); // the lip, proud of the bezel's inner face
    solids.add(block(0.002, MFCD.screen + 0.004, 0.018), BLACK, [x + s * open, y, PANEL + 0.009]);
    for (let i = -2; i <= 2; i++) {
      solids.add(block(0.0105, 0.0105, 0.006), BUTTON, [x + i * 0.022, y + s * (open + border / 2 + 0.001), PANEL + 0.017]);
      solids.add(block(0.0105, 0.0105, 0.006), BUTTON, [x + s * (open + border / 2 + 0.001), y + i * 0.022, PANEL + 0.017]);
    }
  }
  for (const [sx, sy, name] of [[-1, 1, 'ADJ'], [1, 1, 'DSP'], [-1, -1, 'CON'], [1, -1, 'BRT']]) {
    const at = [x + sx * (half - 0.0075), y + sy * (half - 0.021)];
    solids.add(rounded(0.012, 0.022, 0.007, 0.002), CASE, [...at, PANEL + 0.0175]);
    sheet(decals, { left: -0.0055, right: 0.0055, top: 0.0095, bottom: -0.0095 }, [...at, PANEL + 0.0212], [0, 0, 0], (c) => {
      c.fill(0, 0, 0.011, 0.019, '#2c2f33');
      c.text('+', 0, 0.0062, 0.0055);
      c.text(name, 0, 0, 0.0042);
      c.text('-', 0, -0.0062, 0.0055);
    });
  }
}

function hardware(solids, decals) {
  surround(solids, decals, MFCD.left);
  surround(solids, decals, MFCD.right);
  for (const name of ['airspeed', 'climb', 'altimeter']) housing(solids, GAUGES[name], GAUGES[name][2] + 0.005, 0.009);
  // The warning scope: a square case with a thin ring round the glass, and the INT knob.
  const [rx, ry, rr] = GAUGES.rwr;
  housing(solids, GAUGES.rwr, rr + 0.0065, 0.007);
  solids.add(new THREE.TorusGeometry(rr + 0.0008, 0.0014, 4, 32), BEZEL, [rx, ry, PANEL + 0.0024]);
  solids.add(cylinder(0.0046, 0.005, 0.008, 10), BLACK, [rx - 0.029, ry + 0.026, PANEL + 0.011], [Math.PI / 2, 0, 0]);
  knob(solids, 0.094, -0.478, 0.0055, BEZEL, PANEL + 0.009, 0.008); // the altimeter's setting knob
  // Nose wheel steering light above the airspeed indicator's foot.
  solids.add(block(0.02, 0.007, 0.006), CASE, [GAUGES.airspeed[0] + 0.028, -0.4665, PANEL + 0.0015]);
}

export function buildA10Panel(solids, decals) {
  const area = { left: -0.362, right: 0.362, top: -0.316, bottom: -0.674 };
  sheet(decals, area, [0, (area.top + area.bottom) / 2, PANEL], [0, 0, 0], paint);
  hardware(solids, decals);
  leftHardware(solids);
  centreHardware(solids, decals);
  rightHardware(solids);
  buildA10Glareshield(solids, decals);
}
