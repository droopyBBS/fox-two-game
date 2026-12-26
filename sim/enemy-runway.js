// The enemy runway: whole, or wrecked by a bomb, with a crater where each one went off. The cannon does
// nothing to it. No graphics code.
import { ENEMY_BASE as B } from '../config/enemy-base.js';

let craters = []; // [{ north, east }]

export const enemyRunway = {
  // An explosion at { north, east, up }. True if it went off on the runway.
  blast({ north, east, up }) {
    const R = B.runway, reach = B.crater.reach;
    if (up > 3 || Math.abs(north - R.north) > R.length / 2 + reach || Math.abs(east - R.east) > R.width / 2 + reach) return false;
    if (craters.length < B.crater.most) craters.push({ north, east });
    return true;
  },
  down: () => craters.length > 0,
  craters: () => craters,
  reset() { craters = []; },
};
