// The jet's state turned into the numbers the displays and the rest of the game read.
import { calibratedFromTrue } from './atmosphere.js';
import { heightAt } from './terrain.js';
import { airData, rotation } from './dynamics.js';
import { DEG, clamp, N, E, ALT, U, V, W, Q0, Q1, Q2, Q3, POW } from './state.js';

// Numbers for the displays.
export function readings(aircraft) {
  const s = aircraft.state;
  const { speed, alpha, mach } = airData(s);
  const q0 = s[Q0], q1 = s[Q1], q2 = s[Q2], q3 = s[Q3];
  const heading = Math.atan2(2 * (q1 * q2 + q0 * q3), 1 - 2 * (q2 * q2 + q3 * q3)) * DEG;
  // Upward speed, from how the body axes are tilted.
  const climb = -(2 * (q1 * q3 - q0 * q2) * s[U] + 2 * (q2 * q3 + q0 * q1) * s[V]
    + (1 - 2 * (q1 * q1 + q2 * q2)) * s[W]);
  return {
    gear: aircraft.surfaces.gear,
    gearOff: !!aircraft.surfaces.gearOff, // torn off by too much speed
    north: s[N],
    east: s[E],
    altitude: s[ALT],
    height: s[ALT] - heightAt(s[N], s[E]), // above the ground below
    // Speed over the ground, north and east, m/s.
    track: (([r11, r12, r13, r21, r22, r23]) => [r11 * s[U] + r12 * s[V] + r13 * s[W], r21 * s[U] + r22 * s[V] + r23 * s[W]])(rotation(s)),
    onGround: aircraft.onGround,
    speed, // true airspeed, m/s
    climb, // m/s
    power: s[POW], // engine, 0..100 (above 50 is afterburner)
    knots: calibratedFromTrue(speed, s[ALT]) * 1.943844,
    feet: s[ALT] * 3.28084,
    alpha,
    mach,
    g: aircraft.nz,
    velocity: [s[U], s[V], s[W]], // forward, right, down
    heading: (heading + 360) % 360,
    pitch: Math.asin(clamp(2 * (q0 * q2 - q3 * q1), -1, 1)) * DEG,
    bank: Math.atan2(2 * (q0 * q1 + q2 * q3), 1 - 2 * (q1 * q1 + q2 * q2)) * DEG,
  };
}
