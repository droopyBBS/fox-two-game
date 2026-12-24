// The IFEI's five live engine lines: RPM, TEMP, FF (fuel flow), NOZ and OIL, one strip each, with the
// one simulated engine's value shown in both the L and R columns. Wide strips (256 x 48), placed from
// config/f18-layout.js. Hidden without aircraft power, like the F-16's gauges.
import * as THREE from 'three';
import { SCREEN } from './panel-numbers.js';

export function createIfeiLines() {
  const group = new THREE.Group();
  const lines = SCREEN.gauges.map(({ key, label, position, size }) => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 48;
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ map }));
    mesh.position.set(...position);
    group.add(mesh);
    return { key, label, mesh, map, g: canvas.getContext('2d'), shown: null };
  });

  function draw({ g, label }, value) {
    g.fillStyle = '#06190d';
    g.fillRect(0, 0, 256, 48);
    g.textBaseline = 'middle';
    g.font = 'bold 22px sans-serif';
    g.fillStyle = '#7fb59a';
    g.textAlign = 'center';
    g.fillText(label, 128, 26);
    g.font = 'bold 36px monospace';
    g.fillStyle = '#4be36a';
    g.textAlign = 'right';
    g.fillText(value, 100, 26);
    g.textAlign = 'left';
    g.fillText(value, 156, 26);
  }

  // gauges: { 'RPM-%': 62, ... } as given by the engine start state.
  function update(gauges, powered) {
    for (const line of lines) {
      line.mesh.visible = !!powered;
      const value = String(gauges?.[line.key] ?? 0);
      if (value === line.shown) continue;
      line.shown = value;
      draw(line, value);
      line.map.needsUpdate = true;
    }
  }
  return { group, update };
}
