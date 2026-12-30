// When the muzzle flash is lit and how it flickers. No graphics code, so node can test it.
import { GUN } from '../config/gun.js';

export function createFlicker() {
  const F = GUN.flash;
  let age = Infinity; // seconds since the cannon last fired
  let due = 0;        // seconds until the next flicker
  const now = { lit: false, strength: 1, length: 1, roll: 0 };
  const between = (low) => low + (1 - low) * Math.random();

  return {
    // Every physics step. firing: rounds are leaving the gun.
    fire(firing) { age = firing ? 0 : Infinity; },
    // Once a frame. The steps stop in a crash or an ejection, and the flash goes out by itself.
    frame(dt) {
      now.lit = age < F.hold;
      age += dt;
      due -= dt;
      if (now.lit && due <= 0) {
        due = 1 / F.flicker;
        now.strength = between(F.dim);
        now.length = between(F.short);
        now.roll = (Math.random() - 0.5) * F.wobble;
      }
      return now;
    },
    // In place of frame() where the flicker must not be left to chance (the replay, which can stand
    // still): lit or not, and random(i), 0 to 1.
    still(lit, random) {
      now.lit = lit;
      now.strength = F.dim + (1 - F.dim) * random(0);
      now.length = F.short + (1 - F.short) * random(1);
      now.roll = (random(2) - 0.5) * F.wobble;
      return now;
    },
    reset() { age = Infinity; due = 0; now.lit = false; },
  };
}
