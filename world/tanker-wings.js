// The swept wings, tailplanes and fin of the KC-135R, as thin wing-shaped skins.
import * as THREE from 'three';
import { TANKER_MODEL as M } from '../config/tanker-model.js';
import { loft, solid, bar, uvIn, REGION } from './tanker-geo.js';

// Chord fraction and thickness (0..1) of a wing section, from the trailing edge back to itself.
const FOIL = [[1, 0], [0.72, 0.42], [0.45, 0.5], [0.22, 0.48], [0.07, 0.34], [0, 0], [0.07, -0.28], [0.22, -0.4], [0.45, -0.42], [0.72, -0.28], [1, 0]];
const NOSE_AT = 5; // FOIL's leading edge

// Extra sections between the given ones, so the pictures on the tapered skins are not pulled crooked.
const split = (stations, parts) => stations.slice(1).flatMap((b, i) => Array.from({ length: parts }, (_, k) =>
  Object.fromEntries(Object.keys(b).map((key) => [key, THREE.MathUtils.lerp(stations[i][key], b[key], k / parts)])))).concat(stations[stations.length - 1]);

// One half surface from root to tip. side: -1 left, 1 right. Top and bottom get their own picture.
function surface(stations, side, top, under) {
  const root = stations[0], tip = stations[stations.length - 1];
  const half = (from, to, region) => loft(split(stations, 6).map((s) => FOIL.slice(from, to + 1).map(([c, t]) =>
    [side * s.x, s.y + t * s.thick, s.z + c * s.chord, ...uvIn(region, (s.x - root.x) / (tip.x - root.x), c)])), { flip: side > 0 });
  // The tip cap, closing the end.
  const cap = [FOIL.slice(0, NOSE_AT + 1), FOIL.slice(NOSE_AT).reverse()].map((line) =>
    line.map(([c, t]) => [side * tip.x, tip.y + t * tip.thick, tip.z + c * tip.chord]));
  return [half(0, NOSE_AT, top), half(NOSE_AT, FOIL.length - 1, under),
    loft(cap, { hex: M.paint.grey, flip: side > 0 })];
}

function fin() {
  const { root, tip } = M.fin;
  const face = (side) => loft(split([root, tip], 12).map((s, k) => (side < 0 ? FOIL.slice(0, NOSE_AT + 1) : FOIL.slice(NOSE_AT))
    .map(([c, t]) => {
      // Each side reads the right way round: nose on the left from the left, on the right from the right.
      const u = side < 0 ? c : 1 - c;
      return [-t * s.thick, s.y, s.z + c * s.chord, ...uvIn(REGION.fin, u, 1 - k / 12)];
    })), { flip: true });
  const cap = [FOIL.slice(0, NOSE_AT + 1), FOIL.slice(NOSE_AT).reverse()].map((line) =>
    line.map(([c, t]) => [-t * tip.thick, tip.y, tip.z + c * tip.chord]));
  return [face(-1), face(1), loft(cap, { hex: M.paint.grey })];
}

export function buildWings() {
  const parts = [...fin()];
  const w = M.wing, p = M.finProbe;
  for (const side of [-1, 1]) {
    parts.push(...surface([w.root, w.kink, w.tip], side, REGION.upper, side > 0 ? REGION.underRight : REGION.underLeft));
    parts.push(...surface([M.tailplane.root, M.tailplane.tip], side, REGION.upper, REGION.upper));
    // Flap track fairings under the wing, poking out behind.
    for (const x of [4.6, 10.6]) {
      const inner = x < w.kink.x ? [w.root, w.kink] : [w.kink, w.tip];
      const t = (x - inner[0].x) / (inner[1].x - inner[0].x);
      const at = (k) => THREE.MathUtils.lerp(inner[0][k], inner[1][k], t);
      const fairing = new THREE.SphereGeometry(0.2, 10, 8);
      fairing.scale(1, 1, 9);
      parts.push(solid(fairing, M.paint.grey, [side * x, at('y') - at('thick') * 0.38, at('z') + at('chord') * 0.86]));
    }
    // Navigation lamps at the tips: red left, green right.
    parts.push(solid(new THREE.SphereGeometry(0.11, 8, 6), side < 0 ? 0xff2418 : 0x20ff60,
      [side * (w.tip.x + 0.02), w.tip.y, w.tip.z + 0.25]));
  }
  parts.push(bar([0, p.y, p.from], [0, p.y, p.to], 0.055, M.paint.grey, 8));
  return parts;
}
