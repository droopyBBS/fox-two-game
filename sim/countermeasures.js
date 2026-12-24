// The chaff and flare dispenser, and how what it throws out falls. One press runs a short burst
// of shots; nothing leaves with the weight on the wheels, as on the real jets. No graphics code. Places and speeds are [north, east, up].
import { CM } from '../config/countermeasures.js';
import { turn } from './hitbox.js';

export function createDispenser() {
  let chaff = 0, flares = 0, queued = 0, wait = 0, side = 1, shots = 0, was = false, jet = 'f16';

  return {
    // A new flight: full again, for the jet now flown.
    reset(id) {
      jet = CM.load[id] ? id : 'f16';
      [chaff, flares] = CM.load[jet];
      queued = wait = shots = 0;
      side = 1;
      was = false;
    },
    // One physics step. press: the button is down. own: { q, north, east, up, vn, ve, vu }.
    // Returns { items: [{ type, p, v }] thrown out on this step, note: a line for the pilot or null }.
    step(dt, press, own, onGround, blackedOut = false) {
      const out = { items: [], note: null };
      const count = () => `CHAFF ${chaff}  FLARE ${flares}`;
      if (press && !was && !queued && !blackedOut) { // blacked out, the hand does nothing
        if (onGround) out.note = 'NO CHAFF OR FLARES ON THE GROUND';
        else if (!chaff && !flares) out.note = 'OUT OF CHAFF AND FLARES';
        else { queued = CM.program.shots; wait = 0; }
      }
      was = press;
      if (onGround) queued = 0; // touched down during a burst
      if (!queued || (wait -= dt) > 0) return out;

      wait += CM.program.interval;
      const [forward, across, down] = CM.from[jet];
      const [n, e, d] = turn(own.q, [forward, across * side, down]);
      const [vn, ve, vd] = turn(own.q, [0, CM.eject.side * side, CM.eject.down]);
      const item = (type) => ({ type, p: [own.north + n, own.east + e, own.up - d], v: [own.vn + vn, own.ve + ve, own.vu - vd] });
      if (chaff) { chaff--; out.items.push(item('chaff')); }
      if (flares) { flares--; out.items.push(item('flare')); }
      side = -side;
      queued = chaff || flares ? queued - 1 : 0;
      shots++;
      if (!queued) out.note = count();
      return out;
    },
    left: () => ({ chaff, flares }),
    shots: () => shots, // counts up with each shot, for the sound
  };
}

// Slows with the square of its speed and falls. Stable however strong the drag is.
export function fall(item, drag, dt) {
  const k = 1 / (1 + drag * Math.hypot(...item.v) * dt);
  item.v[0] *= k;
  item.v[1] *= k;
  item.v[2] = (item.v[2] - CM.gravity * dt) * k;
  for (let i = 0; i < 3; i++) item.p[i] += item.v[i] * dt;
}
