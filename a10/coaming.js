// The black glareshield behind the instrument panel: a padded deck sloping away to the windscreen's
// foot, kept inside the side panes (sill-line.js), a rolled edge down each side and the aprons that
// close it down to the sills.
import { block, tube } from '../cockpit/parts.js';
import { skin } from './shapes.js';
import { SHIELD, sillAt, shieldHalf, shieldTop } from './sill-line.js';

const DECK = 0x141517, PAD = 0x1c1d20, STITCH = 0x303236;
const STEPS = 12;

export function buildA10Coaming(solids) {
  const along = Array.from({ length: STEPS + 1 }, (_, i) => SHIELD.aft + (SHIELD.front - SHIELD.aft) * (i / STEPS));
  // A point of the deck: across -1..1. The sides fall away a little, like a padded hood.
  const at = (z, across) => [across * shieldHalf(z), shieldTop(z) - 0.022 * across ** 4, z];
  solids.add(skin(along.map((z) => [-1, -0.85, -0.55, -0.25, 0, 0.25, 0.55, 0.85, 1].map((a) => at(z, a)))), DECK);
  for (const s of [-1, 1]) {
    solids.add(tube(along.map((z) => at(z, s)), 0.009, 24), PAD);
    // The apron from the rolled edge down to the sill. Row order keeps its face toward the cockpit.
    const rows = along.map((z) => {
      const [x, y] = sillAt(z);
      return [[s * (x - 0.012), y - 0.012, z], at(z, s)];
    });
    solids.add(skin(s < 0 ? rows : rows.reverse()), DECK);
    // Two seams running forward along the deck.
    solids.add(tube([-0.735, -0.95, -1.2].map((z) => [s * 0.16, shieldTop(z) + 0.001, z]), 0.0022, 8), STITCH);
  }
  solids.add(block(shieldHalf(SHIELD.aft) * 2, 0.012, 0.012), PAD, [0, shieldTop(SHIELD.aft) - 0.006, SHIELD.aft]); // aft lip
}
