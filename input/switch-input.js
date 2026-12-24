// Using switches and asking what things are: hands in VR, mouse and keys on the desktop.
import * as THREE from 'three';
import { SWITCHES, INDICATORS } from '../config/switches.js';
import { fingertip } from '../cockpit/pointing-hand.js';
import { createFinger } from './finger.js';
import { TGP } from '../config/tgp.js';
import { groundAsk, groundKey } from './pod-input.js';
import { reachable, headedFor } from './gear-first.js';
import { createCardGrab } from './card-grab.js';

const FINGERS = 0.04;    // how far ahead of the grip an open glove's fingertips are
const CLEAR = 0.07;      // pointing this near something to touch, the squeeze is not for the gear
// Read live: picking another jet (sim/airframe.js) swaps the lists in place.
const everything = () => [...SWITCHES, ...INDICATORS];
const tappable = () => INDICATORS.filter((item) => item.tap); // checked by touching
const TOUCH = 0.045;
const point = (item) => new THREE.Vector3(...item.at);

// claimAsk: something else that B may be for (locking a plane). True if it took the press.
export function createSwitchInput({ camera, renderer, cockpit, onOperate, claimAsk }) {
  const fingers = { left: createFinger(), right: createFinger() };
  const card = createCardGrab(() => cockpit.userData.checklist?.group);
  const holding = { left: null, right: null, mouse: null };
  let bDown = false, down = null, asked = null, tapped = null;
  const touching = { left: null, right: null };
  const tip = new THREE.Vector3(), from = new THREE.Vector3(), towards = new THREE.Vector3();
  const cross = new THREE.Vector3(), turned = new THREE.Quaternion();

  // The item nearest the middle of a line of sight, within so many degrees.
  function along(items, origin, direction, degrees) {
    let best = null, least = THREE.MathUtils.degToRad(degrees);
    for (const item of items) {
      const angle = point(item).sub(origin).angleTo(direction);
      if (angle < least) [best, least] = [item, angle];
    }
    return best;
  }

  // The camera's view (or a point of the screen), in cockpit terms.
  function sight(x = 0, y = 0) {
    const eye = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera;
    eye.updateWorldMatrix(true, false);
    from.setFromMatrixPosition(eye.matrixWorld);
    towards.set(x, y, 0.5);
    if (x || y) towards.unproject(eye).sub(from);
    else towards.set(0, 0, -1).transformDirection(eye.matrixWorld);
    towards.add(from);
    cockpit.worldToLocal(from);
    cockpit.worldToLocal(towards).sub(from).normalize();
  }

  // Where the helmet cross points, in cockpit terms. The cross hangs on `camera` (ui/helmet.js).
  const alongCross = () => camera.getWorldDirection(cross).applyQuaternion(cockpit.getWorldQuaternion(turned).invert());

  // Returns true if the press was claimed; otherwise names what is being looked at.
  const ask = () => {
    sight();
    const item = along(everything(), from, towards, 9);
    // In ground mode, looking at no switch: swing the pod there.
    if (!along(everything(), from, towards, TGP.nameWithin) && groundAsk(alongCross())) return true;
    if (claimAsk?.()) return true;
    asked = item;
    return false;
  };

  // A mouse click (not a drag) on a switch.
  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY };
    sight((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2);
    const item = along(SWITCHES, from, towards, 3);
    if (item?.hold) holding.mouse = item.id;
  });
  window.addEventListener('pointerup', (e) => {
    holding.mouse = null;
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
    sight((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2);
    const item = along([...SWITCHES, ...tappable()], from, towards, 3);
    if (item?.tap) tapped = item.tap;
    else if (item && !item.hold) onOperate(item.id);
  });

  // busy: hands already holding the stick or throttle. Returns what is going on this frame.
  function update(hands, busy) {
    let inReach = null;
    const holdsCard = card.update(hands, busy); // that hand works nothing else
    for (const side of ['left', 'right']) {
      const hand = hands[side];
      // Grip squeezed on nothing: the index finger is out, and touching a switch works it.
      const pointing = !!hand?.squeeze && !busy[side] && holdsCard !== side;
      if (!pointing) {
        holding[side] = null;
        fingers[side](null);
      }
      if (!hand || busy[side] || holdsCard === side) continue;
      hand.pointing = pointing; // so the glove is drawn pointing
      if (pointing) fingertip(hand, side === 'left' ? -1 : 1, tip);
      else tip.copy(hand.aim.direction).multiplyScalar(FINGERS).add(hand.position);
      let touched = null, nearest = Infinity;
      for (const item of tappable()) {
        const away = tip.distanceTo(point(item));
        if (away < (item.touch ?? TOUCH) && away < nearest) [touched, nearest] = [item, away];
      }
      if (touched && touched.id !== touching[side]) {
        tapped = touched.tap;
        hand.pulse?.();
      }
      touching[side] = touched?.id ?? null;
      if (!pointing) continue;
      if (tappable().some((item) => tip.distanceTo(point(item)) < CLEAR)) hand.onSwitch = true;
      const { pressed, on, near } = fingers[side](tip, reachable(hand.position, SWITCHES));
      // Heading for a switch beside the gear handle: this squeeze is not for the gear.
      if (headedFor(hand.position, tip, reachable(hand.position, SWITCHES))) hand.onSwitch = true;
      holding[side] = on?.hold ? on.id : null;
      hand.pressing = !!on; // on a switch, so this squeeze does not take the stick
      if (near) {
        inReach = near.id;
        if (!near.panel) hand.onSwitch = true; // so the throttle does not take this squeeze
      }
      if (!pressed) continue;
      if (!pressed.hold) onOperate(pressed.id);
      hand.pulse?.();
    }
    const b = !!hands.right?.menuButton;
    if (b && !bDown && ask()) hands.right.pulse?.();
    bDown = b;
    const item = asked, tap = tapped;
    asked = tapped = null;
    groundKey(tap);
    return { inReach, held: Object.values(holding), asked: item, tapped: tap };
  }

  // press: work a switch from a desktop key, as a touch would.
  return { update, ask, press: onOperate, flipCard: card.flip };
}
