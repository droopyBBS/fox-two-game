// One Su-27 seen from outside with nobody's cockpit inside: for the hangar view
// (world/loadout-view.js), which adds the gear itself.
import * as THREE from 'three';
import { block } from '../cockpit/parts.js';
import { addPilotBust } from '../cockpit/pilot-head.js';
import { createSu27Exterior } from './exterior.js';
import { createSu27Windscreen, createSu27Hood } from './canopy.js';
import { createSu27Exhaust } from './nozzles.js';
import { SU27 } from '../config/su27-model.js';

export function buildSu27Jet() {
  const exterior = createSu27Exterior();
  const windscreen = createSu27Windscreen(exterior.shell);
  // A dark floor, a seat and the pilot's shoulders and helmet fill the bubble.
  exterior.shell.add(block(0.94, 0.02, 2.7), SU27.paint.inside, [0, -0.62, 0.05]);
  exterior.shell.add(block(0.42, 0.7, 0.16), SU27.paint.frame, [0, -0.22, 0.45], [0.3, 0, 0]);
  addPilotBust(exterior.raw); // already placed for the seat: not lowered again
  const { fixed, wings, surfaces } = exterior.finish();
  const jet = new THREE.Group();
  jet.add(fixed, wings.left, wings.right, surfaces.group, windscreen, createSu27Hood().group, createSu27Exhaust().nozzle.group);
  return jet;
}
