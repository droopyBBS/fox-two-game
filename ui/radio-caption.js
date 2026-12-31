// The words of the radio call being heard, shown above the glareshield.
import * as THREE from 'three';

export function createRadioCaption() {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 192;
  const g = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.0675),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthTest: false, fog: false }));
  mesh.position.set(-0.24, -0.17, -0.68); // left of the HUD
  mesh.lookAt(0, 0, 0);
  mesh.renderOrder = 14;
  mesh.visible = false;
  let shown = null;

  // call: { by, text } or nothing.
  function update(call) {
    mesh.visible = !!call;
    if (!call || call === shown) return;
    shown = call;
    g.clearRect(0, 0, 768, 192);
    g.fillStyle = '#10151cd8';
    g.fillRect(0, 0, 768, 192);
    g.font = 'bold 34px sans-serif';
    g.textBaseline = 'middle';
    const [who, colour] = { tower: ['TOWER', '#ffd84a'], boom: ['BOOM 38', '#8fd0ff'], command: ['COMMAND', '#ffb070'], help: ['HELPER', '#f0a8ff'] }[call.by] ?? ['VIPER 16', '#9fe8ad'];
    g.fillStyle = colour;
    g.fillText(who, 20, 30);
    g.fillStyle = '#fff';
    g.font = '32px sans-serif';
    let row = '', y = 78;
    for (const word of call.text.split(' ')) {
      const longer = row ? `${row} ${word}` : word;
      if (row && g.measureText(longer).width > 728) {
        g.fillText(row, 20, y);
        y += 40;
        row = word;
      } else row = longer;
    }
    g.fillText(row, 20, y);
    texture.needsUpdate = true;
  }

  return { mesh, update };
}
