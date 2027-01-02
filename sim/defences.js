// The enemy base shooting back: each defence looking for you (hills hide you), what your warning scope
// hears of their radars, the guns (sim/defence-guns.js) and the Igla teams' heat missiles. A destroyed
// one does nothing. A crew that has switched its radar off against a HARM (sim/harm-crews.js) cannot use
// it. Your damage, flares and jet are the enemy area's (sim/enemy-jets.js). No graphics code.
import { DEFENCES } from '../config/defences.js';
import { createDefenceGun } from './defence-guns.js';
import { createMissiles } from './missile.js';
import { createSamMissile } from './sam-missile.js';
import { createReach } from './can-reach.js';
import { MISSILES } from '../config/missile.js';
import { incoming } from './missile-warning.js';
import { inSight } from './line-of-sight.js';
import { body } from './bandit.js';
import { rwr } from './rwr.js';
import { warnMissiles } from './maws.js';
import { inArea, fightsBack } from './enemy-jets.js';
import { STEP } from './flight.js';
import { enemyBase } from './enemy-base.js';
import { isMission } from './mission.js';
import { harmCrews } from './harm-crews.js';

// you: createYourJet (sim/your-jet.js), already told where you are on this step.
// samMissile: the radar launcher's missile (sim/sam-missile.js): { reset(), flying(),
//   step(dt, { launcher: [n, e, u], me, you, support, ready, seconds }) -> { bursts } }.
//   support: the radar holds you now (a guided missile needs that each step). ready: it may launch.
//   May also have shot(), a number that rises with each launch.
// otherMissiles: the enemy jets', for the A-10's missile warning (sim/maws.js).
export function createDefences({ you, base = enemyBase, samMissile = createSamMissile(you.view), otherMissiles = () => [], random = Math.random, crews = harmCrews }) {
  let live = false;
  let by = null; // the unit whose round or missile last hit you
  const bursts = [], puffs = []; // since last taken

  const units = base.defences().map((d, k) => {
    const C = DEFENCES[d.kind];
    const top = d.up + (d.kind === 'aaa' ? C.muzzle : d.kind === 'sam' ? C.antenna : C.tube);
    const unit = { id: d.id, kind: d.kind, north: d.north, east: d.east, top, down: false, seen: 0, lost: 0, held: 0, coast: 0, clear: false, wait: 0, state: null, reach: createReach() };
    if (d.kind === 'aaa') unit.gun = createDefenceGun([d.north, d.east, top], random);
    if (d.kind === 'manpad') {
      let left = 0;
      const stores = {
        take() { if (!left) return null; left--; return { at: [0, 0, 0] }; },
        count: () => left,
        rearm() { left = C.missiles; },
      };
      unit.missiles = createMissiles(you.view, stores);
    }
    return unit;
  });

  function reset(where) {
    live = inArea(where) && fightsBack() && !isMission(where); // switched off on a mission
    bursts.length = puffs.length = 0;
    by = null;
    for (const [k, u] of units.entries()) {
      u.wait = (2 * k + 0.5) * STEP; // its first look on step 2k + 1
      u.seen = u.lost = u.held = u.lock = u.gap = u.coast = 0;
      u.clear = u.down = u.radarOff = false;
      u.state = null;
      u.reach.reset();
      u.gun?.reset();
      u.missiles?.reset();
    }
    samMissile.reset();
  }

  // Do they see you, and for how long now? far: how far this one can look. Returns your range, or null.
  function watch(u, me, far, dt, look) {
    const range = Math.hypot(me.north - u.north, me.east - u.east, me.altitude - u.top);
    const over = me.altitude - u.top;
    const C = DEFENCES[u.kind];
    const possible = range < far && over > (C.floor ?? 0);
    if (look) {
      u.clear = possible && inSight([u.north, u.east, u.top], [me.north, me.east, me.altitude]);
    }
    if (possible && u.clear) { u.seen += dt; u.lost = 0; return range; }
    u.held = 0;
    if ((u.lost += dt) > DEFENCES.memory) u.seen = 0;
    return null;
  }

  function radar(u, dt, range) {
    const C = DEFENCES[u.kind];
    if (u.radarOff) u.held = 0; // back on, it has to find its track again
    if (range === null || u.radarOff) return null;
    u.held = range < C.trackRange ? u.held + dt : 0;
    return u.held >= C.acquire ? 'track' : 'search';
  }

  // Flying across its line of sight, you hardly close on it, and its radar loses you in the ground echoes.
  function beaming(u, me) {
    const to = [me.north - u.north, me.east - u.east, me.altitude - u.top];
    return Math.abs(to[0] * me.vn + to[1] * me.ve + to[2] * me.vu) < DEFENCES.sam.notch * Math.hypot(...to);
  }

  // The radar launcher: its own track, which its missile rides on until it gets there.
  function sam(u, dt, me, range, seconds) {
    const C = DEFENCES.sam;
    u.state = radar(u, dt, range !== null && me.altitude - u.top < C.ceiling ? range : null);
    if (u.state && beaming(u, me)) { u.held = 0; u.state = 'search'; }
    const [least, most] = C.missileRange;
    // A moment's loss does not break the guidance; switching off does.
    u.coast = u.radarOff ? 0 : u.state === 'track' ? C.coast : u.coast - dt;
    const support = !u.down && u.coast > 0;
    const may = u.state === 'track' && u.held >= C.acquire + C.launchDelay && u.seen >= C.reaction && range > least && range < most;
    const from = { north: u.north, east: u.east, altitude: u.top, speed: C.eject };
    const ready = u.reach.step(dt, may, MISSILES.osa, from, me); // not at a jet it cannot catch
    bursts.push(...samMissile.step(dt, { launcher: [u.north, u.east, u.top], me, you: you.view, support, seconds, ready }).bursts);
    if (support && samMissile.flying().some((m) => m.target !== null)) u.state = 'launch';
  }

  function manpad(u, dt, me, range, heat) {
    const C = DEFENCES.manpad;
    u.gap -= dt;
    let may = false;
    if (range !== null) {
      // Coming at them or going away: the seeker sees a hot tailpipe farther than a nose.
      const away = (me.vn * (me.north - u.north) + me.ve * (me.east - u.east)) > 0;
      const reach = (away ? C.rear : C.front) * (heat === 'idle' ? C.idle : 1);
      const over = me.altitude - u.top;
      may = range > C.minRange && range < reach && over > C.floor && over < C.ceiling && u.seen >= C.reaction;
    }
    u.lock = may ? u.lock + dt : 0;
    // The seeker keeps its hold while the shot waits to come within the missile's reach.
    const held = u.lock >= C.lock && u.gap <= 0 && !u.missiles.flying().length;
    const from = { north: u.north, east: u.east, altitude: u.top, speed: C.eject };
    if (!u.reach.step(dt, held, MISSILES.igla, from, me)) return;
    const to = [me.north + me.vn - u.north, me.east + me.ve - u.east, me.altitude + me.vu - u.top];
    const k = C.eject / (Math.hypot(...to) || 1);
    const own = { q: [1, 0, 0, 0], north: u.north, east: u.east, up: u.top, vn: to[0] * k, ve: to[1] * k, vu: to[2] * k + 3 };
    if (u.missiles.fire('igla', own, 0)) u.gap = C.gap;
    u.lock = 0;
  }

  // One physics step, after the enemy jets'. gone: you have crashed or ejected. What their hits do to you
  // comes out of the enemy jets' next step.
  function step(dt, aircraft, { gone = false, seconds = 0 } = {}) {
    if (!live) return;
    const me = body(aircraft.state);
    const target = !gone && !aircraft.onGround; // no shooting at a parked jet
    const heat = you.view.at(0, seconds).heat;
    const state = base.defences();
    const threats = [];
    units.forEach((u, i) => {
      u.down = state[i].down;
      u.radarOff = crews.off(u.id);
      const hits = you.hits?.() ?? 0;
      const C = DEFENCES[u.kind];
      let range = null;
      const look = (u.wait -= dt) <= 0; // the beat runs on even while it does not look
      if (look) u.wait += DEFENCES.look;
      if (!u.down && target) range = watch(u, me, C.searchRange ?? C.sight, dt, look);
      else { u.seen = u.held = u.lock = 0; u.clear = false; }
      if (u.kind === 'aaa') {
        u.state = radar(u, dt, range);
        const holds = !u.radarOff && (u.state === 'track' || (range !== null && range < C.trackRange));
        const over = me.altitude - u.top;
        const ready = holds && u.seen >= C.reaction && range < C.range && over < C.ceiling;
        if (u.down || !target || u.radarOff) u.gun.stop();
        else u.gun.lay(dt, holds ? me : null, ready);
        u.gun.fly(dt, gone ? null : you.view, seconds, puffs); // rounds already fired fly on
      } else if (u.kind === 'manpad') {
        if (!u.down && target) manpad(u, dt, me, range, heat);
        bursts.push(...u.missiles.step(dt, seconds).bursts);
      } else sam(u, dt, me, range, seconds);
      if ((you.hits?.() ?? 0) > hits) by = u.id; // only its own rounds and missiles moved just now
      if (u.state) threats.push({ id: u.id, label: C.label, state: u.state, shot: u.state === 'launch' ? samMissile.shot?.() : 0, north: u.north, east: u.east, altitude: u.top });
    });
    rwr.report('defences', threats);
    warnMissiles([...otherMissiles(), ...flying()], gone ? null : me);
  }

  const flying = () => [...units.flatMap((u) => u.missiles?.flying() ?? []), ...samMissile.flying()];

  return {
    reset, step, units, flying,
    live: () => live,
    gotBy: () => by,
    takeBursts: () => bursts.splice(0),
    takePuffs: () => puffs.splice(0),
    // For the warning beeps: one of their missiles is closing on you.
    warning: () => live && !!you.body() && incoming(flying(), you.body()),
  };
}
