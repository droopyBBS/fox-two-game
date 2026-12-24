// The canopy lever on the left wall, behind the throttle. Up is open, down is closed.
import * as THREE from 'three';
import { SWITCHES } from '../config/switches.js';
import { COLORS as C, createSolids, cylinder, rounded } from './parts.js';

const SWING = 0.45; // radians either side of level
const LENGTH = 0.045;

function plate() {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 48;
  const g = canvas.getContext('2d');
  g.fillStyle = '#16181a';
  g.fillRect(0, 0, 192, 48);
  g.fillStyle = '#ffd84a';
  g.font = 'bold 32px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('CANOPY', 96, 25);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(0.064, 0.016), new THREE.MeshBasicMaterial({ map }));
}

export function createCanopyLever() {
  const [x, y, z] = SWITCHES.find((s) => s.id === 'canopy').at;
  const group = new THREE.Group();
  group.position.set(x, y, z); // where the hand takes it: the middle of the knob's swing

  const pivot = new THREE.Group(); // on the wall, outboard of the knob
  pivot.position.x = -LENGTH;
  const stem = createSolids();
  stem.add(cylinder(0.005, 0.006, LENGTH, 10), C.metal, [LENGTH / 2, 0, 0], [0, 0, Math.PI / 2]);
  pivot.add(stem.mesh());
  const knobSolids = createSolids();
  knobSolids.add(rounded(0.022, 0.02, 0.045, 0.008), C.yellow, [LENGTH, 0, 0]);
  const knob = new THREE.MeshLambertMaterial({ vertexColors: true });
  pivot.add(knobSolids.mesh(knob));
  group.add(pivot);

  const label = plate(); // faces the pilot, just behind the lever and clear of the sill
  label.position.set(-0.008, 0.004, 0.064);
  label.rotation.y = Math.PI / 2;
  group.add(label);

  // selectedOpen: where the lever has been put. inReach: a hand is at it.
  function update(selectedOpen, inReach) {
    pivot.rotation.z = selectedOpen ? SWING : -SWING;
    knob.emissive.set(inReach ? 0x2f8f3a : 0x000000);
  }

  return { group, update };
}
