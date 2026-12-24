// Floor, side walls and the two side consoles of the F/A-18C, laid out as the real jet (see
// f18/layout-notes.md): left console = lights, APU and engine crank, fire test, throttle quadrant,
// FCS and volume panels, radios; right console = sensors, electrics (battery), air conditioning,
// interior lights, armrest. The stick stands between the knees, so the right console is free.
// Built in the lowered frame (cockpit.js lowers it by the seat drop). Moving parts: console-switches.js.
import { rounded, block, cylinder, tube } from '../cockpit/parts.js';
import { HORNET as C, TOP, BODY, ARMREST, POST, HOME, DROP, DENSITY, LEFT_PANELS, RIGHT_PANELS } from './console-numbers.js';
import { panelFace } from './console-faces.js';
import { addItem } from './console-parts.js';
import { buildWalls } from './console-walls.js';

export function buildF18Consoles(solids, decals) {
  solids.add(rounded(0.9, 0.04, 2.0), C.black, [0, -1.14, -0.3]);
  // Rudder pedals, far down the footwell.
  for (const side of [-1, 1]) {
    solids.add(rounded(0.09, 0.15, 0.025), C.grey, [side * 0.19, -0.93, -0.8], [-0.5, 0, 0]);
    solids.add(cylinder(0.012, 0.012, 0.22), C.metal, [side * 0.19, -1.05, -0.83]);
    solids.add(tube([[side * 0.19, -0.98, -0.82], [side * 0.2, -1.05, -0.9], [side * 0.22, -1.1, -1.0]], 0.009), C.grey);
  }
  buildWalls(solids, decals);
  for (const side of [-1, 1]) body(solids, side);
  for (const panels of [LEFT_PANELS, RIGHT_PANELS]) {
    for (const panel of panels) printedPanel(solids, decals, panel);
  }
  const { x, z, size } = ARMREST;
  solids.add(rounded(...size, 0.014), C.black, [x, TOP + size[1] / 2 - 0.006, z]); // right arm rests here
  stickPost(solids);
}

// The console box, its outer ledge and the inner rail.
function body(solids, side) {
  const { inner, outer, front, back } = BODY;
  const w = outer - inner, depth = back - front, cx = side * (inner + w / 2), cz = (front + back) / 2;
  solids.add(rounded(w, 0.08, depth, 0.012), C.black, [cx, TOP - 0.046, cz]);
  solids.add(rounded(w - 0.025, 0.5, depth - 0.04, 0.03), C.grey, [cx + side * 0.005, -0.87, cz]);
  solids.add(rounded(0.022, 0.035, depth, 0.008), C.grey, [side * 0.426, TOP - 0.004, cz]);        // outer ledge
  solids.add(tube([[side * inner, TOP - 0.01, front], [side * inner, TOP - 0.01, back]], 0.008, 4), C.grey); // inner rail
}

// One raised panel: a slab, its printed picture, and every part standing on it.
function printedPanel(solids, decals, panel) {
  const [x0, x1, z0, z1] = panel.box;
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  solids.add(block(w, 0.006, d), C.panel, [cx, TOP - 0.003, cz]);
  decals.add(w, d, panelFace(panel), [cx, TOP + 0.0006, cz], [-Math.PI / 2, 0, 0], { density: DENSITY });
  for (const item of panel.items) {
    if (item.z < -0.52 && item.k !== 'x') continue; // under the angled panel, never seen
    addItem(solids, item);
  }
}

// The fixed post under the stick: from the floor, bent back past the eject loop, up to the boot.
// (The tilting part, with the boot, is in stick.js; its pivot is where this post ends.)
function stickPost(solids) {
  const { x, y, z } = HOME.stick;
  const top = y - POST.pivotDrop + DROP;      // build y of the pivot
  const path = POST.path.map(([dy, back]) => [x, top + dy, z + back]);
  solids.add(tube(path, POST.radius, 24), C.metal);
  solids.add(cylinder(0.034, 0.04, 0.012, 16), C.grey, [x, POST.floor + DROP + 0.006, z + POST.path[POST.path.length - 1][1]]);
}
