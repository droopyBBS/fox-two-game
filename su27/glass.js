// Feeds the Su-27's dials, lamps and display, from the flight readings and the start state. The
// name (`glass`) and the `update`, `set`, `power` calls are what main.js and updateCockpit use.
import * as THREE from 'three';
import { su27Panel } from '../sim/start-su27.js';
import { createSu27Instruments } from './instruments.js';
import { createSu27Indicators } from './indicators.js';
import { createSu27Display } from './hdd.js';
import { createSu27Stores } from './stores-lamps.js';

export function createSu27Glass() {
  const dials = createSu27Instruments();
  const lamps = createSu27Indicators();
  const display = createSu27Display();
  const group = new THREE.Group();
  const stores = createSu27Stores();
  group.add(dials.group, lamps.mesh, display.mesh, stores.mesh);
  let fuelShare = 1, powered = false, lampState = {}, last = 0;

  return {
    group,
    set: (share) => { fuelShare = share; },
    power: (on) => { powered = on; },
    // The working switches, told the lamps on the way (updateCockpit gives both at once).
    switches: (switches) => ({
      update(view) {
        const now = performance.now();
        switches.update(view.lights.knobs ?? {}, view.inReach, Math.min(0.1, (now - last) / 1000));
        last = now;
        lampState = view.lights;
      },
    }),
    update(r, startup) {
      const state = su27Panel(r, startup.state, lampState, powered);
      dials.update(r, state.engines, state.air);
      lamps.update(r, fuelShare, state);
      display.update(r, startup.avionics('mfd'));
      stores.update(powered);
    },
  };
}
