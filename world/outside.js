// Builds everything outside the jet and adds it to the scene: sky and lights, the ground with its
// runway, airfield and hills, and the other F-16s.
import { createSky, createGround } from './world.js';
import { createRunway } from './runway.js';
import { createAirfield } from './airfield.js';
import { createTerrain } from './terrain.js';
import { createTraffic } from './traffic.js';
import { createLights } from './lights.js';
import { createDaylight } from './daylight.js';

export function createOutside(scene) {
  const daylight = createDaylight(scene, createLights(scene), createSky(scene)); // the menu slider sets the hour
  const world = createGround();
  const terrain = createTerrain();
  const traffic = createTraffic();
  world.add(createRunway(), createAirfield(), terrain.group, traffic.group);
  scene.add(world);
  return { daylight, world, terrain, traffic };
}
