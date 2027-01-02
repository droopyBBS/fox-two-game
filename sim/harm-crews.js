// The pretend enemy crews answering a HARM: after some launches the crew whose radar it is flying at
// switches that radar off, and brings it back some while after the missile is gone. Driven by
// sim/harm-missile.js; sim/defences.js asks off() and sets each unit's radarOff. No graphics code.
import { HARM } from '../config/harm.js';

const C = HARM.crews;

// random: 0 to 1, as Math.random (a test passes its own).
export function createCrews(random = Math.random) {
  const crews = new Map(); // unit id -> { wait: seconds until it switches off, back: seconds off once no HARM is coming }
  const between = ([least, most]) => least + random() * (most - least);
  const off = (id) => { const c = crews.get(id); return !!c && c.wait <= 0; };

  return {
    off,
    // A HARM has left for unit id's radar. A crew already answering one does not decide again.
    launched(id) {
      if (!crews.has(id) && random() < C.chance) crews.set(id, { wait: between(C.delay), back: between(C.back) });
    },
    // One physics step. coming: the ids of the units a HARM is still flying at.
    step(dt, coming) {
      for (const [id, c] of crews) {
        if (c.wait > 0) {
          c.wait -= dt;
          if (!coming.has(id)) crews.delete(id); // it arrived before they could act
        } else if (!coming.has(id) && (c.back -= dt) <= 0) crews.delete(id);
      }
    },
    // How far from the radar a HARM that has lost it comes down: metres, { north, east }.
    miss() {
      const far = random() * C.miss, way = random() * 2 * Math.PI;
      return { north: far * Math.cos(way), east: far * Math.sin(way) };
    },
    reset() { crews.clear(); },
  };
}

export const harmCrews = createCrews();
