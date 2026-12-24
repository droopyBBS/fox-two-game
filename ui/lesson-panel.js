// The lesson card, right of the HUD: what to do now. It stays up until the step is done.
import * as THREE from 'three';

export function createLessonPanel() {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 384;
  const g = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.225, 0.135),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthTest: false, fog: false }));
  mesh.position.set(0.24, -0.15, -0.68); // mirrors the radio caption
  mesh.lookAt(0, 0, 0);
  mesh.renderOrder = 14;
  mesh.visible = false;
  let shown = '';

  // step: { number, of, text } or null.
  function show(step) {
    mesh.visible = !!step;
    if (!step || step.text === shown) return;
    shown = step.text;
    g.clearRect(0, 0, 640, 384);
    g.fillStyle = '#10151cd8';
    g.fillRect(0, 0, 640, 384);
    g.textBaseline = 'middle';
    g.fillStyle = '#7fd0ff';
    g.font = 'bold 30px sans-serif';
    g.fillText(`STEP ${step.number} OF ${step.of}`, 20, 30);
    g.fillStyle = '#fff';
    g.font = '30px sans-serif';
    let row = '', y = 76;
    for (const word of step.text.split(' ')) {
      const longer = row ? `${row} ${word}` : word;
      if (row && g.measureText(longer).width > 600) {
        g.fillText(row, 20, y);
        y += 36;
        row = word;
      } else row = longer;
    }
    g.fillText(row, 20, y);
    texture.needsUpdate = true;
  }

  return { mesh, show };
}
