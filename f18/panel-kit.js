// Small building helpers for the Hornet panels, on top of cockpit/panel-section.js. Everything is cheap
// (plain boxes and low-sided cylinders) so the panel stays light for the headset.
import { block, cylinder } from '../cockpit/parts.js';
import { section } from '../cockpit/panel-section.js';
import { COLOR, FACE } from './panel-numbers.js';
import { sheet, wear } from './panel-faces.js';

// A panel piece at (x, y) on the face; local z is out towards the pilot.
export const at = (solids, decals, x, y, z = FACE) => section(solids, decals, [x, y, z], [0, 0, 0]);

// A box standing on the local surface z, centred on (x, y).
export const box = (s, w, h, d, color, x, y, z = 0) => s.add(block(w, h, d), color, [x, y, z + d / 2]);

// A raised rectangular surround made of four boxes.
export function ring(s, x, y, ow, oh, iw, ih, depth, color, ix = x, iy = y) {
  const top = iy + ih / 2, bottom = iy - ih / 2, left = ix - iw / 2, right = ix + iw / 2;
  const t = y + oh / 2, b = y - oh / 2, l = x - ow / 2, r = x + ow / 2;
  box(s, ow, t - top, depth, color, x, (t + top) / 2);
  box(s, ow, bottom - b, depth, color, x, (b + bottom) / 2);
  box(s, left - l, ih, depth, color, (l + left) / 2, iy);
  box(s, r - right, ih, depth, color, (r + right) / 2, iy);
}

// A square push button (one box).
export const push = (s, x, y, w = 0.009, h = w, color = COLOR.button, z = 0) => box(s, w, h, 0.008, color, x, y, z);

// A round knob with a pointer: r radius, h height.
export function knob(s, x, y, r = 0.0075, h = 0.014, color = COLOR.knob, turn = 0, z = 0) {
  s.add(cylinder(r * 0.85, r, h, 14), color, [x, y, z + h / 2], [Math.PI / 2, 0, 0]);
  s.add(block(r * 0.25, r * 0.9, 0.002), COLOR.mark, [x - Math.sin(turn) * r * 0.5, y + Math.cos(turn) * r * 0.5, z + h + 0.001], [0, 0, turn]);
}

// A lit-looking lens (static): a flat box of the given colour.
export const lens = (s, x, y, w, h, color, z = 0) => box(s, w, h, 0.004, color, x, y, z);

// A toggle switch with its tip turned up or down (lean + is the top away from the pilot).
export const flick = (s, x, y, z = 0, lean = 0.35) => s.toggle(x, y, z, lean);

// A guarded toggle: the toggle and a flip-up cover.
export function guarded(s, x, y, z = 0) {
  s.toggle(x, y, z, 0.1);
  box(s, 0.018, 0.014, 0.003, COLOR.guard, x, y, z + 0.015); // the cover, held above the toggle
}
export { cylinder, block };

// A printed legend plate: a thin base box with a drawing over it (items from panel-faces.js).
// x, y are the centre of the plate on the section; the drawing lies just above the base.
export function printed(s, x, y, w, h, bg, items, density = 3000) {
  box(s, w, h, 0.004, COLOR.panel, x, y);
  s.decal(w, h, sheet(w, h, bg, [wear(w, h), ...items]), [x, y, 0.0042], { density });
}
