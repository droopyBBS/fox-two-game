// The cannon in flight: fires at the physics rate while the trigger is held, and draws what it did.
import * as sim from './sim/flight.js';
import { GUN } from './config/gun.js';
import { createGun } from './sim/gun.js';
import { turn } from './sim/hitbox.js';
import { clock } from './sim/traffic.js';
import { createShotEffects } from './world/shot-effects.js';
import { createMuzzleFlash } from './world/muzzle-flash.js';
import { shake } from './ui/vibration.js';

// plane: the aircraft group, which carries the muzzle flash.
export function createGunFlight(world, plane) {
  const gun = createGun();
  const effects = createShotEffects(world);
  const flash = createMuzzleFlash(plane);
  const result = { hits: [], downed: [] }; // what happened since the last frame was drawn

  return {
    // One physics step. s: the aircraft state. trigger: the pilot is firing.
    step(dt, trigger, s) {
      const q = [s[sim.Q0], s[sim.Q1], s[sim.Q2], s[sim.Q3]];
      const [vn, ve, vd] = turn(q, [s[sim.U], s[sim.V], s[sim.W]]);
      const out = gun.step(dt, trigger, { q, north: s[sim.N], east: s[sim.E], up: s[sim.ALT], vn, ve, vu: -vd }, clock.seconds);
      result.hits.push(...out.hits);
      result.downed.push(...out.downed);
      flash.fire(gun.firing());
      if (gun.firing()) shake(undefined, GUN.shake.strength);
    },
    // Once a frame, also while the jet is falling or crashing, so the rounds in the air finish their flight.
    draw(dt) {
      effects.update(dt, gun.bullets(), result);
      flash.update(dt);
      result.hits.length = 0;
      result.downed.length = 0;
    },
    rounds: gun.rounds,
    firing: gun.firing,
    reset() { gun.reset(); effects.clear(); flash.clear(); result.hits.length = 0; result.downed.length = 0; },
  };
}
