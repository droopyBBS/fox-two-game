// The faces of the backup instruments, moving with the flight: attitude, airspeed, altimeter and
// climb rate. The radar warning scope is only a picture (the game has no threats to show). These are
// mechanical instruments, so they read with the power off too. Housings: standby.js.
import * as THREE from 'three';
import { DIALS, DIAL_Z } from './standby.js';
import { dialFace, attitudeFace, warningScopeFace } from './dial-faces.js';

const SIZE = 160; // pixels

export function createF18Standby() {
  const group = new THREE.Group();
  const dials = {};
  for (const [name, [x, y, r]] of Object.entries(DIALS)) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ map, color: 0xc8c8c8 }));
    mesh.position.set(x, y, DIAL_Z);
    group.add(mesh);
    dials[name] = { g: canvas.getContext('2d'), map, shown: null };
  }
  function draw(name, key, face) {
    const dial = dials[name];
    if (dial.shown === key) return;
    dial.shown = key;
    face(dial.g, SIZE, SIZE);
    dial.map.needsUpdate = true;
  }
  draw('warning', 0, warningScopeFace());

  // r: the jet's readings (sim/flight.js).
  function update(r) {
    const roll = Math.round(r.bank), pitch = Math.round(r.pitch);
    // 30 degrees of pitch is the radius of the ball; banking right tips the horizon left.
    draw('attitude', `${roll}|${pitch}`, attitudeFace((-roll * Math.PI) / 180, THREE.MathUtils.clamp(pitch / 30, -1, 1)));
    const knots = Math.round(r.knots / 2) * 2;
    draw('speed', knots, dialFace({ title: 'KNOTS', labels: ['0', '1', '2', '3', '4', '5', '6', '7', '8'], from: 0, to: 320, needle: Math.min(1, knots / 800), minor: 1 }));
    const feet = Math.max(0, Math.round(r.feet / 20) * 20);
    draw('altitude', feet, (g, w, h) => {
      dialFace({ labels: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', ''], from: 0, to: 360, needle: (feet % 1000) / 1000, minor: 1 })(g, w, h);
      g.fillStyle = '#e6e6e0';
      g.font = `bold ${Math.round(w * 0.12)}px sans-serif`;
      g.fillText(String(feet).padStart(5, '0'), w / 2, h * 0.68);
    });
    const climb = THREE.MathUtils.clamp(Math.round((r.climb * 196.85) / 100) * 100, -6000, 6000);
    draw('climb', climb, dialFace({ title: 'VERT SPD', labels: ['6', '4', '2', '0', '2', '4', '6'], from: -240, to: 60, needle: 0.5 + climb / 12000, minor: 1 }));
  }
  return { group, update };
}
