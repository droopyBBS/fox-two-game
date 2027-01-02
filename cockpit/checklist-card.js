// The cold start checklist strapped to the left leg. Finished steps are ticked and the next
// one is highlighted. What to say on the radio is on the back (input/card-grab.js turns it over).
import * as THREE from 'three';
import { STEPS } from '../sim/engine-start.js';
import { COLORS as C, createSolids, rounded } from './parts.js';

// Every call you can make (audio/radio-phrase.js hears these).
const CALLOUTS = [
  ['TOWER: taxi', 'This is Viper 16,', 'requesting taxi'],
  ['TOWER: takeoff', 'This is Viper 16,', 'requesting takeoff'],
  ['TOWER: landing', 'This is Viper 16,', 'requesting landing'],
  ['TANKER: join (F-16, A-10)', 'Viper 16 to Boom 38,', 'requesting refueling'],
  ['TANKER: finished', 'Boom 38,', 'thanks for the fuel'],
];

const UP = new THREE.Vector3(0, 0.7, -0.7); // "up the page" for a card you look down at

function sheet() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 744;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { g: canvas.getContext('2d'), texture };
}

function drawCallouts({ g, texture }) {
  g.fillStyle = '#e9e4d2';
  g.fillRect(0, 0, 512, 744);
  g.textBaseline = 'middle';
  g.fillStyle = '#111';
  g.font = 'bold 40px sans-serif';
  g.fillText('CALLOUTS', 16, 34);
  g.font = '23px sans-serif';
  g.fillText('Hold right stick in, speak, let go.', 16, 76);
  CALLOUTS.forEach(([title, ...lines], i) => {
    const y = 100 + i * 122;
    g.fillRect(16, y, 480, 3);
    g.font = 'bold 23px sans-serif';
    g.fillText(title, 16, y + 24);
    g.font = '32px sans-serif';
    g.fillText(`"${lines[0]}`, 16, y + 62);
    g.fillText(`${lines[1]}"`, 28, y + 100);
  });
  g.font = '21px sans-serif';
  g.fillText('Said for you when a HARM leaves: "Magnum"', 16, 724);
  texture.needsUpdate = true;
}

export function createChecklistCard() {
  const { g, texture } = sheet();
  const rear = sheet();
  drawCallouts(rear);

  const card = new THREE.Group();
  card.position.set(-0.104, -0.525, -0.245);
  card.lookAt(0, 0, 0); // face the pilot's eyes
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.2325),
    new THREE.MeshBasicMaterial({ map: texture, color: 0xd0d0d0 }));
  const board = createSolids();
  board.add(rounded(0.172, 0.246, 0.008, 0.004), C.black, [0, 0, -0.007]);
  const back = new THREE.Mesh(face.geometry, new THREE.MeshBasicMaterial({ map: rear.texture, color: 0xd0d0d0 }));
  back.position.z = -0.0115; // just behind the board
  back.rotation.y = Math.PI;
  card.add(face, back, board.mesh());
  // Turned end over end in the hand, the writing swings round so it still reads upright.
  const top = new THREE.Vector3();
  face.onBeforeRender = back.onBeforeRender = function upright() {
    const lean = top.set(0, 1, 0).applyQuaternion(card.quaternion).dot(UP);
    if (Math.abs(lean) < 0.3) return;
    const spin = lean < 0 ? Math.PI : 0;
    this.rotation.z = spin;
    this.updateMatrixWorld();
  };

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
    // What to say is on the back; lit once the start is done.
    g.fillStyle = next < 0 ? '#ffd84a' : '#d8d2bc';
    g.fillRect(4, 620, 504, 120);
    g.fillStyle = '#111';
    g.font = 'bold 40px sans-serif';
    g.textAlign = 'center';
    g.fillText('flip for callouts', 256, 664);
    g.font = '22px sans-serif';
    g.fillText('Grip the card and turn it over.', 256, 712);
    g.textAlign = 'left';
    texture.needsUpdate = true;
  }

  return { group: card, update };
}
