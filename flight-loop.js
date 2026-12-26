// Runs the simulation: fixed steps, restarts, crashes and drawing the jet's motion.
import * as THREE from 'three';
import * as sim from './sim/flight.js';
import { CG } from './config/landing-gear.js';
import { F16 } from './config/f16.js';
import { PARKING } from './config/airfield.js';
import { resetOnApproach, createLandingJudge } from './sim/approach.js';
import { resetOnBombingRun } from './sim/bombing-start.js';
import { createGLoad } from './sim/g-load.js';
import { level } from './sim/assist.js';
import { createEjection } from './ejection-flight.js';
import { underRoof } from './sim/ejection.js';
import { repairWings, wingsLost } from './sim/wing-loss.js';
import { createGearLimit } from './sim/gear-limit.js';
import { createWingDebris } from './world/wing-debris.js';
import { createCrash } from './crash-flight.js';
import { hitsTraffic } from './sim/traffic.js';
import { createGunFlight } from './gun-flight.js';
import { createWeaponFlight } from './weapon-flight.js';
import { createCountermeasureFlight } from './countermeasure-flight.js';
import { createCarrierFlight } from './carrier-flight.js';
import { createMeatball } from './world/meatball.js';
import { createCatapultView } from './world/catapult-view.js';
import { startInfo } from './sim/starts.js';
import { armament } from './sim/arming.js';
import { createOpponents } from './opponents.js';
import { createTankerFlight } from './tanker-flight.js';
import { createFixedSteps } from './sim/fixed-steps.js';

// North-east-down (and forward-right-down) to the drawing's right-up-back axes.
const attitude = (s, out) => out.set(s[sim.Q2], -s[sim.Q3], -s[sim.Q1], s[sim.Q0]);

