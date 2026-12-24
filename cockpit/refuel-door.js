// The F-16's fuel receptacle door behind the canopy, on your own jet only (the other F-16s keep the
// painted one in exterior-body.js). Opened by the AIR REFUEL switch: the door sinks in at the front
// and the socket shows, lit from the sides of the slipway at night.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { airRefuel } from '../sim/refuel-state.js';
import { COLORS as C, createSolids, block, cylinder } from './parts.js';
import { PAINT } from './exterior-shapes.js';
import { timeOfDay } from '../world/daylight.js';
import { darkness } from '../world/tanker-lights.js';

const SECONDS = 1.5;  // to open or shut
const SWING = 0.3;    // radians the front of the door drops
// The slipway's lights (the real jet dims them with a knob marked AERIAL REFUELING; here: on with the door).
const LAMP = 0xfff0c8, LAMP_DAY = 0.25; // colour, and how bright by day

export function createRefuelDoor(material) {
  const group = new THREE.Group();
  group.position.set(0, -0.135 - COCKPIT.railDrop, 2.35);
  group.rotation.x = 0.06; // along the spine

  // What the door uncovers: a dark slipway with the socket at its back and two guide lines.
  const inside = createSolids();
  inside.add(block(0.15, 0.002, 0.5), PAINT.inside, [0, 0.0045, 0]);
  inside.add(cylinder(0.045, 0.045, 0.008, 16), C.metal, [0, 0.006, -0.15]);
  inside.add(cylinder(0.026, 0.026, 0.009, 14), C.black, [0, 0.007, -0.15]);
  for (const side of [-1, 1]) inside.add(block(0.008, 0.002, 0.3), 0xd8d8d8, [side * 0.05, 0.006, 0.05]);
  const socket = inside.mesh(material);
  group.add(socket);

  const glow = new THREE.MeshBasicMaterial({ color: LAMP, fog: false });
  for (const side of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.004, 0.2), glow);
    strip.position.set(side * 0.066, 0.007, -0.08);
    socket.add(strip); // shown and hidden with it
  }

  // The door itself, hinged at its back edge: its front drops into the body.
  const panel = createSolids();
  panel.add(block(0.155, 0.004, 0.27), PAINT.line, [0, 0, -0.135]);
  const door = panel.mesh(material);
  door.position.set(0, 0.0075, 0.02);
  group.add(door);

  let open = 0; // 0 shut .. 1 open
  function update(dt) {
    const step = dt / SECONDS;
    open += Math.max(-step, Math.min(step, (airRefuel.open() ? 1 : 0) - open));
    socket.visible = open > 0;
    if (socket.visible) glow.color.setHex(LAMP).multiplyScalar(LAMP_DAY + (1 - LAMP_DAY) * darkness(timeOfDay.hour));
    door.rotation.x = -SWING * open;
  }
  update(0);

  return { group, update };
}
