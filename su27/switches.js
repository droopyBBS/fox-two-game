// The Su-27's working switches: toggles, push buttons and the two brightness knobs, at the places in
// the current layout (SWITCHES, read when the cockpit is built). Their positions come from the
// start state (sim/start-su27.js, `lights().knobs`). The canopy handle is in controls.js.
import * as THREE from 'three';
import { SWITCHES } from '../config/switches.js';
import { TOP, PANEL } from '../config/su27-layout.js';
import { createSolids, block, cylinder } from '../cockpit/parts.js';

export function createSu27Switches() {
  const group = new THREE.Group();
  const controls = SWITCHES.filter((s) => !s.wall).map((spec) => {
    const [x, y, z] = spec.at;
    const pivot = new THREE.Group();
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    const solids = createSolids();
    if (spec.knob) {
      pivot.position.set(x, y, z - 0.008);
      solids.add(cylinder(0.0085, 0.01, 0.018, 16), 0x202326, [0, 0, 0], [Math.PI / 2, 0, 0]);
      solids.add(block(0.0026, 0.009, 0.002), 0xf0f0ea, [0, 0.0045, 0.0095]);
    } else if (spec.button) {
      pivot.position.set(x, y - 0.006, z);
      solids.add(cylinder(0.0085, 0.0085, 0.012, 16), spec.id === 'lampTest' || spec.id === 'pumps' ? 0x25282b : 0xd8d4c4, [0, 0.004, 0]);
      const collar = createSolids();
      collar.add(cylinder(0.0125, 0.0135, 0.006, 16), 0x34393c, [x, TOP + 0.003, z]);
      group.add(collar.mesh());
    } else if (spec.front) {
      // A toggle standing out of the front panel: up is on.
      pivot.position.set(x, y, z - 0.012);
      solids.add(cylinder(0.0036, 0.005, 0.026, 10), 0xc9cdd0, [0, 0, 0.013], [Math.PI / 2, 0, 0]);
      solids.add(cylinder(0.006, 0.0052, 0.009, 10), 0xc0281e, [0, 0, 0.029], [Math.PI / 2, 0, 0]);
    } else {
      // A toggle with the blue-tipped lever of the real power rows.
      pivot.position.set(x, TOP + 0.002, z);
      solids.add(cylinder(0.0032, 0.0044, 0.024, 10), 0xb8bdc0, [0, 0.012, 0]);
      solids.add(cylinder(0.0052, 0.0046, 0.009, 10), /^(start|demp)/.test(spec.id) ? 0xe2d9a8 : 0x3a86d8, [0, 0.026, 0]);
      const base = createSolids();
      base.add(cylinder(0.008, 0.008, 0.004, 12), 0x24282a, [x, TOP + 0.002, z]);
      group.add(base.mesh());
    }
    pivot.add(solids.mesh(material));
    group.add(pivot);
    return { ...spec, pivot, material, rest: pivot.position.y, pushed: 0 };
  });

  // knobs: { id: on }. inReach: the switch a hand is at.
  function update(knobs, inReach, dt = 1 / 60) {
    for (const s of controls) {
      const on = !!knobs[s.id];
      if (s.knob) s.pivot.rotation.z = on ? -0.9 : 0.9;
      else if (s.button) {
        s.pushed += ((on ? 1 : 0) - s.pushed) * Math.min(1, dt * 20);
        s.pivot.position.y = s.rest - s.pushed * 0.004;
      } else s.pivot.rotation.x = on ? -0.45 : 0.45; // forward (on the front panel: up) is on
      s.material.emissive.set(inReach === s.id ? 0x2f8f3a : 0x000000);
    }
  }

  return { group, update, panel: PANEL };
}
