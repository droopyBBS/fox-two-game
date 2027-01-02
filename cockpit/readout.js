// Temporary readout on the centre screen. The caller chooses the text.
import * as THREE from 'three';
import { CENTRE } from './centre-screen.js';

export function createReadout() {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.105, 0.07),
    new THREE.MeshBasicMaterial({ map: texture })
  );
  // Bottom strip of the centre screen, following its tilt.
  mesh.rotation.set(...CENTRE.rotation);
  mesh.position.set(0, -0.19, 0.007).applyEuler(mesh.rotation).add(new THREE.Vector3(...CENTRE.position));

  function text(words, x, y, size, color, width) {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px monospace`;
    ctx.fillText(words, x, y, width); // squeezed, not cut off, if too long
  }

  // Frame rate and throttle as two big numbers, then two small lines.
  function draw({ fps, timing, throttle, afterburner, status, note, alert }) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    text('FPS', 96, 20, 30, '#4f4', 180);
    text(afterburner ? 'THR  AB' : 'THR', 288, 20, 30, '#4f4', 180);
    text(`${fps}`, 96, 92, 110, '#fff', 180);
    text(`${throttle}`, 288, 92, 110, '#fff', 180);
    text(timing, 192, 148, 28, '#9c9', 376);
    text(status, 192, 176, 36, '#4f4', 376);
    text(note, 192, 226, alert ? 38 : 32, alert ? '#fb0' : '#4f4', 376); // a message is amber
    texture.needsUpdate = true;
  }

  return { mesh, draw };
}
