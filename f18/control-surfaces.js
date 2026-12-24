// The control surfaces that really move on the player's F/A-18: a leading-edge flap, a trailing-edge
// flap and an aileron on each wing, an all-moving stabilator on each side, and the two rudders
// (they move together). Each is its own mesh that turns about its hinge.
//
// Angles follow the flight computer (sim/fcs.js), in degrees. Positive elevator, flap and aileron:
// back edge down. Positive rudder: back edge to the left. Positive aileron rolls left, so the right
// aileron goes down and the left one up.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { SURFACES } from '../config/surfaces.js';
import { createSolids } from '../cockpit/parts.js';
import { F18 } from './exterior-numbers.js';

const RAD = Math.PI / 180;

// movers: the pieces collected while the outside was built (exterior.js). wings: { left, right },
// the wing meshes the wing-hosted pieces ride on. paint: the shared material.
export function createF18ControlSurfaces(movers, wings, paint) {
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

  const turn = (key, degrees) => {
    const mesh = meshes[key];
    if (mesh) mesh.quaternion.setFromAxisAngle(mesh.userData.axis, degrees * RAD);
  };
  // stick: { pitch, roll, yaw }, -1 to 1 (back, right and right pedal are positive). The stabilators,
  // ailerons and rudders follow it, not the flight computer, which eases them back once the jet has
  // the G or roll rate you asked for. Without it they follow the flight computer.
  // surfaces: { elevator, aileron, rudder, lef, tef } from the flight computer; all zero when missing.
  function update(surfaces, stick) {
    const { elevator: computed = 0, aileron: computedAileron = 0, rudder: computedRudder = 0, lef: computedLef = 0, tef = 0 } = surfaces ?? {};
    const elevator = stick ? -stick.pitch * SURFACES.tailTravel : computed;
    const lef = stick ? Math.max(computedLef, Math.max(0, stick.pitch) * SURFACES.lefStickTravel) : computedLef;
    const rudder = stick ? -stick.yaw * SURFACES.rudderTravel : computedRudder; // right pedal is negative
    const aileron = stick ? -stick.roll * SURFACES.rollTravel : computedAileron; // roll right is negative
    const droop = tef * F18.flapDroop, lift = tef * F18.aileronDroop;
    turn('aileronR', lift + aileron);
    turn('aileronL', lift - aileron);
    turn('flapR', droop + aileron * F18.flapRoll);
    turn('flapL', droop - aileron * F18.flapRoll);
    turn('lefR', lef);
    turn('lefL', lef);
    turn('stabR', elevator + SURFACES.tailRoll * aileron);
    turn('stabL', elevator - SURFACES.tailRoll * aileron);
    turn('rudderR', rudder);
    turn('rudderL', rudder);
  }
  return { group, update };
}
