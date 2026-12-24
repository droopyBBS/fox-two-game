// The hangar walls and the round roof. The walls match the solid boxes in config/airfield.js.
// The collision roof there is still a flat slab from 9 to 10 m: the arch above it is not solid.
// Surfaces: outside (lit by the sun), inside (shaded here, so it is never black), stripe.
import * as THREE from 'three';
import { HANGAR } from '../config/airfield.js';
import { upright, level } from './surface.js';

export const SEGMENTS = 20;
export const RADIUS = HANGAR.width / 2;           // outside of the roof: a half circle
export const INNER = RADIUS - HANGAR.wall;        // inside of the roof
const FRAME = 0.5;                                // width of the striped door frame
const HEADER = 0.9;                               // height of the stripes over the door

const WALL = new THREE.Color(0xc2a878), ROOF = new THREE.Color(0x9c4a34); // tan and rust red
const LINING = new THREE.Color(0xe4decb), WHITE = new THREE.Color(0xffffff);
const shade = (color, s) => color.clone().multiplyScalar(s);

export const arc = (radius, i) => {
  const angle = (i / SEGMENTS) * Math.PI;
  return { angle, z: radius * Math.cos(angle), y: radius * Math.sin(angle) };
};

// Keeps the part of an outline of [z, y] points where side * (y - height) >= 0.
function cut(points, height, side) {
  return points.flatMap((a, i) => {
    const b = points[(i + 1) % points.length];
    const inA = side * (a[1] - height), inB = side * (b[1] - height);
    const kept = inA >= 0 ? [a] : [];
    if (inA * inB < 0) kept.push([a[0] + (b[0] - a[0]) * (inA / (inA - inB)), height]);
    return kept;
  });
}

// The half circle that closes one end of the roof, facing east (1) or west (-1).
// With a stripe surface given, the bottom of it is the striped header over the door.
function gable(surface, x, z, radius, facing, color, stripe) {
  const outline = Array.from({ length: SEGMENTS + 1 }, (_, i) => {
    const p = arc(radius, i);
    return [p.z, p.y];
  });
  const add = (target, points, c) => target.polygon(points.map(([dz, y]) => (
    { p: [x, HANGAR.height + y, z + dz], n: [facing, 0, 0], uv: [z + dz, HANGAR.height + y], c })));
  if (!stripe) return add(surface, outline, color);
  add(surface, cut(outline, HEADER, 1), color);
  add(stripe, cut(outline, HEADER, -1), WHITE);
}

export function addShell(surfaces, middle) {
  const { outside, inside, stripe } = surfaces;
  const { front, depth, width, door, height, wall } = HANGAR;
  const back = front + depth;
  const z = -middle, half = width / 2, open = door / 2, within = half - wall; // north is -z

  // Outer walls.
  upright(outside, [back, z - half], [back, z + half], 0, height, [1, 0], WALL);
  for (const s of [-1, 1]) {
    upright(outside, [front, z + s * half], [back, z + s * half], 0, height, [0, s], WALL);
    upright(outside, [front, z + s * (open + FRAME)], [front, z + s * half], 0, height, [-1, 0], WALL);
    upright(stripe, [front, z + s * open], [front, z + s * (open + FRAME)], 0, height, [-1, 0], WHITE);
  }

  // Inner walls: darker toward the top, and each wall its own shade so the corners read.
  const lining = (from, to, facing, s) => upright(inside, from, to, 0, height, facing, shade(LINING, s), shade(LINING, s * 0.94));
  lining([back - wall, z - within], [back - wall, z + within], [-1, 0], 1);
  for (const s of [-1, 1]) {
    lining([front + wall, z + s * within], [back - wall, z + s * within], [0, -s], s > 0 ? 0.9 : 0.95);
    if (within > open + FRAME) lining([front + wall, z + s * (open + FRAME)], [front + wall, z + s * within], [1, 0], 0.86);
    upright(stripe, [front + wall, z + s * open], [front + wall, z + s * Math.min(within, open + FRAME)], 0, height, [1, 0], WHITE);
    upright(stripe, [front, z + s * open], [front + wall, z + s * open], 0, height, [0, -s], WHITE); // door frame
  }
  level(stripe, front, front + wall, z - open, z + open, height, -1, WHITE); // under the header

  // The two roof skins. Ribs run over the top.
  for (const [surface, radius, x0, x1, out] of [
    [outside, RADIUS, front, back, 1], [inside, INNER, front + wall, back - wall, -1],
  ]) {
    for (let i = 0; i < SEGMENTS; i++) {
      const corner = (x, j) => {
        const p = arc(radius, j);
        const color = out > 0 ? ROOF : shade(LINING, 0.84 + 0.14 * Math.sin(p.angle));
        return { p: [x, height + p.y, z + p.z], n: [0, out * Math.sin(p.angle), out * Math.cos(p.angle)], uv: [x, height + radius * p.angle], c: color };
      };
      surface.polygon([corner(x0, i), corner(x1, i), corner(x1, i + 1), corner(x0, i + 1)]);
    }
  }

  gable(outside, front, z, RADIUS, -1, WALL, stripe);
  gable(outside, back, z, RADIUS, 1, WALL);
  gable(inside, front + wall, z, INNER, 1, shade(LINING, 0.9), stripe);
  gable(inside, back - wall, z, INNER, -1, shade(LINING, 0.97));
}
