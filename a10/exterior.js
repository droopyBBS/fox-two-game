// The outside of the A-10C at 1:1 size, from its own references (config/a10-model.js). The pilot's
// eye is the origin; z is metres behind it (negative is ahead).
import { buildA10Body } from './body.js';
import { buildA10Wings } from './wings.js';
import { buildA10Tail } from './tail.js';
import { buildA10Engines } from './engines.js';

// wings: { left, right }, solids for each wing to be built into on its own.
// movers: an object that collects the flaps, ailerons, elevators and rudders to move them; without
// it they are fixed.
export function buildA10Exterior(solids, { wings, movers, fans } = {}) {
  buildA10Body(solids);
  buildA10Wings(solids, wings, movers);
  buildA10Tail(solids, movers);
  buildA10Engines(solids, { turning: fans });
}
