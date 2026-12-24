// The little circle on the radar. With a hand on the stick, the right thumbstick moves it;
// let go of the thumbstick near a plane's mark and it snaps on and follows that plane.
// It only takes a plane at the moment of letting go: a circle left alone grabs nothing.
// Places are shares of the scope: x from -1 (left) to 1, y from 0 (bottom) to 1. No graphics code.
import { RADAR } from '../config/radar.js';

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const place = (contact, range) => ({ x: contact.azimuth / RADAR.azimuth, y: contact.range / range });

export function createRadarCursor() {
  const at = { x: 0, y: 0.5 };
  let target = null; // the id of the plane it is on
  let moved = false; // the thumbstick has moved it and not yet been let go

  function reset() {
    at.x = 0;
    at.y = 0.5;
    target = null;
    moved = false;
  }

  // hand: the right controller, or undefined. onStick: that hand is holding the stick.
  // range: the distance at the top of the scope.
  // Returns the id of a plane the circle just snapped onto (the moment of letting go), else null.
  function update(dt, contacts, hand, onStick, range = RADAR.range) {
    // Pushing the thumbstick in is the radio button: it wobbles, so it does not move the circle.
    const steering = onStick && !!hand && !hand.thumbPress;
    const x = steering ? hand.thumbX : 0;
    const y = steering ? -hand.thumbY : 0; // pushed forward is up the scope
    const push = Math.hypot(x, y);

    if (push > RADAR.cursorDeadZone) {
      // Gentle for small pushes, and both axes together so diagonals go straight.
      const amount = Math.min(1, (push - RADAR.cursorDeadZone) / (1 - RADAR.cursorDeadZone));
      const move = (RADAR.cursorSpeed * amount * dt) / push;
      target = null;
      moved = true;
      at.x = clamp(at.x + x * move, -1, 1);
      at.y = clamp(at.y + (y * move) / 2, 0, 1); // the scope is 2 wide and 1 tall
      return null;
    }

    // At rest: stay on the same plane. Just let go: take the nearest one in reach.
    let found = contacts.find((c) => c.id === target);
    if (!found && moved) {
      let nearest = RADAR.cursorSnap;
      for (const contact of contacts) {
        const mark = place(contact, range);
        const away = Math.hypot(mark.x - at.x, (mark.y - at.y) * 2);
        if (away <= nearest) {
          nearest = away;
          found = contact;
        }
      }
    }
    const snapped = moved && found ? found.id : null;
    moved = false;
    target = found ? found.id : null;
    if (found) Object.assign(at, place(found, range));
    return snapped;
  }

  // The thumbstick has been taken for something else: letting go of it must not snap onto a plane.
  const drop = () => { moved = false; };

  return { update, reset, drop, at: () => ({ ...at }), target: () => target };
}
