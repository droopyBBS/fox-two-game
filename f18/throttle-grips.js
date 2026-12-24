// The small controls on the two Hornet throttle grips (layout-notes.md, "Throttle quadrant").
// Left (outer) grip: speed brake switch, comm switch, CAGE/UNCAGE button, exterior lights switch.
// Right (inner) grip: target designator controller (hat), antenna elevation wheel, RAID/FLIR FOV
// button, ATC engage button, dispense switch. Which control is on which grip is an estimate.
// Everything stays below about 0.062 so the glove lies over it.
import { COLORS as C, cylinder, block, rounded } from '../cockpit/parts.js';
import { THROTTLE as T } from './console-numbers.js';

const RUBBER = 0x141518, CAP = 0x9aa0a6, BONE = 0xb9ad8c;
const ACROSS = [0, 0, Math.PI / 2], FRONT = [Math.PI / 2, 0, 0];

export function addGripDetails(solids) {
  const L = -T.gap, R = T.gap, half = T.grip / 2;
  // Left grip.
  solids.add(rounded(0.012, 0.005, 0.022, 0.002), RUBBER, [L - 0.006, 0.0575, -0.03]);            // speed brake slide
  solids.add(rounded(0.008, 0.005, 0.008, 0.002), BONE, [L - 0.006, 0.0615, -0.036]);
  solids.add(cylinder(0.005, 0.0055, 0.004, 12), CAP, [L + 0.004, 0.0585, -0.01]);               // comm switch
  solids.add(cylinder(0.0045, 0.0045, 0.006, 10), C.red, [L, 0.04, -0.0495], FRONT);             // CAGE/UNCAGE
  solids.add(cylinder(0.003, 0.004, 0.012, 8), C.metal, [L - half - 0.005, 0.034, 0.002], [0, 0, Math.PI / 2 + 0.3]); // exterior lights
  // Right grip.
  solids.add(cylinder(0.0075, 0.0085, 0.004, 14), RUBBER, [R, 0.0585, -0.026]);                  // designator controller
  solids.add(cylinder(0.0052, 0.0052, 0.003, 12), CAP, [R, 0.0615, -0.026]);
  solids.add(cylinder(0.012, 0.012, 0.006, 20), RUBBER, [R + half + 0.002, 0.035, 0.012], ACROSS); // antenna elevation wheel
  solids.add(cylinder(0.0042, 0.0042, 0.006, 10), CAP, [R, 0.04, -0.0495], FRONT);               // RAID / FLIR FOV
  solids.add(cylinder(0.0045, 0.0045, 0.004, 10), C.red, [R, 0.0535, 0.03]);                     // ATC engage
  solids.add(block(0.007, 0.004, 0.007), CAP, [R + 0.01, 0.0575, 0.004]);                        // dispense switch
}
