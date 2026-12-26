// The Hornet's standby radar warning scope and its SAM, AI, AAA and CW lights, live from sim/rwr.js.
// Bare and dark without a generator and after ejecting. The picture: page-rwr.js.
import * as THREE from 'three';
import { DIALS, DIAL_Z } from './standby.js';
import { F18_RWR } from '../config/f18-rwr.js';
import { rwr } from '../sim/rwr.js';
import { clock } from '../sim/traffic.js';
import { makeLamp } from './live-lamps.js';
import { f18RwrPicture, drawF18Rwr } from './page-rwr.js';

export function createF18Rwr() {
  const group = new THREE.Group();
  const [x, y, r] = DIALS.warning;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const screen = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ map }));
  screen.position.set(x, y, DIAL_Z);
  group.add(screen);
  const [w, h] = F18_RWR.lamps.size;
  const lamps = ['SAM', 'AI', 'AAA', 'CW'].map((word, i) => {
    const lamp = makeLamp(word, '#ff4434', w, h, 0.005);
    lamp.mesh.position.set(...F18_RWR.lamps.at[i]);
    group.add(lamp.mesh);
    return lamp;
  });
  let shown, looked = -Infinity;

  // reading: the jet's readings. startup: sim/engine-start.js. Looked at 20 times a second.
  function update(reading, startup, now = performance.now()) {
    if (now - looked < 50) return;
    looked = now;
    const lit = startup.lights().mainGen && !reading.ejected; // the receiver needs a generator
    const own = { north: reading.north, east: reading.east, altitude: reading.altitude, heading: (reading.heading * Math.PI) / 180 };
    const picture = lit ? f18RwrPicture(rwr.list(own), clock.seconds) : null;
    Object.values(picture?.lamps ?? { sam: 0, ai: 0, aaa: 0, cw: 0 }).forEach((on, i) => lamps[i].set(on));
    const key = JSON.stringify(picture?.symbols ?? null);
    if (key === shown) return;
    shown = key;
    drawF18Rwr(g, picture);
    map.needsUpdate = true;
  }
  return { group, update };
}
