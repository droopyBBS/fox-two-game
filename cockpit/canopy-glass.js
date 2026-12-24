// The one-piece bubble canopy: faintly tinted glass with no bar across the view.
// It sits on the frame in canopy.js and uses the same heights, so it is lowered with it.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { skin, smooth } from './exterior-shapes.js';

// [z, halfWidth, sill height, top height], from the front of the windscreen backwards.
const BUBBLE = [
  [-1.27, 0.01, -0.431, -0.43], [-1.2, 0.2, -0.4, -0.27], [-0.95, 0.4, -0.35, 0.02], [-0.6, 0.49, -0.345, 0.22],
  [-0.2, 0.49, -0.345, 0.3], [0.2, 0.49, -0.345, 0.34], [0.55, 0.49, -0.35, 0.32], [0.81, 0.485, -0.36, 0.28],
];
// Behind the arch the glass slopes down onto the fairing.
const REAR = [[0.81, 0.485, -0.36, 0.28], [1.2, 0.4, -0.25, 0.12], [1.75, 0.22, -0.2, 0.0], [2.2, 0.02, -0.19, -0.15]];

const TINT = new THREE.Color(0xc4ac6a), GLINT = new THREE.Color(0xffffff);

function panel(sections) {
  const around = 48;
  const geometry = skin(smooth(sections, 6).map(([z, half, sill, top]) => Array.from({ length: around + 1 }, (_, i) => {
    const a = (i / around - 0.5) * Math.PI;
    return [Math.sign(a) * half * Math.abs(Math.sin(a)) ** 0.85, sill + (top - sill) * Math.max(0, Math.cos(a)) ** 0.7, z];
  })));
  // Glass shows most where you look along it, so the clarity is worked out once from the pilot's eye.
  const eye = new THREE.Vector3(0, COCKPIT.railDrop - COCKPIT.eyeDrop, 0);
  const { position, normal } = geometry.attributes;
  const colors = new Float32Array(position.count * 4);
  const view = new THREE.Vector3(), n = new THREE.Vector3(), color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    view.fromBufferAttribute(position, i).sub(eye).normalize();
    const along = (1 - Math.abs(n.fromBufferAttribute(normal, i).dot(view))) ** 3;
    // Two soft reflections running front to back, high on each side.
    const turn = Math.abs((i % (around + 1)) / around - 0.5) * Math.PI;
    const glint = Math.exp(-(((turn - 0.85) / 0.05) ** 2));
    color.copy(TINT).lerp(GLINT, glint);
    colors.set([color.r, color.g, color.b, 0.06 + 0.32 * along + 0.09 * glint], i * 4);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 4));
  return geometry;
}

export function createCanopyGlass() {
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const group = new THREE.Group();
  group.add(new THREE.Mesh(panel(BUBBLE), material), new THREE.Mesh(panel(REAR), material));
  group.position.y = -COCKPIT.railDrop;
  return group;
}
