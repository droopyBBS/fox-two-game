// Your own jet's track in the crash replay: where it was, and everything drawn on it that moves:
// gear, engine, control surfaces, stick, and the wings and gear it had lost. No graphics code.
import { N, E, ALT, Q0, Q1, Q2, Q3, POW } from './flight.js';

const POSE = [N, E, ALT, Q0, Q1, Q2, Q3]; // a pose is these seven numbers, in this order
const SURFACES = ['gear', 'elevator', 'aileron', 'rudder', 'lef', 'tef', 'brake', 'wingL', 'wingR', 'gearOff'];
const LOST = ['wingL', 'wingR', 'gearOff']; // these jump
const STICK = ['pitch', 'roll', 'yaw'];

const POWER = POSE.length;
const FIRST_SURFACE = POWER + 1;
const FIRST_STICK = FIRST_SURFACE + SURFACES.length;

export function createJetTrack(timeline) {
  const size = FIRST_STICK + STICK.length;
  const track = timeline.track({ size, quat: 3, held: LOST.map((key) => FIRST_SURFACE + SURFACES.indexOf(key)) });
  const row = new Float64Array(size);
  const out = new Float64Array(size);
  const shown = {
    pose: out.subarray(0, POWER), // overwritten by the next read
    power: 0,
    gear: 0,
    surfaces: {},
    stick: {},
  };

  return {
    // stick: { pitch, roll, yaw } as the jet was flown on this step.
    write(aircraft, stick) {
      POSE.forEach((key, j) => { row[j] = aircraft.state[key]; });
      row[POWER] = aircraft.state[POW];
      SURFACES.forEach((key, j) => { row[FIRST_SURFACE + j] = aircraft.surfaces[key] ?? 0; });
      STICK.forEach((key, j) => { row[FIRST_STICK + j] = stick[key] ?? 0; });
      track.write(row);
    },
    // The jet at time t: { pose, power, gear, surfaces, stick }, or null.
    read(t) {
      if (!track.read(t, out)) return null;
      shown.power = out[POWER];
      SURFACES.forEach((key, j) => { shown.surfaces[key] = out[FIRST_SURFACE + j]; });
      STICK.forEach((key, j) => { shown.stick[key] = out[FIRST_STICK + j]; });
      shown.gear = shown.surfaces.gear;
      return shown;
    },
  };
}
