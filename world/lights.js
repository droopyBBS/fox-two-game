// Lighting for both the world and the cockpit. Fixed to the world, not to the jet.
import * as THREE from 'three';

export function createLights(scene) {
  const hemi = new THREE.HemisphereLight(0xffffff, 0x445533, 2.2);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.2);
  sun.position.set(0.4, 1, 0.3);
  scene.add(sun);
  return { hemi, sun }; // the time of day (world/daylight.js) changes these
}
