// The tanker's flight: straight legs and gentle left turns, round and round a racetrack, stepped
// with the physics so it does not shake beside your jet. Places handed out in its own (banked)
// frame are [right, up, aft] of the boom's pivot. No graphics code.
import { G } from './state.js';

const DEG = Math.PI / 180;
const between = (a, b, t) => a + (b - a) * t;

// A left turn of 180 degrees: the bank rolls in, is held, and rolls out again.
function turnPlan(speed, { bank, rollRate }) {
  const most = bank * DEG, ramp = bank / rollRate;
  const rolled = (b) => (G * ramp * -Math.log(Math.cos(b))) / (speed * most); // radians turned by bank b
  const rate = (G * Math.tan(most)) / speed;
  const hold = (Math.PI - 2 * rolled(most)) / rate;
  const total = 2 * ramp + hold;
  const early = (t) => (t < ramp ? rolled((most * t) / ramp) : rolled(most) + rate * (Math.min(t, ramp + hold) - ramp));
  return {
    total,
    bank: (t) => most * Math.max(0, Math.min(1, t / ramp, (total - t) / ramp)),
    turned: (t) => (t <= ramp + hold ? early(t) : Math.PI - early(Math.max(0, total - t))),
  };
}

export function createTanker() {
  // heading: radians from north. bank: radians, right wing down (so negative in its left turns).
  const s = { north: 0, east: 0, altitude: 0, heading: 0, bank: 0, speed: 0 };
  const before = { ...s };
  let plan = null;       // its turns, or null to fly straight for ever
  let straight = 0;      // the length of its straight legs, metres
  let toGo = Infinity;   // metres of straight left
  let turn = null;       // while turning: { t, from }

  function leg(dt) {
    let heading = s.heading;
    if (turn) {
      turn.t = Math.min(plan.total, turn.t + dt);
      heading = turn.from - plan.turned(turn.t);
      s.bank = -plan.bank(turn.t);
    }
    const middle = (s.heading + heading) / 2;
    s.north += Math.cos(middle) * s.speed * dt;
    s.east += Math.sin(middle) * s.speed * dt;
    s.heading = heading;
    if (turn) {
      if (turn.t >= plan.total) { turn = null; toGo = straight; }
    } else {
      toGo -= s.speed * dt;
      if (toGo <= 0) turn = { t: 0, from: s.heading };
    }
  }

  return {
    state: s,
    // to: where and how fast. racetrack: { straight, bank, rollRate }, or none to fly straight.
    // first: metres of straight before the first turn.
    place({ racetrack = null, first = racetrack?.straight, ...to }) {
      Object.assign(s, { bank: 0 }, to);
      Object.assign(before, s);
      plan = racetrack ? turnPlan(s.speed, racetrack) : null;
      straight = racetrack?.straight ?? 0;
      toGo = racetrack ? first : Infinity;
      turn = null;
    },
    step(dt) {
      Object.assign(before, s);
      leg(dt);
    },
    // t of the way from the step before to this one.
    pose(t) {
      return {
        north: between(before.north, s.north, t),
        east: between(before.east, s.east, t),
        altitude: between(before.altitude, s.altitude, t),
        heading: between(before.heading, s.heading, t),
        bank: between(before.bank, s.bank, t),
      };
    },
    // A point in the world (north, east, down) in the tanker's frame.
    local(north, east, down) {
      const n = north - s.north, e = east - s.east, up = -down - s.altitude;
      const cos = Math.cos(s.heading), sin = Math.sin(s.heading);
      const right = e * cos - n * sin, level = Math.cos(s.bank), tipped = Math.sin(s.bank);
      return [right * level - up * tipped, right * tipped + up * level, -(n * cos + e * sin)];
    },
    turning: () => turn !== null,
  };
}
