// The island's blocks, tier by tier from the deck up, and what is fitted to their walls: windows, doors,
// hatches, vents, ladders, cable runs, signs, the hull number and the railings round the roofs.
// This is the Ford class island (CVN-78): small and slender, set far aft, with raked walls and no funnel
// (the ship is nuclear). Measures are estimates from photographs and public drawings: a along the ship from
// the aft end, c across from the deck side, h up. Sizes stay inside CARRIER.island (34 m by 14 m, 24 m high).
import { slab, sideLength, addWalls, addOnSide, addPlane, hash, cellUv } from './carrier-island-soup.js';
import { GLASS_W } from './carrier-island-textures.js';

// The blocks: bottom rectangle, top rectangle, bottom height, top height. The walls are raked (the
// fore faces lean back), and the bridge leans out over the flag bridge so its big windows tilt.
export const BLOCKS = {
  base:   slab({ a0: 1, a1: 33, c0: 0.3, c1: 13.7 }, { a0: 1.6, a1: 32, c0: 0.7, c1: 13.3 }, 0, 4.2),
  tier1:  slab({ a0: 2, a1: 32.5, c0: 0.8, c1: 13.2 }, { a0: 3, a1: 29.5, c0: 1.4, c1: 12.6 }, 4.2, 9),
  flag:   slab({ a0: 4, a1: 29, c0: 1.6, c1: 12.4 }, { a0: 5, a1: 26, c0: 2.2, c1: 11.8 }, 9, 13),
  bridge: slab({ a0: 6, a1: 26, c0: 2.6, c1: 11.4 }, { a0: 5.2, a1: 28, c0: 1.5, c1: 12.5 }, 13, 17.2),
  priFly: slab({ a0: 9, a1: 24, c0: 4, c1: 10 }, { a0: 8.2, a1: 25.8, c0: 3.3, c1: 10.7 }, 17.2, 21),
  priRoof: slab({ a0: 8, a1: 26.2, c0: 3, c1: 11 }, null, 21, 21.6),
  tower:  slab({ a0: 12, a1: 22, c0: 5.2, c1: 8.8 }, { a0: 12.8, a1: 21, c0: 5.6, c1: 8.4 }, 21.6, 24),
};
const TINT = { base: [0.92, 0.94, 0.96], tier1: [1.04, 1.04, 1.04], flag: [0.98, 0.99, 1], bridge: [1.02, 1.03, 1.03], priFly: [1.08, 1.09, 1.09],
  priRoof: [0.62, 0.64, 0.66], tower: [0.96, 0.98, 1] };
// Window bands [block, bottom, top, end margin]: also read by carrier-island-relief.js.
export const BANDS = [['flag', 9.7, 11.7, 1.2], ['bridge', 13.5, 16.6, 0.7], ['priFly', 17.7, 20.6, 0.5]];

// Window strip along a side between the end margins (panes are 1.5 m wide, a different run of panes on every side).
function windows(s, glass, side, h0, h1, margin, seed) {
  const w = sideLength(s, side) - margin * 2, panes = Math.max(1, Math.round(w / 1.5)), per = GLASS_W / 1.5;
  const u0 = Math.floor(hash(seed, side, 3) * per) / per;
  addOnSide(glass, s, side, margin, margin + w, h0, h1, [u0, 0, u0 + panes / per, 1], 0.05);
}

function fit(s, side, d, h, name, w, hh, soft, decal, drip = 0) {
  addOnSide(decal, s, side, d, d + w, h, h + hh, cellUv(name), 0.04);
  if (drip) addOnSide(soft, s, side, d + w * 0.1, d + w * 0.7, h - drip, h, cellUv('drip'), 0.045);
}

// A railing round the top of a block: flat bars and mesh in 2.5 m bays, with real posts at every bay.
export function railRoof(decal, r, h, inset = 0.25, skip = [], wall = null) {
  const uv = cellUv('rail'), a0 = r.a0 + inset, a1 = r.a1 - inset, c0 = r.c0 + inset, c1 = r.c1 - inset;
  const runs = [[[a0, c0], [a1, c0]], [[a1, c0], [a1, c1]], [[a1, c1], [a0, c1]], [[a0, c1], [a0, c0]]];
  runs.forEach(([p, q], k) => {
    if (skip.includes(k)) return;
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(len / 2.5));
    for (let i = 0; i < n; i++) {
      const f0 = i / n, f1 = (i + 1) / n, at = (f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
      addPlane(decal, at(f0), at(f1), h, h + 1.1, uv);
      if (wall) { const [pa, pc] = at(f0); addWalls(wall, slab({ a0: pa - 0.04, a1: pa + 0.04, c0: pc - 0.04, c1: pc + 0.04 }, null, h, h + 1.1), [0.28, 0.3, 0.32], 5 + i, true); }
    }
  });
}

