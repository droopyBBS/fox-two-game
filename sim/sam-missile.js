// The radar launcher's missiles (the 9K33 Osa's 9M33): command guided, so the launcher's radar must
// hold you until it arrives. Lose it behind a hill or across its line of sight and the missile has
// nothing to steer for. One in the air at a time. The hook sim/defences.js calls. No graphics code.
import { DEFENCES } from '../config/defences.js';
import { createMissiles } from './missile.js';

// view: what it can find and hit (sim/your-jet.js).
export function createSamMissile(view) {
  const C = DEFENCES.sam;
  let left = C.missiles, gap = 0, newest = 0, held = false;
  const stores = {
    take() { if (!left) return null; left--; return { at: [0, 0, 0] }; },
    count: () => left,
    rearm() { left = C.missiles; },
  };
  const missiles = createMissiles(view, stores);
  const holds = () => held;

  // Off the rail towards where you will be.
  function launch([north, east, up], me) {
    const t = Math.hypot(me.north - north, me.east - east, me.altitude - up) / C.lead;
    const to = [me.north + me.vn * t - north, me.east + me.ve * t - east, me.altitude + me.vu * t - up];
    const k = C.eject / (Math.hypot(...to) || 1);
    const own = { q: [1, 0, 0, 0], north, east, up, vn: to[0] * k, ve: to[1] * k, vu: to[2] * k + C.loft };
    if (!missiles.fire('osa', own, 0, holds)) return;
    newest = missiles.flying().at(-1).id;
    gap = C.gap;
  }

  return {
    flying: missiles.flying,
    left: () => left,
    // Rises with each launch, for the warning receiver.
    shot: () => newest,
    reset() { missiles.reset(); gap = newest = 0; held = false; },
    // support: the radar holds you. ready: it may launch.
    step(dt, { launcher, me, support, ready, seconds }) {
      held = support;
      gap -= dt;
      if (ready && gap <= 0 && !missiles.flying().some((m) => m.target !== null)) launch(launcher, me);
      return missiles.step(dt, seconds);
    },
  };
}
