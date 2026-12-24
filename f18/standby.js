// The housings of the backup instruments under the right DDI, placed like the real ones: standby
// attitude indicator and radar warning scope on top, airspeed, altimeter and climb rate below.
// The faces on them are live (standby-live.js).
import { BOX, COLOR, FACE } from './panel-numbers.js';
import { at, box, cylinder } from './panel-kit.js';

// [x, y, radius] of each dial face, shared with standby-live.js.
export const DIALS = {
  attitude: [0.127, -0.523, 0.025], warning: [0.209, -0.523, 0.026],
  speed: [0.117, -0.576, 0.022], altitude: [0.169, -0.576, 0.022], climb: [0.221, -0.576, 0.022],
};
export const DIAL_Z = FACE + 0.0105;

export function buildStandby(solids) {
  const [x0, x1, y0, y1] = BOX.standby;
  box(at(solids, null, (x0 + x1) / 2, (y0 + y1) / 2), x1 - x0, y1 - y0, 0.003, COLOR.tub, 0, 0);
  for (const [x, y, r] of Object.values(DIALS)) {
    const s = at(solids, null, x, y);
    box(s, r * 2 + 0.006, r * 2 + 0.003, 0.006, COLOR.bezel, 0, 0);
    s.add(cylinder(r + 0.0015, r + 0.0015, 0.004, 24), 0x34383c, [0, 0, 0.008], [Math.PI / 2, 0, 0]);
  }
}
