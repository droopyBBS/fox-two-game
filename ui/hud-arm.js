// The F-16 HUD's arming line, under the airspeed: ARM or SIM (nothing with MASTER ARM off), then L
// while the laser is armed, flashing while it fires.
import { armament } from '../sim/arming.js';

export function armText(flash) {
  const word = { arm: 'ARM', sim: 'SIM', off: '' }[armament.master()];
  const laser = armament.laser() && (!armament.firing() || flash) ? 'L' : '';
  return [word, laser].filter(Boolean).join(' ');
}
