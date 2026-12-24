// The pictures on top of the flight deck: three tiles side by side, each 2048 x 1024. Painted in metres of deck
// coordinates (config/carrier.js). Layout from memory of Nimitz and Ford class decks: white deck edge line,
// two bow catapult tracks with their jet blast deflectors, two waist tracks, three aircraft elevators
// (two starboard, one port aft), the angled landing area with its centre line, foul line, wire wear and
// tyre marks, and the hull number 78 forward and at the aft end of the landing area.
import * as THREE from 'three';
import { CARRIER, CATAPULT, LANDING, DEFLECTOR } from '../config/carrier.js';
import { STRIP, toStrip } from '../sim/carrier.js';
import { rng } from './carrier-island-textures.js';
import { TILES, MARGIN, OUTLINE, startTile, baseGrey, inset, pathOf, inStrip, paintNumber, grit } from './carrier-deck-paint.js';

const { length } = CARRIER;
const WHITE = '#d9dcd7', YELLOW = '#d6b434', BLACK = '#16181a', ORIGIN = { x: LANDING.originX, y: LANDING.originY };
const HULL_NUMBER = '78';
// Aircraft elevators as [x0, x1, y0, y1] (estimates: two to starboard either side of the island, one to port aft of the bow).
export const ELEVATORS = [[-110, -86, 20.5, 36], [-31, -7, 20.5, 36], [82, 98, -38, -26]];
// Waist catapults, paint only: y, start x, end x. Their blast deflectors sit just behind the start.
const WAIST = [{ y: 19, x0: 8, x1: 128 }, { y: -21, x0: 106, x1: 140 }];

function box(g, x0, y0, x1, y1, color) { g.fillStyle = color; g.fillRect(x0, y0, x1 - x0, y1 - y0); }

// A catapult track: yellow edges with a dark slot, from x0 to x1, with a nose wheel pad at the start (bow tracks only).
function track(g, y, x0, x1, pad) {
  box(g, x0, y - 0.5, x1, y + 0.5, YELLOW);
  box(g, x0, y - 0.17, x1, y + 0.17, BLACK);
  for (let x = x0 + 4; x < x1; x += 8) box(g, x, y - 0.5, x + 0.18, y + 0.5, BLACK);   // cross joints
  if (pad) { box(g, x0 + 4, y - 1.6, x0 + 9, y + 1.6, YELLOW); box(g, x0 + 5, y - 0.9, x0 + 8, y + 0.9, BLACK); }
}

// A jet blast deflector lying flat: a dark panel with a yellow edge and white ribs.
function deflector(g, x0, x1, y) {
  box(g, x0 - 0.3, y - 3.9, x1 + 0.3, y + 3.9, YELLOW);
  box(g, x0, y - 3.6, x1, y + 3.6, '#34383c');
  for (let x = x0 + 0.8; x < x1 - 0.4; x += 1.1) box(g, x, y - 3.4, x + 0.3, y + 3.4, '#4b5055');
  box(g, x0 + 0.2, y - 0.2, x1 - 0.2, y + 0.2, '#25282b');
}

function elevator(g, [x0, x1, y0, y1]) {
  box(g, x0 - 0.1, y0 - 0.1, x1 + 0.1, y1 + 0.1, BLACK);
  box(g, x0 + 0.5, y0 + 0.5, x1 - 0.5, y1 - 0.5, '#575c61');                         // the platform, a shade lighter
  g.save();
  g.strokeStyle = YELLOW; g.lineWidth = 0.55; g.setLineDash([1.6, 1.6]);            // yellow and black edge
  g.strokeRect(x0 + 0.25, y0 + 0.25, x1 - x0 - 0.5, y1 - y0 - 0.5);
  g.restore();
  g.strokeStyle = 'rgba(15,17,19,0.6)'; g.lineWidth = 0.14;                         // panel joints
  g.strokeRect(x0 + 1, y0 + 1, x1 - x0 - 2, y1 - y0 - 2);
  g.beginPath(); g.moveTo((x0 + x1) / 2, y0 + 1); g.lineTo((x0 + x1) / 2, y1 - 1); g.stroke();
}

function insideShape(poly, x, y) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

