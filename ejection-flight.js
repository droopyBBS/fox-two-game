// An ejection in progress: flies the seat and the empty jet, and draws each where it is.
import * as THREE from 'three';
import * as sim from './sim/flight.js';
import { createSeat, underRoof } from './sim/ejection.js';
import { heightAt } from './sim/terrain.js';
import { loudnessAt } from './sim/booms.js';
import { EJECTION as E } from './config/ejection.js';
import { CG } from './config/landing-gear.js';

const UP = new THREE.Vector3(0, 1, 0);
const attitude = (s, out) => out.set(s[sim.Q2], -s[sim.Q3], -s[sim.Q1], s[sim.Q0]);

const MESSAGES = { landed: 'SAFE LANDING', water: 'IN THE WATER', killed: 'NO SURVIVOR' };

// Returns null if the seat cannot be fired here.
export function createEjection(aircraft, controlsState) {
  const s = aircraft.state;
  if (underRoof(s[sim.N], s[sim.E], s[sim.ALT])) return null;

  // Nobody is flying it now. On the ground it is left at idle, braked.
  const unmanned = { ...controlsState, pitch: 0, roll: 0, yaw: 0, chocked: false, wheelBrake: 0, fire: false, ejected: true };
  if (aircraft.onGround) Object.assign(unmanned, { throttle: 0, parked: true });

  const seat = createSeat();
  const previous = new Float64Array(s);
  const last = new THREE.Vector3(); // the seat one physics step ago
  const now = new THREE.Vector3();
  const eye = new THREE.Vector3();
  const jetTurn = new THREE.Quaternion(), before = new THREE.Quaternion();
  const startTurn = new THREE.Quaternion(), level = new THREE.Quaternion();
  let upright = 0;
  let heading = 0; // radians, the jet's as you left it
  let wreck = null;

  // The pilot's eye in the drawing's axes, for a jet in this state.
  function eyeOf(north, east, alt, turn, out) {
    out.set(...CG).applyQuaternion(turn);
    return out.set(east - out.x, alt - out.y, -north - out.z);
  }

  // While still in the jet, the seat goes where the jet goes.
  function ride() {
    const r = sim.readings(aircraft);
    const [q0, q1, q2, q3] = [s[sim.Q0], s[sim.Q1], s[sim.Q2], s[sim.Q3]];
    const up = [-2 * (q1 * q3 + q0 * q2), -2 * (q2 * q3 - q0 * q1), -(1 - 2 * (q1 * q1 + q2 * q2))];
    eyeOf(s[sim.N], s[sim.E], s[sim.ALT], attitude(s, startTurn), eye);
    seat.follow(-eye.z, eye.x, eye.y, [r.track[0], r.track[1], -r.climb], up);
    heading = THREE.MathUtils.degToRad(r.heading);
    level.setFromAxisAngle(UP, -heading);
  }
  ride();
  now.set(seat.east, seat.alt, -seat.north);
  last.copy(now);

  // How the seat is turned: rolled upright bit by bit after it leaves the jet.
  const seatTurn = (out) => out.slerpQuaternions(startTurn, level, upright * upright * (3 - 2 * upright));

  // One physics step.
  function step() {
    previous.set(s);
    if (!wreck) {
      sim.step(aircraft, unmanned, sim.STEP);
      if (aircraft.event) {
        // Crashed, or flown off the map (then nothing is left to see).
        const crashed = aircraft.event === 'crash';
        wreck = { north: s[sim.N], east: s[sim.E], altitude: crashed ? s[sim.ALT] : -1000, crashed };
        previous.set(s);
        // How loud its explosion is from where the seat is now.
        wreck.loud = loudnessAt(Math.hypot(wreck.north - seat.north, wreck.east - seat.east, wreck.altitude - seat.alt));
        if (crashed && seat.phase === 'canopy') seat.kill(); // you had not got out
      }
    }
    last.copy(now);
    seat.step(sim.STEP);
    if (seat.phase === 'canopy') ride();
    else upright = Math.min(1, upright + sim.STEP / E.upright);
    now.set(seat.east, seat.alt, -seat.north);
  }

  // Time to start again. Being killed goes to the replay instead (bail-out-flight.js).
  const over = () => seat.down() && seat.since > E.restartAfter[seat.phase];

  // What the replay records of the seat.
  const recorded = new THREE.Quaternion();
  const record = () => ({
    north: seat.north, east: seat.east, alt: seat.alt, heading, turn: seatTurn(recorded).toArray(),
    chute: seat.chute, t: seat.t, since: seat.since, phase: seat.phase,
    jetDown: wreck && (wreck.crashed ? 'crash' : 'gone'),
  });

  // The player stays at the origin, so the world and the empty jet are drawn around them.
  // jet is the player's frame, plane the aircraft inside it. t: between the last two steps, 0 to 1.
  function place(jet, plane, world, t) {
    const at = eye.lerpVectors(last, now, t);
    seatTurn(jet.quaternion);
    world.position.copy(at).negate();

    const between = (i) => THREE.MathUtils.lerp(previous[i], s[i], t);
    attitude(previous, before).slerp(attitude(s, jetTurn), t);
    const back = jet.quaternion.clone().invert();
    eyeOf(between(sim.N), between(sim.E), between(sim.ALT), before, plane.position).sub(at).applyQuaternion(back);
    plane.quaternion.copy(back).multiply(before);
    plane.visible = !wreck;
  }

  // Readings about the pilot, shaped like sim.readings().
  function readings() {
    const [north, east, down] = seat.velocity;
    const speed = Math.hypot(north, east, down);
    const height = seat.alt - E.feet - Math.max(0, heightAt(seat.north, seat.east));
    const phase = seat.phase;
    return {
      ...sim.readings(aircraft), // gear: the jet's wheels are still drawn from this
      north: seat.north, east: seat.east, altitude: seat.alt, height, track: [north, east],
      onGround: seat.down(), speed, climb: -down, power: 0, knots: speed * 1.943844,
      feet: seat.alt * 3.28084, alpha: 0, mach: speed / 340, g: Math.max(1, seat.push),
      velocity: [0, 0, 0], pitch: 0, bank: 0, canopyOpen: 1,
      ejected: {
        phase, t: seat.t, since: seat.since, chute: seat.chute, speed, wreck,
        message: MESSAGES[phase] ?? `EJECTED ${Math.max(0, Math.round(height))} M`,
      },
    };
  }

  const out = () => ({ ears: [seat.north, seat.east, seat.alt], jetDown: !!wreck });

  return { step, over, place, readings, out, seat: record, stick: unmanned, killed: () => seat.phase === 'killed' };
}
