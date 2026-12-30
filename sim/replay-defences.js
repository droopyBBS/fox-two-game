// What the crash replay records of the enemy base's defences: the guns' tracers and where rounds
// burst themselves, and for every gun, launcher and shooter which way it was turned, whether it was
// firing and whether it was destroyed. Also the camera's view of the one that got you. Read back at
// any time, in any order. No graphics code. Their missiles are sim/replay-missiles.js's.
import { createShotLog } from './replay-shots.js';
import { DEFENCES } from '../config/defences.js';
import { CRASH } from '../config/crash.js';

// Drawing only, as world/enemy-defence-motion.js: the search aerial goes on turning while the replay holds.
const AERIAL = 3.5;
const [YAW, PITCH, COS, SIN, FIRING, DOWN] = [0, 1, 2, 3, 4, 5];

// Was it the ground that got you? last: { shooter: the jet's number or null, ground: the unit's or null }.
export const groundGotYou = (last) => last?.ground != null && last.shooter == null;

export function createDefenceLog(timeline) {
  const shots = createShotLog(timeline);
  const tracks = [];
  const row = new Float64Array(6), out = new Float64Array(6);
  let guns = null; // the guns as sim/replay-shots.js reads a gun
  const A = DEFENCES.aaa, spec = { drag: A.drag, muzzleSpeed: A.speed, life: A.selfDestruct };

  return {
    shots,
    // After each physics step of flight. units: sim/defences.js. poses: world/enemy-defence-motion.js,
    // in the same order. puffs: [[north, east, up]] new on this step.
    step(units, poses, puffs) {
      guns ??= units.filter((u) => u.gun).map((u) => ({ takeStruck: () => [], bullets: u.gun.rounds, spec: () => spec }));
      shots.step(guns);
      units.forEach((u, i) => {
        const p = poses[i];
        row[YAW] = p.yaw;
        row[PITCH] = p.pitch;
        row[COS] = Math.cos(p.spin);
        row[SIN] = Math.sin(p.spin);
        row[FIRING] = u.gun?.firing() ? 1 : 0;
        row[DOWN] = p.t.health <= 0 ? 1 : 0;
        tracks[i] ??= timeline.track({ size: 6, held: [FIRING, DOWN] });
        tracks[i].write(row);
      });
      for (const at of puffs) timeline.event('flak', [...at]);
    },
    // Unit i at time t: { yaw, pitch, spin, firing, down }, or null. held: seconds past the end.
    read(i, t, held = 0) {
      if (!tracks[i]?.read(t, out)) return null;
      const down = !!out[DOWN];
      return {
        yaw: out[YAW], pitch: out[PITCH], down, firing: !!out[FIRING] && !held,
        spin: Math.atan2(out[SIN], out[COS]) + (down ? 0 : held * AERIAL),
      };
    },
    // draw([north, east, up], age) for each puff, `life` seconds long, showing at time t.
    puffs(t, held, life, draw) {
      for (const e of timeline.events(t + held - life, t)) if (e.type === 'flak') draw(e.data, t + held - e.t);
    },
    reset() { shots.reset(); },
  };
}

// The camera's subject for unit i (as sim/replay-subjects.js makes them): behind it, looking the way
// it is turned.
export function groundSubject(log, unit, i, from, to) {
  let held = [unit.north, unit.east, unit.top, 1, 0, 0, 0];
  return {
    id: 'enemy', label: CRASH.views.groundLabel[unit.kind], from, to, camera: CRASH.views.ground,
    sample(t) {
      const then = log.read(i, t);
      if (then) held = [unit.north, unit.east, unit.top, Math.cos(then.yaw / 2), 0, 0, Math.sin(then.yaw / 2)];
      return held;
    },
  };
}
