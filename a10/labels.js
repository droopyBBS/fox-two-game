// Small canvas faces for the A-10's cockpit: a printed name plate, and a face that can be redrawn.
import * as THREE from 'three';

export function canvasFace(width, height, pxWide, pxTall) {
  const canvas = document.createElement('canvas');
  canvas.width = pxWide;
  canvas.height = pxTall;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const material = new THREE.MeshBasicMaterial({ map });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  return { mesh, g: canvas.getContext('2d'), map, material };
}

export function words(g, text, x, y, size, colour) {
  g.fillStyle = colour;
  g.font = `bold ${size}px sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, x, y);
}

// A name plate. flat: lying on a console, read from behind.
export function plate(text, at, { width = 0.05, flat = false } = {}) {
  const face = canvasFace(width, 0.011, Math.round(width * 3600), 40);
  face.g.fillStyle = '#14171a';
  face.g.fillRect(0, 0, face.g.canvas.width, 40);
  words(face.g, text, face.g.canvas.width / 2, 21, 27, '#d9dde0');
  face.mesh.position.set(...at);
  if (flat) face.mesh.rotation.x = -Math.PI / 2;
  return face.mesh;
}
