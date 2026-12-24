// What the targeting pod takes from the hands and the mouse: the A-A and A-G keys, the button on its
// page, and B (or I) for "look there". The thumbstick goes through input/controls.js.
import { tgp } from '../sim/tgp.js';
import { mfdPages } from '../sim/mfd-pages.js';

// towards: the pilot's line of sight in cockpit terms (right, up, back). True if the pod took it.
export const groundAsk = (towards) => tgp.lookAlong([-towards.z, towards.x, -towards.y]);

// tap: the id of what was just touched or clicked, or null.
export function groundKey(tap) {
  if (tap === 'agKey') tgp.toggle();
  else if (tap === 'aaKey') tgp.setGround(false);
  else if (tap === 'podView') tgp.cycleView();
  else mfdPages.press(tap); // the A-10's and F-18's screen buttons
}
