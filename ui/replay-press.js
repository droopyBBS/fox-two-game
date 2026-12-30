// Where the replay's floating buttons are, which one a controller points at, and what counts as a
// press. No graphics code. Places are in the player's frame, like the menu's.
import { CRASH } from '../config/crash.js';

const B = CRASH.buttons;

// The middles of the buttons. rows: the row of each, 0 the top one, each row side by side and
// centred; or just how many, all in the top row.
export function buttonSpots(rows) {
  const list = typeof rows === 'number' ? Array(rows).fill(0) : rows;
  return list.map((row, i) => {
    const before = list.slice(0, i).filter((r) => r === row).length;
    const count = list.filter((r) => r === row).length;
    return { x: (before - (count - 1) / 2) * (B.width + B.gap), y: B.y - row * (B.height + B.gap), z: B.z };
  });
}

// Where a ray from a controller meets one of them: { index, x, y, z }, or null.
export function buttonAt(origin, direction, rows) {
  const far = (B.z - origin.z) / direction.z;
  if (!(far > 0)) return null;
  const x = origin.x + direction.x * far, y = origin.y + direction.y * far;
  const index = buttonSpots(rows).findIndex((s) => Math.abs(x - s.x) <= B.width / 2 && Math.abs(y - s.y) <= B.height / 2);
  return index < 0 ? null : { index, x, y, z: B.z };
}

// A mouse click, as against a drag that looks around: let go within a few pixels of where it went down.
export const clicked = (down, up) => !!down && Math.hypot(up.x - down.x, up.y - down.y) <= 5;

// A press is a trigger pulled afresh while pointing at a button and let go on the same button, so a
// trigger still held from firing the gun does nothing, and none is still held in the next flight.
export function createPresses() {
  const hands = { left: {}, right: {} };
  const reset = () => { for (const h of Object.values(hands)) Object.assign(h, { down: true, on: -1 }); };
  reset();
  return {
    reset,
    // over: the button this hand points at, or -1. Returns the button pressed, or -1.
    update(side, trigger, over) {
      const h = hands[side];
      let pressed = -1;
      if (trigger && !h.down) h.on = over;
      if (!trigger && h.down) {
        if (h.on >= 0 && h.on === over) pressed = over;
        h.on = -1;
      }
      h.down = !!trigger;
      return pressed;
    },
  };
}
