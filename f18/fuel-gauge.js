// The Hornet's fuel window on the IFEI: T (total) and I (internal) in pounds, the BINGO setting and a
// thin bar. Same interface as cockpit/fuel-gauge.js: { group, set(share), power(on) }.
import * as THREE from 'three';
import { IFEI, FACE } from './panel-numbers.js';

const SEGMENTS = 20, FULL_POUNDS = 10800; // the Hornet's internal fuel, about
const PLACEHOLDER = 0.75, LOW = 0.2, BINGO = 3000;
const SIZE = { w: IFEI.fuel[2], h: IFEI.fuel[3] };
const AT = [IFEI.x + IFEI.fuel[0], IFEI.y + IFEI.fuel[1], FACE + 0.0045];

export function createF18FuelGauge() {
  const group = new THREE.Group();
  group.position.set(...AT);
  const canvas = document.createElement('canvas');
  canvas.width = 208;
  canvas.height = 176;
  const g = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(SIZE.w, SIZE.h), new THREE.MeshBasicMaterial({ map }));
  group.add(face);
  let level = PLACEHOLDER, on = true, shown = '';

  function draw() {
    const pounds = Math.round((level * FULL_POUNDS) / 10) * 10;
    const key = `${pounds}|${on}`;
    if (key === shown) return;
    shown = key;
    g.fillStyle = '#030c07';
    g.fillRect(0, 0, 208, 176);
    if (!on) { map.needsUpdate = true; return; }
    const colour = level <= LOW ? '#ffb020' : '#4be36a';
    g.textBaseline = 'middle';
    g.fillStyle = colour;
    g.font = 'bold 40px monospace';
    for (const [name, y] of [['T', 30], ['I', 76]]) {
      g.textAlign = 'right';
      g.fillText(String(pounds), 164, y);
      g.textAlign = 'left';
      g.fillText(name, 176, y);
    }
    g.font = 'bold 24px monospace';
    g.fillText('BINGO', 10, 124);
    g.textAlign = 'right';
    g.fillText(String(BINGO), 198, 124);
    const lit = Math.ceil(level * SEGMENTS - 1e-6);
    for (let i = 0; i < SEGMENTS; i++) {
      g.fillStyle = i < lit ? colour : '#17261c';
      g.fillRect(8 + i * 9.7, 150, 7.5, 18);
    }
    map.needsUpdate = true;
  }
  draw();

  return {
    group,
    set(share) { level = THREE.MathUtils.clamp(share, 0, 1); draw(); },
    power(state) { on = !!state; draw(); },
  };
}
