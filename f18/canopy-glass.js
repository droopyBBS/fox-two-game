// The Hornet's glass: a fixed windscreen and the one-piece bubble that lifts. Faintly tinted,
// clearer where you look along it. Same heights as the frame in canopy.js, lowered with it.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { skin, smooth } from '../cockpit/exterior-shapes.js';
import { CANOPY } from './cockpit-numbers.js';

const TINT = new THREE.Color(0xc4ac6a), GLINT = new THREE.Color(0xffffff);
const AROUND = 48;

// The point at angle step i (0..AROUND) round one section, left sill over the top to the right sill.
export function outlinePoint([z, half, sill, top], i) {
  const a = (i / AROUND - 0.5) * Math.PI;
  return [Math.sign(a) * half * Math.abs(Math.sin(a)) ** 0.85, sill + (top - sill) * Math.max(0, Math.cos(a)) ** 0.7, z];
}
// A list of points following one section, for the arch tubes of canopy.js.
export const outline = (section, steps = 24) =>
  Array.from({ length: steps + 1 }, (_, k) => outlinePoint(section, Math.round((k / steps) * AROUND)));

function panel(sections) {
  const geometry = skin(smooth(sections, 6).map((s) => Array.from({ length: AROUND + 1 }, (_, i) => outlinePoint(s, i))));
  // Glass shows most where you look along it, so the clarity is worked out once from the pilot's eye.
  const eye = new THREE.Vector3(0, COCKPIT.railDrop - COCKPIT.eyeDrop, 0);
  const { position, normal } = geometry.attributes;
  const colors = new Float32Array(position.count * 4);
  const view = new THREE.Vector3(), n = new THREE.Vector3(), color = new THREE.Color();
  const { base, along: alongK, glint: glintK } = CANOPY.clarity;
  for (let i = 0; i < position.count; i++) {
    view.fromBufferAttribute(position, i).sub(eye).normalize();
    const along = (1 - Math.abs(n.fromBufferAttribute(normal, i).dot(view))) ** 3;
    const turn = Math.abs((i % (AROUND + 1)) / AROUND - 0.5) * Math.PI;
    const glint = Math.exp(-(((turn - 0.85) / 0.05) ** 2));
    color.copy(TINT).lerp(GLINT, glint);
    colors.set([color.r, color.g, color.b, base + alongK * along + glintK * glint], i * 4);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 4));
  return geometry;
}

function glass(sections) {
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(panel(sections), material);
  mesh.position.y = -COCKPIT.railDrop;
  return mesh;
}

export const createF18Windscreen = () => glass(CANOPY.windscreen); // stays on the jet
export const createF18BubbleGlass = () => glass(CANOPY.bubble);    // lifts with the canopy
