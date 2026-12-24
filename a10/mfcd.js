// The two colour displays. Left: the stores page (page-dsms.js). Right: the map page (TAD), heading up,
// with home, or the targeting pod page (page-tgp.js). No radar page and no contacts: the A-10 has no radar.
import * as THREE from 'three';
import { PANEL, MFCD } from '../config/a10-layout.js';
import { mfdPages } from '../sim/mfd-pages.js';
import { createPodDisplay } from '../world/pod-display.js';
import { drawA10Tgp } from './page-tgp.js';
import { drawDsms } from './page-dsms.js';
import { runwayCue } from '../ui/runway-cue.js';
import { canvasFace, words } from './labels.js';

const SIZE = 384;
const GREEN = '#3dff6e', WHITE = '#e8f0ec', CYAN = '#46e0ff', DIM = '#2b6b40';

function line(g, points, colour, width = 3) {
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
}

// The labels beside the bottom buttons, left to right. The page shown is black on green.
function menu(g, bottom, shown) {
  bottom.forEach((t, i) => {
    const x = 192 + (i - 2) * 69;
    if (t === shown) { g.fillStyle = GREEN; g.fillRect(x - 31, 357, 62, 23); }
    words(g, t, x, 369, 19, t === shown ? '#000' : GREEN);
  });
}

function map(g, r) {
  menu(g, ['TAD', 'TGP', 'MAV', 'CDU', 'MSG'], 'TAD');
  // Kept in the top two thirds: the live text strip covers the bottom (readoutStrip).
  const cx = 192, cy = 160, ring = 88, heading = r.heading;
  const at = (bearing, radius) => {
    const a = (bearing - heading - 90) * Math.PI / 180;
    return [cx + Math.cos(a) * radius, cy + Math.sin(a) * radius];
  };
  const cue = runwayCue(r);
  const scale = cue.miles > 8 ? Math.ceil(cue.miles / 10) * 10 : 10; // miles to the outer ring
  g.strokeStyle = CYAN;
  g.lineWidth = 2;
  for (const k of [0.5, 1]) { g.beginPath(); g.arc(cx, cy, ring * k, 0, Math.PI * 2); g.stroke(); }
  for (const [name, bearing] of [['N', 0], ['E', 90], ['S', 180], ['W', 270]]) words(g, name, ...at(bearing, ring + 14), 20, CYAN);
  // Own ship, and the line and mark to home.
  line(g, [[cx, cy - 13], [cx, cy + 13]], WHITE);
  line(g, [[cx - 14, cy], [cx + 14, cy]], WHITE);
  line(g, [[cx - 6, cy + 11], [cx + 6, cy + 11]], WHITE);
  const home = at(cue.bearing, Math.min(ring, (cue.miles / scale) * ring));
  line(g, [[cx, cy], home], GREEN, 2);
  g.strokeStyle = GREEN;
  g.beginPath(); g.arc(home[0], home[1], 9, 0, Math.PI * 2); g.stroke();
  words(g, 'HOME', home[0], home[1] - 19, 17, GREEN);
  words(g, `HDG ${String(Math.round(heading) % 360).padStart(3, '0')}`, 66, 46, 20, WHITE);
  words(g, `${scale} NM`, 330, 46, 20, WHITE);
  words(g, `HOME ${String(Math.round(cue.bearing) % 360).padStart(3, '0')}/${cue.distance}`, 192, 46, 18, GREEN);
}

export function createA10Displays() {
  const group = new THREE.Group();
  const stores = (g, r) => { menu(g, ['TAD', 'DSMS', '', 'STAT'], 'DSMS'); drawDsms(g, r); };
  const pod = createPodDisplay({ position: [...MFCD.right, PANEL + 0.016], size: MFCD.screen, draw: drawA10Tgp });
  group.add(pod.mesh);
  const pages = [[MFCD.left, stores], [MFCD.right, map]].map(([[x, y], draw]) => {
    const face = canvasFace(MFCD.screen, MFCD.screen, SIZE, SIZE);
    face.mesh.position.set(x, y, PANEL + 0.008);
    face.map.anisotropy = 4;
    group.add(face.mesh);
    return { face, draw };
  });
  let drawn = -Infinity, was = null, turn = 0;

  // r: readings, with rounds and weapon. lit: the displays are powered. One page is redrawn at a
  // time, ten times a second in all, to keep the frame rate.
  function update(r, lit, now = performance.now()) {
    pod.update(lit && mfdPages.a10() === 'tgp', { falling: (r.weapon?.bomb?.fall ?? null) !== null });
    if (lit === was && now - drawn < 100) return;
    const all = lit !== was;
    was = lit;
    drawn = now;
    turn = 1 - turn;
    for (const [i, { face, draw }] of pages.entries()) {
      if (!all && i !== turn) continue;
      face.g.fillStyle = lit ? '#020905' : '#000';
      face.g.fillRect(0, 0, SIZE, SIZE);
      if (lit) draw(face.g, r);
      face.map.needsUpdate = true;
    }
  }
  return { group, update };
}
