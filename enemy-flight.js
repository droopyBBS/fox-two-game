// What you see, hear and feel of the enemy area's jets. Their doings are in sim/enemy-jets.js.
import * as sim from './sim/flight.js';
import { SCRAMBLE } from './config/scramble.js';
import { createEnemyJets } from './sim/enemy-jets.js';
import { clock } from './sim/traffic.js';
import { booms } from './sim/booms.js';
import { createCountermeasureFlight } from './countermeasure-flight.js';
import { createShotEffects } from './world/shot-effects.js';
import { createMissileView } from './world/missile-view.js';
import { createBanditView } from './world/bandit-view.js';
import { buildEnemyJet, SU27_NOZZLES } from './world/enemy-model.js';
import { shake } from './ui/vibration.js';

// base: sim/enemy-base.js, or nothing while it is not wired in.
export function createEnemyFlight(world, base) {
  const jets = createEnemyJets({ base, counter: () => createCountermeasureFlight(world) });
  const views = jets.jets.map(() => {
    const look = buildEnemyJet();
    return { gear: look.gear, view: createBanditView(world, { model: look.model, nozzles: SU27_NOZZLES }) };
  });
  const tracers = createShotEffects(world);
  const missileView = createMissileView(world);
  const bursts = [], hits = []; // since the last frame was drawn
  let shown = false;

  function clear() {
    for (const { view } of views) view.clear();
    tracers.clear();
    missileView.clear();
    bursts.length = hits.length = 0;
    shown = false;
  }

  return {
    jets,
    reset(aircraft, where) {
      jets.reset(aircraft, where);
      clear();
    },
    limit: jets.limit,
    step(dt, aircraft, options) {
      const out = jets.step(dt, aircraft, options);
      hits.push(...out.hits);
      bursts.push(...out.bursts);
      if (out.shake) shake(...out.shake);
      return out;
    },
    warning: jets.warning,
    // Once a frame. others: more missiles to draw and hear, the ground defences' (enemy-defence-flight.js).
    draw(dt, aircraft, others) {
      if (!jets.live()) return;
      shown = true;
      jets.jets.forEach((j, i) => {
        views[i].gear(jets.scramble.jet(i).gear);
        const enemy = { state: j.bandit.aircraft.state, alive: !jets.isDown(i), burner: j.fighting ? j.bandit.burner() : ['roll', 'climb'].includes(jets.scramble.jet(i).phase), firing: j.firing, stage: j.bandit.damage.stage() };
        // The first view also draws your own jet's smoke.
        views[i].view.update(dt, enemy, i === 0 ? { state: aircraft.state, stage: jets.damage.stage() } : null);
        j.counter.draw(dt);
      });
      tracers.update(dt, jets.jets.flatMap((j) => j.gun.bullets()), { hits });
      bursts.push(...(others?.takeBursts() ?? []));
      missileView.update(dt, [...jets.jets.flatMap((j) => j.missiles.flying()), ...(others?.flying() ?? [])], bursts);
      const ears = [world.position.z, -world.position.x, -world.position.y]; // the pilot, even after ejecting
      for (const at of bursts) booms.add('missile', at, ears, clock.seconds); // weapon-flight.js plays them
      hits.length = bursts.length = 0;
    },
    pose(t) {
      if (!shown || !jets.live()) return;
      const north = world.position.z, east = -world.position.x;
      jets.jets.forEach((j, i) => {
        const s = j.bandit.aircraft.state;
        const near = Math.hypot(s[sim.N] - north, s[sim.E] - east) < SCRAMBLE.drawRange;
        views[i].view.pose(near && !jets.isDown(i), j.bandit.previous, s, t);
      });
    },
  };
}
