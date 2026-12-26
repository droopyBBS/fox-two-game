// Which jet the Radar fight's enemy flies (the Fighting page's "Enemy jet" row). No graphics code.
import { ENEMY_JETS } from '../config/enemy-jets.js';

const IDS = Object.keys(ENEMY_JETS);
let picked = IDS[0];

export const enemyKind = {
  get: () => ENEMY_JETS[picked],
  name: () => ENEMY_JETS[picked].name,
  cycle() { picked = IDS[(IDS.indexOf(picked) + 1) % IDS.length]; },
};
