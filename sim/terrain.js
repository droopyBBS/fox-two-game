// Hills and mountains. One height function for the physics and the drawing, so they agree.
// A flat valley runs north and south along the runway, with hills and then mountains either
// side. A range crosses the valley north of the runway, and the sea lies south of it.
// No graphics code.
import { deckAt } from './carrier.js';
import { TERRAIN, noise, ramp } from './terrain-base.js';
import { WAVE, shoreline, beachWidth } from './coast.js';
import { ENEMY_BASE } from '../config/enemy-base.js';

export { TERRAIN, noise };
export { dryness } from './terrain-base.js';
export * from './coast.js';

const { cell } = TERRAIN;

// The range ahead of the runway: uneven foothills, a jagged crest, no straight edges.
function northRange(north, east) {
  const wander = (noise(east / 2100 + 41, north / 5000) - 0.5) * 1500;
  const n = north + wander;
  const across = ramp(TERRAIN.rangeFoot, TERRAIN.rangeCrest, n) * (1 - ramp(TERRAIN.rangeCrest, TERRAIN.rangeEnd, n))
    * (1 - ramp(TERRAIN.rangeWidth - 2000, TERRAIN.rangeWidth, Math.abs(east)));
  if (across === 0) return 0;
  const ridge = 1 - Math.abs(noise(north / 2400 + 13, east / 1500 + 29) * 2 - 1);
  const crag = noise(north / 700 + 3, east / 700 + 17);
  return across * (0.45 + 0.4 * ridge * ridge + 0.15 * crag) * TERRAIN.rangeHeight;
}

// For each column of the ground grid: where the flat land behind the beach ends. It is more than
// one cell behind the furthest sand of the cells either side, so no slope reaches onto the beach.
const FOOT = Array.from({ length: WAVE / cell }, (_, j) => {
  let far = -Infinity;
  for (let east = (j - 1) * cell; east <= (j + 1) * cell; east += 10) {
    far = Math.max(far, shoreline(east) + Math.max(TERRAIN.beach, beachWidth(east)));
  }
  return far + cell + 5; // and a little for what falls between samples
});

// 0 on the enemy base's flat land (and a cell round it, so no slope reaches in), rising to 1 beyond.
function clearOfBase(north, east) {
  const B = ENEMY_BASE;
  return ramp(0, B.flatBlend, Math.max(Math.abs(north - B.north) - B.flat.north, Math.abs(east - B.east) - B.flat.east) - cell);
}

function shape(north, east, foot) {
  if (north <= foot) return 0;
  // Off a cape the slopes just run further down. Behind a bay they start later and climb more
  // steeply, so the hills and mountains inland keep their shape.
  const hillsLeft = ramp(foot, Math.max(TERRAIN.hillsDown, foot + 1150), north);
  const peaksLeft = ramp(foot, Math.max(TERRAIN.mountainsDown, foot + 2500), north);
  const out = Math.abs(east);
  const hills = ramp(TERRAIN.valley, TERRAIN.hillsFull, out)
    * (noise(north / 2600, east / 2600) * 0.7 + noise(north / 900 + 31, east / 900) * 0.3);
  // Ridged noise gives sharp crests; the broad noise gathers them into ranges.
  const ridge = 1 - Math.abs(noise(north / 4200 + 7, east / 4200 + 3) * 2 - 1);
  const range = 0.35 + 0.65 * ramp(0.3, 0.7, noise(north / 11000, east / 11000 + 19));
  const crag = 0.8 + 0.2 * noise(north / 1100, east / 1100 + 5);
  const peaks = ramp(TERRAIN.mountainsAt, TERRAIN.mountainsFull, out) * ridge * ridge * range * crag;
  return Math.max(hillsLeft * hills * TERRAIN.hill + peaksLeft * peaks * TERRAIN.mountain, northRange(north, east));
}

export const PEAK = TERRAIN.hill + TERRAIN.mountain + 50; // no ground (or carrier deck) is higher than this

// Corners already worked out: each is many noise sums, and sight lines ask for the same ones again and again.
const corners = new Map();
// Height of the grid corner i north and j east of the start. There is no edge to the land.
export function corner(i, j) {
  const key = i * 1048576 + j;
  let h = corners.get(key);
  if (h === undefined) {
    h = shape(i * cell, j * cell, FOOT[((j % FOOT.length) + FOOT.length) % FOOT.length]) * clearOfBase(i * cell, j * cell);
    if (corners.size >= 60000) corners.clear(); // a long flight must not keep every corner
    corners.set(key, h);
  }
  return h;
}

// Height of the hills and valley, in metres, exactly as drawn: flat triangles between grid corners.
function gridHeight(north, east) {
  const x = north / cell, y = east / cell;
  const i = Math.floor(x), j = Math.floor(y);
  const a = x - i, b = y - j;
  const h01 = corner(i, j + 1), h10 = corner(i + 1, j);
  if (a + b <= 1) {
    const h00 = corner(i, j);
    return h00 + (h10 - h00) * a + (h01 - h00) * b;
  }
  const h11 = corner(i + 1, j + 1);
  return h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b);
}

// Height of the ground a jet, bullet or wreck can land on: the land, or the carrier's flight deck.
export const heightAt = (north, east) => Math.max(gridHeight(north, east), deckAt(north, east));

// Steepness as rise over run. The land only: the edge of the deck is a drop, not a slope.
export const slopeAt = (north, east) => Math.hypot(
  gridHeight(north + 10, east) - gridHeight(north - 10, east),
  gridHeight(north, east + 10) - gridHeight(north, east - 10)) / 20;
