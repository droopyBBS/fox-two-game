// Helmet display: a box around each plane the radar has, drawn in the direction the plane
// really is, so it can be found by looking around.
import * as THREE from 'three';
import { UI } from '../config/ui.js';

const H = UI.helmet;

// The square round a plane, as in War Thunder: only its corners, or once locked a thin full
// outline. A dark edge makes it read against a bright sky.
function boxMaterial(locked) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d');
  const near = 16, far = 112, arm = 26; // the square's sides, and how long each corner is
  g.beginPath();
  if (locked) g.rect(near, near, far - near, far - near);
  else {
    for (const [x, inX] of [[near, 1], [far, -1]]) {
      for (const [y, inY] of [[near, 1], [far, -1]]) {
        g.moveTo(x + inX * arm, y);
        g.lineTo(x, y);
        g.lineTo(x, y + inY * arm);
      }
    }
  }
  g.lineCap = 'square';
  for (const [colour, width] of locked ? [['#000a', 8], ['#5dff8a', 4]] : [['#000a', 14], ['#5dff8a', 7]]) {
    g.strokeStyle = colour;
    g.lineWidth = width;
    g.stroke();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false });
}

// lock: the radar's (target-lock.js). Only the locked plane's box is closed.
export function createTargetBoxes(scene, camera, jet, lock) {
  const material = boxMaterial(false), lockedMaterial = boxMaterial(true);
  const size = 2 * H.crossDistance * Math.tan(THREE.MathUtils.degToRad(H.boxSize / 2));
  const shape = new THREE.PlaneGeometry(size, size);
  const boxes = [];
  const eye = new THREE.Vector3(), towards = new THREE.Vector3(), gaze = new THREE.Vector3();
  const boxed = []; // the planes boxed last frame, and the direction of each

  function box(i) {
    if (!boxes[i]) {
      boxes[i] = new THREE.Mesh(shape, material);
      boxes[i].renderOrder = 10;
      boxes[i].userData.overlay = true; // not in the targeting pod's picture
      scene.add(boxes[i]);
    }
    return boxes[i];
  }

  // ids: which targets the radar has. offset: where the drawn world has slid to.
  // shown: the helmet display is on and we are looking from the seat.
  // drawn: the helmet display is showing (looking away from the HUD). Looking at the HUD the
  // squares stay hidden, but B can still pick a plane under the crosshair.
  function update(ids, targets, offset, shown, drawn = true) {
    camera.getWorldPosition(eye);
    let used = 0;
    boxed.length = 0;
    for (const id of shown ? ids : []) {
      const at = targets[id];
      towards.set(at.east, at.altitude, -at.north).add(offset).sub(eye);
      // Beyond the helmet's own reach only the radar's lock keeps a box (the radar feeds it).
      const far = towards.length() > H.boxRange;
      if (far && id !== lock.id()) continue;
      towards.normalize();
      if (!far) boxed.push({ id, towards: towards.clone() }); // B cannot lock a far one on its own
      const mark = box(used++);
      mark.material = id === lock.id() ? lockedMaterial : material;
      mark.position.copy(towards).multiplyScalar(H.crossDistance).add(eye);
      mark.up.set(0, 1, 0).applyQuaternion(jet.quaternion); // square to the cockpit
      mark.lookAt(eye);
      mark.visible = drawn;
    }
    for (let i = used; i < boxes.length; i++) boxes[i].visible = false;
  }

  // Which way the locked plane lies, for the HUD (a vector in the drawn world), or null.
  // It does not need the helmet display, only the lock.
  let lockedAway = 0; // how far off the locked plane was the last time it was asked
  const lockedDirection = (targets, offset) => {
    const at = targets[lock.id()];
    lockedAway = 0;
    if (!at) return null;
    camera.getWorldPosition(eye);
    gaze.set(at.east, at.altitude, -at.north).add(offset).sub(eye);
    lockedAway = gaze.length();
    return gaze.normalize();
  };

  // B was pressed: lock or unlock the plane under the crosshair. False if there is none.
  function pick() {
    camera.getWorldDirection(gaze);
    return lock.press(boxed.map(({ id, towards }) => ({ id, angle: THREE.MathUtils.radToDeg(gaze.angleTo(towards)) })));
  }

  return { update, pick, lockedDirection, lockedRange: () => lockedAway };
}
