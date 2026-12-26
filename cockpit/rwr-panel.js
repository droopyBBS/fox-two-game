// The lit buttons of the F-16's threat warning panels: the prime panel left of the warning scope and
// the four caps on the aux panel. What they do is sim/rwr-panel.js; places are config/rwr-panel.js.
import * as THREE from 'three';
import { RWR_PANEL, primeSpot } from '../config/rwr-panel.js';
import { COCKPIT } from '../config/cockpit.js';
import { consoleSpot } from '../config/f16-consoles.js';
import { COLORS as C, createSolids, rounded } from './parts.js';
import { rwrPanel } from '../sim/rwr-panel.js';

const GREEN = '#4dff6a', RED = '#ff3b30', DARK = '#15171a', UNLIT = '#8b9096';

// A lit face with one or two legends, each with its own light. words: [[text, lamp name], ...].
// Red faces light all over. Returns { mesh, set(lamps) }.
function face(words, w, h, red = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 112;
  const g = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }));
  let shown = null;
  function set(lamps) {
    const lit = words.map(([, lamp]) => !!lamps[lamp]);
    const key = lit.join();
    if (key === shown) return;
    shown = key;
    g.fillStyle = red && lit[0] ? RED : DARK;
    g.fillRect(0, 0, 128, 112);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    words.forEach(([text], i) => {
      g.fillStyle = red ? (lit[i] ? '#fff' : '#a2564f') : lit[i] ? GREEN : UNLIT;
      g.font = `bold ${text.length > 6 ? 24 : 34}px sans-serif`;
      g.fillText(text, 64, words.length === 1 ? 56 : 32 + i * 48, 122);
    });
    map.needsUpdate = true;
  }
  set({});
  return { mesh, set };
}

// id: the touch point (config/switches.js) that lights the button's cap when a hand is at it.
const PRIME_FACES = [
  ['handoff', 'twHandoff', [['HAND', 'handoff'], ['OFF', 'handoff']]],
  ['launch', null, [['MISSILE', 'launch'], ['LAUNCH', 'launch']], true],
  ['mode', 'twMode', [['PRIORITY', 'priority'], ['OPEN', 'open']]],
  ['unknown', 'twUnknown', [['SHIP', 'unknown'], ['UNKNOWN', 'unknown']]],
  ['test', 'twTest', [['SYS', 'test'], ['TEST', 'test']]],
  ['sep', 'twSep', [['TGT', 'sep'], ['SEP', 'sep']]],
];
const AUX_FACES = [
  ['twaSearch', [['S', 'search']]],
  ['twaAct', [['ACT', 'activity'], ['PWR', 'power']]],
  ['twaAlt', [['LOW', 'low'], ['ALT', 'low']]],
  ['twaPower', [['SYS', 'power'], ['PWR', 'power']]],
];

export function createRwrPanel() {
  const group = new THREE.Group();
  const faces = [], caps = [];
  const { size: [w, h], back, z } = RWR_PANEL.prime;
  const front = z - 0.0008; // the lit faces, just behind the touch points

  // The plate, then each button as a block with its face on top.
  const plate = createSolids();
  const [left, top] = primeSpot('handoff'), [right, bottom] = primeSpot('sep');
  plate.add(rounded(right - left + w + 0.006, top - bottom + h + 0.006, 0.014, 0.002), C.panel,
    [(left + right) / 2, (top + bottom) / 2, back + 0.006]);
  group.add(plate.mesh());
  for (const [name, id, words, red] of PRIME_FACES) {
    const [x, y] = primeSpot(name);
    const cap = createSolids();
    cap.add(rounded(w + 0.002, h + 0.002, front - back - 0.012, 0.0015), C.black, [x, y, (front + back + 0.012) / 2 - 0.0004]);
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    group.add(cap.mesh(material));
    if (id) caps.push({ id, material });
    const lamp = face(words, w - 0.002, h - 0.002, red);
    lamp.mesh.position.set(x, y, front);
    group.add(lamp.mesh);
    faces.push(lamp);
  }

  const lean = Math.atan2(COCKPIT.ramp.low.z - COCKPIT.ramp.high.z, COCKPIT.ramp.high.y - COCKPIT.ramp.low.y);
  for (const [id, words] of AUX_FACES) {
    const lamp = face(words, 0.013, 0.012);
    lamp.mesh.position.set(...consoleSpot(id, RWR_PANEL.auxOut));
    lamp.mesh.rotation.x = -lean; // flat on the leaning panel
    group.add(lamp.mesh);
    faces.push(lamp);
    caps.push({ id, material: lamp.mesh.material });
  }

  // powered: the generator is up. inReach: the switch a hand is at.
  function update(powered, inReach) {
    const lamps = rwrPanel.lamps(powered);
    for (const f of faces) f.set(lamps);
    for (const { id, material } of caps) {
      if (material.emissive) material.emissive.set(inReach === id ? 0x2f8f3a : 0x000000);
      else material.color.set(inReach === id ? 0x9fffb0 : 0xffffff); // a lit face: tinted instead
    }
  }

  return { group, update };
}
