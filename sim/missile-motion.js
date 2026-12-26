// How a missile gains and loses speed. The one place for it: the flight (sim/missile.js), the time
// estimates (sim/missile-datalink.js) and the launch range on the HUD all ask here.
import { MISSILES } from '../config/missile.js';
import { atmosphere } from './atmosphere.js';

// Air density every STEP metres. The launch zone and the time estimates ask for it many thousands of times.
const STEP = 100, LOW = -500, HIGH = 30000;
const TABLE = Float64Array.from({ length: (HIGH - LOW) / STEP + 1 }, (_, i) => atmosphere(LOW + i * STEP).density);
function density(altitude) {
  const x = Math.min(TABLE.length - 1.001, Math.max(0, (altitude - LOW) / STEP));
  const i = x | 0;
  return TABLE[i] + (TABLE[i + 1] - TABLE[i]) * (x - i);
}
const reference = new Map(); // the density at a missile type's airRef height, by that height

// M: its entry in config/missile.js. age: seconds since launch. altitude: metres. speed: m/s.
// Returns what the motor or the air adds along its path now, m/s^2.
export function speedChange(M, age, altitude, speed) {
  const lit = age - (M.drop ?? MISSILES.drop);
  if (lit < M.burn) return lit < 0 ? 0 : M.thrust;
  const height = M.airRef ?? MISSILES.airRef;
  let ref = reference.get(height);
  if (ref === undefined) reference.set(height, (ref = density(height)));
  const air = density(altitude) / ref;
  return -M.coast * (1 + (M.air ?? 1) * (air - 1));
}
