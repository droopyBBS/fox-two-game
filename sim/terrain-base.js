// The land's main numbers and the smooth noise, shared by terrain.js (hills) and coast.js.
import { ENEMY_BASE } from '../config/enemy-base.js';

export const TERRAIN = {
  cell: 300,          // size of one ground triangle pair; larger is faster to draw
  valley: 2000,       // flat this far east and west of the runway
  hillsFull: 4500,    // hills reach full height this far out
  mountainsAt: 5000,  // mountains begin this far out
  mountainsFull: 10000,
  hill: 320,          // tallest rolling hill, metres
  mountain: 1900,     // extra for the tallest peak
  // The range across the valley, in metres north of where the jet parks.
  rangeFoot: 6000,    // starts to rise (the runway ends at 2850)
  rangeCrest: 8500,
  rangeEnd: 12500,    // flat again beyond this
  rangeHeight: 1400,  // tallest peak in it
  rangeWidth: 7000,   // east and west of the runway, where it merges with the side mountains
  // The coast behind the runway, in metres north of where the jet parks (negative is south).
  coast: -1600,       // about where the water starts behind the runway (which starts at -150)
  beach: 150,         // usual width of the sand: less at headlands, more in bays
  hillsDown: 0,       // hills start coming down towards the beach here
  mountainsDown: 1000, // and the mountains here, further back so they slope gently
};

// Smooth random values, the same every time.
export function lattice(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const ease = (t) => t * t * (3 - 2 * t);
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), a = ease(x - i), b = ease(y - j);
  const low = lattice(i, j) * (1 - a) + lattice(i + 1, j) * a;
  const high = lattice(i, j + 1) * (1 - a) + lattice(i + 1, j + 1) * a;
  return low * (1 - b) + high * b;
}
export const ramp = (from, to, v) => ease(Math.min(1, Math.max(0, (v - from) / (to - from))));
// How dry the land is here, 0 (green) to 1 (the brown enemy country up north). world/ground-material.js
// has the same sum for the floor: change them together.
export const dryness = (north, east) => ramp(ENEMY_BASE.dry.from, ENEMY_BASE.dry.full,
  north + 1800 * Math.sin(east / 3100) + 900 * Math.sin(east / 1300 + 2));
