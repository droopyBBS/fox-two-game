// Turns hand and keyboard input into flight controls:
// pitch, roll, yaw from -1 to 1, throttle from 0 to 1.
import * as THREE from 'three';
import { F16 } from '../config/f16.js';
import { COCKPIT } from '../config/cockpit.js';
import { createEjectHandle } from './eject-handle.js';
import { GUN } from '../config/gun.js';
import { shaking, vibration } from '../ui/vibration.js';

const C = F16.controls;
const clamp = THREE.MathUtils.clamp;

// The throttle has a notch before afterburner: the hand moves, the lever waits.
export function throttleFromSlide(slide) {
  if (slide <= C.afterburnerAt) return Math.max(0, slide);
  if (slide <= C.afterburnerAt + C.notch) return C.afterburnerAt;
  return Math.min(1, slide - C.notch);
}
// Wrist tilt (radians) to stick input: a small dead spot, then a curve that is gentle near the centre.
export function stickResponse(angle) {
  const full = THREE.MathUtils.degToRad(C.handAngleForFull);
  const dead = THREE.MathUtils.degToRad(C.breakout);
  const x = clamp((Math.abs(angle) - dead) / (full - dead), 0, 1);
  return Math.sign(angle) * x * (C.linearShare + (1 - C.linearShare) * x * x);
}
const slideFromThrottle = (value) => (value > C.afterburnerAt ? value + C.notch : value);

