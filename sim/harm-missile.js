// Your jet's missiles, with the HARM among them. The HARM flies the same flight as the others
// (sim/missile.js), only what it chases is an enemy radar on the ground in place of a jet in the sky:
// its target number counts the HARMs fired, so each comes down in its own place if the crew switches its
// radar off (sim/harm-crews.js). One fired at a known, quiet radar goes to its place the same way, and
// homes if that radar is transmitting. Which radar is marked is in sim/harm.js. No graphics code.
import { MISSILES } from '../config/missile.js';
import { createMissiles } from './missile.js';
import { sky } from './sky.js';
import { loadout } from './loadout.js';
import { enemyBase } from './enemy-base.js';
import { groundTargets } from './ground-targets.js';
import { heightAt } from './terrain.js';
import { harmCrews } from './harm-crews.js';
import { HARM } from '../config/harm.js';

const unit = (id) => enemyBase.defences().find((d) => d.id === id);

// The radars the HARMs are flying at, told the way sim/missile.js asks about those it chases: one entry
// of `shots` for each HARM fired, { unit: id, off, silent }. While that radar is switched off this one
// heads for off: { north, east } from the radar, where it comes down. silent: already off at launch.
function radarSites(shots, crews) {
  return {
    at(k) {
      const s = shots[k], u = unit(s.unit);
      if (!crews.off(s.unit)) return { north: u.north, east: u.east, altitude: u.up, heading: 0 };
      s.off ??= crews.miss();
      const north = u.north + s.off.north, east = u.east + s.off.east;
      // As high over the ground there as the unit is over its own.
      return { north, east, altitude: heightAt(north, east) + u.up - heightAt(u.north, u.east), heading: 0 };
    },
    isDown: (k) => unit(shots[k].unit).down,
    // It got where it was going. A blind one destroys the unit only if that is close to it.
    hit(k, seconds) {
      const { unit: id, off } = shots[k];
      if (crews.off(id) && Math.hypot(off.north, off.east) > HARM.crews.kill) return false;
      return groundTargets.damage(id, MISSILES.harm.damage, seconds);
    },
    flares: () => [], // nothing decoys it
  };
}

// The same face as createMissiles(): each launch goes to the flight that chases its kind of target.
// A HARM's target is given as the defence unit's id. crews: sim/harm-crews.js.
export function createYourMissiles(stores = loadout, crews = harmCrews) {
  const shots = [];
  const air = createMissiles(sky, stores), ground = createMissiles(radarSites(shots, crews), stores);

  function fire(type, own, target, support) {
    if (!MISSILES[type].antiRadar) return air.fire(type, own, target, support);
    if (target === null || target === undefined) return false;
    shots.push({ unit: target, off: null, silent: crews.off(target) });
    if (!ground.fire(type, own, shots.length - 1, support)) { shots.pop(); return false; }
    crews.launched(target);
    return true;
  }

  return {
    fire,
    step(dt, seconds, lit) {
      const out = air.step(dt, seconds, lit), more = ground.step(dt, seconds);
      // A silent one was not heard leaving: it does not keep its crew off the air any longer.
      crews.step(dt, new Set(ground.flying().filter((f) => !shots[f.target].silent).map((f) => shots[f.target].unit)));
      out.bursts.push(...more.bursts);
      out.ignited.push(...more.ignited);
      out.harmIgnited = more.ignited.length; // how many of those were HARMs: they sound their own way
      return out; // `downed` stays the jets only
    },
    flying: () => [...air.flying(), ...ground.flying()],
    left: air.left,
    reset() { air.reset(); ground.reset(); shots.length = 0; crews.reset(); },
  };
}
