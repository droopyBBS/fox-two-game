// The GBU-12 in flight: the release cue, the drop when the trigger is held inside it, the fall onto
// the pod's laser spot, and the explosion's damage. How a bomb flies is in sim/bomb.js.
import { GBU12 as B } from './config/gbu12.js';
import { stepBomb, canDrop, groundContact } from './sim/bomb.js';
import { loadout } from './sim/loadout.js';
import { tgp } from './sim/tgp.js';
import { groundTargets } from './sim/ground-targets.js';
import { turn } from './sim/hitbox.js';
import { armament } from './sim/arming.js';
import { createBombView } from './world/bomb-view.js';

const DEG = 180 / Math.PI;

export function createBombFlight(world) {
  const view = createBombView(world);
  const flying = []; // { p, v, age, time: the fall expected at release, laser: does it see the spot }
  const bursts = []; // [n, e, u] since the last frame was drawn
  const impacts = []; // [n, e, u] since the crash replay last asked
  let triggerWas = false, waiting = false; // a press stays good until the cue comes up, for one bomb
  let cue = null, sinceCue = 1;

  // The cue, ten times a second: in range, too far (and how long to go) or too close.
  function judge(own, pod, spot) {
    const flat = Math.hypot(spot[0] - own.p[0], spot[1] - own.p[1]) || 1;
    const closing = (own.v[0] * (spot[0] - own.p[0]) + own.v[1] * (spot[1] - own.p[1])) / flat;
    const bearing = Math.atan2(spot[1] - own.p[1], spot[0] - own.p[0]) * DEG;
    const track = Math.atan2(own.v[1], own.v[0]) * DEG;
    const steer = ((bearing - track + 540) % 360) - 180; // degrees right of where you are going
    const out = { steer, ready: false, wait: null, close: false, noLaser: !pod.visible };
    if (Math.abs(steer) > B.cueCone || closing < 30) return out;
    const drop = canDrop(own, spot);
    out.ready = drop.ready && pod.visible;
    if (!drop.ready && drop.long < 0) out.wait = -drop.long / closing;
    out.close = !drop.ready && drop.long >= 0;
    return out;
  }

  return {
    // One physics step. own: the jet { q, north, east, up, vn, ve, vu }. selected: the GBU-12 is picked.
    // Returns { released, impacts: [[n, e, u]] }.
    // dark: nothing is left to lase for them.
    step(dt, own, fire, free, selected, seconds, dark = false) {
      const out = { released: false, impacts: [] };
      const pod = tgp.status();
      const spot = pod.point ? [pod.point.north, pod.point.east, pod.point.up] : null;
      const jet = { p: [own.north, own.east, own.up], v: [own.vn, own.ve, own.vu] };
      if (selected && spot && free && loadout.count('gbu12') > 0) {
        if ((sinceCue += dt) >= 0.1) { cue = judge(jet, pod, spot); sinceCue = 0; }
      } else { cue = null; sinceCue = 1; }

      if (fire && !triggerWas) waiting = true;
      if (!fire) waiting = false;
      triggerWas = fire;
      if (waiting && cue?.ready && armament.live()) { // MASTER ARM off or SIMULATE: nothing leaves
        const rail = loadout.take('gbu12');
        if (rail) {
          const [n, e, d] = turn(own.q, rail.at);
          const [dn, de, dd] = turn(own.q, [0, 0, B.eject]); // the rack pushes it away from the belly
          const bomb = { p: [own.north + n, own.east + e, own.up - d], v: [own.vn + dn, own.ve + de, own.vu - dd], age: 0, laser: true };
          bomb.time = canDrop(jet, spot).time;
          flying.push(bomb);
          out.released = true;
          waiting = false;
          sinceCue = 1;
        }
      }

      for (let i = flying.length - 1; i >= 0; i--) {
        const bomb = flying[i];
        const from = [...bomb.p];
        bomb.laser = !dark && !!spot && pod.visible && armament.lasing();
        stepBomb(bomb, dt, bomb.laser ? spot : null);
        const at = groundTargets.strike(from, bomb.p, 0, seconds)?.at ?? groundContact(from, bomb.p);
        if (!at && bomb.age < 120) continue;
        const [north, east, up] = at ?? bomb.p;
        groundTargets.blast({ north, east, up }, B.blast.radius, B.blast.strength, seconds);
        bursts.push([north, east, up]);
        impacts.push([north, east, up]);
        out.impacts.push([north, east, up]);
        flying.splice(i, 1);
      }
      armament.setFiring(flying.some((b) => b.laser));
      return out;
    },
    // Once a frame, also while the jet is falling or crashing.
    draw(dt) {
      view.update(dt, flying, bursts);
      bursts.length = 0;
    },
    // For the HUD: the cue (null when not aiming), and the soonest bomb on its way.
    status() {
      const first = flying.reduce((a, b) => (!a || b.time - b.age < a.time - a.age ? b : a), null);
      return { cue, fall: first ? Math.max(0, first.time - first.age) : null, lost: flying.some((b) => !b.laser && b.age > B.arm) };
    },
    falling: () => flying, // for the crash replay's recording
    takeImpacts: () => impacts.splice(0),
    reset() { flying.length = 0; bursts.length = impacts.length = 0; view.clear(); cue = null; sinceCue = 1; triggerWas = waiting = false; },
  };
}
