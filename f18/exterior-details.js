// What makes the skin look like a real Hornet close to: the gun port and vents on the nose, the
// blade aerials, air data probes, formation light strips, and the paint work on the fuselage sides.
import { block } from '../cockpit/parts.js';
import { PAINT, rod } from './shapes.js';
import { F18_GUN_PORT } from '../config/f18-body.js';
import { bodyPoint, bodySide, trunkSide, belly, seam } from './loft.js';
import { write, insignia, lay } from './exterior-markings.js';

const fin = (solids, [x, y, z], height, length, colour = PAINT.walk) => {
  // A small swept blade: two wedges of a box, standing on (or hanging from) the skin.
  solids.add(block(0.012, Math.abs(height), length), colour, [x, y + height / 2, z]);
  solids.add(block(0.012, Math.abs(height) * 1.1, length * 0.45), colour,
    [x, y + height * 0.42, z - length * 0.55], [Math.sign(height) * 0.55, 0, 0]);
};

export function buildDetails(solids) {
  // The gun: a dark trough on top of the nose and its gas vents.
  seam(solids, (t) => bodyPoint(F18_GUN_PORT.z + F18_GUN_PORT.length * t, -0.04, 0.006), [0.07, 0, 0], PAINT.inside, 8);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      seam(solids, (t) => bodyPoint(-3.55 + i * 0.13, s * (0.25 + 0.3 * t), 0.004), [0, 0, 0.05], PAINT.dark, 4);
    }
  }
  // Blade aerials: the row ahead of the windscreen, one on the back, two underneath.
  for (const x of [-0.19, -0.065, 0.065, 0.19]) fin(solids, [x, bodyPoint(-2.3, x * 1.9)[1] - 0.01, -2.3], 0.085, 0.09);
  fin(solids, [0, 0.075, 3.9], 0.22, 0.2, PAINT.side);
  for (const z of [1.3, 2.6]) fin(solids, [0, bodyPoint(z, Math.PI)[1] + 0.01, z], -0.17, 0.18, PAINT.side);

  for (const s of [-1, 1]) {
    const side = (z, y, lift = 0.005) => [s * (bodySide(z, y) + lift), y, z];
    // Angle of attack vane and air data probe.
    solids.add(block(0.09, 0.012, 0.1), PAINT.dark, side(-2.85, -1.03, 0.045));
    const under = (z, drop) => [s * 0.2, belly(0.2, z) - drop, z];
    rod(solids, under(-4.42, 0.03), under(-4.1, 0.03), 0.009, PAINT.metal);
    rod(solids, under(-4.12, 0.034), under(-4.04, -0.012), 0.013, PAINT.side);
    // Formation light strips: nose and behind the wing.
    seam(solids, (t) => side(-3.25 + 0.75 * t, -1.0, 0.008), [0, 0.05, 0], PAINT.light, 8);
    seam(solids, (t) => [s * (trunkSide(7.55 + 0.8 * t, -0.95) + 0.008), -0.95, 7.55 + 0.8 * t], [0, 0.055, 0], PAINT.light, 8);
    // Access panels.
    for (const [z, y, long, tall] of [[-3.1, -1.3, 0.5, 0.14], [-1.5, -0.92, 0.42, 0.3], [-0.6, -1.25, 0.7, 0.18], [1.5, -0.9, 0.5, 0.26]]) {
      for (const h of [y, y + tall]) seam(solids, (t) => side(z + long * t, h, 0.004), [0, 0.008, 0], PAINT.line, 4);
      for (const d of [0, long]) seam(solids, (t) => side(z + d, y + tall * t, 0.004), [0, 0, 0.008], PAINT.line, 6);
    }
    // Paint work: u runs to the reader's right, which is aft on the left side and forward on the right.
    const along = (at, z, y) => (u, v) => {
      const d = z - s * u;
      return [s * (at(d, y + v) + 0.01), y + v, d];
    };
    write(solids, '300', along(bodySide, -2.3, -0.98), 0.24, { centre: true });
    insignia(solids, along(bodySide, 0.45, -0.98), 0.17);
    write(solids, 'NAVY', along(trunkSide, 8.85, -0.86), 0.2, { centre: true });
    // Rescue arrow under the canopy, and the intake danger chevron.
    lay(solids, [[-0.3, 0.035], [0.12, 0.035], [0.12, 0.075], [0.3, 0], [0.12, -0.075], [0.12, -0.035], [-0.3, -0.035]],
      (u, v) => along(bodySide, -1.45, -1.08)(u * s, v), PAINT.mark);
    for (const up of [1, -1]) {
      lay(solids, [[0, 0], [0.34, 0.2 * up], [0.34, 0.26 * up], [-0.09, 0]],
        (u, v) => {
          const z = 3.45 + u, y = -1.22 + v;
          return [s * (trunkSide(z, y) + 0.01), y, z];
        }, PAINT.red);
    }
  }
}
