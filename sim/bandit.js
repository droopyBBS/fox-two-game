// The enemy jet: its flight, its pilot's decisions (when to shoot and when to throw flares) and
// its damage. No graphics code.
import * as sim from './flight.js';
import { FIGHT } from '../config/fight.js';
import { MISSILES } from '../config/missile.js';
import { turn } from './hitbox.js';
import { repairWings } from './wing-loss.js';
import { createGLoad } from './g-load.js';
import { createDamage } from './damage.js';
import { fly, geometry, gunPoint, angle, skill } from './bandit-pilot.js';

// The flight state as the things around it want it.
export function body(s) {
  const q = [s[sim.Q0], s[sim.Q1], s[sim.Q2], s[sim.Q3]];
  const v = turn(q, [s[sim.U], s[sim.V], s[sim.W]]);
  return {
    q, p: [s[sim.N], s[sim.E], -s[sim.ALT]], v,
    north: s[sim.N], east: s[sim.E], altitude: s[sim.ALT], up: s[sim.ALT],
    vn: v[0], ve: v[1], vu: -v[2], climb: -v[2],
    speed: Math.hypot(...v), rollRate: s[sim.P],
    heading: Math.atan2(2 * (q[0] * q[3] + q[1] * q[2]), 1 - 2 * (q[2] * q[2] + q[3] * q[3])),
    bank: Math.atan2(2 * (q[0] * q[1] + q[2] * q[3]), 1 - 2 * (q[1] * q[1] + q[2] * q[2])),
  };
}

export function createBandit() {
  const aircraft = sim.createAircraft(FIGHT.altitude);
  const previous = new Float64Array(aircraft.state.length);
  const damage = createDamage();
  let pilot = createGLoad();
  let memory = {};
  let stick = { pitch: 0, roll: 0, yaw: 0, throttle: 0.8, speedBrake: false };
  let time = 0, think = 0, held = 0, gap = 0, wander = [0, 0, 0];
  let seenHim = null; // where you were when it last looked
  let burst = 0;      // seconds into a burst of its cannon (negative: resting)
  let threat = null; // { missile, since, noticed }: a missile of yours on the way
  let lever = 0.8;   // where its throttle really is

  return {
    aircraft, previous, damage,
    reset() {
      damage.reset();
      repairWings(aircraft.surfaces); // one it lost last time stays off otherwise
      pilot = createGLoad();
      memory = {};
      time = think = held = gap = burst = 0;
      threat = seenHim = null;
      previous.set(aircraft.state);
      stick = { pitch: 0, roll: 0, yaw: 0, throttle: aircraft.trimLever, speedBrake: false };
      lever = aircraft.trimLever;
    },
    // One physics step. him: your body(). incoming: your newest missile still after it, or null.
    // hold: weapons not allowed yet. Returns { gun: trigger held, missile: fire one, flare: button down }.
    step(dt, him, { incoming = null, hold = false } = {}) {
      const S = skill.get();
      const me = body(aircraft.state);
      time += dt;
      think -= dt;
      gap -= dt;
      if (!incoming) threat = null;
      else if (threat?.missile !== incoming) threat = { missile: incoming, since: time, noticed: Math.random() < S.flare };
      const reacting = threat?.noticed && time - threat.since > S.react;
      if (think <= 0 || !seenHim) {
        think = S.think;
        seenHim = { p: [...him.p], v: [...him.v], q: him.q, at: time };
        const spread = S.aim * (geometry(me, him).range / 1000);
        wander = [0, 1, 2].map(() => (Math.random() - 0.5) * 2 * spread);
      }
      // It steers all the time, on where it expects you from that last look.
      const old = time - seenHim.at;
      stick = fly(me, { ...seenHim, p: seenHim.p.map((x, k) => x + seenHim.v[k] * old) }, S, memory, time);

      const g = geometry(me, him);
      const armed = !hold && time > S.grace && !pilot.out();
      // Missile: hold you in the seeker for a moment first.
      const seen = g.off < (MISSILES.aim9.seekerCone * 0.75 * Math.PI) / 180 && g.range < S.missileRange && g.range > FIGHT.minMissileRange;
      held = armed && seen ? held + dt : 0;
      const missile = held > S.lockTime && gap <= 0;
      if (missile) { gap = FIGHT.missileGap; held = 0; }
      // Cannon: only with the nose where the rounds need to go.
      const point = gunPoint(me, him).map((x, k) => x + wander[k] - me.p[k]);
      const onYou = armed && g.range < S.gunRange && angle(turn(me.q, [1, 0, 0]), point) < 0.035 + 6 / Math.max(g.range, 100);
      if (burst < 0) burst = Math.min(0, burst + dt);
      const gun = onYou && burst >= 0;
      if (gun && (burst += dt) > FIGHT.burst.fire) burst = -FIGHT.burst.rest;

      const control = damage.controls();
      const input = {
        pitch: pilot.out() ? 0 : stick.pitch * control, // blacked out like you: the stick centres
        roll: pilot.out() ? 0 : stick.roll * control,
        yaw: stick.yaw * control,
        throttle: reacting && S.throttleBack && me.speed > 150 ? 0.2 : stick.throttle, // never slow for it
        speedBrake: stick.speedBrake,
        engine: damage.engine(),
        gearDown: false,
      };
      lever = input.throttle;
      previous.set(aircraft.state);
      sim.step(aircraft, input, dt);
      pilot.step(aircraft.nz, dt);
      damage.step(dt);
      // Flares: press again every second while the missile is on its way.
      const flare = !!reacting && (time - threat.since - S.react) % 1.2 < 0.1;
      return { gun, missile, flare };
    },
    move: () => ({ name: memory.move, until: memory.until }), // its defensive move just now
    heat: () => (lever > 0.8 ? 'ab' : lever < 0.25 ? 'idle' : 'mil'),
    burner: () => lever > 0.8,
  };
}
