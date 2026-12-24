// Picking up the checklist card: squeeze grip on it and it follows your hand, so you can turn it
// over. Let go and it goes back to the leg strap with whichever side was facing you still up.
import * as THREE from 'three';
import { CARD } from '../config/card.js';
import { COCKPIT } from '../config/cockpit.js';
import { HANDLE_AT } from './eject-handle.js';

const OVER = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
const distance = (a, x, y, z) => Math.hypot(a.x - x, a.y - y, a.z - z);

// Is this squeeze on the card, and on nothing that matters more? at: the hand, in cockpit terms.
export function takesCard(card, at) {
  const local = new THREE.Vector3().copy(at).sub(card.position).applyQuaternion(card.quaternion.clone().invert());
  const { x, y, z } = CARD.grab;
  if (Math.abs(local.x) > x || Math.abs(local.y) > y || Math.abs(local.z) > z) return false;
  const { stick, throttle, gear, reach } = COCKPIT; // read live: another jet moves them
  return distance(at, stick.x, stick.y + 0.075, stick.z) >= reach
    && distance(at, throttle.x, throttle.y + 0.03, throttle.z) >= reach
    && distance(at, gear.knob.x, gear.knob.y, gear.knob.z) >= gear.reach
    && distance(at, HANDLE_AT.x, HANDLE_AT.y, HANDLE_AT.z) >= CARD.ejectClear;
}

// Is the front (the checklist) towards your eyes? The pilot's eye is the origin.
export const frontSeen = (card) =>
  new THREE.Vector3(0, 0, 1).applyQuaternion(card.quaternion).dot(card.position) < 0;

// getCard: the picked jet's checklist card (a THREE group in cockpit terms), or undefined.
export function createCardGrab(getCard) {
  const homes = new WeakMap(); // where each card is strapped
  const squeezed = {};
  const relative = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  let holder = null; // 'left' or 'right'
  let turned = false;
  const rest = new THREE.Quaternion();

  // hands as input/hands.js gives them; busy: holding the stick or throttle. Returns the side
  // holding the card, and marks that hand so nothing else takes its squeeze.
  function update(hands, busy) {
    const card = getCard();
    if (!card) return null;
    if (!homes.has(card)) homes.set(card, { p: card.position.clone(), q: card.quaternion.clone() });
    for (const side of ['left', 'right']) {
      const hand = hands[side];
      const started = !!hand?.squeeze && !squeezed[side];
      squeezed[side] = !!hand?.squeeze;
      if (holder || !started || busy[side] || !takesCard(card, hand.position)) continue;
      holder = side;
      const back = hand.quaternion.clone().invert();
      relative.q.copy(back).multiply(card.quaternion);
      relative.p.copy(card.position).sub(hand.position).applyQuaternion(back);
      hand.pulse?.();
    }
    const hand = holder && hands[holder];
    if (holder && !hand?.squeeze) {
      turned = !frontSeen(card);
      holder = null;
    }
    if (holder) {
      card.quaternion.copy(hand.quaternion).multiply(relative.q);
      card.position.copy(relative.p).applyQuaternion(hand.quaternion).add(hand.position);
      hand.card = hand.onSwitch = hand.pressing = true;
    } else {
      const home = homes.get(card);
      rest.copy(home.q);
      if (turned) rest.multiply(OVER);
      card.position.lerp(home.p, CARD.settle);
      card.quaternion.slerp(rest, CARD.settle);
    }
    return holder;
  }

  return { update, flip: () => { turned = !turned; } };
}
