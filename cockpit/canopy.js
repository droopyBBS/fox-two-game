// Canopy frame. The F-16 has a one-piece front bubble with no bars across the view,
// so there is only the low frame around it, the arch behind the pilot and the mirrors.
import { COLORS as C, rounded, tube } from './parts.js';

// Seal running from each sill round the front of the windscreen.
const SILL = [
  [-0.49, -0.345, 0.75], [-0.49, -0.345, -0.6], [-0.4, -0.35, -0.95], [-0.2, -0.4, -1.2], [0, -0.43, -1.27],
  [0.2, -0.4, -1.2], [0.4, -0.35, -0.95], [0.49, -0.345, -0.6], [0.49, -0.345, 0.75],
];

// What stays on the jet.
export function buildCanopy(solids) {
  solids.add(tube(SILL, 0.018, 80), C.black);

  // Sill hardware: latches and grab handles.
  for (const side of [-1, 1]) {
    for (const z of [-0.45, 0.05, 0.55]) solids.add(rounded(0.03, 0.022, 0.07), C.panel, [side * 0.475, -0.328, z]);
  }
}

// What opens with the glass (canopy-hood.js).
export function buildCanopyFrame(solids) {
  // The glass's lower rim. Closed, it is hidden inside the seal.
  solids.add(tube(SILL, 0.014, 80), C.black);

  // Arch behind the seat.
  solids.add(tube([
    [-0.49, -0.36, 0.75], [-0.45, -0.02, 0.78], [-0.28, 0.2, 0.8], [0, 0.27, 0.81],
    [0.28, 0.2, 0.8], [0.45, -0.02, 0.78], [0.49, -0.36, 0.75],
  ], 0.032, 48), C.black);
}
