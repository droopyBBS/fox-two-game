// The A-10's fuselage: the long armoured nose, the opening for the canopy, the humped spine and the
// thin tail boom, with the GAU-8 barrels, the painted false canopy underneath and small details.
import * as THREE from 'three';
import { block, cylinder } from '../cockpit/parts.js';
import { A10 } from '../config/a10-model.js';
import { A10_CANOPY } from '../config/a10-canopy.js';
import { ring, skin, rod, between, topY, openHalf } from './shapes.js';

const P = A10.paint;

function hull(solids) {
  const { front, back } = A10.opening;
  // The given sections, one at each end of the opening, and the closed ones just outside it.
  const extra = [front - 0.01, front, back, back + 0.01].filter((z) => !A10.body.some((r) => r[0] === z));
  const sections = [...A10.body, ...extra.map((z) => between(A10.body, z))].sort((a, b) => a[0] - b[0]);
  const rows = sections.map((r) => ring(r, openHalf(A10.opening, r[0])));
  const n = rows[0].length - 1;
  // Bands of paint round the body: darker on top, lighter underneath.
  for (const [from, to, colour] of [[0, 0.2, P.top], [0.2, 0.38, P.side], [0.38, 0.62, P.belly], [0.62, 0.8, P.side], [0.8, 1, P.top]]) {
    solids.add(skin(rows.map((r) => r.slice(Math.round(from * n), Math.round(to * n) + 1))), colour);
  }
  // The round nose cap.
  const [z, w, top, bottom] = A10.body[0];
  const cap = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  cap.rotateX(-Math.PI / 2);
  cap.scale(w, (top - bottom) / 2, 0.14);
  solids.add(cap, P.nose, [0, (top + bottom) / 2, z]);
}

// Behind the pilot the shoulders stand above the sill: their edge, and the black lining under it.
function shoulders(solids) {
  const { back, half } = A10.opening;
  for (const s of [-1, 1]) {
    const edge = [0.4, 0.68, 0.95, 1.25, back].map((z) => {
      const x = openHalf(A10.opening, z);
      return [s * x, topY(between(A10.body, z), x), z];
    });
    solids.add(skin(edge.map(([x, y, z]) => [[x - s * 0.002, y, z], [s * (half - 0.004), -0.36, z]])), P.inside);
    for (let i = 1; i < edge.length; i++) rod(solids, edge[i - 1], edge[i], 0.007, P.side, 5);
  }
}

// The black canopy shape painted on the belly, to fool anyone below about which way up it is.
function falseCanopy(solids) {
  solids.add(skin(A10.falseCanopy.map(([z, half]) => {
    const [, , , bottom] = between(A10.body, z);
    return [-1, -0.5, 0, 0.5, 1].map((s) => [s * half, bottom - 0.006, z]);
  })), P.dark);
}

function gun(solids) {
  const g = A10.gun, length = g.back - g.muzzle;
  const along = [Math.PI / 2, 0, 0];
  for (let i = 0; i < g.barrels; i++) {
    const a = (i / g.barrels) * Math.PI * 2 + Math.PI / 2;
    const at = [g.x + Math.sin(a) * g.radius * 0.66, g.y + Math.cos(a) * g.radius * 0.66];
    solids.add(cylinder(g.barrel, g.barrel, length, 8), P.gun, [...at, g.muzzle + length / 2], along);
    solids.add(cylinder(g.barrel * 0.55, g.barrel * 0.55, 0.01, 8), P.inside, [...at, g.muzzle - 0.004], along);
  }
  // The clamp rings and the dark port the cluster comes out of.
  for (const z of [g.muzzle + 0.1, g.muzzle + 0.42]) solids.add(cylinder(g.radius, g.radius, 0.05, 16), P.metal, [g.x, g.y, z], along);
  solids.add(cylinder(g.radius * 1.2, g.radius * 1.35, 0.12, 16), P.dark, [g.x, g.y, g.back], along);
}

function details(solids) {
  // Refuelling slot ahead of the windscreen.
  const slip = A10.slipway; // its door is a10/refuel-door.js
  solids.add(block(slip.width, 0.01, slip.length), P.dark, [0, between(A10.body, slip.z)[2] + 0.004, slip.z], [-0.3, 0, 0]);
  // Blade aerials on the spine and belly, and the lights.
  for (const [z, y, h] of [[2.7, -0.02, 0.22], [5.6, -0.2, 0.18]]) solids.add(block(0.015, h, 0.14), P.dark, [0, y, z], [0.4, 0, 0]);
  for (const [z, y] of [[0.9, -1.88], [7.2, -1.9]]) solids.add(block(0.015, 0.18, 0.12), P.dark, [0, y, z], [-0.4, 0, 0]);
  solids.add(cylinder(0.04, 0.05, 0.05, 8), P.red, [0, between(A10.body, 4.2)[2] + 0.02, 4.2]);
  // Panel lines round the body and along it.
  for (const z of [-2.3, -1.45, 2.0, 3.1, 4.6, 6.2, 8.2, 10.4]) {
    const points = ring(between(A10.body, z), 0).map(([x, y]) => [x * 1.004, y, z]);
    for (let i = 0; i < points.length - 1; i += 2) rod(solids, points[i], points[Math.min(points.length - 1, i + 2)], 0.006, P.line, 4);
  }
  for (const side of [-1, 1]) {
    // The canopy's sill, from the foot of the windscreen's arch back (ahead of it the windscreen has
    // its own sill and skirt), and the boarding ladder's door on the left.
    const { back, half } = A10.opening;
    const front = A10_CANOPY.screen.arch.base;
    rod(solids, [side * half, -0.355, front], [side * half, -0.355, back], 0.035, P.top);
    rod(solids, [side * half * 0.98, -0.34, front], [side * half * 0.98, -0.34, back], 0.014, P.inside);
    // National marking on the fuselage.
    const x = side * (between(A10.body, 2.5)[1] + 0.006);
    solids.add(cylinder(0.2, 0.2, 0.005, 20), P.roundel, [x, -0.85, 2.5], [0, 0, Math.PI / 2]);
    solids.add(block(0.01, 0.13, 0.72), P.roundel, [x, -0.85, 2.5]);
  }
  solids.add(block(0.01, 0.7, 0.14), P.line, [-0.69, -0.9, -0.55]);
}

export function buildA10Body(solids) {
  hull(solids);
  shoulders(solids);
  falseCanopy(solids);
  gun(solids);
  details(solids);
}
