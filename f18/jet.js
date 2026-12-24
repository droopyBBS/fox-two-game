// One F/A-18C seen from outside, like buildJet() in world/traffic.js: the pilot's eye at the origin,
// no cockpit inside (a dark floor, a seat and a helmet fill the bubble), gear up. The hangar view
// (world/loadout-view.js) adds the gear itself, so it is not drawn here.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { createSolids, block } from '../cockpit/parts.js';
import { addPilotBust } from '../cockpit/pilot-head.js';
import { buildF18Exterior } from './exterior.js';
import { buildF18Canopy, buildF18CanopyFrame } from './canopy.js';
import { createF18Windscreen, createF18BubbleGlass } from './canopy-glass.js';
import { createF18SpeedBrake } from './speed-brake.js';
import { PAINT } from './shapes.js';
import { HORNET } from './cockpit-numbers.js';
import { createF18Pod } from './pod.js';

export function buildF18Jet() {
  const solids = createSolids();
  const lowered = new THREE.Matrix4().makeTranslation(0, -COCKPIT.railDrop, 0);
  const shell = { add: (g, color, position, rotation) => solids.add(g, color, position, rotation, lowered) };
  buildF18Exterior(shell);
  buildF18Canopy(shell);
  buildF18CanopyFrame(shell);
  // A dark floor, a seat and the pilot's shoulders and helmet fill the bubble.
  solids.add(block(0.78, 0.02, 3.5), HORNET.black, [0, -0.6, 0.15]);
  solids.add(block(0.4, 0.55, 0.15), PAINT.dark, [0, -0.35, 0.4], [0.5, 0, 0]);
  addPilotBust(solids);
  const jet = new THREE.Group();
  jet.add(
    solids.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })),
    createF18Windscreen(), createF18BubbleGlass(), createF18SpeedBrake().group, // brake shut
    createF18Pod(),
  );
  return jet;
}
