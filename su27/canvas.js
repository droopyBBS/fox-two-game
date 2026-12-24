// A canvas with its texture, for the Su-27's redrawn faces.
import * as THREE from 'three';

export function canvas2d(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return { canvas, g: canvas.getContext('2d'), map };
}
