// The seated pilot: body, arms that follow the controls, and the card on the right leg.
import * as THREE from 'three';
import { createPilotBody } from './pilot-body.js';
import { createPilotArms } from './pilot-arms.js';
import { createControlsCard } from './controls-card.js';

export function createPilot(stickPivot, lever) {
  const group = new THREE.Group();
  const body = createPilotBody();
  group.add(body, createControlsCard());
  // The arms are their own group so an ejection can carry just them out of the jet.
  const armsGroup = new THREE.Group();
  group.add(armsGroup);
  const arms = createPilotArms(armsGroup, stickPivot, lever);
  let loose = false; // after ejecting: no stick or throttle to hold
  // yaw: the rudder, -1 to 1. The foot on the pedal being pushed reaches forward.
  return {
    group, armsGroup,
    set loose(v) { loose = v; },
    update(held, hands, yaw = 0) { arms.update(loose ? { stick: false, throttle: false } : held, hands); body.userData.legs.pose(yaw); },
  };
}
