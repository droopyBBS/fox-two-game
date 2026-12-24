// The control surfaces that really move on the player's jet: a flaperon on each wing (the F-16 has
// no separate ailerons), a whole tailplane on each side (the elevators), the rudder, and the
// automatic leading-edge flaps.
// Each is its own mesh that turns about its hinge. The other F-16s keep them fixed.
//
// Angles follow the flight computer (sim/fcs.js), in degrees. Positive elevator and flaperon:
// back edge down. Positive rudder: back edge to the left. Positive aileron rolls left, so the
// right flaperon goes down and the left one up.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { SURFACES } from '../config/surfaces.js';
import { createSolids } from './parts.js';

const RAD = Math.PI / 180;

// A piece: its shapes [[geometry, colour], ...] in cockpit coordinates, the hinge point, the
// hinge direction (a positive angle turns by the right-hand rule about it), and host: 'left' or
// 'right' to ride on that wing (it comes off with it), or nothing to ride on the jet.
export function hinged(parts, pivot, axis, host) {
  return { parts, pivot: new THREE.Vector3(...pivot), axis: new THREE.Vector3(...axis).normalize(), host };
}

// Where a piece goes while the jet is built. With movers it is collected, to move later;
// without (the other F-16s) it is simply part of the fixed shapes.
export function fit(solids, movers, key, piece) {
  if (movers) movers[key] = piece;
  else for (const [geometry, colour] of piece.parts) solids.add(geometry, colour);
}

// wings: { left, right }, the wing meshes the flaperons are fitted to. paint: the shared material.
export function createControlSurfaces(movers, wings, paint) {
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
  // stick: { pitch, roll, yaw }, -1 to 1 (back, right and right pedal are positive). The tailplanes, flaperons and rudder follow
  // it, not the flight computer, which eases the surfaces back once the jet has the G or roll rate
  // you asked for: they stay where the stick is. Without it they follow the flight computer.
  // surfaces: { elevator, aileron, rudder, lef, tef } from the flight computer; all zero when it is
  // missing. lef and tef are the automatic flaps (sim/flaps.js): the flaperons droop with tef.
  function update(surfaces, stick) {
    const { elevator: computed = 0, aileron: computedAileron = 0, rudder: computedRudder = 0, lef: computedLef = 0, tef = 0 } = surfaces ?? {};
    const elevator = stick ? -stick.pitch * SURFACES.tailTravel : computed;
    // The leading-edge flaps stay as far down as the flight computer wants, and also drop with stick back.
    const lef = stick ? Math.max(computedLef, Math.max(0, stick.pitch) * SURFACES.lefStickTravel) : computedLef;
    const rudder = stick ? -stick.yaw * SURFACES.rudderTravel : computedRudder; // right pedal is negative
    const aileron = stick ? -stick.roll * SURFACES.rollTravel : computedAileron; // roll right is negative
    turn('flaperonR', aileron + tef);
    turn('flaperonL', tef - aileron);
    turn('lefR', lef);
    turn('lefL', lef);
    turn('tailR', elevator + SURFACES.tailRoll * aileron);
    turn('tailL', elevator - SURFACES.tailRoll * aileron);
    turn('rudder', rudder);
  }
  return { group, update };
}