export function createControls() {
  const state = { pitch: 0, roll: 0, yaw: 0, throttle: C.startThrottle, speedBrake: false, gearDown: false,
    wheelBrake: 0, parked: false, onGround: false,
    cutoff: false,   // throttle at OFF
    ready: true,     // start checklist done: the jet may move off
    eject: false,    // the ejection handle has been pulled
    fire: false,     // the trigger is held with the stick in the hand (or the F key)
    dispense: false, // chaff and flares: Y with the throttle held (or the Y key)
    cycle: false,    // right A (or Q) is down: next weapon
    podX: 0, podY: 0, // the right thumbstick with the stick held, or J L and U K: the ground sight
    engine: 1 };     // share of normal thrust the engine can give
  let triggerWasDown = false;
  let offKeyWasDown = false;
  let upWasDown = false;    // the W key
  let sinceUp = Infinity;   // seconds since it was last pressed
  let upSpent = false;      // the press that unlocked the throttle does not also push it
  let brakeWasDown = false;
  let gearKeyWasDown = false;
  const gearAt = new THREE.Vector3().copy(COCKPIT.gear.knob);
  const inReach = { stick: false, throttle: false, gear: false, eject: false };
  const ejectHandle = createEjectHandle();
  let stickGrab = null;    // hand rotation when the stick was taken
  let throttleGrab = null; // hand position and lever position when taken
  const wasSqueezed = { left: false, right: false };

  const stickAt = new THREE.Vector3(COCKPIT.stick.x, COCKPIT.stick.y + 0.075, COCKPIT.stick.z);
  const delta = new THREE.Quaternion();

  function throttlePosition() {
    const { x, y, z } = COCKPIT.throttle;
    return new THREE.Vector3(x, y + 0.03, z + COCKPIT.throttleTravel * (0.5 - state.throttle)
      + (state.cutoff ? COCKPIT.throttleOff : 0));
  }

  function updateStick(hand, started) {
    stickAt.set(COCKPIT.stick.x, COCKPIT.stick.y + 0.075, COCKPIT.stick.z); // another jet moves it
    gearAt.copy(COCKPIT.gear.knob);
    inReach.stick = !!hand && !hand.pressing && hand.position.distanceTo(stickAt) < COCKPIT.reach;
    if (started && inReach.stick) stickGrab = hand.quaternion.clone().invert();
    if (!hand?.squeeze) stickGrab = null;
    if (!stickGrab) return false;

    // How far the hand has turned since the grab, as a rotation vector.
    delta.copy(hand.quaternion).multiply(stickGrab);
    if (delta.w < 0) delta.set(-delta.x, -delta.y, -delta.z, -delta.w);
    const sin = Math.hypot(delta.x, delta.y, delta.z);
    const scale = sin > 1e-6 ? (2 * Math.atan2(sin, delta.w)) / sin : 2;
    state.pitch = stickResponse(delta.x * scale);  // pull back is positive
    state.roll = stickResponse(-delta.z * scale);  // tilt right is positive
    return true;
  }

  function updateThrottle(hand, started) {
    inReach.throttle = !!hand && !hand.onSwitch && hand.position.distanceTo(throttlePosition()) < COCKPIT.reach;
    if (started && inReach.throttle) {
      throttleGrab = { z: hand.position.z, slide: slideFromThrottle(state.throttle) };
    }
    if (!hand?.squeeze) throttleGrab = null;
    if (!throttleGrab) return;

    const slide = throttleGrab.slide + (throttleGrab.z - hand.position.z) / COCKPIT.throttleTravel;
    const before = state.throttle;
    state.throttle = throttleFromSlide(clamp(slide, 0, 1 + C.notch));
    if (before <= C.afterburnerAt !== state.throttle <= C.afterburnerAt) hand.pulse?.();
  }

  // The gear handle: squeeze near it, or press G. Returns true if the hand used it.
  // If the throttle is nearer, or already held, the hand belongs to the throttle.
  function updateGear(hand, started, keys) {
    const away = hand ? hand.position.distanceTo(gearAt) : Infinity;
    inReach.gear = !throttleGrab && away < COCKPIT.gear.reach && away < hand.position.distanceTo(throttlePosition());
    const used = started && inReach.gear;
    const keyDown = keys.has('KeyG');
    // On the ground the handle is locked down.
    if (!state.onGround && (used || (keyDown && !gearKeyWasDown))) {
      state.gearDown = !state.gearDown;
      hand?.pulse?.();
    }
    gearKeyWasDown = keyDown;
    return used;
  }

  // hands: { left, right }, each undefined or { position, quaternion, squeeze, thumbX, pulse }.
  // keys: a set of held key codes, for testing in a desktop browser.
  function update(hands, keys, dt) {
    const { left, right } = hands;
    const started = {
      left: !!left?.squeeze && !wasSqueezed.left,
      right: !!right?.squeeze && !wasSqueezed.right,
    };
    wasSqueezed.left = !!left?.squeeze;
    wasSqueezed.right = !!right?.squeeze;

    // Speed brake: X (or the B key) opens it, pressing again closes it.
    const brakeDown = !!left?.button || keys.has('KeyB');
    if (brakeDown && !brakeWasDown) state.speedBrake = !state.speedBrake;
    brakeWasDown = brakeDown;

    const axis = (plus, minus) => (keys.has(plus) ? 1 : 0) - (keys.has(minus) ? 1 : 0);

    const eject = ejectHandle.update(hands, keys, dt, { left: !!throttleGrab || !!left?.card, right: !!stickGrab || !!right?.card });
    inReach.eject = eject.inReach || eject.held;
    if (eject.fire) state.eject = true;

    state.fire = (!!right?.trigger && !!stickGrab) || keys.has('KeyF');
    state.cycle = !!right?.button || keys.has('KeyQ');
    if (shaking()) right?.pulse?.(Math.min(1, GUN.shake.buzz * vibration.strength), 30); // the cannon buzzes in the stick hand
    if (!updateStick(right, started.right)) {
      state.pitch = axis('ArrowDown', 'ArrowUp'); // the stick springs back to centre
      state.roll = axis('ArrowRight', 'ArrowLeft');
    }
    const thumbs = stickGrab && !right.thumbPress; // pushing it in is the radio, and it wobbles
    state.podX = thumbs ? right.thumbX : axis('KeyL', 'KeyJ');
    state.podY = thumbs ? -right.thumbY : axis('KeyU', 'KeyK');
    const onGear = updateGear(left, started.left && !left.onSwitch, keys);
    updateThrottle(left, started.left && !onGear);
    state.dispense = (!!left?.menuButton && !!throttleGrab) || keys.has('KeyY');
    // Pressing W twice quickly also takes the throttle out of OFF.
    const up = keys.has('KeyW');
    sinceUp += dt;
    if (up && !upWasDown) {
      if (state.cutoff && sinceUp < 0.4) {
        state.cutoff = false;
        upSpent = true;
      }
      sinceUp = 0;
    }
    if (!up) upSpent = false;
    upWasDown = up;
    state.throttle = clamp(state.throttle + ((up && !upSpent ? 1 : 0) - (keys.has('KeyS') ? 1 : 0)) * 0.5 * dt, 0, 1);

    // OFF and IDLE: the trigger while holding the throttle (or T). Shutting down only works
    // at idle on the ground.
    const trigger = !!left?.trigger && !!throttleGrab;
    const offKey = keys.has('KeyT');
    if (((trigger && !triggerWasDown) || (offKey && !offKeyWasDown)) && state.throttle <= 0.02) {
      if (state.cutoff) state.cutoff = false;
      else if (state.onGround) state.cutoff = true;
    }
    triggerWasDown = trigger;
    offKeyWasDown = offKey;
    if (state.cutoff) state.throttle = 0;

    // Wheel brakes: pull the left thumbstick back, or hold Space. The parking brake
    // lets go by itself when the throttle is pushed up.
    const pull = clamp(((left?.thumbY ?? 0) - 0.3) / 0.6, 0, 1);
    // X also holds the wheel brakes, but only on the ground (in the air it is only the speed brake).
    const xBrake = state.onGround && !!left?.button;
    state.wheelBrake = keys.has('Space') || xBrake ? 1 : pull;
    if (state.throttle > 0.05 && state.ready) state.parked = false;

    const thumb = left?.thumbX ?? 0;
    const dead = C.rudderDeadZone;
    state.yaw = Math.abs(thumb) > dead
      ? Math.sign(thumb) * clamp((Math.abs(thumb) - dead) / (1 - dead), 0, 1)
      : axis('KeyD', 'KeyA');
  }

  // For a restart: set the lever and close the speed brake. On the runway the gear is down
  // and the parking brake on; in the air the gear is up. A held lever must be grabbed again.
  function setThrottle(value, onRunway = false) {
    state.throttle = value;
    state.speedBrake = false;
    state.gearDown = onRunway;
    state.parked = onRunway;
    state.onGround = onRunway;
    state.cutoff = onRunway; // cold on the runway
    state.ready = !onRunway;
    state.engine = onRunway ? 0 : 1;
    throttleGrab = null;
    state.eject = false;
    ejectHandle.reset();
  }

  // Drops the stick and throttle, as if let go: each must be squeezed afresh. For the score clipboard,
  // which takes the hands while this is not being updated.
  function letGo() {
    stickGrab = throttleGrab = null;
    wasSqueezed.left = wasSqueezed.right = true;
  }

  return { state, inReach, update, setThrottle, letGo, held: () => ({ stick: !!stickGrab, throttle: !!throttleGrab }) };
}
