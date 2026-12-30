// Draws the circling F-16s: the same outside model as the player's jet, gear up. In a fight they
// are gone, and the targets are whoever sim/sky.js says (the enemy, drawn by bandit-view.js).
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { CG } from '../config/landing-gear.js';
import { TRAFFIC } from '../config/traffic.js';
import { withFar } from './far-jet.js';
import { createSolids, block, COLORS } from '../cockpit/parts.js';
import { buildExterior } from '../cockpit/exterior.js';
import { addFixedSpeedBrakes } from '../cockpit/speed-brakes.js';
import { buildCanopy, buildCanopyFrame } from '../cockpit/canopy.js';
import { createCanopyGlass } from '../cockpit/canopy-glass.js';
import { addPilotBust } from '../cockpit/pilot-head.js';
import { PAINT } from '../cockpit/exterior-shapes.js';
import { circling, BANK, clock } from '../sim/traffic.js';
import { kills } from '../sim/kills.js';
import { sky } from '../sim/sky.js';
import { airRefuel } from '../sim/refuel-state.js';

// One jet, with the pilot's eye at the origin. Its shapes are built once and shared by the copies.
// tipMissiles: false leaves out the wingtip missiles: the player's jet hangs its own from the loadout.
export function buildJet({ tipMissiles = true, pod = false } = {}) {
  const solids = createSolids();
  const lowered = new THREE.Matrix4().makeTranslation(0, -COCKPIT.railDrop, 0);
  const shell = { add: (g, color, position, rotation) => solids.add(g, color, position, rotation, lowered) };
  buildExterior(shell, { tipMissiles, pod });
  addFixedSpeedBrakes(shell); // shut: these jets never use them
  buildCanopy(shell);
  buildCanopyFrame(shell);
  // There is no cockpit inside: a dark floor, a seat and the pilot's shoulders and helmet fill the bubble.
  solids.add(block(0.98, 0.02, 2.0), COLORS.black, [0, -0.55, -0.2]);
  solids.add(block(0.4, 0.55, 0.15), PAINT.dark, [0, -0.35, 0.4], [0.5, 0, 0]);
  addPilotBust(solids);
  const jet = new THREE.Group();
  jet.add(
    solids.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })),
    createCanopyGlass(),
  );
  return jet;
}

export function createTraffic() {
  const group = new THREE.Group();
  const model = buildJet();
  const jets = Array.from({ length: TRAFFIC.count }, () => {
    const near = model.clone();
    near.position.set(-CG[0], -CG[1], -CG[2]); // so it banks about its centre of gravity
    const body = withFar(near);
    const jet = new THREE.Group();
    jet.rotation.order = 'YXZ';
    jet.add(body);
    group.add(jet);
    return jet;
  });
  let seconds = 0;

  // Puts jet i where it is this many seconds on, or out of sight. The crash replay uses it too.
  function place(i, when, shown) {
    const jet = jets[i], at = circling(i, when);
    jet.visible = shown;
    jet.position.set(at.east, at.altitude, -at.north);
    jet.rotation.set(0, -at.heading, -BANK); // right wing down, into the turn
  }
  group.userData.jets = jets;
  group.userData.place = place;

  // dt: seconds since the last frame. Not called while the game is paused.
  function update(dt) {
    seconds += dt;
    clock.seconds = seconds;
    jets.forEach((_, i) => place(i, seconds, !sky.fighting() && !kills.isDown(i, seconds))); // shot down: gone until it respawns
  }
  // The tanker, for the radar only. It comes after the jets, so its number is one no weapon takes
  // (they all stop at sky.count()), and it keeps its place in the list when there is none.
  function tankerMark() {
    const t = airRefuel.info?.tanker;
    return t ? { north: t.north, east: t.east, altitude: t.altitude, heading: THREE.MathUtils.radToDeg(t.heading), down: false } : { down: true };
  }
  // Where the targets are now, for the radar.
  const targets = () => [...Array.from({ length: sky.count() }, (_, i) => {
    const at = sky.at(i, seconds);
    // hidden: an enemy still on the ground, which the radar does not pick out.
    return { ...at, heading: THREE.MathUtils.radToDeg(at.heading), down: at.hidden || kills.isDown(i, seconds) };
  }), tankerMark()];
  update(0);

  return { group, update, targets };
}
