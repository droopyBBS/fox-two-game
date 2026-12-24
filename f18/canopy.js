// The Hornet's canopy frame. One bow frame where the windscreen meets the bubble, a thin rail
// along each side, an arch behind the seat. No bars across the bubble.
import { COLORS as C, rounded, tube } from '../cockpit/parts.js';
import { CANOPY, HORNET } from './cockpit-numbers.js';
import { outline } from './canopy-glass.js';
import { buildF18MirrorHousings } from './mirrors.js';

const { windscreen, bubble } = CANOPY;
const side = (sections, s) => sections.map(([z, half, sill]) => [s * half * 0.98, sill, z]);

// What stays on the jet: the seal round the windscreen and the bow frame.
export function buildF18Canopy(solids) {
  // Seal from the rear of each sill, forward round the nose of the windscreen and back again.
  const seal = [...side([...windscreen, ...bubble.slice(1)], -1).reverse(), ...side(windscreen, 1).slice(0, -1),
    ...side(bubble, 1)];
  solids.add(tube(seal, 0.018, 120), HORNET.black);
  // The bow frame: round the last section of the windscreen, thicker than anything else.
  solids.add(tube(outline(windscreen[windscreen.length - 1], 28), CANOPY.bowRadius, 56), HORNET.black);
  buildF18MirrorHousings(solids); // the three mirrors that hang from it
  // Latch blocks along the sills.
  for (const s of [-1, 1]) {
    for (const z of [-0.5, 0.2, 0.9]) solids.add(rounded(0.03, 0.022, 0.07), HORNET.panel, [s * 0.455, -0.328, z]);
  }
}

// What lifts with the glass (canopy-hood.js).
export function buildF18CanopyFrame(solids) {
  for (const s of [-1, 1]) solids.add(tube(side(bubble, s), CANOPY.railRadius, 60), HORNET.black);
  // The glass's front edge, hidden behind the bow frame when shut.
  solids.add(tube(outline(bubble[0], 28).map(([x, y, z]) => [x, y, z + 0.035]), 0.012, 56), HORNET.black);
  // Arch behind the seat, just in front of the rear cap.
  solids.add(tube(outline(bubble[bubble.length - 2], 28), CANOPY.rearRadius, 56), C.black);
}
