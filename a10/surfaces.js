// The control surfaces that move on the player's A-10: elevators, rudders, ailerons and flaps. The
// ailerons are split: with the speed brake their two halves open apart (the A-10 has no other air
// brake). Angles follow the flight computer's signs: positive is back edge down (rudders: left).
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { A10 } from '../config/a10-model.js';
import { createSolids } from '../cockpit/parts.js';

const RAD = Math.PI / 180;

export function createA10Surfaces(movers, wings, paint) {
  const group = new THREE.Group();
  const meshes = {};
  for (const [key, piece] of Object.entries(movers)) {
    const solids = createSolids();
    const toHinge = new THREE.Matrix4().makeTranslation(-piece.pivot.x, -piece.pivot.y, -piece.pivot.z);
    for (const [geometry, colour] of piece.parts) solids.add(geometry, colour, undefined, undefined, toHinge);
    const mesh = solids.mesh(paint);
    mesh.position.set(piece.pivot.x, piece.pivot.y - COCKPIT.railDrop, piece.pivot.z); // lowered with the outside
    mesh.userData.axis = piece.axis;
    (wings[piece.host] ?? group).add(mesh);
    meshes[key] = mesh;
  }
  const turn = (key, degrees) => meshes[key].quaternion.setFromAxisAngle(meshes[key].userData.axis, degrees * RAD);

  // surfaces: from the flight computer (and tef from sim/flaps.js, brake 0..1). stick: the pilot's
  // pitch, roll and yaw, which the surfaces follow, as on the other jets.
  function update(surfaces, stick) {
    const t = A10.travel;
    const { tef = 0 } = surfaces ?? {};
    const open = surfaces?.brake ?? 0; // the split ailerons, 0 to 1
    const elevator = stick ? -stick.pitch * t.elevator : surfaces?.elevator ?? 0;
    const rudder = stick ? -stick.yaw * t.rudder : surfaces?.rudder ?? 0;
    const aileron = stick ? -stick.roll * t.aileron : surfaces?.aileron ?? 0; // roll right is negative
    for (const k of ['L', 'R']) {
      const roll = k === 'R' ? aileron : -aileron;
      turn(`aileron${k}Up`, roll - open * t.split);
      turn(`aileron${k}Lo`, roll + open * t.split);
      turn(`flapIn${k}`, tef);
      turn(`flapOut${k}`, tef);
      turn(`elevator${k}`, elevator);
      turn(`rudder${k}`, rudder);
    }
  }
  return { group, update };
}
