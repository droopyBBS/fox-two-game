// The arresting wires: catches the tail hook as it crosses a wire, drags the jet to a stop, then
// lets go. Also notices a bolter (touched down, hook missed every wire). No graphics code.
import { ARREST, CARRIER, HOOK, LANDING } from '../config/carrier.js';
import { U, V, W } from './flight.js';
import { hookTip } from './hook.js';
import { deckAt, toDeck, toStrip } from './carrier.js';

export function createArrest(C = ARREST) {
  let phase, previous, wire, speedNow, timer, said, arriving, told;
  function reset() {
    phase = 'free';      // 'free', 'caught', 'stopped' (held, waiting to be let go), then 'released'
    previous = null;     // how far along the strip the hook tip was a step ago
    wire = -1; speedNow = 0; timer = 0; said = false; arriving = false; told = false;
  }
  reset();

  // One physics step, after the flight model's. s: the state; hookDown: the gear is down; onGround:
  // weight on the wheels; throttle: the lever, 0 to 1. Returns a caption when there is something to say, otherwise null.
  function step(dt, s, hookDown, onGround, throttle = 0) {
    if (phase === 'released') return null;
    const tip = hookTip(s);
    const there = deckAt(tip.north, tip.east) !== -Infinity;
    const deck = toDeck(tip.north, tip.east);
    const strip = toStrip(deck.x, deck.y);
    const height = tip.alt - CARRIER.deckHeight; // of the hook tip above the deck
    if (phase === 'free') {
      const onStrip = there && Math.abs(strip.across) <= LANDING.width / 2;
      let note = null;
      if (onStrip && !onGround && strip.along < LANDING.wires[0]) arriving = true; // seen coming in over the strip
      if (hookDown && onStrip && previous !== null && height <= HOOK.reach) {
        const caught = LANDING.wires.findIndex((w) => previous < w && strip.along >= w);
        if (caught >= 0) {
          phase = 'caught';
          wire = caught;
          speedNow = Math.hypot(s[U], s[V], s[W]);
          timer = 0;
          note = `TRAP! WIRE ${caught + 1}`;
        }
      }
      if (phase === 'free' && arriving && onGround && onStrip && strip.along > LANDING.wires[LANDING.wires.length - 1] + 3 && !said) {
        said = true;
        note = 'BOLTER: FULL POWER, GO AROUND';
      }
      previous = onStrip ? strip.along : null;
      return note;
    }
    timer += dt;
    if (phase === 'caught') {
      // The wire pays out against the jet: its speed may not stay above the wire's, whatever the engine does.
      speedNow = Math.max(0, speedNow - C.decel * Math.min(1, timer / C.ease) * dt);
      const speed = Math.hypot(s[U], s[V], s[W]);
      if (speed > speedNow) {
        const scale = speed > 0 ? speedNow / speed : 0;
        s[U] *= scale; s[V] *= scale; s[W] *= scale;
      }
      if (height > 3) { phase = 'released'; return 'WIRE LET GO'; } // somehow flying: the hook came out
      if (speedNow <= 0) { phase = 'stopped'; timer = 0; }
      return null;
    }
    s[U] = s[V] = s[W] = 0; // held on the wire until the pilot asks to move
    if (timer < C.release) return null;
    if (throttle > C.letGoAt) { phase = 'released'; return 'WIRE LET GO: USE THE BRAKES'; }
    return told ? null : ((told = true), 'ON THE WIRE: THROTTLE UP TO ROLL');
  }
  return { reset, step, phase: () => phase, wire: () => wire };
}
