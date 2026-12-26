// Sky and flat ground. North is -Z, east is +X.
import * as THREE from 'three';
import { createSea } from './sea.js';
import { createCarrier } from './carrier.js';
import { createGroundMaterial, groundUV, GROUND_PERIOD } from './ground-material.js';

const HORIZON = 0xb8d4ea;

export function createSky(scene) {
  scene.fog = new THREE.Fog(HORIZON, 8000, 75000);
  const geometry = new THREE.SphereGeometry(80000, 32, 16);
  const top = new THREE.Color(0x3f78c4);
  const bottom = new THREE.Color(HORIZON);
  const colors = [];
  const p = geometry.attributes.position;
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const h = Math.max(0, p.getY(i) / 80000);
    c.copy(bottom).lerp(top, Math.min(1, h * 1.8));
    colors.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const sky = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false,
  }));
  sky.renderOrder = -2;
  scene.add(sky);
  return sky; // the time of day (world/daylight.js) repaints it
}

export function createGround() {
  const world = new THREE.Group();
  world.name = 'world'; // the targeting pod's picture looks it up

  const size = 200000;
  // In 2 km pieces: as one huge sheet, the haze came out wrong near the ground and hid it.
  const sheet = new THREE.PlaneGeometry(size, size, 100, 100);
  // Texture positions counted from the middle, so they stay small near the jet.
  const { position, uv } = sheet.attributes;
  for (let i = 0; i < uv.count; i++) groundUV(position.getX(i), position.getY(i), uv.array, i * 2);
  // Drawn first and without depth, so distant blocks never flicker against it.
  const floor = new THREE.Mesh(sheet, createGroundMaterial({ depthWrite: false }));
  floor.renderOrder = -1;
  floor.rotation.x = -Math.PI / 2;
  world.add(floor);
  const sea = createSea();
  world.add(sea.group);
  world.add(createCarrier()); // parked far out to sea (config/carrier.js)

  // Keeps the flat ground under the jet. It moves whole texture repeats, so the grass stays put.
  world.userData.follow = (north, east) => {
    const step = GROUND_PERIOD;
    floor.position.set(Math.round(east / step) * step, 0, -Math.round(north / step) * step);
    floor.material.userData.mapAt.set(floor.position.x, -floor.position.z);
    sea.follow(north, east);
  };
  return world;
}
