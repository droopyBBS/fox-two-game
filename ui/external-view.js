// Outside view of the jet for keyboard and mouse (not VR). V switches it on and off,
// dragging circles the jet and the mouse wheel zooms.
import * as THREE from 'three';
import { heightAt } from '../sim/terrain.js';

const MIDDLE = new THREE.Vector3(0, -0.8, 3); // the middle of the jet, from the pilot's eye

export function createExternalView(jet, world) {
  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100000);
  let active = false;
  let around = 0.9, above = 0.15, distance = 18;
  let heading = 0;
  const nose = new THREE.Vector3();
  const target = new THREE.Vector3();

  window.addEventListener('wheel', (e) => {
    if (active) distance = THREE.MathUtils.clamp(distance * (e.deltaY > 0 ? 1.1 : 0.9), 8, 60);
  });

  // Mouse movement while the button is held. True if this view used it.
  function drag(dx, dy) {
    if (!active) return false;
    around -= dx * 0.005;
    above = THREE.MathUtils.clamp(above + dy * 0.005, -1.4, 1.4);
    return true;
  }

  // Follows the way the jet is heading, with the horizon kept level.
  function update() {
    nose.set(0, 0, -1).applyQuaternion(jet.quaternion);
    // Straight up or down there is no heading, so keep the last one.
    if (Math.hypot(nose.x, nose.z) > 0.2) heading = Math.atan2(-nose.x, -nose.z);
    target.copy(MIDDLE).applyQuaternion(jet.quaternion);
    const yaw = heading + around;
    camera.position.set(Math.sin(yaw) * Math.cos(above), Math.sin(above), Math.cos(yaw) * Math.cos(above))
      .multiplyScalar(distance).add(target);
    const ground = heightAt(world.position.z - camera.position.z, camera.position.x - world.position.x);
    camera.position.y = Math.max(camera.position.y, world.position.y + ground + 0.4); // stay above ground
    camera.lookAt(target);
  }

  function resize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }

  return {
    camera,
    drag,
    update,
    resize,
    toggle() { active = !active; },
    off() { active = false; },
    active: () => active,
  };
}
