// What in the crash replay makes a sound, and when and where, worked out from the recording on the
// black screen before the replay (for sim/replay-sound.js). Each function reads one thing's record.
// Places are [north, east, up]; t is the recording's time. No graphics or sound code.
import { MISSILES } from '../config/missile.js';
import { REPLAY_SOUND as S } from '../config/replay-sound.js';
import { heightAt } from './terrain.js';
import { onWater } from './booms.js';

const LOOK = 1 / 30; // seconds between looks for a change
const LONGEST_FALL = 200; // seconds: every wreck has hit by then

const boom = (t, kind, at) => ({ t, kind: 'boom', boom: kind, at: [...at], water: onWater(at) });

// Your jet. read(t): sim/replay-jet.js. ending: null if you crashed in it (at `to`), else
// { hit: { t, burst } of the empty jet, or null }.
export function jetSounds(read, from, to, ending) {
  const hit = ending ? ending.hit : { t: to - 1e-3, burst: true };
  const gone = hit?.t ?? Infinity;
  const events = [];
  const place = (jet) => [jet.pose[0], jet.pose[1], jet.pose[2]];
  if (hit?.burst) {
    const jet = read(hit.t);
    if (jet) events.push({ t: hit.t, kind: 'impact', at: place(jet) });
  }
  // Wings and gear coming off.
  let was = null;
  for (let t = from; t <= to; t += LOOK) {
    const jet = read(t);
    if (!jet) continue;
    const { wingL, wingR, gearOff } = jet.surfaces;
    const at = place(jet), low = at[2] - heightAt(at[0], at[1]) < 30;
    if (was && (wingL > was.wingL || wingR > was.wingR)) events.push({ t, kind: 'wing', near: 'breaking', at, low });
    if (was && gearOff > was.gearOff) events.push({ t, kind: 'gear', near: 'breaking', at, low });
    was = { wingL, wingR, gearOff };
  }
  return {
    events,
    voices(t, held) {
      const jet = t + held < gone ? read(t + held) : null; // the empty jet flies on past the end
      return jet ? [{ voice: 'engineMine', at: place(jet), power: jet.power }] : [];
    },
  };
}

// Your cannon. read(t): [north, east, up] while it fires, else null.
export const cannonSounds = (read) => ({
  voices(t, held) {
    const at = held ? null : read(t);
    return at ? [{ voice: 'gunMine', at }] : [];
  },
});

// jets: sim/replay-others.js. The enemy's engines and cannon, and their wrecks hitting.
export function enemySounds(jets) {
  return {
    events: wreckEvents(jets.list().map((j) => jets.wreckOf(j.id)).filter(Boolean)),
    voices(t, held) {
      const out = [];
      for (const { id } of jets.list()) {
        const jet = jets.read(id, t);
        if (!jet || jet.wreck) continue;
        const at = [jet.north, jet.east, jet.altitude];
        out.push({ voice: 'engineOther', at, power: jet.burner ? S.engine.burner : S.engine.dry });
        if (jet.firing && !held) out.push({ voice: 'gunOther', at });
      }
      return out;
    },
  };
}

// wrecks: [{ born, path }] (sim/replay-wreck.js): the bang as each hits the ground or sea.
export function wreckEvents(wrecks) {
  return wrecks.flatMap(({ born, path }) => {
    const end = path.at(LONGEST_FALL);
    return end.down ? [boom(born + LONGEST_FALL - end.down.age, 'wreck', [end.n, end.e, end.u])] : [];
  });
}

// missiles: sim/replay-missiles.js. Every launch, motor and burst.
export function missileSounds(missiles) {
  const list = missiles.list().slice();
  const M = (r) => MISSILES[r.type];
  const drop = (r) => M(r).drop ?? MISSILES.drop;
  const where = (r, t) => missiles.place(r, t).slice(0, 3);
  const events = [];
  for (const r of list) {
    const harm = M(r).antiRadar; // its own two sounds (config/harm.js), carrying as far as a launch
    events.push({ t: r.born, kind: harm ? 'harmLaunch' : 'launch', ...(harm && { near: 'launch' }), at: where(r, r.born) });
    const lit = r.born + drop(r);
    if (r.died === null || r.died > lit) events.push({ t: lit, kind: harm ? 'harmIgnite' : 'ignite', near: 'launch', at: where(r, lit) });
    if (r.burst && r.died !== null) events.push(boom(r.died, 'missile', r.end));
  }
  return {
    events,
    voices(t, held) {
      if (held) return [];
      const out = [];
      for (const r of list) {
        const m = missiles.read(r, t);
        if (m && m.age > drop(r) && m.age - drop(r) < M(r).burn) out.push({ voice: 'motor', at: [m.n, m.e, m.u] });
      }
      return out;
    },
  };
}

// bombs: sim/replay-bombs.js. The rack letting go, and the bang.
export const bombSounds = (bombs) => ({
  events: [
    ...bombs.releases().map(({ t, at }) => ({ t, kind: 'release', at })),
    ...bombs.bursts().map((b) => boom(b.t, 'bomb', b.at)),
  ],
});

// decoys: sim/replay-decoys.js. The dispenser's pop. A flare and a chaff bundle that leave together
// are one shot, and one pop, as in flight.
export function decoySounds(decoys) {
  const events = [];
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 30;
  for (let i = 0; i < decoys.count(); i++) {
    const t = decoys.born(i), at = [...decoys.place(i, 0)];
    if (!events.some((e) => Math.abs(e.t - t) < LOOK / 2 && near(e.at, at))) events.push({ t, kind: 'flare', at });
  }
  return { events };
}

// log: sim/replay-seat.js. The canopy, the rocket, the chute, and you coming down.
export function seatSounds(log, to) {
  const events = [];
  let phase = null;
  // The last look is at the very end, where a killing blow is.
  for (let at = log.pulled() ?? Infinity; at < to + LOOK; at += LOOK) {
    const t = Math.min(at, to - 1e-3);
    const you = log.read(Math.min(at, to));
    if (!you || you.sincePull < 0 || you.phase === phase) continue;
    phase = you.phase;
    if (phase !== 'coast') events.push({ t, kind: 'eject', phase, at: [you.north, you.east, you.altitude] });
  }
  return { events };
}

// The enemy base's guns. log: sim/replay-defences.js. units: sim/defences.js.
export const flakSounds = (log, units) => ({
  voices(t, held) {
    if (held) return [];
    return units.flatMap((u, i) => (u.gun && log.read(i, t)?.firing ? [{ voice: 'flak', at: u.gun.muzzle }] : []));
  },
});
