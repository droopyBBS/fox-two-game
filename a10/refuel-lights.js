// The A-10's three refuelling lights, READY, LATCHED and DISCONNECT (top to bottom, green letters),
// in a hood under the standby compass on the right of the canopy bow. What they show comes from
// sim/refuel-state.js.
import * as THREE from 'three';
import { REFUEL_LIGHTS } from '../config/a10-layout.js';
import { airRefuel } from '../sim/refuel-state.js';
import { createSolids, block, rounded } from '../cockpit/parts.js';
import { canvasFace, words } from './labels.js';

const LIGHTS = [['ready', 'READY'], ['engaged', 'LATCHED'], ['disc', 'DISCONNECT']];
const LIT = '#4dffa0', DARK = '#3c4a43', BLACK = 0x0d0e0f;
const WIDE = 0.052, HIGH = 0.0135; // each light's face

export function createA10RefuelLights() {
  const group = new THREE.Group();
  group.position.set(...REFUEL_LIGHTS);
  const box = createSolids();
  box.add(rounded(WIDE + 0.008, 0.052, 0.016, 0.003), BLACK, [0, 0, -0.01]);
  for (const s of [-1, 1]) box.add(block(0.002, 0.052, 0.014), BLACK, [s * (WIDE / 2 + 0.004), 0, 0.004]); // the hood's sides
  box.add(block(WIDE + 0.01, 0.002, 0.014), BLACK, [0, 0.027, 0.004]);
  group.add(box.mesh());

  const lamps = LIGHTS.map(([key, label], i) => {
    const face = canvasFace(WIDE, HIGH, 208, 54);
    face.mesh.position.set(0, (1 - i) * (HIGH + 0.002), -0.001);
    group.add(face.mesh);
    let was = null;
    const set = (lit) => {
      if (lit === was) return;
      was = lit;
      face.g.fillStyle = '#111413';
      face.g.fillRect(0, 0, 208, 54);
      words(face.g, label, 104, 28, label.length > 7 ? 29 : 34, lit ? LIT : DARK);
      face.map.needsUpdate = true;
    };
    set(false);
    return { key, set };
  });

  function update(powered) {
    for (const { key, set } of lamps) set(powered && airRefuel.lights[key]);
  }

  return { group, update };
}
