// The ejection seat and parachute as one falling point: the pilot's eye. No graphics code.
// north, east, alt in metres; velocity is [north, east, down] in m/s.
import { EJECTION as E } from '../config/ejection.js';
import { BOXES } from '../config/airfield.js';
import { heightAt, inSea } from './terrain.js';

const G = 9.80665;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// The seat cannot go through a hangar roof.
export const underRoof = (north, east, alt) => alt < 25
  && BOXES.some((b) => north >= b[0] && north <= b[1] && east >= b[2] && east <= b[3]);

// The descent the parachute settles to, at this height above the ground.
export function descentSpeed(height) {
  const c = E.chute;
  return c.slow + (c.fast - c.slow) * clamp((height - c.slowBelow) / (c.fastAbove - c.slowBelow), 0, 1);
}

// Phases: 'canopy' (still in the jet), 'rocket', 'coast', 'chute', then 'landed', 'water' or 'killed'.
export function createSeat() {
  const seat = {
    phase: 'canopy',
    t: 0,          // seconds since the handle was pulled
    since: 0,      // seconds in this phase
    north: 0, east: 0, alt: 0,
    velocity: [0, 0, 0],
    up: [0, 0, -1],
    chute: 0,      // 0 packed, 1 full
    push: 0,       // how hard the pilot is being shoved, G
  };

  // While still in the jet, it goes where the jet goes.
  seat.follow = (north, east, alt, velocity, up) => {
    Object.assign(seat, { north, east, alt, velocity: [...velocity], up: [...up] });
  };

  const enter = (phase) => {
    seat.phase = phase;
    seat.since = 0;
  };
  const down = () => ['landed', 'water', 'killed'].includes(seat.phase);
  seat.down = down;
  // The jet hit something with you still in it.
  seat.kill = () => {
    enter('killed');
    seat.velocity = [0, 0, 0];
    seat.push = 0;
  };

  seat.step = (dt) => {
    seat.since += dt;
    if (down()) return;
    seat.t += dt;
    const fired = seat.t - E.canopyDelay;
    if (seat.phase === 'canopy') {
      if (fired < 0) return; // follow() is moving it
      enter('rocket');
    }
    if (seat.phase === 'rocket' && fired >= E.rocket.seconds) enter('coast');
    if (seat.phase === 'coast' && fired >= E.chute.after) enter('chute');
    if (seat.phase === 'chute') seat.chute = Math.min(1, seat.chute + dt / E.chute.opening);

    const v = seat.velocity;
    // The air the drag works against: still for the seat, a light breeze for the chute.
    const air = [v[0], v[1] - E.chute.wind * seat.chute, v[2]];
    const speed = Math.hypot(...air);
    const height = seat.alt - E.feet - Math.max(0, heightAt(seat.north, seat.east));
    const full = G / descentSpeed(height) ** 2; // drag that balances weight at that speed
    const k = E.drag + (full - E.drag) * seat.chute ** 2;
    const slowing = Math.min(E.chute.shock, k * speed * speed);
    const push = seat.phase === 'rocket' ? E.rocket.push : 0;
    const acc = [0, 1, 2].map((i) => seat.up[i] * push - (speed > 0 ? (air[i] / speed) * slowing : 0));
    seat.push = Math.hypot(...acc) / G;
    acc[2] += G;
    for (let i = 0; i < 3; i++) v[i] += acc[i] * dt;
    seat.north += v[0] * dt;
    seat.east += v[1] * dt;
    seat.alt -= v[2] * dt;
    touch();
  };

  function touch() {
    const wet = inSea(seat.north, seat.east) && heightAt(seat.north, seat.east) === 0; // the carrier's deck is dry
    const floor = (wet ? 0 : heightAt(seat.north, seat.east)) + E.feet;
    if (seat.alt > floor) return;
    seat.alt = floor;
    const hard = seat.chute < 0.9 || seat.velocity[2] > E.chute.survive;
    enter(hard ? 'killed' : wet ? 'water' : 'landed');
    seat.velocity = [0, 0, 0];
    seat.push = 0;
  }

  return seat;
}
