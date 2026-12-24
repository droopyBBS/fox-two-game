// The targeting pod on its station at the right of the intake chin, as on the F-16: a short pylon, a
// long body, and the faceted sensor head in front with its windows. Same coordinates as the other
// outside parts (x right, y up, z back from the pilot's eye). Sizes are estimates (about 2.4 m long).
import { COLORS as C, block, cylinder } from './parts.js';

const BODY = 0x747c83, BAND = 0x565d64, GLASS = 0x141a22;
const X = 0.55, Y = -1.93;

export function buildPod(solids) {
  const lengthways = [Math.PI / 2, 0, 0];
  const tube = (front, back, z, length, color, sides = 16) =>
    solids.add(cylinder(back, front, length, sides), color, [X, Y, z + length / 2], lengthways);
  solids.add(block(0.09, 0.14, 1.1), BAND, [X, Y + 0.19, 1.5]); // pylon
  tube(0.155, 0.155, 0.62, 1.7, BODY);
  tube(0.165, 0.165, 0.62, 0.07, BAND);
  tube(0.155, 0.08, 2.32, 0.38, BODY); // tail cone
  tube(0.14, 0.14, 0.46, 0.16, BAND);  // the turning neck
  tube(0.09, 0.14, 0.27, 0.19, BODY, 8); // faceted head
  tube(0.02, 0.09, 0.2, 0.07, BAND, 8);
  for (const side of [-1, 1]) solids.add(block(0.012, 0.085, 0.11), GLASS, [X + side * 0.108, Y - 0.02, 0.37], [0, -side * 0.26, 0]);
  solids.add(block(0.12, 0.012, 0.11), GLASS, [X, Y - 0.12, 0.37], [-0.26, 0, 0]);
}
