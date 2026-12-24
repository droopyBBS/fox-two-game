// The three rear-view mirrors on the windscreen bow. Their glass is a painted reflection (sky, the
// seat's headrest and the canopy running aft), so they read as mirrors without drawing the scene again.
import { block, rounded, matrix } from '../cockpit/parts.js';

const CASE = 0x14171a, RIM = 0x9aa4a8;

// Glass w by h metres. side: -1 left, 0 middle, 1 right: what is behind shifts with it.
function reflection(g, w, h, side) {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#5d86b4');
  sky.addColorStop(0.7, '#bcd0de');
  sky.addColorStop(0.72, '#6d7a66');
  sky.addColorStop(1, '#4c5748');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  const mid = w * (0.5 + side * 0.28);
  g.fillStyle = '#566b70'; // the deck and sills behind
  g.beginPath(); g.moveTo(0, h); g.lineTo(mid - w * 0.24, h * 0.66); g.lineTo(mid + w * 0.24, h * 0.66); g.lineTo(w, h); g.fill();
  g.fillStyle = '#1d2123'; // the headrest
  g.fillRect(mid - w * 0.09, h * 0.36, w * 0.18, h * 0.64);
  g.fillRect(mid - w * 0.15, h * 0.62, w * 0.3, h * 0.38);
  g.fillStyle = '#b81f18';
  g.fillRect(mid - w * 0.05, h * 0.46, w * 0.1, h * 0.07);
  g.strokeStyle = '#2b3438'; // the canopy's frames
  g.lineWidth = h * 0.07;
  g.beginPath(); g.ellipse(mid, h * 1.1, w * 0.47, h * 0.92, 0, Math.PI, Math.PI * 2); g.stroke();
  const sheen = g.createLinearGradient(0, 0, w, h);
  sheen.addColorStop(0.2, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0)');
  g.fillStyle = sheen;
  g.fillRect(0, 0, w, h);
}

// drop: how far the canopy's parts sit lowered.
export function buildSu27Mirrors(solids, decals, drop) {
  const parent = matrix([0, -drop, 0]);
  const put = (geometry, colour, position, rotation) => solids.add(geometry, colour, position, rotation, parent);
  for (const [x, y, side] of [[-0.215, 0.282, -1], [0, 0.338, 0], [0.215, 0.282, 1]]) {
    const roll = -side * 0.45, rotation = [0.25, 0, roll], z = -0.592;
    put(rounded(0.108, 0.044, 0.024, 0.012), CASE, [x, y, z - 0.014], rotation);
    put(rounded(0.1, 0.037, 0.008, 0.007), RIM, [x, y, z - 0.004], rotation);
    put(block(0.02, 0.03, 0.012), CASE, [x, y + 0.03, z - 0.018], rotation);
    decals.add(0.092, 0.03, (g, w, h) => reflection(g, w, h, side), [x, y, z + 0.0012], rotation, { parent });
  }
}
