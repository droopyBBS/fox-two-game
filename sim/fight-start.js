// Puts you and the enemy in their places for a kind of fight. No graphics code.
import * as sim from './flight.js';
import { FIGHT } from '../config/fight.js';

export const isFight = (where) => where in FIGHT.starts;

// Level flight at the fight's height and speed, at a place (metres) on a heading (degrees).
function place(aircraft, north, east, heading) {
  sim.reset(aircraft, FIGHT.altitude);
  const t = sim.trim(FIGHT.altitude, FIGHT.speed);
  const s = aircraft.state;
  const half = (heading * Math.PI) / 360, pitch = t.alpha / 2;
  s[sim.N] = north;
  s[sim.E] = east;
  s[sim.U] = FIGHT.speed * Math.cos(t.alpha);
  s[sim.W] = FIGHT.speed * Math.sin(t.alpha);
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
  place(mine, south, FIGHT.east, 0);
  place(theirs, south + S.ahead, FIGHT.east + S.across, S.heading);
}
