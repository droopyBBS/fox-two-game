// Where the windscreen's side sill runs and how wide the glareshield may be inside it: the one curve
// that windscreen.js, the sill rails and the glareshield all follow. No drawing here.
import { COCKPIT } from '../config/cockpit.js';
import { A10_CANOPY as C } from '../config/a10-canopy.js';

const S = C.screen;

// The side sill from the front tip (t 0) to the foot of the arch (t 1), on side s (-1 left, 1 right):
// [x, y, z] in the outside's coordinates, as config/a10-canopy.js.
export function sillPoint(t, s = 1) {
  const corner = S.centre.front + S.strip;
  const x = corner + (S.arch.half - corner) * Math.sin(t * Math.PI / 2) ** S.fullness;
  const y = S.front.y + (C.sill - S.front.y) * t + S.sillRise * Math.sin(Math.PI * t);
  return [s * x, y, S.front.z + (S.arch.base - S.front.z) * t];
}

// The right-hand sill at z, in cockpit coordinates: [x, y]. z from the windscreen's point back to the
// foot of the arch.
export function sillAt(z) {
  const [x, y] = sillPoint(Math.min(1, Math.max(0, (z - S.front.z) / (S.arch.base - S.front.z))));
  return [x, y - COCKPIT.railDrop];
}

// The glareshield: its aft end over the panel, its front end under the windscreen's foot.
export const SHIELD = { aft: -0.718, front: -1.29, half: 0.4, inset: 0.028 };
export const shieldHalf = (z) => Math.min(SHIELD.half, sillAt(z)[0] - SHIELD.inset);
// Its top along the middle: the slope the HUD frame stands on.
export const shieldTop = (z) => Math.min(-0.305, -0.395 + (z + 1.015) * 0.309);
