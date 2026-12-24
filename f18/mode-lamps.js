// The lit legends on the Hornet's A/A and A/G master mode buttons (the buttons themselves are drawn by
// side-columns.js): blank until selected, then green.
import * as THREE from 'three';
import { FACE } from './panel-numbers.js';
import { F18_LAYOUT } from '../config/f18-layout.js';

function legend(word, id) {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 80;
  const g = canvas.getContext('2d');
  g.fillStyle = '#06140a';
  g.fillRect(0, 0, 96, 80);
  g.fillStyle = '#7dffa0';
  g.font = 'bold 44px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(word, 48, 42);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.0165, 0.0145), new THREE.MeshBasicMaterial({ map }));
  const [x, y] = F18_LAYOUT.indicators.find((i) => i.id === id).at;
  mesh.position.set(x, y, FACE + 0.0128);
  mesh.visible = false;
  return mesh;
}

export function createF18ModeLamps() {
  const aa = legend('A/A', 'f18Aa'), ag = legend('A/G', 'f18Ag');
  const group = new THREE.Group();
  group.add(aa, ag);
  return { group, update(powered, aaOn, agOn) { aa.visible = powered && aaOn; ag.visible = powered && agOn; } };
}
