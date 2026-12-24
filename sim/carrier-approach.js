// The carrier landing start: on the glide path to the number 3 wire, lined up with the landing
// strip, gear down. No graphics code.
import { CARRIER, LANDING, TRAP_START } from '../config/carrier.js';
import { trueFromCalibrated } from './atmosphere.js';
import { powerForThrottle } from './aero.js';
import { trim, leverFor, reset, N, E, ALT, U, W, Q0, Q1, Q2, Q3, POW } from './flight.js';
import { fromStrip, fromDeck, landingHeading } from './carrier.js';
import { hookTip } from './hook.js';

const RAD = Math.PI / 180;

export function resetOnTrap(aircraft, C = TRAP_START) {
  const height = CARRIER.deckHeight + C.distance * Math.tan(LANDING.glide * RAD);
  reset(aircraft, height); // the usual air start, then changed to a slow one lined up with the strip
  const speed = trueFromCalibrated(C.speed, height);
  const t = trim(height, speed, 1);
  const s = aircraft.state;
  const heading = landingHeading() * RAD;
  const pitch = t.alpha - LANDING.glide * RAD; // along the glide path
  // C.distance metres back along the strip from the number 3 wire.
  const back = fromStrip(LANDING.wires[LANDING.aim] - C.distance, 0);
  const start = fromDeck(back.x, back.y);
  s[N] = start.north;
  s[E] = start.east;
  s[U] = speed * Math.cos(t.alpha);
  s[W] = speed * Math.sin(t.alpha);
  const turn = heading / 2;
  s[Q0] = Math.cos(turn) * Math.cos(pitch / 2);
  s[Q1] = -Math.sin(turn) * Math.sin(pitch / 2);
  s[Q2] = Math.cos(turn) * Math.sin(pitch / 2);
  s[Q3] = Math.sin(turn) * Math.cos(pitch / 2);
  s[ALT] = 0;
  s[ALT] = height - hookTip(s).alt; // the hook tip, not the centre, is on the glide path (hookTip is measured from ALT 0)
  s[POW] = powerForThrottle(t.throttle);
  Object.assign(aircraft.surfaces, { elevator: t.elevator, integral: t.elevator, autotrim: t.elevator, gear: 1 });
  aircraft.nz = Math.cos(t.alpha);
  aircraft.trimLever = leverFor(t.throttle);
}
