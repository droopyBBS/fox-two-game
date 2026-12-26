// How a fight's enemy that is not an F-16 is drawn: { model, nozzles } for world/bandit-view.js.
import { buildEnemyJet, SU27_NOZZLES } from './enemy-model.js';

export const ENEMY_LOOKS = {
  su27() {
    const { model, gear } = buildEnemyJet();
    gear(0); // wheels up
    return { model, nozzles: SU27_NOZZLES };
  },
};
