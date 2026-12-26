// The shot-down jets on their way to the ground: each starts where its jet was hit, spirals down
// and stops where it strikes the land or the sea. North, east, up in metres. No graphics code.
// Drawn by world/wreck-view.js. Only the look: a wreck cannot be hit or flown into.
import { WRECK } from '../config/wreck.js';
import { sky } from './sky.js';
import { kills, MOST_JETS } from './kills.js';
import { heightAt, inSea } from './terrain.js';

const G = 9.80665;
const RAD = Math.PI / 180;
const STEP = 1 / 60;

export function createWreck(jet, diedAt) {
  const at = sky.at(jet, diedAt);
  // One standing or taxiing (an enemy caught on the ground) blows up where it is, without a fall.
  const ground = heightAt(at.north, at.east);
  const standing = Math.hypot(at.vn, at.ve, at.vu) < 30 && at.altitude - ground < 6;
  return {
    jet, look: at.look, n: at.north, e: at.east, u: standing ? ground : at.altitude,
    vn: at.vn, ve: at.ve, vu: at.vu,
    heading: at.heading, pitch: Math.atan2(at.vu, Math.hypot(at.vn, at.ve)), roll: at.bank, // as the jet was flying, so nothing jumps
    side: jet % 2 ? -1 : 1, // which way it rolls and spirals
    age: 0,
    down: null, // once it has struck: { water, age: seconds since }
  };
}

// Moves one wreck on by dt seconds. True if it struck the ground or sea during this time.
export function fall(w, dt) {
  let left = dt, struck = false;
  while (left > 1e-9) {
    const h = Math.min(STEP, left);
    left -= h;
    if (w.down) { w.down.age += h; continue; }
    w.age += h;
    const ramp = Math.min(1, w.age / WRECK.rampUp);
    const drag = (G / WRECK.terminal ** 2) * Math.hypot(w.vn, w.ve, w.vu) * h;
    const lift = G * WRECK.lift * Math.max(0, 1 - w.age / WRECK.liftFor);
    w.vn -= w.vn * drag;
    w.ve -= w.ve * drag;
    w.vu -= w.vu * drag + (G - lift) * h;
    const swing = w.side * WRECK.curl * RAD * ramp * h, c = Math.cos(swing), s = Math.sin(swing);
    [w.vn, w.ve] = [w.vn * c - w.ve * s, w.vn * s + w.ve * c];
    w.n += w.vn * h; w.e += w.ve * h; w.u += w.vu * h;
    w.heading = Math.atan2(w.ve, w.vn);
    w.pitch = Math.atan2(w.vu, Math.hypot(w.vn, w.ve)); // the nose follows the fall
    w.roll += w.side * WRECK.roll * RAD * ramp * h;
    const ground = heightAt(w.n, w.e);
    if (w.u <= ground) {
      w.u = ground;
      w.down = { water: inSea(w.n, w.e) && ground < 1, age: 0 }; // a carrier's deck is not water
      struck = true;
    }
  }
  return struck;
}

export function createWrecks() {
  const list = [];
  const seen = Array(MOST_JETS).fill(null); // the death each jet's last wreck was made from
  let last = null;

  return {
    list,
    // seconds: the circling jets' clock (it stands still while paused).
    // Returns { hit: [wreck], struck: [wreck] } since the last call.
    update(seconds) {
      const dt = last === null ? 0 : Math.max(0, seconds - last);
      last = seconds;
      const out = { dt, hit: [], struck: [] };
      for (const w of list) if (fall(w, dt)) out.struck.push(w);
      for (let i = 0; i < MOST_JETS; i++) {
        const died = kills.diedAt(i);
        if (died === seen[i]) continue;
        seen[i] = died;
        if (died === null) continue;
        const w = createWreck(i, died);
        list.push(w);
        out.hit.push(w);
      }
      // Burnt out wrecks are forgotten.
      for (let k = list.length - 1; k >= 0; k--) if (list[k].down && list[k].down.age > WRECK.ground.burn) list.splice(k, 1);
      return out;
    },
    clear() { list.length = 0; seen.fill(null); },
  };
}
