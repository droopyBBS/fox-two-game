// The ATFLIR targeting pod on station 4, against the lower corner of the left engine bay: a slim
// grey body with the faceted sensor head and its window at the nose. Drawn from F/A-18C photos; sizes
// are estimates. y is before the outside is lowered by COCKPIT.railDrop.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { createSolids, block } from '../cockpit/parts.js';
import { F18_POD } from '../config/f18-body.js';

const { x: X, y: Y, nose: NOSE, length: LENGTH, radius: RADIUS } = F18_POD;
const BODY = 0x9096a0, DARK = 0x1f2226, BAND = 0x6c737c, GLASS = 0x2a3a48;

export function createF18Pod() {
  const solids = createSolids();
  const along = [Math.PI / 2, 0, 0];
  const tube = (top, bottom, length, colour, z, sides = 16, dy = 0) =>
    solids.add(new THREE.CylinderGeometry(top, bottom, length, sides), colour, [X, Y + dy, z], along);
  tube(RADIUS, RADIUS, LENGTH - 0.4, BODY, NOSE + 0.4 + (LENGTH - 0.4) / 2);
  tube(RADIUS * 0.5, RADIUS, 0.35, BODY, NOSE + LENGTH + 0.17);
  tube(RADIUS * 0.95, RADIUS * 0.7, 0.34, BODY, NOSE + 0.2, 8, -0.02); // the faceted head
  for (const z of [NOSE + 0.42, NOSE + 1.2]) tube(RADIUS + 0.006, RADIUS + 0.006, 0.035, BAND, z);
  solids.add(block(0.15, 0.13, 0.05), GLASS, [X - 0.01, Y - 0.03, NOSE + 0.04]);
  solids.add(block(0.012, 0.13, 0.06), DARK, [X - 0.01, Y - 0.03, NOSE + 0.035]);

  const mesh = solids.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.position.y = -COCKPIT.railDrop;
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
