// Which plane the radar is locked onto. The pilot picks it by looking at it and pressing B.
// No graphics code.
import { UI } from '../config/ui.js';

export function createTargetLock() {
  let locked = null; // the target's number

  // looked: [{ id, angle }], each plane on the helmet display and how many degrees it is from
  // the middle of the view. Returns false if none is under the crosshair: B was not for us.
  function press(looked) {
    let best = null;
    for (const plane of looked) {
      if (plane.angle <= (best?.angle ?? UI.helmet.lockAngle)) best = plane;
    }
    if (!best) return false;
    locked = best.id === locked ? null : best.id; // press on the locked one to let it go
    return true;
  }
  // The radar circle snapped onto a plane: lock it, replacing any other lock.
  function select(id) {
    locked = id;
  }
  // ids: the planes still inside the scope. The lock breaks when its plane is not among them.
  function keep(ids) {
    if (!ids.includes(locked)) locked = null;
  }

  return { press, select, keep, reset: () => { locked = null; }, id: () => locked };
}
