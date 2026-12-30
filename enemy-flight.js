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
import { liveLayer } from './world/live-layer.js';

// base: sim/enemy-base.js, or nothing while it is not wired in.
export function createEnemyFlight(world, base) {
  const jets = createEnemyJets({ base, counter: () => createCountermeasureFlight(world) });
  const live = liveLayer(world); // out of sight during the crash replay
  const views = jets.jets.map(() => {
    const look = buildEnemyJet();
    return { gear: look.gear, view: createBanditView(live, { model: look.model, nozzles: SU27_NOZZLES }) };
  });
  const tracers = createShotEffects(live);
  const missileView = createMissileView(live);
  const bursts = [], hits = []; // since the last frame was drawn
  let shown = false;

  // How jet i looks now.
  function look(j, i) {
    const { phase, gear } = jets.scramble.jet(i);
    const burner = j.fighting ? j.bandit.burner() : phase === 'roll' || phase === 'climb';
    return { state: j.bandit.aircraft.state, alive: !jets.isDown(i), burner, firing: j.firing, stage: j.bandit.damage.stage(), gear };
  }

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
    // For the crash replay's recording (sim/replay-others.js), or null while the area is not there.
    snapshot() {
      if (!jets.live()) return null;
      return {
        jets: jets.jets.map((j, i) => ({ id: j.id, look: 'su27', ...look(j, i) })),
        missiles: jets.jets.flatMap((j) => j.missiles.flying()),
        stage: jets.damage.stage(), hits: jets.you.hits(), struckBy: jets.you.struckBy(), shooter: jets.shooter(),
      };
    },
    // Once a frame. others: more missiles to draw and hear, the ground defences' (enemy-defence-flight.js).
    draw(dt, aircraft, others) {
      if (!jets.live()) return;
      shown = true;
      jets.jets.forEach((j, i) => {
        views[i].gear(jets.scramble.jet(i).gear);
        // The first view also draws your own jet's smoke.
        views[i].view.update(dt, look(j, i), i === 0 && aircraft ? { state: aircraft.state, stage: jets.damage.stage() } : null);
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
