// The weapon selector and the guided missiles in flight: A (or Q) picks gun, AIM-9, AIM-120, GBU-12 or
// HARM, the trigger fires the picked one. The cannon itself is in gun-flight.js, the bomb in bomb-flight.js.
// The HARM goes for the radar marked on its list (sim/harm.js), flown by sim/harm-missile.js.
import * as sim from './sim/flight.js';
import { seekerPick } from './sim/missile.js';
import { createYourMissiles } from './sim/harm-missile.js';
import { turn } from './sim/hitbox.js';
import { clock } from './sim/traffic.js';
import { sky } from './sim/sky.js';
import { MISSILES } from './config/missile.js';
import { createMissileView } from './world/missile-view.js';
import { createWreckView } from './world/wreck-view.js';
import { createGroundTargetView } from './world/ground-target-view.js';
import { createJetStores } from './world/jet-stores.js';
import { loadout } from './sim/loadout.js';
import { tgp } from './sim/tgp.js';
import { mfdPages } from './sim/mfd-pages.js';
import { airframe } from './sim/airframe.js';
import { F16 } from './config/f16.js';
import { createBombFlight } from './bomb-flight.js';
import { armament } from './sim/arming.js';
import { GBU12 } from './config/gbu12.js';
import { shake } from './ui/vibration.js';
import { booms } from './sim/booms.js';
import { su27Wcs } from './sim/su27-wcs.js';
import { amraamCues } from './sim/amraam-cues.js';
import { yourLock } from './sim/bandit-bvr.js';
import { trackWhileScan } from './sim/radar.js';
import { weaponLine } from './sim/weapon-line.js';
import { harm } from './sim/harm.js';
import { pilotCalls } from './sim/pilot-calls.js';
import { HARM } from './config/harm.js';
import { liveLayer } from './world/live-layer.js';

const ORDER = ['gun', 'aim9', 'aim120', 'gbu12', 'harm'];
const order = () => F16.weapons ?? ORDER; // another jet's selector (config/su27-flight.js)

