// The hardware standing on the A-10's side consoles (knobs, toggles, guards, push keys), and the
// marks painted round it. All of it is looks only: the working switches are switches.js.
import * as THREE from 'three';
import { TOP } from '../config/a10-layout.js';
import { block, cylinder } from '../cockpit/parts.js';

export const KNOB = 0x8d9195, BAT = 0xb9bdc0, BLACK = 0x0f1011, YELLOW = 0xd8b21a, RED = 0xa8261c, WHITE = 0xd4d7d9;
// Panel columns: centre x and width. Inboard is nearer the pilot's legs.
export const LEFT = { in: -0.279, out: -0.434 }, RIGHT = { in: 0.279, out: 0.434 };
export const WIDTH = { in: 0.154, out: 0.148 };

export function consoleParts(solids, c) {
  const add = (g, colour, x, y, z, rotation) => solids.add(g, colour, [x, TOP + y, z], rotation);
  const parts = {
    // A panel between two z values (front, back) in a column.
    panel(column, x, front, back, title) {
      c.panel(x, (front + back) / 2, WIDTH[column], back - front - 0.0035, title);
    },
    // A round knob with a white line, turned `turn` radians from forward.
    knob(x, z, r = 0.008, colour = KNOB, turn = 0) {
      add(cylinder(r * 0.82, r, 0.013, 12), colour, x, 0.0065, z);
      add(block(0.0018, 0.001, r), colour === WHITE ? BLACK : 0xffffff, x - Math.sin(turn) * r * 0.45, 0.0135, z - Math.cos(turn) * r * 0.45, [0, turn, 0]);
    },
    // A big pointer knob: a round skirt with a bar across the top.
    selector(x, z, r = 0.012, turn = 0, colour = KNOB) {
      add(cylinder(r * 0.9, r, 0.008, 14), BLACK, x, 0.004, z);
      add(block(r * 0.55, 0.012, r * 2), colour, x, 0.013, z, [0, turn, 0]);
    },
    // A bat toggle. lean: tip back (+) or forward (-).
    toggle(x, z, lean = 0.45) {
      add(cylinder(0.0045, 0.0045, 0.003, 10), BLACK, x, 0.0015, z);
      add(cylinder(0.0021, 0.0033, 0.017, 7), BAT, x, 0.0085, z + Math.sin(lean) * 0.007, [lean, 0, 0]);
    },
    // A toggle between two small wire guards, or (red) under a red flip cover's side walls.
    guarded(x, z, colour = 0x6f747a, lean = 0.3) {
      parts.toggle(x, z, lean);
      for (const s of [-1, 1]) add(block(0.0035, 0.016, 0.022), colour, x + s * 0.0085, 0.008, z);
    },
    // A square push key.
    key(x, z, w = 0.009, d = 0.009, colour = 0x3b3f43) {
      add(block(w, 0.005, d), colour, x, 0.0025, z);
    },
    button(x, z, r = 0.006, colour = BLACK) {
      add(cylinder(r * 1.5, r * 1.5, 0.003, 12), 0x55595e, x, 0.0015, z);
      add(cylinder(r, r, 0.008, 12), colour, x, 0.006, z);
    },
    // A thumb wheel showing through a slot, for the radios' digits.
    wheel(x, z) {
      add(cylinder(0.006, 0.006, 0.01, 10), 0x45494e, x, 0.001, z, [0, 0, Math.PI / 2]);
    },
    // A round instrument's raised rim.
    rim(x, z, r) {
      add(new THREE.TorusGeometry(r + 0.002, 0.0024, 5, 20), 0x3a3e42, x, 0.002, z, [Math.PI / 2, 0, 0]);
    },
    add,
    // Painted: a knob's name below it (toward the pilot) and end words each side.
    marks(x, z, r, name, low, high) {
      if (name) c.text(name, x, z + r + 0.0065, 0.0052);
      if (low) c.text(low, x - r - 0.006, z + r * 0.6, 0.0044);
      if (high) c.text(high, x + r + 0.006, z + r * 0.6, 0.0044);
    },
    // Painted: a readout window with green or white figures.
    window(x, z, w, h, value, colour = '#d8e8d0') {
      c.fill(x, z, w, h, '#0a0b0c');
      c.frame(x, z, w, h, '#4a4f55', 0.001);
      c.text(value, x, z, h * 0.7, colour);
    },
  };
  return parts;
}
