// Switches marked `panel` (config/switches.js) sit close to the gear handle. A squeeze is theirs
// when the finger is heading at one (headedFor); but with the grip on the handle the handle always
// wins, and they are not there for that hand at all, so grabbing it flips nothing.
import { COCKPIT } from '../config/cockpit.js';
import { ARMING } from '../config/arming.js';

const distance = (a, x, y, z) => Math.hypot(a.x - x, a.y - y, a.z - z);

// grip: where the hand is { x, y, z }, in cockpit terms. Returns the switches its finger can work.
export function reachable(grip, items) {
  const knob = COCKPIT.gear.knob; // read live: another jet moves it
  const onHandle = distance(grip, knob.x, knob.y, knob.z) < ARMING.gearGrip;
  return onHandle ? items.filter((item) => !item.panel) : items;
}

// Is this squeeze for one of the switches beside the handle, and so not for the gear? People squeeze
// for the pointing finger before it arrives, so it is enough that the finger is heading at one: the
// line from the grip through the fingertip passes close by it, not far ahead. items: from reachable().
export function headedFor(grip, tip, items) {
  const dx = tip.x - grip.x, dy = tip.y - grip.y, dz = tip.z - grip.z;
  const length = Math.hypot(dx, dy, dz) || 1;
  return items.some((item) => {
    if (!item.panel) return false;
    if (distance(tip, ...item.at) < ARMING.panelTip) return true; // already on it
    const [x, y, z] = item.at;
    const short = ((x - tip.x) * dx + (y - tip.y) * dy + (z - tip.z) * dz) / length; // still to go
    if (short < 0 || short > ARMING.panelShort) return false;
    return distance(tip, x - (dx / length) * short, y - (dy / length) * short, z - (dz / length) * short) < ARMING.panelAim;
  });
}
