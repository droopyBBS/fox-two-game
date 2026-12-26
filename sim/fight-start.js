// Puts you and the enemy in their places for a kind of fight. No graphics code.
import * as sim from './flight.js';
import { FIGHT } from '../config/fight.js';

export const isFight = (where) => where in FIGHT.starts;

// Trimmed level flight at a height and speed, at a place (metres) on a heading (degrees).
export function placeLevel(aircraft, north, east, heading, altitude = FIGHT.altitude, speed = FIGHT.speed) {
  sim.reset(aircraft, altitude);
  const t = sim.trim(altitude, speed);
  const s = aircraft.state;
  const half = (heading * Math.PI) / 360, pitch = t.alpha / 2;
  s[sim.N] = north;
  s[sim.E] = east;
  s[sim.U] = speed * Math.cos(t.alpha);
  s[sim.W] = speed * Math.sin(t.alpha);
  s[sim.Q0] = Math.cos(half) * Math.cos(pitch);
  s[sim.Q1] = -Math.sin(half) * Math.sin(pitch);
  s[sim.Q2] = Math.cos(half) * Math.sin(pitch);
  s[sim.Q3] = Math.sin(half) * Math.cos(pitch);
  s[sim.POW] = sim.engineThrottle(sim.leverFor(t.throttle)) * 100;
  Object.assign(aircraft.surfaces, { elevator: t.elevator, integral: t.elevator, ...t.flaps });
  aircraft.trimLever = sim.leverFor(t.throttle);
}

export function placeFight(mine, theirs, where) {
  const S = FIGHT.starts[where];
  const south = FIGHT.north - (S.ahead > 0 ? S.ahead / 2 : 0); // the middle of it is over the airfield
  placeLevel(mine, south, FIGHT.east, 0, S.altitude, S.speed);
  placeLevel(theirs, south + S.ahead, FIGHT.east + S.across, S.heading, S.altitude, S.speed);
}
