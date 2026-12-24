// The angled panels that climb from the front of each side console up to the flat main panel.
// Cockpit coordinates. The consoles are lowered by seatDrop and the main panel is not, so
// the lower end follows the consoles and the upper end stays put.
import { COCKPIT } from '../config/cockpit.js';
import { LEFT_AUX, RIGHT_AUX } from '../config/f16-consoles.js';
import { COLORS as C, rounded, cylinder } from './parts.js';
import { section, SPOTS } from './panel-section.js';
import { buildPanel } from './console-panels.js';
import * as face from './faces.js';

const WIDTH = 0.24;

export function buildRamps(solids, decals) {
  const { x, low, high } = COCKPIT.ramp;
  const length = Math.hypot(high.y - low.y, high.z - low.z);
  const lean = Math.atan2(low.z - high.z, high.y - low.y); // from upright
  for (const side of [-1, 1]) {
    const s = section(solids, decals, [side * x, (low.y + high.y) / 2, (low.z + high.z) / 2], [-lean, 0, 0]);
    s.add(rounded(WIDTH, length, 0.02, 0.006), C.face, [0, 0, -0.01]);
    for (const edge of [-1, 1]) s.add(rounded(0.01, length, 0.018, 0.004), C.bezel, [edge * (WIDTH / 2 - 0.005), 0, 0.004]);
    if (side < 0) leftRamp(s);
    else SPOTS.fuel = fuelPlace(s);
    // The lower panels, each on its own section so its items are placed from its middle.
    for (const panel of side < 0 ? LEFT_AUX : RIGHT_AUX) {
      const [x0, x1] = panel.x, [y0, y1] = panel.y; // y0 the upper edge
      const at = [(x0 + x1) / 2, (y0 + y1) / 2, 0.0022];
      buildPanel(subsection(solids, decals, s, at), panel, x1 - x0, y0 - y1);
    }
  }
}

// A section inside a section: the same tilt, its middle moved to `at`.
function subsection(solids, decals, s, at) {
  const inner = section(solids, decals, at, [0, 0, 0]);
  inner.parent.premultiply(s.parent); // section() and the callers share this matrix
  return inner;
}

// Emergency stores jettison, and the plate the gear handle stands on (the handle: gear-lever.js).
function leftRamp(s) {
  s.add(rounded(0.108, 0.076, 0.014, 0.004), C.panel, [-0.048, 0.052, 0.006]);
  s.decal(0.104, 0.072, face.jettisonPanel(), [-0.048, 0.052, 0.0135]);
  s.add(cylinder(0.014, 0.016, 0.022, 16), C.metal, [-0.071, 0.054, 0.025], [Math.PI / 2, 0, 0]);
  for (const x of [-0.085, -0.063, -0.041, -0.019]) s.toggle(x, 0.029, 0.0135);
  s.add(rounded(0.096, 0.08, 0.006, 0.002), C.panel, [0.061, 0.052, 0.003]);
}

// The fuel quantity indicator's surround. Returns where the live display goes (live-displays.js).
function fuelPlace(s) {
  s.frame(-0.048, 0.052, 0.108, 0.082, 0.092, 0.068, 0.014);
  return s.spot(0.092, 0.068, [-0.048, 0.052, 0.003]);
}
