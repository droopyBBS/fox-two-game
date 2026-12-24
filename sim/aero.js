// Table lookups for aerodynamic coefficients and engine thrust.
import * as D from './f16data.js';
import { F16 } from '../config/f16.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Linear interpolation in a row of evenly spaced values, held at the ends.
function at(row, position) {
  const x = clamp(position, 0, row.length - 1);
  const i = Math.min(Math.floor(x), row.length - 2);
  return row[i] + (row[i + 1] - row[i]) * (x - i);
}
function at2(table, rowPosition, columnPosition) {
  const y = clamp(rowPosition, 0, table.length - 1);
  const i = Math.min(Math.floor(y), table.length - 2);
  const low = at(table[i], columnPosition);
  return low + (at(table[i + 1], columnPosition) - low) * (y - i);
}

// A jet's own curve: values at rising places, straight between them and held at the ends.
function along(places, values, x) {
  if (x <= places[0]) return values[0];
  const i = places.findIndex((p) => p > x);
  if (i < 0) return values[values.length - 1];
  return values[i - 1] + (values[i] - values[i - 1]) * (x - places[i - 1]) / (places[i] - places[i - 1]);
}

// Angles in degrees. Returns body-axis force and moment coefficients.
// p, q, r in rad/s, speed in m/s, span and chord in metres.
export function coefficients(alpha, beta, elevator, aileron, rudder, p, q, r, speed, span, chord, cg, mach = 0) {
  const a = (clamp(alpha, -10, 45) + 10) / 5;
  const b = clamp(beta, -30, 30);
  const de = (elevator + 24) / 12;
  const side = b / 5;
  const sideAbs = Math.abs(side);
  const signB = Math.sign(b);
  const signed = b / 10 + 3; // column in the aileron and rudder tables
  const da = aileron / 20;
  const dr = rudder / 30;
  const damp = D.DAMP.map((row) => at(row, a));
  const cq = (chord * q) / (2 * speed);
  const b2v = span / (2 * speed);
  const cgShift = 0.35 - cg;

  // A jet with its own lift and drag (F16.polar), worked along the airflow and turned into body axes.
  let ownX = 0, ownZ = 0;
  const own = F16.polar;
  if (own) {
    const lift = at(own.cl, a);
    const drag = along(own.mach, own.cd0, mach) + along(own.mach, own.k, mach) * lift * lift;
    const angle = clamp(alpha, -10, 45) / 57.29578;
    ownX = lift * Math.sin(angle) - drag * Math.cos(angle);
    ownZ = -lift * Math.cos(angle) - drag * Math.sin(angle);
  }
  const x = (own ? ownX : at2(D.CX, de, a)) + cq * damp[0];
  const y = -0.02 * b + 0.021 * da + 0.086 * dr + b2v * (damp[1] * r + damp[2] * p);
  const z = (own ? ownZ : at(D.CZ, a)) * (1 - (b / 57.3) ** 2) - 0.19 * (elevator / 25) + cq * damp[3];
  const l = signB * at2(D.CL, sideAbs, a)
    + at2(D.DLDA, signed, a) * da + at2(D.DLDR, signed, a) * dr
    + b2v * (damp[4] * r + damp[5] * p);
  const m = at2(D.CM, de, a) + cq * damp[6] + z * cgShift;
  const n = signB * at2(D.CN, sideAbs, a)
    + at2(D.DNDA, signed, a) * da + at2(D.DNDR, signed, a) * dr
    + b2v * (damp[7] * r + damp[8] * p) - y * cgShift * (chord / span);
  return { x, y, z, l, m, n };
}

const NEWTONS_PER_POUND = 4.448222;

// power is 0..100, where 50 is full military power and above that is afterburner.
export function thrust(power, altitude, mach) {
  const table = F16.engineTable; // a jet's own: kN, rows Mach by 0.4, columns height by 3 km
  if (table) {
    const read = (rows) => at2(rows, mach / 0.4, altitude / 3000) * 1000;
    const dry = read(table.mil), low = power < 50;
    const from = low ? read(table.idle) : dry, to = low ? dry : read(table.max);
    return (from + (to - from) * (low ? power : power - 50) * 0.02) * F16.thrustScale;
  }
  const column = altitude / 0.3048 / 10000;
  const row = mach * 5;
  const military = at2(D.THRUST_MIL, row, column);
  const pounds = power < 50
    ? at2(D.THRUST_IDLE, row, column) + (military - at2(D.THRUST_IDLE, row, column)) * power * 0.02
    : military + (at2(D.THRUST_MAX, row, column) - military) * (power - 50) * 0.02;
  return pounds * NEWTONS_PER_POUND * F16.thrustScale * Math.max(0, 1 - F16.thrustLapse * mach);
}

// Commanded engine power for a throttle position of 0..1 (0.77 is military).
export const powerForThrottle = (t) => (t <= 0.77 ? 64.94 * t : 217.38 * t - 117.38);

// How fast engine power changes: the engine lags behind the throttle.
export function powerRate(power, commanded) {
  let target = commanded;
  let rate = 5;
  const gain = (d) => (d <= 25 ? 1 : d >= 50 ? 0.1 : 1.9 - 0.036 * d);
  if (commanded >= 50) {
    if (power < 50) { target = 60; rate = gain(target - power); }
  } else if (power >= 50) {
    target = 40;
  } else {
    rate = gain(target - power);
  }
  return rate * (target - power);
}
