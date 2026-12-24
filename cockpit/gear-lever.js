// The landing gear handle on the left angled panel, with its three "gear down" lights.
// Up is gear up, down is gear down. The knob glows red while the wheels are travelling.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { COLORS as C, createSolids, cylinder } from './parts.js';

const SWING = 0.6;    // radians either side of straight out
const SECONDS = 0.2;  // for the handle itself to move

export function createGearLever() {
  const { plate, lean, pivot } = COCKPIT.gear;
  const group = new THREE.Group(); // lies flat on the panel: x right, y up, z out to the pilot
  group.position.set(plate.x, plate.y, plate.z);
  group.rotation.x = -lean;

  const lever = new THREE.Group();
  lever.position.set(...pivot);
  const stem = createSolids();
  stem.add(cylinder(0.006, 0.006, 0.05, 10), C.metal, [0, 0, 0.025], [Math.PI / 2, 0, 0]);
  lever.add(stem.mesh());
  const knobSolids = createSolids();
  knobSolids.add(cylinder(0.019, 0.019, 0.02, 20), C.yellow, [0, 0, 0.056], [0, 0, Math.PI / 2]);
  const knob = new THREE.MeshLambertMaterial({ vertexColors: true });
  lever.add(knobSolids.mesh(knob));
  group.add(lever);

  const lamps = new THREE.MeshBasicMaterial({ color: 0x123018 });
  for (const [x, y] of [[0.033, 0.004], [0.033, -0.012], [0.033, -0.028]]) {
    const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.0055, 14), lamps);
    lamp.position.set(x, y, 0.0075);
    group.add(lamp);
  }

  let at = 0; // 0 handle up, 1 handle down
  // gear: how far out the wheels are, 0..1. selected: where the handle has been put.
  function update({ gear, selected, inReach, powered = true, dt }) {
    const travel = dt / SECONDS;
    at += THREE.MathUtils.clamp((selected ? 1 : 0) - at, -travel, travel);
    lever.rotation.x = SWING * (2 * at - 1);
    const moving = Math.abs(gear - (selected ? 1 : 0)) > 0.001;
    knob.emissive.set(moving && powered ? 0xb01810 : inReach ? 0x1f6f2a : 0x000000);
    lamps.color.set(gear > 0.999 && powered ? 0x35ff50 : 0x123018);
  }

  return { group, update };
}