// Tie-down fittings: small dark rings on a grid wherever the deck is free (not on the landing area, tracks or elevators).
function tieDowns(g) {
  const safe = inset(OUTLINE, 3.5);
  g.fillStyle = 'rgba(14,16,18,0.8)';
  for (let x = -164; x < 166; x += 3.2) for (let y = -47; y < 38; y += 3.2) {
    if (!insideShape(safe, x, y)) continue;
    const s = toStrip(x, y);
    if (s.along > -6 && s.along < LANDING.length + 6 && Math.abs(s.across) < LANDING.width / 2 + 2) continue;
    if (x > -8 && [CATAPULT.lane, -CATAPULT.lane].some((l) => Math.abs(y - l) < 3)) continue;
    if (WAIST.some((w) => x > w.x0 - 14 && x < w.x1 && Math.abs(y - w.y) < 5)) continue;
    if (ELEVATORS.some(([x0, x1, y0, y1]) => x > x0 - 1 && x < x1 + 1 && y > y0 - 1 && y < y1 + 1)) continue;
    g.beginPath(); g.arc(x, y, 0.13, 0, 7); g.fill();
  }
}

// The landing area, in its own measures. Wear and rubber first, then the lines.
function landingArea(g, random) {
  const w = LANDING.width / 2;
  g.fillStyle = 'rgba(120,126,128,0.16)';                                          // scoured by hundreds of landings
  g.fillRect(0, -w, LANDING.length, 2 * w);
  for (let i = 0; i < 150; i++) {                                                  // tyre marks along the strip
    const a = 12 + random() * 120, c = (random() - 0.5) * 12, len = 3 + random() * 16;
    g.fillStyle = `rgba(12,13,14,${0.1 + random() * 0.28})`;
    g.fillRect(a, c, len, 0.18 + random() * 0.35);
  }
  for (const wire of LANDING.wires) {
    g.fillStyle = 'rgba(176,181,178,0.28)';                                         // polished by the cable
    g.fillRect(wire - 0.9, -w, 1.8, 2 * w);
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(10,10,10,${0.2 + random() * 0.3})`; g.fillRect(wire + 0.5 + random() * 9, (random() - 0.5) * 18, 1 + random() * 5, 0.3 + random() * 0.5); }
    g.fillStyle = 'rgba(25,24,22,0.12)'; g.fillRect(wire + 0.8, -w, 12, 2 * w);     // soot and rubber where the jets stop
  }
  for (let a = 4; a < LANDING.length - 6; a += 8) box(g, a, -0.25, a + 5, 0.25, WHITE);                // centre line, dashed
  box(g, 0, w - 0.35, LANDING.length, w + 0.35, WHITE);                                                  // the foul line
  for (let a = 3; a < LANDING.length - 4; a += 6) box(g, a, w + 1.4, a + 3, w + 1.7, WHITE);           // and its dashed outer line
  for (let a = 6; a < LANDING.length - 4; a += 12) box(g, a, w - 0.35, a + 3, w + 0.35, '#b23a2e');    // red marks on the foul line
  box(g, 0, -w, 0.5, w, WHITE);                                                                         // the aft end
}

export function deckTexture(tile) {
  const x0 = TILES[tile], x1 = TILES[tile + 1], t = startTile(x0 - MARGIN, x1 + MARGIN), { g } = t, random = rng(30 + tile);
  baseGrey(t);
  // Deck edge: a dark rim and a white line a little inside it.
  g.lineJoin = 'miter'; g.lineCap = 'butt';
  g.strokeStyle = '#34383b'; g.lineWidth = 1.6; g.stroke(pathOf(OUTLINE));
  g.strokeStyle = WHITE; g.lineWidth = 0.45; g.stroke(pathOf(inset(OUTLINE, 1.15)));
  for (const lane of [CATAPULT.lane, -CATAPULT.lane]) { track(g, lane, CATAPULT.start - 6, length / 2, true); deflector(g, DEFLECTOR.hinge - DEFLECTOR.length, DEFLECTOR.hinge, lane); }
  for (const w of WAIST) { track(g, w.y, w.x0, w.x1, false); deflector(g, w.x0 - 14, w.x0 - 5, w.y); }
  for (const e of ELEVATORS) elevator(g, e);
  tieDowns(g);
  paintNumber(g, HULL_NUMBER, 118, 0, 17, WHITE);                                  // on the bow deck, between the tracks
  inStrip(g, STRIP, ORIGIN, () => { landingArea(g, random); paintNumber(g, HULL_NUMBER, 21, 0, 12.6, WHITE); }); // the second number at the aft end of the landing area
  grit(t, tile);
  const texture = new THREE.CanvasTexture(t.canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  return texture;
}
