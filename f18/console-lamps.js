// Labelled lights for the Hornet's consoles: dark until lit. Each is a plane with two small
// canvas pictures (off and on) that swap, like the F-16's lights (cockpit/start-switches.js).
import * as THREE from 'three';

function picture(label, color, lit, w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  g.fillStyle = lit ? color : '#16181a';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#3a4047';
  g.lineWidth = 3;
  g.strokeRect(1.5, 1.5, w - 3, h - 3);
  g.fillStyle = lit ? '#000' : '#6d7178';
  g.font = `bold ${label.length > 5 ? 24 : 30}px sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, w / 2, h / 2 + 2);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map });
}

// at: [x, y, z]. rotation: Euler angles; the default lies flat, face up.
export function lamp(label, color, size, at, rotation = [-Math.PI / 2, 0, 0]) {
  const off = picture(label, color, false, 128, 56), on = picture(label, color, true, 128, 56);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), off);
  mesh.position.set(...at);
  mesh.rotation.set(...rotation);
  return { mesh, set: (lit) => { mesh.material = lit ? on : off; } };
}
