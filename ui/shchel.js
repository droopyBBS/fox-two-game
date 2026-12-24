// The Shchel-3UM helmet sight of the Su-27: no readouts, only a ring before the right eye. It goes
// where you look and tells the weapons so (sim/su27-wcs.js). It closes up when the R-73's seeker has
// a jet, flashes when a launch is allowed, and shows a cross when the jet is too far off the nose.
import * as THREE from 'three';
import { UI } from '../config/ui.js';
import { SU27_SIGHT as S } from '../config/su27-weapons.js';
import { su27Wcs } from '../sim/su27-wcs.js';

const SIZE = 128, RING = 40; // the picture and the ring's radius on it, pixels

export function createShchel(camera) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const far = UI.helmet.crossDistance;
  const side = 2 * far * Math.tan(THREE.MathUtils.degToRad(S.ring)) * (SIZE / 2 / RING);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(side, side), new THREE.MeshBasicMaterial({
    map: texture, transparent: true, depthTest: false, depthWrite: false, fog: false,
  }));
  mesh.position.set(0, 0, -far);
  mesh.renderOrder = 10;
  mesh.visible = false;
  camera.add(mesh);
  let was = '';

  function draw(locked, limit) {
    g.clearRect(0, 0, SIZE, SIZE);
    const c = SIZE / 2;
    for (const [colour, width] of [['#000a', 9], ['#5dff8a', 4]]) {
      g.strokeStyle = colour;
      g.lineWidth = width;
      g.beginPath();
      g.arc(c, c, RING, 0, Math.PI * 2);
      for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { // four marks; inwards once it has a jet
        const from = locked ? RING - 16 : RING, to = locked ? RING : RING + 14;
        g.moveTo(c + x * from, c + y * from);
        g.lineTo(c + x * to, c + y * to);
      }
      if (limit) for (const s of [-1, 1]) { g.moveTo(c - 24, c - 24 * s); g.lineTo(c + 24, c + 24 * s); }
      g.stroke();
    }
    texture.needsUpdate = true;
  }

  // gaze: where the head points, in the cockpit (x right, y up, z back). on: the sight has power.
  function update(gaze, on) {
    su27Wcs.setLook(on ? [-gaze.z, gaze.x, -gaze.y] : null);
    const info = su27Wcs.info();
    mesh.visible = on && info.combat && info.weapon === 'r73'
      && !(info.shoot && Math.floor(performance.now() * S.blink * 2 / 1000) % 2);
    if (!mesh.visible) return;
    const locked = info.target !== null && info.mode === 'helmet', key = `${locked}${info.limit}`;
    if (key === was) return;
    was = key;
    draw(locked, info.limit);
  }

  return { update, hide: () => { mesh.visible = false; su27Wcs.setLook(null); } };
}
