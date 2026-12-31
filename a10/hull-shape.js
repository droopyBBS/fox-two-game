// The shape of the A-10's fuselage from its cross-sections (config/a10-model.js `body`). Numbers in,
// numbers out, so the mesh (body.js), the skirt, the lights and the markings all agree. No drawing.
//
// A section's height round the body follows `n` alone, so the paint bands keep their height where the
// top squares off; `nTop` only says how far out the upper half is at that height.
const pow = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n);

// A ring round a section: [x, y, z] points from the right edge of the top gap, down the right side,
// under the belly and up the left side. gap: half width left open at the top. Points inside the gap
// gather at its edge, so the others stay where they are and the bands run straight past the cockpit.
export function ring([z, half, top, bottom, n, nTop = n], gap, sides = 56) {
  const edge = (1 - Math.min(1, gap / half) ** nTop) ** (1 / nTop); // the gap edge's height, -1..1
  const a0 = gap > 0 ? Math.acos(edge ** (n / 2)) : 0;
  return Array.from({ length: sides + 1 }, (_, i) => {
    const a = Math.min(Math.PI * 2 - a0, Math.max(a0, Math.PI * 2 * (i / sides)));
    const height = pow(Math.cos(a), n);
    const out = height > 0 ? Math.sign(Math.sin(a)) * (1 - height ** nTop) ** (1 / nTop) : pow(Math.sin(a), n);
    return [out * half, (top + bottom) / 2 + height * (top - bottom) / 2, z];
  });
}

// The height of the top of the skin at x out from the middle.
export function topY([, half, top, bottom, n, nTop = n], x) {
  return (top + bottom) / 2 + (1 - Math.min(1, Math.abs(x) / half) ** nTop) ** (1 / nTop) * (top - bottom) / 2;
}

// Half width of the canopy opening at z (0 where the fuselage is closed). o: A10.opening.
export function openHalf(o, z) {
  if (z < o.front || z > o.back) return 0;
  return o.half + (o.backHalf - o.half) * Math.max(0, (z - o.taper) / (o.back - o.taper));
}
