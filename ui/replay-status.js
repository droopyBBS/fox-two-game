// The replay's readout under its buttons: playing, paused, slow or rewinding, and how far through.
import * as THREE from 'three';
import { CRASH } from '../config/crash.js';

const B = CRASH.buttons, S = B.status;

export function createReplayStatus(group) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = Math.round(640 * S.height / S.width);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(S.width, S.height),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthTest: false, fog: false }));
  mesh.renderOrder = 42; // as the buttons
  mesh.position.set(0, B.y - 1.5 * B.height - 2 * B.gap - S.height / 2, B.z); // under the two rows
  group.add(mesh);
  let drawn = '';

  return {
    // status: { label, seconds, length }, or null for none.
    show(status) {
      mesh.visible = !!status;
      if (!status) return;
      const { label, seconds, length } = status;
      const time = `${seconds.toFixed(1)} / ${length.toFixed(1)} s`;
      const through = length > 0 ? Math.min(1, seconds / length) : 1;
      const wide = canvas.width - 40, filled = Math.round(through * wide);
      const state = `${label}/${time}/${filled}`;
      if (state === drawn) return;
      drawn = state;
      const g = canvas.getContext('2d'), h = canvas.height;
      g.clearRect(0, 0, canvas.width, h);
      g.fillStyle = 'rgba(20, 26, 34, 0.75)';
      g.fillRect(0, 0, canvas.width, h);
      g.fillStyle = '#fff';
      g.font = `bold ${Math.round(h * 0.42)}px sans-serif`;
      g.textBaseline = 'middle';
      g.textAlign = 'left';
      g.fillText(label, 20, h * 0.36);
      g.textAlign = 'right';
      g.fillText(time, canvas.width - 20, h * 0.36);
      g.fillStyle = '#4a5666';
      g.fillRect(20, h * 0.7, wide, h * 0.16);
      g.fillStyle = '#e8b04a';
      g.fillRect(20, h * 0.7, filled, h * 0.16);
      texture.needsUpdate = true;
    },
  };
}
