// The paint on the tanker's wings, tailplanes and fin.
import { TANKER_MODEL as M } from '../config/tanker-model.js';
import { REGION } from './tanker-geo.js';

// The national star in a roundel with bars, `r` pixels high from the middle, drawn at 0, 0.
export function star(g, r, ink) {
  g.fillStyle = ink;
  g.fillRect(-r * 2, -r * 0.42, r * 4, r * 0.84);
  g.fillStyle = M.paint.wing;
  g.fillRect(-r * 1.85, -r * 0.27, r * 3.7, r * 0.54);
  g.fillStyle = ink;
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = M.paint.wing;
  g.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5, d = k % 2 ? r * 0.36 : r * 0.92;
    g.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  g.fill();
}

// A wing seen flat: span across, front edge at the top.
function plan(g, [x, y, w, h], under) {
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.translate(x, y);
  g.fillStyle = M.paint.wing;
  g.fillRect(0, 0, w, h);
  let seed = under ? 11 : 5;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 90; k++) {
    g.fillStyle = random() < 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(20,25,30,0.05)';
    g.fillRect(random() * w, random() * h, 30 + random() * 90, 20 + random() * 60);
  }
  const line = (u1, v1, u2, v2, dark = 0.35, width = 1.5) => {
    g.strokeStyle = `rgba(25,30,36,${dark})`; g.lineWidth = width;
    g.beginPath(); g.moveTo(u1 * w, v1 * h); g.lineTo(u2 * w, v2 * h); g.stroke();
  };
  for (const v of [0.14, 0.3, 0.52]) line(0, v, 1, v, 0.3);          // spars
  for (let u = 0.04; u < 1; u += 0.075) line(u, 0.02, u, 0.7, 0.22); // ribs
  line(0, 0.73, 1, 0.73, 0.75, 3);                                  // the hinge line of flaps and ailerons
  for (const u of [0.02, 0.27, 0.37, 0.6, 0.68, 0.93]) line(u, 0.73, u, 1, 0.75, 3);
  // Bright bare leading edge.
  g.fillStyle = 'rgba(215,222,228,0.55)';
  g.fillRect(0, 0, w, h * 0.045);
  if (under) {
    g.fillStyle = 'rgba(22,26,32,0.6)'; // fuel tank access ovals
    g.lineWidth = 2; g.strokeStyle = 'rgba(22,26,32,0.55)';
    for (let u = 0.08; u < 0.86; u += 0.055) { g.beginPath(); g.ellipse(u * w, 0.42 * h, 13, 8, 0.5, 0, 7); g.stroke(); }
    g.fillStyle = 'rgba(25,20,15,0.09)';
    for (const u of [0.34, 0.66]) g.fillRect((u - 0.035) * w, 0.45 * h, 0.07 * w, 0.55 * h); // soot behind the engines
  } else {
    g.fillStyle = 'rgba(30,34,40,0.35)'; // spoilers
    for (const u of [0.28, 0.39, 0.5]) g.fillRect(u * w, 0.55 * h, 0.09 * w, 0.15 * h);
  }
  g.restore();
}

export function paintSurfaces(g) {
  plan(g, REGION.underRight, true);
  plan(g, REGION.underLeft, true);
  plan(g, REGION.upper, false);
  // "USAF" under the right wing, the star under the left one.
  {
    const [x, y, w, h] = REGION.underRight;
    g.save();
    g.translate(x + w * 0.63, y + h * 0.46);
    g.scale(0.78, 1.65); // the picture is squeezed on to the wing this way
    g.fillStyle = '#14161a';
    g.font = 'bold 104px Arial';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('USAF', 0, 0);
    g.restore();
  }
  {
    const [x, y, w, h] = REGION.underLeft;
    g.save();
    g.translate(x + w * 0.66, y + h * 0.43);
    g.scale(0.85, 1.6);
    star(g, 46, '#20242a');
    g.restore();
  }
  const [x, y, w, h] = REGION.fin;
  g.fillStyle = M.paint.body;
  g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(25,30,36,0.35)'; g.lineWidth = 2;
  for (let k = 1; k < 9; k++) { g.beginPath(); g.moveTo(x, y + (k * h) / 9); g.lineTo(x + w, y + (k * h) / 9); g.stroke(); }
  // The rudder hinge: near the back edge, which is at the right from the left side and at the left
  // from the right side.
  for (const u of [0.3, 0.7]) { g.beginPath(); g.moveTo(x + u * w, y); g.lineTo(x + u * w, y + h); g.stroke(); }
  // Unit band, serial and flag, in the middle so they sit right from both sides.
  g.fillStyle = '#1b2f63'; g.fillRect(x, y + h * 0.1, w, h * 0.07);
  g.fillStyle = '#d9b53a'; g.fillRect(x, y + h * 0.17, w, h * 0.014);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#14161a';
  g.font = 'bold 46px Arial'; g.fillText('AMC', x + w * 0.5, y + h * 0.52);
  g.font = 'bold 40px Arial'; g.fillText('80036', x + w * 0.5, y + h * 0.62);
  const fx = x + w * 0.41, fy = y + h * 0.36;
  for (let k = 0; k < 7; k++) { g.fillStyle = k % 2 ? '#d8d8d8' : '#9c2a2a'; g.fillRect(fx, fy + k * 6, 100, 6); }
  g.fillStyle = '#26345e'; g.fillRect(fx, fy, 44, 24);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
}
