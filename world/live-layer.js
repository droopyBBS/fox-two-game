// Things in the world that show only what is happening now (the enemy, missiles, tracers, flares):
// each is built into a live layer, so the crash replay can put them all out of sight at once and
// draw the past instead (crash-flight.js).
import * as THREE from 'three';

export function liveLayer(world) {
  const layer = new THREE.Group();
  layer.userData.live = true;
  world.add(layer);
  return layer;
}

export function showLive(world, shown) {
  for (const child of world.children) if (child.userData.live) child.visible = shown;
}
