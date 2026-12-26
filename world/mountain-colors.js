// The colour of each point of the hills and mountains: woods, rock, gullies and snow.
import * as THREE from 'three';
import { noise } from '../sim/terrain.js';

// By height: the floor's own green at the foot, then darker woods, scrub and bare rock.
const BANDS = [[0, 0x56704a], [180, 0x4a6338], [550, 0x59593a], [850, 0x74685a], [1500, 0x857d73]]
  .map(([height, color]) => [height, new THREE.Color(color)]);
const FOREST = new THREE.Color(0x2c4527);
const ROCK = new THREE.Color(0x6b6056);
const SCREE = new THREE.Color(0x948877);
const SNOW = new THREE.Color(0xeef2f6);
const SNOWLINE = 1050;
// The same up north in the dry country (sim/terrain-base.js dryness): browns, no woods, no snow.
const DRY_BANDS = [[0, 0x9c8159], [180, 0x8f7450], [550, 0x80664a], [850, 0x7a654f], [1500, 0x8e7d69]]
  .map(([height, color]) => [height, new THREE.Color(color)]);
const DRY_ROCK = new THREE.Color(0x77583f);
const DRY_SCREE = new THREE.Color(0xab9270);
const wet = new THREE.Color(), arid = new THREE.Color();

function band(bands, height, out) {
  let i = bands.findIndex(([h]) => h > height);
  if (i < 0) i = bands.length - 1;
  const [low, a] = bands[Math.max(0, i - 1)], [high, b] = bands[i];
  return out.copy(a).lerp(b, high > low ? clamp((height - low) / (high - low), 0, 1) : 0);
}
const { clamp, lerp } = THREE.MathUtils;

// row and column count grid corners from the start, so pieces join without a seam.
// relief: metres this point stands above its neighbours. dry: 0 green country, 1 the brown north.
export function shade(height, slope, relief, row, column, dry, out) {
  band(BANDS, height, wet);
  out.copy(wet).lerp(band(DRY_BANDS, height, arid), dry);

  const broad = noise(row / 4.3, column / 4.3), fine = noise(row / 1.6 + 50, column / 1.6);
  // Low ground keeps the plain floor green, so the valley edge does not show.
  const above = clamp(height / 150, 0, 1);
  // Patches of forest, thinning out towards the tree line.
  const trees = clamp((broad - 0.45) * 4, 0, 1) * clamp((900 - height) / 300, 0, 1);
  out.lerp(FOREST, trees * above * (1 - dry));
  // Steep faces are bare: darker rock, with paler scree in places.
  arid.copy(fine > 0.6 ? SCREE : ROCK).lerp(fine > 0.6 ? DRY_SCREE : DRY_ROCK, dry);
  out.lerp(arid, clamp((slope - 0.3) * 2.2, 0, 0.85) * above);
  // Snow lies above a ragged line, and slides off the steepest faces.
  const line = SNOWLINE + (broad - 0.5) * 320 + (fine - 0.5) * 220;
  const snow = clamp((height - line) / 120, 0, 1) * clamp(1.7 - slope * 1.5 - relief / 90, 0, 1);
  out.lerp(SNOW, snow * (1 - dry));
  // Gullies in shadow, ridges catching the light.
  const light = 1 + clamp(relief / 110, -0.35, 0.25) * above;
  return out.multiplyScalar(light * lerp(0.9, 1.1, noise(row * 0.9, column * 0.9)));
}
