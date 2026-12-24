// The cold start checklist strapped to the left leg. Finished steps are ticked and the next
// one is highlighted.
import * as THREE from 'three';
import { STEPS } from '../sim/engine-start.js';
import { COLORS as C, createSolids, rounded } from './parts.js';

export function createChecklistCard() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 744;
  const g = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const card = new THREE.Group();
  card.position.set(-0.104, -0.525, -0.245);
  card.lookAt(0, 0, 0); // face the pilot's eyes
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.2325),
    new THREE.MeshBasicMaterial({ map: texture, color: 0xd0d0d0 }));
  const board = createSolids();
  board.add(rounded(0.172, 0.246, 0.008, 0.004), C.black, [0, 0, -0.007]);
  card.add(face, board.mesh());

  let drawn = '';
  function update(done) {
    const key = done.map(Number).join('');
    if (key === drawn) return;
    drawn = key;
    const next = done.indexOf(false);
    g.fillStyle = '#e9e4d2';
    g.fillRect(0, 0, 512, 744);
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillStyle = '#111';
    g.font = 'bold 34px sans-serif';
    g.fillText('VIPER 16', 16, 28); // the call sign
    g.textAlign = 'right';
    g.font = 'bold 26px sans-serif';
    g.fillText(next < 0 ? 'START COMPLETE' : 'COLD START', 496, 28);
    g.textAlign = 'left';
    STEPS.forEach(([item, action], i) => {
      const y = 52 + i * 46;
      if (i === next) {
        g.fillStyle = '#ffd84a';
        g.fillRect(4, y, 504, 45);
      }
      g.fillStyle = done[i] ? '#2c7a3a' : '#111';
      g.font = 'bold 25px sans-serif';
      g.fillText(done[i] ? '✓' : String(i + 1), 12, y + 25);
      g.fillText(item, 52, y + 14);
      g.font = '23px sans-serif';
      g.fillText(action, 52, y + 35);
    });
    g.fillStyle = '#111';
    g.font = '21px sans-serif';
    g.fillText('Grip: switch.  B: name.  Touch: tap.', 16, 576);
    g.fillText('Throttle: hold + trigger = IDLE.', 16, 602);
    // What to say to the tower, lit once the start is done.
    g.fillStyle = next < 0 ? '#ffd84a' : '#d8d2bc';
    g.fillRect(4, 620, 504, 120);
    g.fillStyle = '#111';
    g.font = 'bold 22px sans-serif';
    g.fillText('RADIO: hold right stick, say:', 16, 636);
    g.font = '23px sans-serif';
    g.fillText('"This is Viper 16, requesting takeoff"', 16, 678);
    g.fillText('"This is Viper 16, requesting landing"', 16, 716);
    texture.needsUpdate = true;
  }

  return { group: card, update };
}
