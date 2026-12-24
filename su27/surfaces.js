// The control surfaces that move on the Su-27: all-moving tailplanes (also apart for roll), two
// rudders, flaperons, leading-edge flaps and the speed brake. Angles follow the flight computer's
// signs: positive is back edge down (rudders: left; leading-edge flaps: front edge down).
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { SU27 } from '../config/su27-model.js';
import { createSolids } from '../cockpit/parts.js';
import { camouflage } from './shapes.js';

const RAD = Math.PI / 180;

export function createSu27Surfaces(movers, wings, paint) {
  const group = new THREE.Group();
  const meshes = {};
  for (const [key, piece] of Object.entries(movers)) {
    const solids = createSolids();
    const toHinge = new THREE.Matrix4().makeTranslation(-piece.pivot.x, -piece.pivot.y, -piece.pivot.z);
    for (const [geometry, colour] of piece.parts) solids.add(geometry, colour, undefined, undefined, toHinge);
    const mesh = solids.mesh(paint);
    mesh.geometry = camouflage(mesh.geometry, piece.pivot.toArray()); // the patches carry on across it
    mesh.position.set(piece.pivot.x, piece.pivot.y - COCKPIT.railDrop, piece.pivot.z); // lowered with the outside
    mesh.userData.axis = piece.axis;
    (wings[piece.host] ?? group).add(mesh);
    meshes[key] = mesh;
  }
  const turn = (key, degrees) => meshes[key].quaternion.setFromAxisAngle(meshes[key].userData.axis, degrees * RAD);

  // surfaces: from the flight computer (lef and tef from sim/flaps.js). stick: the pilot's pitch,
  // roll and yaw, which the surfaces follow, as on the other jets.
  function update(surfaces, stick) {
    const t = SU27.travel;
    const { lef = 0, tef = 0 } = surfaces ?? {};
    const elevator = stick ? -stick.pitch * t.tail : surfaces?.elevator ?? 0;
    const rudder = stick ? -stick.yaw * t.rudder : surfaces?.rudder ?? 0;
    const aileron = stick ? -stick.roll * t.flaperon : surfaces?.aileron ?? 0; // roll right is negative
    const front = stick ? Math.max(lef, Math.max(0, stick.pitch) * t.lefStick) : lef;
    for (const k of ['L', 'R']) {
      const side = k === 'R' ? 1 : -1;
      turn(`flaperon${k}`, side * aileron + tef);
      turn(`lef${k}`, front);
      turn(`tail${k}`, elevator + side * t.tailRoll * aileron);
      turn(`rudder${k}`, rudder);
    }
  }
  const brakes = { group: new THREE.Group(), update: (open = 0) => turn('brake', open * SU27.travel.brake) };
  update();
  brakes.update();
  return { group, update, brakes };
}
