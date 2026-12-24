// The controls card strapped to the right leg.
import * as THREE from 'three';
import { COLORS as C, createSolids, rounded } from './parts.js';

const LINES = [
  'Grip = hold stick or throttle.',
  'Left thumbstick = rudder.',
  'X = speed brake.',
  'Throttle + Y = flares.',
  'Hold left stick in = menu.',
  'Hold right stick + speak = radio.',
];

function drawCard() {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 512;
  const g = canvas.getContext('2d');
  g.fillStyle = '#e9e4d2';
  g.fillRect(0, 0, 384, 512);
  g.fillStyle = '#111';
  g.font = 'bold 32px sans-serif';
  g.textBaseline = 'top';

  // Wrap each line to the card's width, with a rule between entries.
  let y = 22;
  for (const entry of LINES) {
    let row = '';
    for (const word of entry.split(' ')) {
      const longer = row ? `${row} ${word}` : word;
      if (row && g.measureText(longer).width > 344) {
        g.fillText(row, 20, y);
        y += 38;
        row = word;
      } else row = longer;
    }
    g.fillText(row, 20, y);
    y += 48;
    g.fillRect(20, y - 9, 344, 3);
    y += 6;
  }
  return canvas;
}

export function createControlsCard() {
  const card = new THREE.Group();
  card.position.set(0.14, -0.622, -0.215);
  card.lookAt(0, 0, 0); // face the pilot's eyes

  const texture = new THREE.CanvasTexture(drawCard());
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  // Self-lit, so it can be read at any bank angle.
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.115, 0.153),
    new THREE.MeshBasicMaterial({ map: texture, color: 0xd0d0d0 })
  );
  const board = createSolids();
  board.add(rounded(0.127, 0.168, 0.008, 0.004), C.black, [0, 0, -0.007]);
  board.add(rounded(0.03, 0.014, 0.006, 0.002), C.metal, [0, 0.078, 0]); // clip
  card.add(face, board.mesh());
  return card;
}
