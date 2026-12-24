// Deck gear parked in the lee of the island (on the flight deck, to its port side, clear of the markings),
// Everything is built from tinted plating boxes.
import { slab, addWalls, addOnSide } from './carrier-island-soup.js';

const YELLOW = [1.6, 1.3, 0.28], RED = [1.5, 0.3, 0.26], BLACK = [0.17, 0.17, 0.18], GREY = [0.7, 0.72, 0.74], GREEN = [0.5, 0.62, 0.4], ORANGE = [1.7, 0.7, 0.18];

function box(wall, a0, a1, c0, c1, h0, h1, tint, seed, taper = 0) {
  addWalls(wall, slab({ a0, a1, c0, c1 }, { a0: a0 + taper, a1: a1 - taper, c0: c0 + taper * 0.5, c1: c1 - taper * 0.5 }, h0, h1), tint, seed);
}

// A four-wheeled vehicle: a body, a cab with a glass front and sides, big dark tyres with hubs.
function vehicle(wall, glass, a, c1, len, wide, body, cabTint, seed) {
  const c0 = c1 - wide;
  box(wall, a, a + len, c0, c1, 0.55, 1.45, body, seed);
  const cab = slab({ a0: a + 0.2, a1: a + len * 0.45, c0: c0 + 0.15, c1: c1 - 0.15 }, { a0: a + 0.35, a1: a + len * 0.4, c0: c0 + 0.3, c1: c1 - 0.3 }, 1.45, 2.45);
  addWalls(wall, cab, cabTint, seed + 1);
  for (const side of [0, 1, 2]) addOnSide(glass, cab, side, 0.1, (side % 2 ? wide : len * 0.45) - 0.4, 1.7, 2.3, [0, 0, 0.5, 1], 0.04);
  for (const wa of [a + 0.25, a + len - 1.0]) for (const wc of [c0 - 0.12, c1 - 0.2]) box(wall, wa, wa + 0.8, wc, wc + 0.32, 0, 0.8, BLACK, seed + 5, 0.06);
}

export function buildGear(wall, glass, decal) {
  const lee = -1.0; // the island's deck-side wall is at c = 0: gear stands at negative c
  // Three yellow tow tractors in a row.
  for (const [i, a] of [13, 18.5, 24].entries()) vehicle(wall, glass, a, lee - 0.3, 3.4, 1.8, YELLOW, YELLOW, 20 + i * 3);
  // The crash crane: a big yellow base, a cab and a folded boom lying aft.
  vehicle(wall, glass, 3.5, lee - 0.3, 4.6, 2.4, YELLOW, YELLOW, 40);
  box(wall, -4.5, 3.6, lee - 1.9, lee - 1.1, 1.45, 2.05, YELLOW, 41, 0.12);
  box(wall, -4.9, -4.3, lee - 2.0, lee - 1.0, 1.0, 2.3, GREY, 42);
  // The red crash and rescue truck, with a white roof turret.
  vehicle(wall, glass, 29, lee - 0.3, 4.4, 2.2, RED, RED, 50);
  box(wall, 31.8, 32.6, lee - 1.4, lee - 0.8, 1.45, 1.95, [1.3, 1.3, 1.3], 51, 0.1);
  // Small items: tool chests, a green starter cart, tie-down boxes, a hose reel.
  box(wall, 35.2, 37.2, lee - 1.3, lee - 0.2, 0, 1.1, GREY, 60); box(wall, 35.5, 36.9, lee - 1.1, lee - 0.4, 1.1, 1.3, BLACK, 61);
  box(wall, 8.2, 10.8, lee - 1.5, lee - 0.4, 0.2, 1.5, GREEN, 62, 0.08); box(wall, 8.2, 10.8, lee - 0.9, lee - 0.4, 0, 0.3, BLACK, 63);
  box(wall, 39.2, 40.4, lee - 0.9, lee - 0.1, 0, 0.9, YELLOW, 64); box(wall, 1.4, 2.6, lee - 1.0, lee - 0.1, 0, 1.2, GREY, 65);
  // A yellow-black hazard patch on the deck round the tractors' feet is in the deck picture; here a few chocks.
  for (const a of [12.4, 16.8, 22.4]) box(wall, a, a + 0.3, lee - 1.9, lee - 1.5, 0, 0.25, YELLOW, 80);
}
