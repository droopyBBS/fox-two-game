// Damage that builds up on one jet: hits take health, and less health costs thrust, then control,
// then sets it on fire. No graphics code.
import { DAMAGE } from '../config/fight.js';

export function createDamage(random = Math.random) {
  let health = DAMAGE.health;
  const take = (points) => { health = Math.max(0, health - points); };
  return {
    reset() { health = DAMAGE.health; },
    round() { take(DAMAGE.round); },
    missile() {
      const [least, most] = DAMAGE.missile.hurt;
      take(random() < DAMAGE.missile.kill ? health : least + random() * (most - least));
    },
    step(dt) { if (health > 0 && health < DAMAGE.fireBelow) take(DAMAGE.burn * dt); },
    health: () => health,
    destroyed: () => health <= 0,
    // 0 sound, 1 engine hurt, 2 controls hurt, 3 on fire, 4 gone
    stage: () => (health <= 0 ? 4 : health < DAMAGE.fireBelow ? 3 : health < DAMAGE.controlsBelow ? 2 : health < DAMAGE.engineBelow ? 1 : 0),
    engine: () => (health < DAMAGE.engineBelow ? DAMAGE.engine : 1),
    controls: () => (health < DAMAGE.controlsBelow ? DAMAGE.controls : 1),
  };
}
