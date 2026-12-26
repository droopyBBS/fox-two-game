// The A-10's warning scope and its missile launch light, live from sim/rwr.js. Dark without the
// generator (then the painted glass shows) and after ejecting. The picture: page-rwr.js.
import * as THREE from 'three';
import { PANEL, GAUGES } from '../config/a10-layout.js';
import { A10_RWR } from '../config/a10-rwr.js';
import { rwr } from '../sim/rwr.js';
import { clock } from '../sim/traffic.js';
import { canvasFace } from './labels.js';
import { a10RwrPicture, drawA10Rwr } from './page-rwr.js';

export function createA10Rwr() {
  const group = new THREE.Group();
  const [x, y, r] = GAUGES.rwr;
  const face = canvasFace(r * 2, r * 2, 256, 256);
  const screen = new THREE.Mesh(new THREE.CircleGeometry(r, 40), face.material);
  screen.position.set(x, y, PANEL + 0.002);
  screen.visible = false;
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(0.008, 0.007), new THREE.MeshBasicMaterial({ color: 0x1c0b09 }));
  lamp.position.set(...A10_RWR.mlAt, PANEL + 0.002);
  group.add(screen, lamp);
  let shown = null, looked = -Infinity;

  // r: the jet's readings. startup: sim/engine-start.js. Looked at 20 times a second.
  function update(r, startup, now = performance.now()) {
    if (now - looked < 50) return;
    looked = now;
    const lit = startup.lights().mainGen && !r.ejected; // the receiver needs the generator
    screen.visible = lit;
    const own = { north: r.north, east: r.east, altitude: r.altitude, heading: (r.heading * Math.PI) / 180 };
    const picture = lit ? a10RwrPicture(rwr.list(own), clock.seconds) : null;
    lamp.material.color.set(picture?.ml ? 0xff3524 : 0x1c0b09);
    if (!picture) return;
    const key = JSON.stringify([picture.symbols, picture.timerUp]);
    if (key === shown) return;
    shown = key;
    drawA10Rwr(face.g, picture);
    face.map.needsUpdate = true;
  }
  return { group, update };
}
