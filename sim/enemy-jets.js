// The enemy area's two jets: in their shelters until you come near, then the scramble
// (sim/scramble.js), then the same pilot as in a 1v1 fight (sim/bandit.js), flying F-16 numbers
// whatever you fly. Their weapons, the damage both ways, and what destroys them. No graphics code.
import * as sim from './flight.js';
import { FIGHT } from '../config/fight.js';
import { TRAFFIC } from '../config/traffic.js';
import { ENEMY_BASE } from '../config/enemy-base.js';
import { SCRAMBLE } from '../config/scramble.js';
import { SU27_FLIGHT } from '../config/su27-flight.js';
import { asF16, airframe } from './airframe.js';
import { createBandit, body } from './bandit.js';
import { createScramble } from './scramble.js';
import { createDamage } from './damage.js';
import { createYourJet, carried } from './your-jet.js';
import { createGun } from './gun.js';
import { createMissiles } from './missile.js';
import { incoming as closingOn } from './missile-warning.js';
import { isFight, placeLevel } from './fight-start.js';
import { sky } from './sky.js';
import { kills } from './kills.js';
import { clock } from './traffic.js';
import { touching } from './hitbox.js';
import { createJetRadar } from './enemy-jet-radar.js';
import { AREA_JETS } from '../config/bvr.js';
import { rwr } from './rwr.js';
import { isMission } from './mission.js';

// What the area is told about its base (sim/enemy-base.js, which restarts with your weapons, through
// sky.onReset). Left out: nothing is ever destroyed.
const WHOLE = { hangarDown: () => false, runwayDown: () => false };
const NO_FLARES = () => ({ step() {}, draw() {}, items: () => [], reset() {} });
export const inArea = (where) => !isFight(where) && where !== 'refuel'; // the flights it is there on
// A jet with no way to be warned (no scope drawn for it) is left alone: the area stays asleep.
export const fightsBack = () => SCRAMBLE.jets.includes(airframe());

