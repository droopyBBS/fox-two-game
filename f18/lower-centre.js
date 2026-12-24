// The centre pedestal under the MPCD, between the knees: the ECM jettison button in its striped
// guard, the ECM mode knob, the chaff and flare readout and the cabin pressure altimeter.
import { BOX, COLOR } from './panel-numbers.js';
import { at, printed, knob, push, cylinder } from './panel-kit.js';
import { T, R, GREEN } from './panel-faces.js';
import { dialFace } from './dial-faces.js';

export function buildLowerCentre(solids, decals) {
  const [x0, x1, y0, y1] = BOX.lower;
  const s = at(solids, decals, (x0 + x1) / 2, (y0 + y1) / 2);
  printed(s, 0, 0, x1 - x0, y1 - y0, '#1b1d20', [
    R(-0.056, 0.022, 0.036, 0.036, '#d8b21a'), R(-0.056, 0.022, 0.028, 0.028, '#111111'),
    T('ECM JETT', -0.056, 0.031, 0.0042), T('JETT', -0.056, 0.0115, 0.0038),
    T('ECM', -0.008, 0.036, 0.0045), T('REC  BIT  STBY  XMIT', -0.008, 0.006, 0.003),
    R(0.048, 0.022, 0.058, 0.022, '#06100a'), T('CH 60  FL 30', 0.048, 0.022, 0.006, GREEN),
    T('CABIN ALT', 0.048, -0.004, 0.0042), T('DISPENSER', -0.04, -0.012, 0.004), T('BYPASS', -0.04, -0.019, 0.004),
  ], 3200);
  push(s, -0.056, 0.022, 0.014, 0.012, COLOR.bezel, 0.004);
  knob(s, -0.008, 0.021, 0.008, 0.013, undefined, 0.4, 0.004);
  knob(s, -0.04, -0.033, 0.0055, 0.01, undefined, -0.4, 0.004);
  s.add(cylinder(0.021, 0.021, 0.007, 24), COLOR.bezel, [0.048, -0.024, 0.0075], [Math.PI / 2, 0, 0]);
  s.decal(0.035, 0.035, dialFace({ labels: ['0', '10', '20', '30', '40', '50'], from: -135, to: 135, needle: 0.12, minor: 1 }), [0.048, -0.024, 0.0113], { round: true, density: 3200 });
}