export function buildBody(wall, glass, decal, soft) {
  for (const [name, s] of Object.entries(BLOCKS)) addWalls(wall, s, TINT[name], name.length * 7 + s.h0);
  const { base, tier1, flag, bridge, priFly } = BLOCKS;
  // Window bands on every side: the flag bridge, the big tilted bridge glass, and the Pri-Fly glass all the way round.
  for (const [name, h0, h1, m] of BANDS) for (let k = 0; k < 4; k++) windows(BLOCKS[name], glass, k, h0, h1, m, h0);
  const f = (s, side, d, h, n, w, hh, drip) => fit(s, side, d, h, n, w, hh, soft, decal, drip);

  // Base: doors, hatches, vents, a safety stripe and a sign on the deck side; doors on the sea side.
  for (const [d, n] of [[2.5, 'door'], [7, 'door2'], [11, 'door'], [24, 'door2'], [28.5, 'door']]) f(base, 0, d, 0.15, n, 0.8, 1.6, 0.9);
  f(base, 0, 15, 1.1, 'hatch', 1.2, 1.2, 1.2); f(base, 0, 18.5, 1.5, 'vent', 1.6, 1, 1.3); f(base, 0, 21.5, 1.2, 'fan', 1, 1, 1);
  f(base, 0, 13, 2.6, 'sign', 2, 0.8); f(base, 0, 4.6, 0.15, 'ladder', 0.6, 2.4); f(base, 0, 4.6, 2.55, 'ladder', 0.6, 1.4);
  for (let d = 1; d < 30; d += 1.6) addOnSide(decal, base, 0, d, d + 1.6, 3.7, 3.98, cellUv('stripe'), 0.04);
  for (const d of [4, 15]) addOnSide(decal, base, 0, d, d + 3.2, 3.0, 3.35, cellUv('cables'), 0.05);
  for (const d of [5.5, 10, 20, 27]) f(base, 0, d, 3.0, 'lamp', 0.3, 0.3, 0);
  for (const [i, d] of [3, 8, 14, 20, 26].entries()) { f(base, 2, d, 0.15, i % 2 ? 'door2' : 'door', 0.8, 1.6, 0.9); f(base, 2, d + 0.25, 2.9, 'lamp', 0.3, 0.3, 0); }
  f(base, 2, 17, 1.4, 'vent', 1.6, 1, 1.3);

  // Tier 1: the hull number 78 (8 m by 4 m) on both long sides, ladders, vents, doors.
  addOnSide(decal, tier1, 0, 8, 16, 4.9, 8.9, cellUv('number'), 0.04);
  addOnSide(decal, tier1, 2, 9, 17, 4.9, 8.9, cellUv('number'), 0.04);
  for (const [side, d, n] of [[0, 3, 'door'], [0, 18, 'vent'], [0, 22, 'door2'], [0, 1.2, 'ladder'], [2, 2, 'door2'], [2, 20, 'fan'], [2, 23, 'door']]) {
    const w = { door: 0.8, door2: 0.8, vent: 1.6, fan: 1, ladder: 0.6 }[n], hh = { door: 1.6, door2: 1.6, vent: 1, fan: 1, ladder: 2.4 }[n];
    f(tier1, side, d, n === 'vent' || n === 'fan' ? 6.3 : 4.35, n, w, hh, n === 'ladder' ? 0 : 1);
  }
  addOnSide(decal, tier1, 0, 17, 24, 8.5, 8.85, cellUv('cables'), 0.05);

  // Flag bridge: doors, vents, a cable run. Bridge and Pri-Fly: vents and lamps under the glass.
  for (const [side, d] of [[0, 3], [0, 14], [2, 5], [2, 15]]) f(flag, side, d, 9.15, side ? 'door2' : 'door', 0.8, 1.6, 0.6);
  f(flag, 0, 8, 9.2, 'vent', 1.6, 1, 1); f(flag, 2, 10, 9.2, 'hatch', 1.2, 1.2, 1); f(flag, 0, 17, 12.7, 'cables', 1.4, 0.25, 0);
  for (const d of [4, 11]) f(bridge, 0, d, 13.1, 'vent', 1.6, 0.6, 0);
  for (const d of [2, 5, 8, 11, 14]) f(bridge, 2, d, 13.1, 'lamp', 0.3, 0.3, 0);
  f(priFly, 1, 2, 17.3, 'sign', 2, 0.8, 0);

  // Railings round every roof that shows.
  railRoof(decal, tier1.r1, 9, 0.1, [], wall); railRoof(decal, flag.r1, 13, 0.15, [], wall); railRoof(decal, bridge.r1, 17.2, 0.1, [], wall);
  railRoof(decal, BLOCKS.priRoof.r1, 21.6, 0.2, [], wall); railRoof(decal, base.r1, 4.2, 0.1, [], wall);
}