export function createEnemyJets({ base = WHOLE, counter = NO_FLARES, random = Math.random } = {}) {
  const mine = createDamage(random);
  const you = createYourJet(mine);
  const scramble = createScramble();
  let live = false, stamp = 0, told = false;
  let shooter = null, counted = 0; // the jet that last hit you, and your hits counted so far
  let asleep = false, saidAsleep = false; // for your jet (fightsBack), and whether you have been told

  const jets = ENEMY_BASE.hangars.map((spot, k) => {
    const left = { aim9: 0, r27r: 0 }; // heat and radar missiles
    let side = 1;
    const stores = {
      take(type) { if (!left[type]) return null; left[type]--; side = -side; return { at: [0, 4.7 * side, 0.5] }; },
      count: (type) => left[type] ?? 0,
      rearm() { left.aim9 = FIGHT.missiles; left.r27r = AREA_JETS.missiles; },
    };
    return {
      k, id: TRAFFIC.count + k, radar: createJetRadar(`su${k}`, k),
      bandit: createBandit(), gun: createGun(you.view), missiles: createMissiles(you.view, stores), counter: counter(),
      at: null, fighting: false, firing: false,
    };
  });
  const dead = (j) => kills.isDown(j.id, clock.seconds);
  const destroy = (j) => kills.down(j.id, clock.seconds);
  // Under a shelter's roof, the shelter still standing: no seeker sees it and no missile reaches it.
  const sheltered = (j) => !j.fighting && scramble.inShelter(j.k) && !base.hangarDown(j.k);

  // Writes where the path has the jet into its flight state, for everything that looks at it.
  function pose(j) {
    const p = scramble.jet(j.k), s = j.bandit.aircraft.state;
    const h = (p.heading * Math.PI) / 360, q = (p.pitch * Math.PI) / 360;
    s.fill(0);
    s[sim.N] = p.north;
    s[sim.E] = p.east;
    s[sim.ALT] = scramble.altitude(j.k);
    s[sim.U] = p.speed;
    s[sim.Q0] = Math.cos(h) * Math.cos(q);
    s[sim.Q1] = -Math.sin(h) * Math.sin(q);
    s[sim.Q2] = Math.cos(h) * Math.sin(q);
    s[sim.Q3] = Math.sin(h) * Math.cos(q);
    j.at = body(s);
  }

  // Up and clear: the flight model and the pilot take it from where the path left it.
  function takeOver(j) {
    const p = scramble.jet(j.k), aircraft = j.bandit.aircraft, s = aircraft.state;
    asF16(() => placeLevel(aircraft, p.north, p.east, p.heading, scramble.altitude(j.k), p.speed));
    // Still climbing: the nose stays up by the climb angle.
    const h = (p.heading * Math.PI) / 360, q = (p.pitch * Math.PI / 180 + Math.atan2(s[sim.W], s[sim.U])) / 2;
    s[sim.Q0] = Math.cos(h) * Math.cos(q);
    s[sim.Q1] = -Math.sin(h) * Math.sin(q);
    s[sim.Q2] = Math.cos(h) * Math.sin(q);
    s[sim.Q3] = Math.sin(h) * Math.cos(q);
    j.bandit.reset(true); // damage taken on the ground stays
    j.fighting = true;
    j.at = body(s);
  }

  // A round or a missile of yours: true when the jet comes apart.
  function struck(k, points, info) {
    const j = jets[k], damage = j.bandit.damage;
    if (info?.missile) {
      if (sheltered(j)) return false; // the concrete takes it
      if (scramble.onGround(k)) return true; // standing still, there is no surviving that
      damage.missile();
    } else for (let n = 0; n < Math.max(1, points) && !damage.destroyed(); n++) damage.round(); // a bigger round counts for more
    return damage.destroyed();
  }

  const source = {
    count: jets.length,
    at(k, seconds) {
      const j = jets[k];
      return {
        ...carried(j.at, stamp, seconds), heat: heat(j), shape: SU27_FLIGHT.hitbox.balls,
        hidden: !j.fighting && scramble.onGround(k), sheltered: sheltered(j),
      };
    },
    flares: (k) => jets[k].counter.items(),
    blast([north, east, up], seconds) {
      for (const j of jets) {
        if (!kills.isDown(j.id, seconds) && Math.hypot(j.at.north - north, j.at.east - east, j.at.altitude - up) < SCRAMBLE.bombRadius) kills.down(j.id, seconds);
      }
    },
  };
  function heat(j) {
    if (j.fighting) return j.bandit.heat();
    const phase = scramble.jet(j.k).phase;
    return phase === 'roll' || phase === 'climb' ? 'ab' : phase === 'parked' ? 'idle' : 'mil';
  }

  return {
    jets,
    you, // you as their weapons find you: the ground defences shoot at the same (sim/defences.js)
    live: () => live,
    shooter: () => shooter,
    scramble,
    // Every restart, after your own weapons' (which clear who has been shot down).
    reset(aircraft, where) {
      live = inArea(where);
      sky.join(live ? source : null);
      kills.join(live ? struck : null);
      told = saidAsleep = isMission(where); // a mission: parked, and not a word about them
      shooter = null;
      counted = 0;
      asleep = isMission(where) || !fightsBack();
      scramble.reset();
      mine.reset();
      you.reset();
      you.set(body(aircraft.state), 0.5, [], clock.seconds);
      stamp = clock.seconds;
      for (const j of jets) {
        asF16(() => { j.bandit.reset(); j.gun.reset(); });
        j.missiles.reset();
        j.counter.reset('su27'); // its own chaff and flares, whatever you fly
        j.radar.reset();
        j.fighting = j.firing = false;
        pose(j);
        j.bandit.previous.set(j.bandit.aircraft.state);
      }
    },
    // Your stick and engine, less what damage takes away.
    limit(input) {
      if (!live) return input;
      const c = mine.controls();
      return { ...input, pitch: input.pitch * c, roll: input.roll * c, yaw: input.yaw * c, engine: (input.engine ?? 1) * mine.engine() };
    },
    // One physics step, after yours. As fight-flight.js. Returns { note, broke, destroyed, shake, hits, bursts }.
    step(dt, aircraft, { lever = 0.8, flares = [], incoming = null, gone = false } = {}) {
      const out = { note: null, broke: null, destroyed: false, shake: null, hits: [], bursts: [] };
      if (!live) return out;
      const me = body(aircraft.state);
      you.set(me, lever, flares, clock.seconds);
      stamp = clock.seconds;
      if (!gone && !scramble.awake() && Math.hypot(me.north - ENEMY_BASE.north, me.east - ENEMY_BASE.east) < ENEMY_BASE.wakeRange) {
        if (!asleep) scramble.wake(); // without a word: the user wants no HUD message about it
        else if (!saidAsleep) {
          saidAsleep = true;
          out.note = SCRAMBLE.asleepNote;
        }
      }
      const threats = []; // their radars, for your warning scope
      if (you.hits() !== counted) shooter = null; // the ground has hit you since
      for (const j of jets) {
        const { bandit } = j;
        let act = { gun: false, missile: false, flare: false };
        if (!dead(j) && !j.fighting && scramble.inShelter(j.k) && base.hangarDown(j.k)) destroy(j);
        if (!dead(j) && !j.fighting) {
          scramble.step(j.k, dt, !base.runwayDown());
          bandit.previous.set(bandit.aircraft.state);
          pose(j);
          bandit.damage.step(dt);
          if (scramble.jet(j.k).phase === 'airborne') takeOver(j);
        } else if (!dead(j)) {
          act = asF16(() => bandit.step(dt, me, { incoming: [incoming ?? []].flat().filter((m) => m.target === j.id), hold: gone || mine.destroyed() || aircraft.onGround })); // no shooting at a parked jet
          j.at = body(bandit.aircraft.state);
          if (bandit.aircraft.event === 'crash') destroy(j);
        }
        if (bandit.damage.destroyed()) destroy(j);
        j.counter.step(dt, act.flare, bandit.aircraft.state, false, false);

        const own = { q: j.at.q, north: j.at.north, east: j.at.east, up: j.at.altitude, vn: j.at.vn, ve: j.at.ve, vu: j.at.vu };
        if (act.missile && !dead(j)) j.missiles.fire('aim9', own, 0);
        // Its radar, only once it is up: nothing is fired from the ground.
        const radar = j.radar.step(dt, {
          enemy: j.fighting && !dead(j) ? j.at : null, me: gone ? null : me, flying: j.missiles.flying(),
          left: j.missiles.left('r27r'), armed: !aircraft.onGround && !mine.destroyed() && !bandit.out(),
        });
        if (radar.shoot) j.missiles.fire('r27r', own, 0, j.radar.holds);
        threats.push(...radar.threats);
        j.firing = act.gun && !dead(j) && !gone;
        const before = you.hits();
        out.hits.push(...asF16(() => j.gun.step(dt, j.firing, own, clock.seconds)).hits);
        out.bursts.push(...j.missiles.step(dt, clock.seconds).bursts);
        if (you.hits() > before) shooter = j.id;

        if (!gone && !dead(j) && touching(you.balls(), { q: j.at.q, north: j.at.north, east: j.at.east, up: j.at.altitude, shape: SU27_FLIGHT.hitbox.balls })) {
          destroy(j);
          out.destroyed = true;
        }
      }
      counted = you.hits();
      rwr.report('jets', threats);
      const felt = you.report(dt, gone);
      out.shake = felt.shake;
      out.broke = felt.broke;
      out.note = felt.note ?? out.note;
      if (!gone && mine.destroyed()) { out.destroyed = true; out.note = 'SHOT DOWN'; }
      if (!told && jets.every(dead)) { told = true; out.note = 'BOTH ENEMY JETS DOWN'; }
      return out;
    },
    // One of their missiles is closing on you.
    warning: () => live && !!you.body() && jets.some((j) => closingOn(j.missiles.flying(), you.body())),
    isDown: (k) => dead(jets[k]),
    jetsDown: () => jets.filter(dead).length,
    damage: mine, // yours: for the ground defences to add to, and for the smoke
  };
}
