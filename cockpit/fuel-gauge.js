// Fuel gauge: a horizontal bar under the left screen.
// Design only, not connected to any fuel yet: it sits at a placeholder level.
// To make it work, call set(fraction) with 0 (empty) to 1 (full).
import * as THREE from 'three';
import { COLORS as C, createSolids, rounded } from './parts.js';

const AT = [-0.188, -0.542, -0.715]; // on the panel face, centred under the left screen
const SEGMENTS = 20;
const BAR = { left: -0.043, width: 0.102, y: 0.003, height: 0.012 }; // metres, within the face
const FACE = { w: 0.128, h: 0.03 };
const PLACEHOLDER = 0.75, LOW = 0.2;
const GREEN = 0x35e06a, AMBER = 0xffb020;

// The printed face: title, the empty slots and the E, 1/2 and F marks.
function faceTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 120;
  const g = canvas.getContext('2d');
  const scale = canvas.width / FACE.w;
  const x = (m) => (m + FACE.w / 2) * scale, y = (m) => (FACE.h / 2 - m) * scale;
  g.fillStyle = '#0b0e10';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#1d262b';
  const step = BAR.width / SEGMENTS;
  for (let i = 0; i < SEGMENTS; i++) {
    g.fillRect(x(BAR.left + i * step), y(BAR.y + BAR.height / 2), step * 0.75 * scale, BAR.height * scale);
  }
  g.fillStyle = '#dfe5e8';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 30px sans-serif';
  g.fillText('FUEL', x(-0.054), y(BAR.y));
  g.font = 'bold 24px sans-serif';
  [['E', 0], ['1/2', 0.5], ['F', 1]].forEach(([mark, at]) => {
    const px = x(BAR.left + BAR.width * Math.min(0.98, Math.max(0.015, at)));
    g.fillRect(px - 1.5, y(BAR.y - BAR.height / 2 - 0.0008), 3, 8);
    g.fillText(mark, px, y(-0.0095));
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function createFuelGauge() {
  const group = new THREE.Group();
  group.position.set(...AT);

  // Raised black surround.
  const solids = createSolids({ shade: true });
  for (const side of [-1, 1]) {
    solids.add(rounded(FACE.w + 0.01, 0.005, 0.012, 0.002), C.black, [0, side * (FACE.h + 0.005) / 2, 0.006]);
    solids.add(rounded(0.005, FACE.h, 0.012, 0.002), C.black, [side * (FACE.w + 0.005) / 2, 0, 0.006]);
  }
  group.add(solids.mesh());

  const face = new THREE.Mesh(new THREE.PlaneGeometry(FACE.w, FACE.h),
    new THREE.MeshBasicMaterial({ map: faceTexture() }));
  face.position.z = 0.003;
  group.add(face);

  // The lit part of the bar.
  const step = BAR.width / SEGMENTS;
  const lit = new THREE.MeshBasicMaterial();
  const bar = new THREE.InstancedMesh(new THREE.PlaneGeometry(step * 0.75, BAR.height), lit, SEGMENTS);
  for (let i = 0; i < SEGMENTS; i++) {
    bar.setMatrixAt(i, new THREE.Matrix4().makeTranslation(BAR.left + i * step + step * 0.375, BAR.y, 0.0034));
  }
  group.add(bar);

  function set(fraction) {
    const level = THREE.MathUtils.clamp(fraction, 0, 1);
    bar.count = Math.ceil(level * SEGMENTS - 1e-6);
    lit.color.set(level <= LOW ? AMBER : GREEN);
  }
  // Dark without electrical power, like the other displays.
  function power(on) {
    bar.visible = on;
    face.material.color.set(on ? 0xffffff : 0x555555);
  }
  set(PLACEHOLDER);

  return { group, set, power };
}
