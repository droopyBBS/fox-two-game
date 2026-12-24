// The yellow handle between the knees. Squeeze grip on it and pull up. Desktop: press E twice.
import * as THREE from 'three';
import { EJECTION } from '../config/ejection.js';
import { COCKPIT } from '../config/cockpit.js';

const H = EJECTION.handle;
export const HANDLE_AT = new THREE.Vector3(0, H.y - COCKPIT.chairDrop, H.z);
const PULL = new THREE.Vector3(0, 0.8, 0.6); // up and towards you

export function createEjectHandle() {
  const grabbed = {};  // side -> where the hand took hold
  const wasSqueezed = {};
  const moved = new THREE.Vector3();
  let keyWasDown = false;
  let sinceKey = Infinity;

  function reset() {
    grabbed.left = grabbed.right = null;
    sinceKey = Infinity;
  }

  // busy: hands already holding the stick or throttle. Returns { fire, inReach, held }.
  function update(hands, keys, dt, busy = {}) {
    let fire = false, inReach = false, held = false;
    for (const side of ['left', 'right']) {
      const hand = hands[side];
      const squeeze = !!hand?.squeeze;
      const started = squeeze && !wasSqueezed[side];
      wasSqueezed[side] = squeeze;
      if (!squeeze) grabbed[side] = null;
      if (!hand?.position || busy[side]) continue;
      const near = hand.position.distanceTo(HANDLE_AT) < H.reach;
      inReach ||= near;
      if (started && near) {
        grabbed[side] = hand.position.clone();
        hand.pulse?.(1, 80);
      }
      if (!grabbed[side]) continue;
      held = true;
      hand.pointing = false; // a fist on the handle, not a pointing finger
      if (moved.copy(hand.position).sub(grabbed[side]).dot(PULL) >= H.pull) {
        fire = true;
        grabbed[side] = null;
      }
    }
    const key = keys.has('KeyE');
    sinceKey += dt;
    if (key && !keyWasDown) {
      if (sinceKey < H.doubleTap) fire = true;
      sinceKey = 0;
    }
    keyWasDown = key;
    return { fire, inReach, held };
  }

  return { update, reset };
}