// plane: the aircraft group, which carries the missiles hanging on the wings.
export function createWeaponFlight(world, plane) {
  const missiles = createYourMissiles();
  const live = liveLayer(world); // out of sight during the crash replay
  const view = createMissileView(live);
  const wrecks = createWreckView(world); // shot-down jets, by either weapon, burning on their way down
  const ground = createGroundTargetView(world); // the parked column, by any weapon
  const bombs = createBombFlight(live);
  const bursts = [];
  let thud = null; // a distant boom that has just arrived, for the sound
  let groundWas = false; // ground mode on the last step
  let stores = null; // the missiles on the wings, for the jet picked now
  let storesFor = '';
  let past = null; // in a crash replay, what was on the wings at the moment shown
  function hang() {
    if (storesFor === airframe()) return;
    if (stores) plane.remove(stores.group);
    stores = createJetStores(airframe());
    plane.add(stores.group);
    storesFor = airframe();
  }
  let weapon = 'gun';
  let lentFor = null; // what the lent stores were lent for
  let lock = () => null; // the radar lock's target number
  let triggerWas = false, cycleWas = false;
  let seen = null;   // the target the picked missile would go for, or null
  let cue = '';
  let launches = 0;
  let gone = false;  // the empty jet has hit: nothing guides from it any more
  const heard = { releases: 0, ignitions: 0, harmLaunches: 0, harmIgnitions: 0, roar: 0 }; // what the sound needs: counts, and how near

  // The jet number the picked missile would be fired at, or null.
  function aim(own) {
    if (weapon === 'aim9') return seekerPick(own, clock.seconds);
    if (weapon === 'aim120') {
      const id = lock();
      if (id === null || id === undefined || id >= sky.count() || sky.isDown(id, clock.seconds)) return null;
      const t = sky.at(id, clock.seconds);
      return Math.hypot(t.north - own.north, t.east - own.east, t.altitude - own.up) <= MISSILES.aim120.lockRange ? id : null;
    }
    if (weapon === 'harm') { // the marked radar, heard or at its known place
      const mark = harm.designated();
      return mark?.fire ? mark.id : null;
    }
    return null;
  }

  // What is already in the air, one physics step: the missiles fly and the bombs fall. ears: where you
  // hear them from. link: the jet's radar lock. rest: for bombs.step (bomb-flight.js), before the time.
  function airborne(dt, own, ears, link, ...rest) {
    const out = missiles.step(dt, clock.seconds, link);
    bursts.push(...out.bursts);
    for (const p of out.bursts) booms.add('missile', p, ears, clock.seconds);
    const bomb = bombs.step(dt, own, ...rest, clock.seconds, gone);
    for (const p of bomb.impacts) { booms.add('bomb', p, ears, clock.seconds); sky.blast(p, clock.seconds); }
    return { ignited: out.ignited, harmIgnited: out.harmIgnited, released: bomb.released };
  }

  function ownState(s) {
    const q = [s[sim.Q0], s[sim.Q1], s[sim.Q2], s[sim.Q3]];
    const [vn, ve, vd] = turn(q, [s[sim.U], s[sim.V], s[sim.W]]);
    return { q, north: s[sim.N], east: s[sim.E], up: s[sim.ALT], vn, ve, vu: -vd };
  }

  // The next weapon that has something left (the gun always does).
  function next() {
    const list = order();
    for (let k = 1; k <= list.length; k++) {
      const pick = list[(list.indexOf(weapon) + k) % list.length];
      if (pick === 'gun' || loadout.count(pick) > 0) { weapon = pick; return; }
    }
  }

  // Ground mode picks the bomb if there is one; leaving it goes back to the gun.
  function followMode() {
    if (tgp.on() === groundWas) return;
    groundWas = tgp.on();
    if (groundWas && loadout.count('gbu12') > 0) weapon = 'gbu12';
    else if (!groundWas && weapon === 'gbu12') weapon = 'gun';
  }

  // The stores system's word for armed: in SIMULATE it says SIM, and nothing with MASTER ARM off.
  const armed = () => (!F16.armSwitches ? 'RDY' : { arm: 'RDY', sim: 'SIM', off: '' }[armament.master()]);

  // What the HUD and the sounds need to know. The bomb is never "ready": that would show a missile's LOCK.
  function status() {
    if (F16.wcs === 'su27') { // its HUD and tones read `su` (sim/su27-wcs.js); no F-16 LOCK or growl
      const name = MISSILES[weapon]?.name ?? null, su = su27Wcs.info();
      return { name, left: name ? missiles.left(weapon) : 0, cue: '', ready: false, tone: false, su, launches, ...heard };
    }
    if (weapon === 'gun') return { name: null, launches, ...heard };
    if (weapon === 'gbu12') {
      const left = loadout.count('gbu12');
      return { name: GBU12.name, left, cue: !left ? 'EMPTY' : tgp.on() ? armed() : 'SEL A-G', ready: false, tone: false, bomb: bombs.status(), launches, ...heard };
    }
    if (weapon === 'harm') { // name: for the stores page; label and harm: for the HUD
      const left = loadout.count('harm');
      return { name: HARM.name, label: 'HARM', left, cue: left ? armed() : 'EMPTY', ready: false, tone: false, harm: harm.cue(), launches, ...heard };
    }
    // The F-16's AIM-120 symbols; its SHOOT waits for the launch zone (you may still fire outside it).
    const amraam = amraamCues.info(), outOfZone = !!amraam && !amraam.aim?.inRange;
    return { name: MISSILES[weapon].name, ...weaponLine({ type: weapon, seen, left: missiles.left(weapon), cue, outOfZone }), amraam, launches, ...heard };
  }

  return {
    useLock(fn) { lock = fn; },
    // One physics step. input: { fire, cycle }. s: the aircraft state. free: the pilot can act.
    step(dt, input, s, free) {
      if (input.cycle && !cycleWas) next();
      cycleWas = input.cycle;
      const own = ownState(s);
      gone = false;
      if (F16.wcs === 'su27') seen = su27Wcs.step(dt, { weapon, own, lock: lock(), seconds: clock.seconds, free, left: missiles.left(weapon) });
      else seen = free ? aim(own) : null;
      yourLock.id = trackWhileScan.on ? null : lock(); // the enemy's warning receiver shows a lock, not a TWS bug
      const stick = { x: input.podX, y: input.podY };
      const onHarm = weapon === 'harm'; // its list has the thumbstick then, not the pod
      tgp.step(dt, own, onHarm ? { x: 0, y: 0 } : stick, clock.seconds); // the targeting pod
      followMode();
      harm.step(dt, own, { stick, picked: weapon === 'harm', carried: loadout.count('harm') > 0 });
      const aimed = seen; // a radar missile needs the lock kept on it (sim/missile-datalink.js)
      if (input.fire && !triggerWas && free && seen !== null && armament.live() && missiles.fire(weapon, own, seen, () => !gone && lock() === aimed)) {
        const M = MISSILES[weapon];
        if (M.antiRadar) heard.harmLaunches++; else launches++;
        if (M.call) pilotCalls.add(M.call);
        shake(MISSILES.shake.launch.seconds, MISSILES.shake.launch.strength); // the thump as it drops away
      }
      triggerWas = input.fire;
      const ears = [own.north, own.east, own.up];
      const out = airborne(dt, own, ears, lock(), input.fire, free, weapon === 'gbu12');
      if (F16.wcs === 'su27') su27Wcs.watch(missiles.flying(), lock());
      amraamCues.step(dt, { on: airframe() === 'f16' && weapon === 'aim120', own, lock: lock(), seconds: clock.seconds, flying: missiles.flying(), left: missiles.left('aim120') });
      const away = (p) => Math.hypot(p[0] - own.north, p[1] - own.east, p[2] - own.up);
      if (out.released) {
        heard.releases++; // the rack's clunk: a bomb has no motor, so no launch sound
        shake(GBU12.shake.seconds, GBU12.shake.strength);
      }
      heard.harmIgnitions += out.harmIgnited;
      heard.ignitions += out.ignited.length - out.harmIgnited;
      for (const p of out.ignited) {
        if (away(p) < 60) shake(MISSILES.shake.ignite.seconds, MISSILES.shake.ignite.strength); // the motor lights close to you
      }
      heard.roar = 0;
      for (const m of missiles.flying()) {
        const M = MISSILES[m.type], lit = m.age - (M.drop ?? MISSILES.drop);
        if (lit > 0 && lit < M.burn) heard.roar = Math.max(heard.roar, 1 / (1 + away([m.n, m.e, m.u]) / 500));
      }
      cue = !MISSILES[weapon] ? '' : seen !== null ? (weapon === 'aim9' ? 'TONE' : 'SHOOT') : missiles.left(weapon) ? (weapon === 'aim9' ? 'SRCH' : 'NO LOCK') : 'EMPTY';
    },
    // After you have ejected, one physics step: nothing more leaves the jet, what has left it goes on.
    // s: the empty jet's state. out: { ears: your place [north, east, altitude], jetDown }.
    fly(dt, s, { ears, jetDown }) {
      gone = jetDown;
      const own = ownState(s);
      if (!gone) tgp.step(dt, own, { x: 0, y: 0 }, clock.seconds); // the pod holds its spot, hands off
      airborne(dt, own, ears, gone ? null : lock(), false, false, false);
      heard.roar = 0;
    },
    // surfaces: the jet's, to know which wing has come off with its missiles.
    draw(dt, surfaces) {
      view.update(dt, missiles.flying(), bursts);
      bombs.draw(dt);
      wrecks.update(clock.seconds);
      thud = booms.take(clock.seconds);
      ground.update(clock.seconds);
      bursts.length = 0;
      hang();
      stores.update((station) => (past ? past[station]?.on ?? null : loadout.on(station)), (station) => (past ? past[station]?.slots ?? [] : loadout.slots(station)), { '-1': !!surfaces?.wingL, 1: !!surfaces?.wingR });
    },
    gunSelected: () => weapon === 'gun',
    // For the crash replay (replay-events-flight.js).
    replay: {
      bombs: bombs.falling,
      takeImpacts: bombs.takeImpacts,
      stores: (then) => { past = then; },
      ground: (then) => ground.replay(then),
    },
    flying: missiles.flying, // your missiles in the air, for the crash replay
    // The newest still after someone that the enemy can know of: a radar missile only once it is active.
    incoming: () => missiles.flying().filter((m) => m.target !== null && !MISSILES[m.type].antiRadar && (!MISSILES[m.type].active || m.active)),
    status, // for the HUD and the seeker sound
    takeThud: () => { const was = thud; thud = null; return was; },
    // bombing: this is the "Bombing run" start, which hangs bombs on for the flight. lend: a fight's stores.
    reset(bombing = false, lend = null) { const kind = bombing ? 'bombing' : lend ?? null; if (kind !== lentFor) loadout.lend(null); lentFor = kind; loadout.lend(bombing ? GBU12.lend[airframe()] : lend, airframe()); tgp.reset(); mfdPages.reset(); su27Wcs.reset(); amraamCues.reset(); harm.reset(); bombs.reset(); groundWas = false; missiles.reset(); view.clear(); wrecks.clear(); booms.clear(); thud = null; ground.clear(); bursts.length = 0; weapon = 'gun'; launches = 0; Object.assign(heard, { releases: 0, ignitions: 0, harmLaunches: 0, harmIgnitions: 0, roar: 0 }); triggerWas = cycleWas = false; seen = null; gone = false; },
  };
}
