// A flat piece of the instrument panel with its own tilt. Positions are local to the piece:
// x right, y up, z out towards the pilot.
import { block, rounded, cylinder, matrix, COLORS as C } from './parts.js';

// Where the live displays go (cockpit/live-displays.js), filled in as the panel is built.
export const SPOTS = {};

export function section(solids, decals, position, rotation) {
  const parent = matrix(position, rotation);
  const add = (geometry, color, at, turn) => solids.add(geometry, color, at, turn, parent);
  const decal = (w, h, draw, at, options = {}) => decals.add(w, h, draw, at, [0, 0, 0], { ...options, parent });


  // A raised surround with an opening, so what is inside sits back in shadow.
  function frame(x, y, outerW, outerH, innerW, innerH, depth, color = C.panel) {
    const side = (outerW - innerW) / 2, end = (outerH - innerH) / 2;
    for (const s of [-1, 1]) {
      add(rounded(side, outerH, depth, 0.004), color, [x + s * (innerW + side) / 2, y, depth / 2]);
      add(rounded(innerW, end, depth, 0.004), color, [x, y + s * (innerH + end) / 2, depth / 2]);
    }
  }
  // A small square push button standing on a surface at height z, with a dark gap round it.
  function button(x, y, z, w = 0.009, h = 0.009, color = C.bezel) {
    add(block(w + 0.004, h + 0.004, 0.002), C.black, [x, y, z + 0.001]);
    add(block(w, h, 0.012), color, [x, y, z + 0.006]);
  }
  // A toggle switch sticking out of the surface.
  function toggle(x, y, z, lean = 0.35) {
    add(cylinder(0.006, 0.007, 0.004, 10), C.black, [x, y, z + 0.002], [Math.PI / 2, 0, 0]);
    add(cylinder(0.0028, 0.0035, 0.02, 8), C.metal, [x, y + 0.004, z + 0.012], [Math.PI / 2 - lean, 0, 0]);
  }
  // A place for a live display: its size and where it is.
  const spot = (w, h, at) => ({ w, h, matrix: parent.clone().multiply(matrix(at)) });
  return { add, decal, spot, frame, button, toggle, parent };
}
