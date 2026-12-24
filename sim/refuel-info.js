// What the boom operator can see of you, for his radio calls (audio/boom-logic.js): how far your
// socket has to go to the contact place, how fast it is closing, and what the tanker is doing.
// No graphics code.
import { tip } from './boom.js';
import { REFUEL } from '../config/refuel.js';

const SMOOTH = 0.5; // seconds: evens out the closing speed

export function createApproach() {
  let range = null, closure = 0;
  return {
    reset() { range = null; closure = 0; },
    // socket: in the tanker's frame. Returns { range, right, up, aft, closure }: metres and m/s,
    // right, up and aft being how far the socket is off the contact place.
    step(dt, socket) {
      const ideal = tip({ ...REFUEL.boom.ideal, azimuth: 0 });
      const [right, up, aft] = socket.map((v, i) => v - ideal[i]);
      const now = Math.hypot(right, up, aft);
      if (range !== null) closure += ((range - now) / dt - closure) * Math.min(1, dt / SMOOTH);
      range = now;
      return { range: now, right, up, aft, closure };
    },
  };
}