// onRestart({ cold, onGround, cleared }) (see sim/starts.js) is told about every restart, including the first.
// base: the enemy base (sim/enemy-base.js), for its jets.
export function createFlight(controls, jet, plane, world, onRestart, base) {
  const aircraft = sim.createAircraft();
  const previous = new Float64Array(aircraft.state.length); // one physics step ago
  const before = new THREE.Quaternion();
  const after = new THREE.Quaternion();
  let waiting = 0;
  const onward = createFixedSteps(sim.STEP); // for what flies on after a crash or an ejection
  let message = '';
  let messageUntil = 0;
  let start = 'hangar';
  let judge = null; // only in the landing challenge
  const centre = new THREE.Vector3();
  let ejection = null; // once the handle is pulled
  const crash = createCrash(jet, plane, world); // after a crash: flames, black, replay
  const pilot = createGLoad(); // blackout and redout
  const debris = createWingDebris(plane, world); // wings that came off
  const gearLimit = createGearLimit();
  const gun = createGunFlight(world, plane); // the cannon
  const weapons = createWeaponFlight(world, plane); // the selector and the missiles
  const counter = createCountermeasureFlight(world); // chaff and flares
  const carrier = createCarrierFlight(createMeatball(world), createCatapultView(world)); // the catapult, the wires, the landing aid
  const fight = createOpponents(world, base); // the 1v1 fight, and the enemy area's jets
  const tanker = createTankerFlight(world); // mid-air refuelling
  let breakage = null; // what broke last, for the sound: 'wing', 'wingDug' or 'gear'
  let wings = 0; // wings lost so far this flight
  let beginner = false; // easy flying: some leveling, and no blacking out

  // where: 'hangar', 'runway', 'challenge', 'carrier', 'trap', 'bombing', 'refuel', 'enemy', a kind of fight (config/fight.js), or an altitude for level flight. Left out, the last start is used again.
  function restart(where = start) {
    const refused = fight.refuses(where);
    if (refused) { where = F16.quickStartAltitude; say(refused, performance.now()); }
    if (!tanker.canFly(where)) { where = F16.quickStartAltitude; say('REFUELLING: F-16 AND A-10 ONLY', performance.now()); }
    start = where;
    tanker.reset(where);
    ejection = null;
    plane.visible = true;
    plane.position.set(0, 0, 0);
    plane.quaternion.identity();
    const onGround = where === 'hangar' || where === 'runway';
    if (where === 'hangar') sim.resetOnRunway(aircraft, PARKING.north, PARKING.east, PARKING.heading);
    else if (where === 'runway') sim.resetOnRunway(aircraft);
    else if (where === 'challenge') resetOnApproach(aircraft);
    else if (where === 'carrier') carrier.reset(aircraft);
    else if (where === 'trap') carrier.resetLanding(aircraft);
    else if (where === 'bombing') resetOnBombingRun(aircraft);
    else if (where === 'refuel') tanker.place(aircraft);
    else if (fight.is(where)) fight.place(aircraft, where);
    else sim.reset(aircraft, where);
    if (where !== 'carrier' && where !== 'trap') carrier.clear();
    repairWings(aircraft.surfaces);
    gearLimit.reset(aircraft.surfaces);
    judge = where === 'challenge' ? createLandingJudge() : null;
    previous.set(aircraft.state);
    pilot.reset();
    controls.state.chocked = false;
    onRestart?.(startInfo(where));
    controls.setThrottle(aircraft.trimLever, onGround);
    if (where === 'challenge' || where === 'carrier' || where === 'trap') controls.state.gearDown = true;
    waiting = 0;
    onward.reset();
    crash.reset();
    debris.reset();
    wings = 0;
    gun.reset();
    weapons.reset(where === 'bombing', fight.lend(where));
    counter.reset();
    const fightNote = fight.reset(aircraft, where);
    if (fightNote) say(fightNote, performance.now(), fight.noteTime());
    armament.reset(where); // MASTER ARM and LASER ARM: off on the ground, on ready to fight
  }

  function say(text, now, lasts = 3000) {
    message = text;
    messageUntil = now + lasts;
  }

  function advance(dt, now) {
    debris.update(dt);
    gun.draw(dt);
    weapons.draw(dt, aircraft.surfaces);
    carrier.draw(aircraft, dt);
    counter.draw(dt);
    fight.draw(dt, aircraft);
    if (aircraft.surfaces.gearOff) controls.state.gearDown = false; // there is nothing to lower
    if (controls.state.eject && !ejection && !crash.active()) {
      controls.state.eject = false;
      ejection = createEjection(aircraft, controls.state);
      if (!ejection) say('NO EJECTING IN A HANGAR', now);
      else fight.lost('EJECTED');
    }
    if (ejection || crash.active()) {
      onward.run(dt, () => { // the enemy and the tanker fly on
        fight.step(sim.STEP, aircraft, { gone: true });
        tanker.step(sim.STEP, aircraft, { gone: true });
      });
      if ((ejection ?? crash).advance(dt)) { fight.over(); restart(); }
      return;
    }
    waiting += dt;
    controls.state.onGround = aircraft.onGround;
    while (waiting >= sim.STEP) {
      previous.set(aircraft.state);
      // Blacked out, the hand on the stick does nothing and it centres.
      let input = pilot.out() ? { ...controls.state, pitch: 0, roll: 0 } : controls.state;
      if (beginner) input = level(input, sim.readings(aircraft));
      sim.step(aircraft, tanker.limit(fight.limit(input)), sim.STEP);
      crash.record(aircraft.state);
      const indoors = underRoof(aircraft.state[sim.N], aircraft.state[sim.E], aircraft.state[sim.ALT]); // nothing fires in a hangar
      if (indoors && controls.state.fire) say('NO FIRING IN A HANGAR', now);
      gun.step(sim.STEP, controls.state.fire && !pilot.out() && !indoors && weapons.gunSelected() && armament.live() && !fight.holding(), aircraft.state);
      const fuelling = tanker.step(sim.STEP, aircraft, { button: controls.state.cycle });
      if (fuelling.note) say(fuelling.note, now);
      if (fuelling.crash && !aircraft.event) aircraft.event = 'crash';
      weapons.step(sim.STEP, tanker.weaponInput(controls.state), aircraft.state, !pilot.out() && !aircraft.onGround && !indoors && !fight.holding()); // no launches with the weight on the wheels
      const cmNote = counter.step(sim.STEP, controls.state.dispense, aircraft.state, aircraft.onGround, pilot.out());
      if (cmNote) say(cmNote, now);
      const deckNote = carrier.step(sim.STEP, aircraft, controls.state, start === 'carrier');
      if (deckNote) say(deckNote, now);
      const fought = fight.step(sim.STEP, aircraft, { lever: controls.state.throttle, flares: counter.items(), incoming: weapons.incoming() });
      if (fought.note) say(fought.note, now);
      if (fought.broke) breakage = fought.broke;
      if (fought.destroyed && !aircraft.event) aircraft.event = 'crash';
      if (!aircraft.event && !fight.fighting() && hitsTraffic(aircraft.state.slice(sim.Q0, sim.Q3 + 1), aircraft.state[sim.N], aircraft.state[sim.E], aircraft.state[sim.ALT])) aircraft.event = 'crash';
      if (wingsLost(aircraft.surfaces) > wings) {
        say('WING LOST', now);
        breakage = aircraft.surfaces.wingL === 2 || aircraft.surfaces.wingR === 2 ? 'wingDug' : 'wing';
        debris.snap(aircraft);
      }
      if (gearLimit.step(aircraft, sim.readings(aircraft), sim.STEP)) {
        say('GEAR TORN OFF', now);
        breakage = 'gear';
        controls.state.gearDown = false;
        debris.snapGear(aircraft);
      }
      wings = wingsLost(aircraft.surfaces);
      if (!beginner) pilot.step(aircraft.nz, sim.STEP);
      waiting -= sim.STEP;
      const verdict = !aircraft.event && judge?.(aircraft);
      if (verdict) say(verdict, now);
      if (!aircraft.event) continue;
      if (aircraft.event === 'crash') {
        crash.begin();
        fight.lost('YOU CRASHED'); // already decided if you were shot down
        say('CRASHED', now);
        previous.set(aircraft.state);
      } else {
        if (aircraft.event === 'fault') console.error('Simulation fault', [...aircraft.state]);
        say(aircraft.event === 'edge' ? 'EDGE OF MAP' : 'SIM FAULT', now);
        restart();
      }
      waiting = 0;
    }
  }

  // The jet stays at the origin and turns about it, while the state is its centre of
  // gravity, so the world is shifted to match. Draw partway between the last two physics steps.
  function place() {
    if (ejection) { fight.pose(onward.share()); tanker.pose(onward.share()); return ejection.place(jet, plane, world); }
    const t = crash.active() ? 1 : waiting / sim.STEP;
    fight.pose(crash.active() ? onward.share() : t);
    const replayed = crash.place(); // watching the replay
    tanker.pose(crash.active() ? onward.share() : t, onward.behind(crash.lag()));
    if (replayed) return;
    const s = aircraft.state;
    const between = (i) => THREE.MathUtils.lerp(previous[i], s[i], t);
    jet.quaternion.slerpQuaternions(attitude(previous, before), attitude(s, after), t);
    centre.set(...CG).applyQuaternion(jet.quaternion);
    world.position.set(-between(sim.E), -between(sim.ALT), between(sim.N)).add(centre);
  }

  restart();
  return {
    aircraft,
    surfaces: () => aircraft.surfaces, // elevator, aileron and rudder angles, for drawing
    restart,
    started: () => start, // the last start, as restart() takes it
    advance,
    place,
    beginner: () => beginner,
    rounds: gun.rounds,
    rates: () => [aircraft.state[sim.P], aircraft.state[sim.Q], aircraft.state[sim.R]], // roll, pitch and yaw rates, rad/s
    firing: gun.firing,
    catapult: carrier.status,
    weapon: weapons.status,
    useLock: weapons.useLock,
    takeThud: weapons.takeThud,
    takeResult: fight.takeResult,
    missileWarning: fight.warning,
    dispensed: counter.shots,
    setBeginner: (on) => { beginner = on; },
    crashed: crash.active,
    replaying: crash.replaying,
    takeBreakage: () => { const was = breakage; breakage = null; return was; },
    crashPhase: crash.phase,
    // For the displays, sounds and scenery: they follow the pilot, not an empty jet.
    readings: () => ejection?.readings() ?? sim.readings(aircraft),
    vision: () => (crash.active() || ejection ? null : pilot.vision), // a crash clears the view, to show it
    message: (now) => (now < messageUntil ? message : ''),
  };
}
