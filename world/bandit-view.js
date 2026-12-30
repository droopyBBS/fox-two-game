// What an enemy jet looks like (in a 1v1 fight the F-16 outside model in desert paint, or the model
// it is given), its afterburner and gun flash, and the smoke and fire of a damaged jet (either one).
// Sits in the world group.
import * as THREE from 'three';
import { CG } from '../config/landing-gear.js';
import * as sim from '../sim/flight.js';
import { turn } from '../sim/hitbox.js';
import { buildJet } from './traffic.js';
import { createBillboards } from './billboards.js';
import { withFar } from './far-jet.js';

const PAINT = [0.85, 0.68, 0.46]; // multiplies the grey paint: a sandy "aggressor" jet
const PUFFS = 500;
// By damage stage (sim/damage.js): seconds between puffs (0: none), shade, size in metres.
const SMOKE = [null, [0.05, 0.6, 2.5], [0.035, 0.3, 3.5], [0.02, 0.07, 5]];
const NOSE = 4; // metres ahead of the centre of gravity

const attitude = (s, out) => out.set(s[sim.Q2], -s[sim.Q3], -s[sim.Q1], s[sim.Q0]);

function paint(jet) {
  const colors = jet.children[0].geometry.attributes.color;
  for (let i = 0; i < colors.count; i++) colors.setXYZ(i, colors.getX(i) * PAINT[0], colors.getY(i) * PAINT[1], colors.getZ(i) * PAINT[2]);
  colors.needsUpdate = true;
}

// The 1v1 fight's enemy. nozzles: [forward, right, down] from the centre of gravity.
function f16Look() {
  const model = buildJet();
  paint(model);
  model.position.set(-CG[0], -CG[1], -CG[2]); // so it turns about its centre of gravity
  return { model, nozzles: [[-9, 0, 0]] };
}

export function createBanditView(world, { model, nozzles } = f16Look()) {
  const jet = new THREE.Group();
  jet.add(withFar(model));
  jet.visible = false;
  world.add(jet);

  const smoke = createBillboards({ most: PUFFS });
  const glow = createBillboards({ most: 8, additive: true, lumpy: false, minAngle: 0.002 });
  world.add(smoke.mesh, glow.mesh);
  const puffs = [];
  const owed = [0, 0]; // one per trail: the enemy's and yours
  const before = new THREE.Quaternion(), after = new THREE.Quaternion();

  // A point [forward, right, down] from a jet's centre, in the drawing's axes.
  function along(s, point) {
    const [n, e, d] = turn([s[sim.Q0], s[sim.Q1], s[sim.Q2], s[sim.Q3]], point);
    return [s[sim.E] + e, s[sim.ALT] - d, -(s[sim.N] + n)];
  }

  return {
    // Every frame. enemy: { state, alive, burner, firing, stage, flicker? }; mine: { state, stage } or null.
    // flicker: the gun flash's, 0 to 1, where it is not to be left to chance (the replay).
    update(dt, enemy, mine) {
      glow.begin();
      [enemy && enemy.alive ? enemy : null, mine].forEach((source, k) => {
        const S = source && SMOKE[source.stage];
        if (!S) { owed[k] = 0; return; }
        const [x, y, z] = along(source.state, nozzles[0]);
        for (owed[k] += dt; owed[k] >= S[0]; owed[k] -= S[0]) {
          if (puffs.length >= PUFFS) puffs.shift();
          puffs.push({ x, y, z, age: 0, shade: S[1], size: S[2] });
        }
        if (source.stage === 3) glow.add(x, y, z, 3 + Math.random() * 2, 1, 0.45, 0.1, 0.9);
      });
      smoke.begin();
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        if ((p.age += dt) > 6) { puffs.splice(i, 1); continue; }
        smoke.add(p.x, p.y, p.z, p.size * (0.5 + p.age * 0.5), p.shade, p.shade, p.shade, 0.6 * (1 - p.age / 6));
      }
      smoke.end();
      if (enemy?.alive && enemy.burner) for (const n of nozzles) glow.add(...along(enemy.state, n), 1.6, 1, 0.55, 0.2, 0.9);
      if (enemy?.alive && enemy.firing) glow.add(...along(enemy.state, [NOSE, 0, 0]), 1.5 + (enemy.flicker ?? Math.random()), 1, 0.8, 0.35, 1);
      glow.end();
    },
    // Where to draw the enemy: t of the way from one physics step (previous) to the next (state).
    pose(shown, previous, state, t) {
      jet.visible = shown;
      if (!shown) return;
      const at = (i) => THREE.MathUtils.lerp(previous[i], state[i], t);
      jet.position.set(at(sim.E), at(sim.ALT), -at(sim.N));
      jet.quaternion.slerpQuaternions(attitude(previous, before), attitude(state, after), t);
    },
    clear() {
      puffs.length = 0;
      owed.fill(0);
      jet.visible = false;
      for (const b of [smoke, glow]) { b.begin(); b.end(); }
    },
  };
}
