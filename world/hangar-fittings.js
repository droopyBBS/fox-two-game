// What is fixed to the hangars: slid-open doors, roof beams, lamps, edge trim and numbers.
// None of it is in the collision boxes. Inside, everything stays at or above the wall tops.
// Surfaces: outside (lit by the sun), paint (plain colours, shaded here).
import * as THREE from 'three';
import { HANGAR } from '../config/airfield.js';
import { upright, block } from './surface.js';
import { SEGMENTS, RADIUS, INNER, arc } from './hangar-shell.js';
import { DIGITS } from './hangar-digits.js';

const DOOR = new THREE.Color(0x8a6f48), STEEL = new THREE.Color(0x454e4c), BEAM = new THREE.Color(0xb4bab8);
const PLINTH = new THREE.Color(0x55595a), PLATE = new THREE.Color(0x222a2c), NUMBER = new THREE.Color(0xf2efe2);
const LAMP = new THREE.Color(0xfff2c8);
const shade = (color, s) => color.clone().multiplyScalar(s);

// Metres in from the door.
export const BEAMS = [5, 12, 19];
export const LAMPS = [-5, 5]; // and across from the middle

// A round band from radius r0 to r1 between two points along the hangar.
function hoop(surface, z, x0, x1, r0, r1, color) {
  const y = HANGAR.height;
  for (let i = 0; i < SEGMENTS; i++) {
    const at = (x, radius, j, n) => {
      const p = arc(radius, j);
      return { p: [x, y + p.y, z + p.z], n: n(p), uv: [0, 0], c: color };
    };
    const skin = r1 > INNER + 0.01 ? [r1, 1] : [r0, -1]; // the side that can be seen
    const curved = (p) => [0, skin[1] * Math.sin(p.angle), skin[1] * Math.cos(p.angle)];
    surface.polygon([at(x0, skin[0], i, curved), at(x1, skin[0], i, curved), at(x1, skin[0], i + 1, curved), at(x0, skin[0], i + 1, curved)]);
    for (const [x, facing] of [[x0, -1], [x1, 1]]) {
      const n = () => [facing, 0, 0];
      surface.polygon([at(x, r0, i, n), at(x, r1, i, n), at(x, r1, i + 1, n), at(x, r0, i + 1, n)]);
    }
  }
}

// A number on a dark plate on an end wall, facing east (1) or west (-1).
function sign(surface, number, x, z, y, size, facing) {
  const right = -facing; // the reader's right, along z
  const panel = (lift, z0, z1, y0, y1, color) => upright(surface,
    [x + facing * lift, z + right * z0], [x + facing * lift, z + right * z1], y0, y1, [facing, 0], color);
  const cell = size / 5;
  panel(0.05, -2.4 * cell, 2.4 * cell, y - 3.3 * cell, y + 3.3 * cell, PLATE);
  for (const [a, b, c, d] of DIGITS[number]) {
    panel(0.1, (a - 1.5) * cell, (b - 1.5) * cell, y + (c - 2.5) * cell, y + (d - 2.5) * cell, NUMBER);
  }
}

export function addFittings({ outside, paint }, middle, number) {
  const { front, depth, width, door, height, wall } = HANGAR;
  const back = front + depth;
  const z = -middle, half = width / 2, open = door / 2;

  for (const s of [-1, 1]) {
    // The door leaves, slid back one behind another in front of the wall beside the opening.
    [[0.55, 1.15, 0.3], [1.0, 1.6, 0.2], [1.45, 2, 0.1]].forEach(([from, to, out], i) => {
      const z0 = z + s * (open + from), z1 = z + s * (open + to), x = front - out;
      const color = shade(DOOR, 1 - i * 0.12);
      upright(outside, [x, z0], [x, z1], 0, height - 0.1, [-1, 0], color);
      upright(outside, [x, z0], [front, z0], 0, height - 0.1, [0, -s], shade(color, 0.6));
      upright(outside, [x, z1], [front, z1], 0, height - 0.1, [0, s], shade(color, 0.6));
      upright(paint, [x - 0.02, z0], [x - 0.02, z0 + s * 0.08], 0, height - 0.1, [-1, 0], STEEL); // leaf edge
    });
    // Eaves, corner posts and a concrete footing.
    const side = z + s * half;
    block(paint, front, back, height - 0.2, height + 0.1, Math.min(side, side + s * 0.2), Math.max(side, side + s * 0.2), STEEL);
    upright(paint, [front, side + s * 0.04], [back, side + s * 0.04], 0, 0.6, [0, s], PLINTH);
    for (const x of [front, back - 0.3]) upright(paint, [x, side + s * 0.05], [x + 0.3, side + s * 0.05], 0.6, height - 0.2, [0, s], shade(STEEL, 1.2));
    upright(paint, [back + 0.05, side], [back + 0.05, side - s * 0.3], 0.6, height, [1, 0], shade(STEEL, 1.2));
  }
  upright(paint, [back + 0.04, z - half], [back + 0.04, z + half], 0, 0.6, [1, 0], PLINTH);
  block(paint, front - 0.35, front, height + 0.9, height + 1.15, z - half, z + half, STEEL); // door track

  // The rolled edge of the roof at both ends.
  hoop(paint, z, front - 0.2, front + 0.3, RADIUS - 0.05, RADIUS + 0.25, shade(STEEL, 1.1));
  hoop(paint, z, back - 0.3, back + 0.2, RADIUS - 0.05, RADIUS + 0.25, shade(STEEL, 1.1));

  // Inside: arched ribs, tie beams and the lamps under them.
  for (const along of BEAMS) {
    const x = front + along;
    hoop(paint, z, x - 0.2, x + 0.2, INNER - 0.35, INNER, BEAM);
    block(paint, x - 0.15, x + 0.15, height + 0.3, height + 0.6, z - INNER + 0.05, z + INNER - 0.05, BEAM);
    for (const across of LAMPS) {
      block(paint, x - 0.45, x + 0.45, height + 0.2, height + 0.3, z + across - 0.9, z + across + 0.9, STEEL); // hood
      block(paint, x - 0.3, x + 0.3, height + 0.05, height + 0.2, z + across - 0.75, z + across + 0.75, LAMP);
    }
  }

  // The number: outside over the door and at the back, and inside on both end walls.
  const y = height + 5.5;
  sign(paint, number, front, z, y, 5, -1);
  sign(paint, number, back, z, y, 5, 1);
  sign(paint, number, front + wall, z, y - 1, 3.5, 1);
  sign(paint, number, back - wall, z, y + 1, 3.5, -1); // high, clear of the last tie beam from the seat
}
