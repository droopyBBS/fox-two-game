// The stores lamps on the aeroplane picture over the lamp strip: a green lamp for each station that
// still carries a missile, the one the next launch leaves from in amber while the weapons are armed.
import * as THREE from 'three';
import { PANEL, STRIP } from '../config/su27-layout.js';
import { loadout } from '../sim/loadout.js';
import { su27Wcs } from '../sim/su27-wcs.js';
import { canvas2d } from './canvas.js';

// Station id -> where its lamp is across the picture and how high, metres from the strip's middle.
const SPOTS = {
  tipL: [-0.075, 0.009], midL: [-0.058, 0.01], inL: [-0.042, 0.009], nacL: [-0.022, 0.008], cenL: [0, 0.014],
  tipR: [0.075, 0.009], midR: [0.058, 0.01], inR: [0.042, 0.009], nacR: [0.022, 0.008], cenR: [0, 0.004],
};
const W = 512, H = 64, WIDE = 0.17, TALL = 0.022, MIDDLE = 0.01;

export function createSu27Stores() {
  const sheet = canvas2d(W, H);
  const g = sheet.g;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, TALL), new THREE.MeshBasicMaterial({ map: sheet.map, transparent: true }));
  mesh.position.set(STRIP.at[0], STRIP.at[1] + MIDDLE, PANEL + 0.0137);
  let was = '';

  function update(powered) {
    const { combat, weapon } = su27Wcs.info();
    const next = combat && weapon !== 'gun' ? loadout.next(weapon, 'su27')?.id : null;
    const key = `${powered}/${loadout.version()}/${next}`;
    if (key === was) return;
    was = key;
    g.clearRect(0, 0, W, H);
    for (const [id, [x, y]] of Object.entries(SPOTS)) {
      g.fillStyle = !powered || !loadout.on(id, 'su27') ? '#2a2c26' : id === next ? '#ffb52e' : '#48e06a';
      g.beginPath();
      g.arc((x / WIDE + 0.5) * W, (0.5 - (y - MIDDLE) / TALL) * H, 9, 0, Math.PI * 2);
      g.fill();
    }
    sheet.map.needsUpdate = true;
  }

  return { mesh, update };
}
