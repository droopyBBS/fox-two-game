// Poking a switch with a fingertip. One press each time the finger arrives: it must pull
// back past LEAVE before the same switch can be pressed again, so a shaky hand does not
// flip it twice.
export const TOUCH = 0.028; // metres: this close presses
export const LEAVE = 0.045; // this far lets go
export const NEAR = 0.06;   // this close lights the switch up

const distance = (tip, item) => Math.hypot(tip.x - item.at[0], tip.y - item.at[1], tip.z - item.at[2]);

export function createFinger() {
  let on = null; // the switch the finger is pressing

  // tip: the fingertip { x, y, z }, or null when this hand is not pointing.
  // Returns { pressed: just touched, on: still touching, near: close enough to light up }.
  return function touch(tip, items) {
    let near = null, least = NEAR, pressed = null;
    if (tip) {
      for (const item of items) {
        const away = distance(tip, item);
        if (away < least) [near, least] = [item, away];
      }
    }
    if (on && (!tip || distance(tip, on) >= LEAVE)) on = null;
    if (near && least < TOUCH && near !== on) on = pressed = near;
    return { pressed, on, near: on ?? near };
  };
}
