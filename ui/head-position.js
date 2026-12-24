// Where the player's head sits. The seat holds the camera, so recentering moves the seat
// and not the cockpit.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { GUN } from '../config/gun.js';
import { shaking, vibration } from './vibration.js';

export function createHeadPosition(camera, renderer) {
  const seat = new THREE.Group();
  seat.position.y = -COCKPIT.eyeDrop;
  seat.add(camera);
  let framesInVR = 0;
  let level = 0;                   // how hard the cannon is shaking the view now, 0..1, eased
  let before = performance.now();
  const shaken = new THREE.Vector3(); // the shake added to the seat this frame

  // Put the player's current head position and facing at the pilot's eye.
  function recenter() {
    const facing = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
    seat.rotation.y = -facing.y;
    seat.position.copy(camera.position).applyEuler(seat.rotation).negate();
    seat.position.y -= COCKPIT.eyeDrop;
  }

  renderer.xr.addEventListener('sessionstart', () => { framesInVR = 0; });
  renderer.xr.addEventListener('sessionend', () => {
    shaken.set(0, 0, 0);
    seat.position.set(0, -COCKPIT.eyeDrop, 0);
    seat.rotation.set(0, 0, 0);
    camera.position.set(0, 0, 0);
    camera.rotation.set(-0.25, 0, 0);
  });

  // Call every frame: recenters once, shortly after entering VR.
  function update() {
    seat.position.sub(shaken);
    if (renderer.xr.isPresenting && ++framesInVR === 30) recenter();
    // Cannon fire shakes you and your hands together, a few millimetres, built up and let go gently.
    const now = performance.now(), dt = Math.min(0.1, (now - before) / 1000);
    before = now;
    const target = shaking(now) ? 1 : 0;
    level += (target - level) * (1 - Math.exp(-dt / (target ? GUN.shake.attack : GUN.shake.release)));
    const size = level < 0.002 ? 0 : GUN.shake.amount * level * vibration.strength;
    shaken.set((Math.random() - 0.5) * 2 * size, (Math.random() - 0.5) * 2 * size, (Math.random() - 0.5) * size);
    seat.position.add(shaken);
  }

  return { seat, recenter, update };
}
