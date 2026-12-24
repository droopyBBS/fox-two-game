// The small raised parts of a console panel: toggles, knobs, buttons, lamps and dial rings.
// `live` controls get only their base here: console-switches.js draws the part that moves.
import * as THREE from 'three';
import { block, cylinder } from '../cockpit/parts.js';
import { HORNET as C, TOP } from './console-numbers.js';

const FLAT = [Math.PI / 2, 0, 0];

// solids: the lowered solids from cockpit.js. item: one entry of a panel table.
export function addItem(solids, item) {
  const { k, x, z } = item;
  const S = TOP;
  switch (k) {
    case 't':
      solids.add(cylinder(0.0075, 0.009, 0.004, 10), C.metal, [x, S + 0.002, z]);
      if (!item.live) {
        solids.add(cylinder(0.0033, 0.0043, 0.022, 8), C.metal, [x, S + 0.014, z - 0.004], [-0.4, 0, 0]);
        solids.add(block(0.007, 0.004, 0.007), 0xc9ccd0, [x, S + 0.0255, z - 0.0085]);
      }
      break;
    case 'ks':
      solids.add(cylinder(0.0065, 0.0085, 0.014, 12), C.black, [x, S + 0.007, z]);
      solids.add(block(0.0025, 0.002, 0.009), C.metal, [x, S + 0.0148, z - 0.0025]);
      break;
    case 'kb':
      solids.add(cylinder(0.011, 0.014, 0.018, 16), C.black, [x, S + 0.009, z]);
      solids.add(block(0.003, 0.003, 0.018), C.metal, [x, S + 0.0195, z - 0.004]);
      if (item.label?.[0] === 'RUD') solids.add(cylinder(0.0055, 0.0055, 0.004, 10), C.red, [x, S + 0.02, z]); // TAKEOFF TRIM button
      break;
    case 'b':
      solids.add(cylinder(0.0075, 0.0075, 0.003, 12), C.black, [x, S + 0.0015, z]);
      solids.add(cylinder(0.005, 0.0055, 0.006, 10), item.color ?? C.metal, [x, S + 0.006, z]);
      break;
    case 'ring':
      solids.add(cylinder(0.0115, 0.0125, 0.004, 14), C.black, [x, S + 0.002, z]);
      solids.add(new THREE.TorusGeometry(0.0095, 0.0016, 6, 16), C.metal, [x, S + 0.0045, z], FLAT);
      break;
    case 'd':
      solids.add(new THREE.TorusGeometry((item.r ?? 0.015) - 0.001, 0.0018, 6, 18), C.metal, [x, S + 0.0022, z], FLAT);
      break;
    case 'l':
      solids.add(block(0.012, 0.003, 0.008), item.color ?? C.yellow, [x, S + 0.0015, z]);
      break;
    default:
      break; // 'x': picture only
  }
}
