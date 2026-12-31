// One A-10 seen from outside with nobody's cockpit inside: for the hangar view (world/loadout-view.js),
// which adds the gear and stores itself.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { createSolids, block } from '../cockpit/parts.js';
import { addPilotBust } from '../cockpit/pilot-head.js';
import { A10 } from '../config/a10-model.js';
import { buildA10Exterior } from './exterior.js';
import { createA10Windscreen, createA10Hood } from './canopy.js';
import { createA10Pod } from './pod.js';
import { createA10Stencils } from './stencils.js';

export function buildA10Jet() {
  const solids = createSolids();
  const lowered = new THREE.Matrix4().makeTranslation(0, -COCKPIT.railDrop, 0);
  const shell = { add: (g, color, position, rotation) => solids.add(g, color, position, rotation, lowered) };
  buildA10Exterior(shell);
  const windscreen = createA10Windscreen(shell);
  // A dark floor, a seat and the pilot's shoulders and helmet fill the bubble.
  solids.add(block(0.98, 0.02, 2.8), A10.paint.inside, [0, -0.62, 0.1]);
  solids.add(block(0.42, 0.7, 0.16), A10.paint.dark, [0, -0.35, 0.42], [0.3, 0, 0]);
  addPilotBust(solids);
  const jet = new THREE.Group();
  jet.add(solids.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })),
    windscreen, createA10Hood().group, createA10Pod(), createA10Stencils());
  return jet;
}
