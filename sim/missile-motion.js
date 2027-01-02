// How a missile gains and loses speed. The one place for it: the flight (sim/missile.js), the time
// estimates (sim/missile-datalink.js) and the launch range on the HUD all ask here.
import { MISSILES } from '../config/missile.js';
import { atmosphere } from './atmosphere.js';

// The air every STEP metres. The launch zone and the time estimates ask for it many thousands of times.
const STEP = 100, LOW = -500, HIGH = 30000;
const AIR = Array.from({ length: (HIGH - LOW) / STEP + 1 }, (_, i) => atmosphere(LOW + i * STEP));
const DENSITY = Float64Array.from(AIR, (a) => a.density), SOUND = Float64Array.from(AIR, (a) => a.sound);
function at(table, altitude) {
  const x = Math.min(table.length - 1.001, Math.max(0, (altitude - LOW) / STEP));
  const i = x | 0;
  return table[i] + (table[i + 1] - table[i]) * (x - i);
}
// How the drag changes with Mach number (config/missile.js mach), every 0.05 Mach.
const FINE = 0.05, TOP = 6;
const WAVE = Float64Array.from({ length: Math.round(TOP / FINE) + 2 }, (_, i) => {
  const mach = i * FINE, points = MISSILES.mach;
  const k = points.findIndex((p) => p[0] >= mach);
  if (k <= 0) return points.at(k)[1];
  const [a, b] = [points[k - 1], points[k]];
  return a[1] + ((b[1] - a[1]) * (mach - a[0])) / (b[0] - a[0]);
});

const G = 9.80665;
const SIN_ALPHA = Math.sin(MISSILES.alpha);

// The motor and the weight at this age, worked out into these two (no new object thousands of times).
let force = 0, mass = 0;
function motor(M, age) {
  let lit = age - (M.drop ?? MISSILES.drop);
  force = 0;
  mass = M.mass;
  for (let i = 0; i < M.motor.length && lit >= 0; i++) {
    const seconds = M.motor[i][0], propellant = M.motor[i][1];
    if (lit < seconds) {
      mass -= (propellant * lit) / seconds;
      force = (propellant / seconds) * M.exhaust;
      break;
    }
    mass -= propellant;
    lit -= seconds;
  }
}
// Dynamic pressure times the body's cross-section, newtons.
const push = (M, altitude, speed) => 0.5 * at(DENSITY, altitude) * speed * speed * 0.7854 * M.width * M.width;

// The hardest it can turn now, m/s^2: its airframe's limit, or less when slow or high up. A `vector`
// motor turns it while it burns, however slow.
export function turnLimit(M, age, altitude, speed) {
  motor(M, age);
  const lift = push(M, altitude, speed) * MISSILES.lift * MISSILES.alpha + (M.vector ? force * SIN_ALPHA : 0);
  return Math.min(M.maxG * G, lift / mass);
}

// M: its entry in config/missile.js. age: seconds since launch. altitude: metres. speed: m/s.
// load: what its body and fins pull across its path, m/s^2 (1 g: just holding its weight level).
// Returns what the motor and the air add along its path now, m/s^2. Gravity is not in it: whoever
// calls adds the part of it that lies along the path.
export function speedChange(M, age, altitude, speed, load = G) {
  motor(M, age);
  if (age < (M.drop ?? MISSILES.drop)) return 0; // falling off the rail
  const qs = push(M, altitude, speed);
  const drag = qs * M.cd0 * WAVE[Math.min(WAVE.length - 1, (speed / at(SOUND, altitude) / FINE + 0.5) | 0)];
  // Drag from turning: what the air can carry of the load, squared. The harder the turn, the more.
  const carried = Math.min(mass * load, qs * MISSILES.lift * MISSILES.alpha);
  const induced = carried > 0 ? (carried * carried) / (qs * MISSILES.lift) : 0;
  return (force - drag - induced) / mass;
}
