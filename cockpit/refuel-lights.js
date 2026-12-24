// The F-16's three refuelling lights on the right of the HUD: RDY, AR NWS and DISC (top to
// bottom). What they show comes from sim/refuel-state.js.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { airRefuel } from '../sim/refuel-state.js';
import { COLORS as C, createSolids, rounded } from './parts.js';

const LIGHTS = [['ready', 'RDY', '#3f9bff'], ['engaged', 'AR NWS', '#38e060'], ['disc', 'DISC', '#ffb020']];

function face(label, fill, ink) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 48;
  const g = canvas.getContext('2d');
  g.fillStyle = fill;
  g.fillRect(0, 0, 128, 48);
  g.fillStyle = ink;
  g.font = `bold ${label.length > 4 ? 27 : 32}px sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, 64, 25);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map });
}

export function createRefuelLights() {
  const group = new THREE.Group();
  // On the small stalk right of the HUD (hud-frame.js), lowered with it.
  const x = 0.184, foot = -0.268, z = -0.7;
  const box = createSolids();
  box.add(rounded(0.042, 0.06, 0.008, 0.002), C.black, [x, foot + 0.05, z - 0.004]);
  group.add(box.mesh());

  const lamps = LIGHTS.map(([key, label, color], i) => {
    const off = face(label, '#16181a', '#6d7178'), on = face(label, color, '#000');
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.038, 0.016), off);
    mesh.position.set(x, foot + 0.069 - i * 0.019, z + 0.001);
    group.add(mesh);
    return { key, mesh, on, off };
  });

  function update(powered) {
    for (const { key, mesh, on, off } of lamps) mesh.material = powered && airRefuel.lights[key] ? on : off;
  }

  return { group, update };
}
