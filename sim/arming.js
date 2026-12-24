// MASTER ARM and LASER ARM: where the switches are, and what they let happen. A jet without them
// (config/f16.js `armSwitches`) is always live. No graphics code.
import { ARMING } from '../config/arming.js';
import { F16 } from '../config/f16.js';

function create() {
  let master = 'arm', laser = true, firing = false;
  return {
    reset(where) { // where: as flight restart takes it (sim/starts.js)
      const safe = ARMING.safeStarts.includes(where);
      master = safe ? 'off' : 'arm';
      laser = !safe;
      firing = false;
    },
    operate(id) {
      if (!F16.armSwitches) return;
      const steps = F16.masterSteps ?? ARMING.masterSteps;
      if (id === 'masterArm') master = steps[(steps.indexOf(master) + 1) % steps.length];
      if (id === 'laserArm') laser = !laser;
    },
    master: () => master, // 'arm', 'off' or 'sim'
    laser: () => laser,
    live: () => !F16.armSwitches || master === 'arm', // may a weapon leave the jet
    lasing: () => !F16.armSwitches || laser,          // may the pod's laser fire
    setFiring(yes) { firing = yes; },                 // a falling bomb has the laser on its target
    firing: () => firing && laser,
  };
}

export const armament = create();
