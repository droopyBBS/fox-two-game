// VR controller tracking. Poses are given relative to the cockpit.
import * as THREE from 'three';
import { sticks } from './stick-switch.js';

export function createHands(renderer, seat, createMarker) {
  // Controllers live under the seat, so recentering moves the hands with the head.
  const grips = {};
  for (const i of [0, 1]) {
    const ray = renderer.xr.getController(i);
    const grip = renderer.xr.getControllerGrip(i);
    grip.add(createMarker());
    seat.add(ray, grip);
    ray.addEventListener('connected', (e) => { grips[e.data.handedness] = { grip, ray, source: e.data }; });
    ray.addEventListener('disconnected', (e) => { delete grips[e.data?.handedness]; });
  }

  // side: 'left' or 'right'. Returns undefined if that hand is not tracked.
  return function readHand(side) {
    const hand = grips[side];
    const pad = hand?.source.gamepad;
    if (!pad || !hand.grip.visible) return undefined;
    // Where the controller points, also in cockpit terms.
    const aim = {
      origin: hand.ray.position.clone().applyQuaternion(seat.quaternion).add(seat.position),
      quaternion: hand.ray.quaternion.clone().premultiply(seat.quaternion),
      direction: new THREE.Vector3(0, 0, -1).applyQuaternion(hand.ray.quaternion).applyQuaternion(seat.quaternion),
    };
    return {
      aim,
      trigger: !!pad.buttons[0]?.pressed,
      menuButton: !!pad.buttons[5]?.pressed, // Y on the left hand, B on the right
      // Relative to the cockpit, so the jet's own rotation is not read as hand movement.
      position: hand.grip.position.clone().applyQuaternion(seat.quaternion).add(seat.position),
      quaternion: hand.grip.quaternion.clone().premultiply(seat.quaternion),
      squeeze: !!pad.buttons[1]?.pressed,
      thumbX: sticks.isStopped(side) ? 0 : pad.axes[2] ?? 0,
      thumbY: sticks.isStopped(side) ? 0 : pad.axes[3] ?? 0, // pulled back is positive
      thumbPress: !!pad.buttons[3]?.pressed, // the thumbstick pushed in
      button: !!pad.buttons[4]?.pressed, // X on the left hand, A on the right
      pulse: (strength = 0.7, ms = 50) => pad.hapticActuators?.[0]?.pulse(strength, ms),
    };
  };
}
