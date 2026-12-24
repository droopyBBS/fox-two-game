// The A-10's two TF34 turbofans in their round nacelles, high on the rear fuselage: the open intake
// with its fan, the stepped exhaust behind, and the stub that holds each one off the body.
import * as THREE from 'three';
import { block, cylinder } from '../cockpit/parts.js';
import { A10 } from '../config/a10-model.js';
import { ductPieces, bladePieces, spinnerPieces, boltPieces } from './fan-parts.js';
import { lathe } from './shapes.js';

const P = A10.paint;

// intake: the lip and duct, with the fan in it unless the jet adds its own turning one.
function nacelle(solids, side, intake) {
  const e = A10.engine, x = side * e.x, y = e.y;
  const front = e.nacelle[0][0];
  const [back, tail] = e.nacelle[e.nacelle.length - 1];
  solids.add(lathe(e.nacelle, x, y, 48), P.side);
  // The rounded lip, the duct in to the fan, and the fan.
  for (const { geometry, colour } of intake) solids.add(geometry, colour, [x, y, front + e.fanDepth]);
  const disc = (z, r, colour) => solids.add(new THREE.CircleGeometry(r, 24), colour, [x, y, z]);
  // Behind: the fan duct closes in to the hot pipe.
  solids.add(lathe([[back, tail], [back + 0.03, e.nozzle[0][1]]], x, y), P.line);
  solids.add(lathe(e.nozzle, x, y), P.hot);
  disc(e.nozzle[1][0] - 0.05, e.nozzle[1][1] * 0.95, P.inside);
  const cone = new THREE.ConeGeometry(0.16, 0.4, 14);
  cone.rotateX(Math.PI / 2);
  solids.add(cone, P.dark, [x, y, e.nozzle[1][0] + 0.05]);
  // Panel lines.
  for (const z of [6.75, 8.1]) solids.add(new THREE.TorusGeometry(z < 7 ? 0.755 : 0.762, 0.007, 4, 48), P.line, [x, y, z]);
}

// turning: leave the blades and spinner out, for a jet that adds its own (a10/fan.js).
export function buildA10Engines(solids, { turning = false } = {}) {
  const e = A10.engine, { z0, z1, thick } = e.pylon;
  const intake = [...ductPieces(), ...(turning ? [] : [...bladePieces(), ...spinnerPieces(), ...boltPieces()])];
  for (const side of [-1, 1]) {
    nacelle(solids, side, intake);
    // The stub slopes from the fuselage's shoulder up to the nacelle.
    const inner = [side * 0.35, -0.72], outer = [side * (e.x - 0.55), e.y - 0.08];
    const dx = outer[0] - inner[0], dy = outer[1] - inner[1];
    solids.add(block(Math.hypot(dx, dy), thick, z1 - z0), P.side,
      [(inner[0] + outer[0]) / 2, (inner[1] + outer[1]) / 2, (z0 + z1) / 2], [0, 0, Math.atan(dy / dx)]);
    solids.add(cylinder(0.03, 0.03, 0.3, 6), P.dark, [side * e.x, e.y + 0.78, 7.3], [Math.PI / 2, 0, 0]);
  }
}
