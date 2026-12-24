// The HUD control panel between the up-front control and the MPCD: symbol reject, brightness
// (live, panel-knobs.js), day/night, black level, video and balance on the top row; angle of attack
// indexer brightness, altitude source and attitude source below.
import { BOX } from './panel-numbers.js';
import { at, printed, knob, flick } from './panel-kit.js';
import { T } from './panel-faces.js';

export function buildHudPanel(solids, decals) {
  const [x0, x1, y0, y1] = BOX.hudPanel;
  const s = at(solids, decals, (x0 + x1) / 2, (y0 + y1) / 2);
  const top = 0.015, low = -0.017;
  printed(s, 0, 0, x1 - x0, y1 - y0, '#1b1d20', [
    T('NORM', -0.068, top + 0.0145, 0.0038), T('REJ 2', -0.068, top - 0.0135, 0.0038),
    T('BRT', -0.04, top + 0.0145, 0.0042), T('DAY', -0.012, top + 0.0145, 0.0038), T('NIGHT', -0.012, top - 0.0135, 0.0038),
    T('BLK LVL', 0.015, top + 0.0145, 0.0038), T('W/B', 0.041, top + 0.0145, 0.0038), T('VID', 0.069, top - 0.0135, 0.0038),
    T('BAL', 0.069, top + 0.0145, 0.0042),
    T('AOA', -0.04, low + 0.012, 0.0042), T('OFF  BRT', -0.04, low - 0.014, 0.0034),
    T('ALT', 0.012, low + 0.012, 0.0042), T('BARO RDR', 0.012, low - 0.014, 0.0034),
    T('ATT', 0.045, low + 0.012, 0.0042), T('AUTO STBY', 0.045, low - 0.014, 0.0034),
  ], 3400);
  for (const x of [-0.068, -0.012, 0.041]) flick(s, x, top, 0.004);
  knob(s, 0.015, top, 0.0058, 0.011, undefined, -0.5, 0.004);
  knob(s, 0.069, top, 0.0082, 0.013, undefined, 0.5, 0.004);
  knob(s, -0.04, low, 0.0058, 0.011, undefined, -0.8, 0.004);
  for (const x of [0.012, 0.045]) flick(s, x, low, 0.004);
}
