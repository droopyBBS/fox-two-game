// The floating name tag shown for whatever the pilot asks about.
import * as THREE from 'three';

export function createInfoLabel() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.04),
    new THREE.MeshBasicMaterial({ map: texture, depthTest: false, fog: false, transparent: true }));
  mesh.renderOrder = 15;
  mesh.visible = false;
  let left = 0;

  // item: { at, name, use }
  function show({ at, name, use }) {
    g.fillStyle = '#10151cee';
    g.fillRect(0, 0, 512, 128);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#fff';
    g.font = 'bold 38px sans-serif';
    g.fillText(name, 256, 42, 496);
    g.fillStyle = '#9fe8ad';
    g.font = '30px sans-serif';
    g.fillText(use, 256, 92, 496);
    texture.needsUpdate = true;
    mesh.position.set(at[0], at[1] + 0.055, at[2]);
    mesh.lookAt(0, 0, 0);
    mesh.visible = true;
    left = 4;
  }
  function update(dt) {
    left -= dt;
    if (left <= 0) mesh.visible = false;
  }

  return { mesh, show, update };
}
