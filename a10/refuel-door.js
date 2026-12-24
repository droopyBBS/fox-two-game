// The A-10's fuel receptacle in the nose, ahead of the windscreen: the slipway door over the dark
// slot painted by body.js. Opened by the RCVR lever on the fuel panel: the door drops at the front
// and the socket shows.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { A10 } from '../config/a10-model.js';
import { airRefuel } from '../sim/refuel-state.js';
import { createSolids, block, cylinder } from '../cockpit/parts.js';
import { between } from './shapes.js';

export function createA10RefuelDoor(material) {
  const { z, length, width, swing, seconds } = A10.slipway;
  const P = A10.paint;
  const group = new THREE.Group();
  group.position.set(0, between(A10.body, z)[2] + 0.004 - COCKPIT.railDrop, z);
  group.rotation.x = -0.3; // along the nose, as the slot under it

  // What the door uncovers: the socket at the back of the slot, and two white guide lines.
  const inside = createSolids();
  inside.add(cylinder(0.045, 0.045, 0.008, 16), P.metal, [0, 0.004, length * 0.3]);
  inside.add(cylinder(0.026, 0.026, 0.009, 14), P.inside, [0, 0.0048, length * 0.3]);
  for (const side of [-1, 1]) inside.add(block(0.008, 0.002, length * 0.55), P.white, [side * width * 0.36, 0.0055, -length * 0.1]);
  const socket = inside.mesh(material);
  group.add(socket);

  // The door, hinged at its back edge.
  const panel = createSolids();
  panel.add(block(width + 0.006, 0.004, length + 0.006), P.nose, [0, 0, -length / 2]);
  panel.add(block(0.004, 0.001, length), P.line, [0, 0.0022, -length / 2]);
  const door = panel.mesh(material);
  door.position.set(0, 0.009, length / 2);
  group.add(door);

  let open = 0; // 0 shut .. 1 open
  function update(dt) {
    const step = dt / seconds;
    open += Math.max(-step, Math.min(step, (airRefuel.open() ? 1 : 0) - open));
    socket.visible = open > 0;
    door.rotation.x = -swing * open;
  }
  update(0);

  return { group, update };
}
