// Puts the F/A-18C cockpit together, the way cockpit/cockpit.js does the F-16's. The origin is the
// pilot's eye. Forward is -Z, right is +X. The userData has the same keys, so the F-16's
// updateCockpit (cockpit/cockpit.js) drives this one unchanged. Everything touched or moved by the
// player is the Hornet's own, at the real positions (config/f18-layout.js); only the gear lever, seat,
// pilot and checklist card are the F-16's parts.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { createSolids, createDecals, rounded } from '../cockpit/parts.js';
import { buildF18Ramps } from './ramp.js';
import { buildSeat } from '../cockpit/seat.js';
import { createF18CanopyLever } from './canopy-lever.js';
import { createF18Stick } from './stick.js';
import { createF18Throttle } from './throttles.js';
import { createPilot } from '../cockpit/pilot.js';
import { createGearLever } from '../cockpit/gear-lever.js';
import { createF18FuelGauge } from './fuel-gauge.js';
import { createF18Glass } from './glass.js';
import { createF18ConsoleSwitches } from './console-switches.js';
import { createF18PanelKnobs } from './panel-knobs.js';
import { createChecklistCard } from '../cockpit/checklist-card.js';
import { buildF18FrontPanel } from './front-panel.js';
import { buildF18HudFrame, createF18HudTint } from './hud-frame.js';
import { buildF18Consoles } from './consoles.js';
import { buildF18Canopy } from './canopy.js';
import { buildF18Bulkhead } from './bulkhead.js';
import { createF18Windscreen } from './canopy-glass.js';
import { createF18Mirrors } from './mirrors.js';
import { createF18CanopyHood } from './canopy-hood.js';
import { buildF18Exterior } from './exterior.js';
import { createF18ControlSurfaces } from './control-surfaces.js';
import { createF18SpeedBrake } from './speed-brake.js';
import { createF18Gear } from './gear.js';
import { createF18Nozzles, createF18Afterburner } from './nozzles.js';
import { HORNET } from './cockpit-numbers.js';
import { createF18Pod } from './pod.js';

export function createF18Cockpit() {
  const cockpit = new THREE.Group();
  const inside = createSolids({ shade: true });
  const outside = createSolids();
  const decals = createDecals();

  // Seat, consoles and canopy rails are shifted down as they are built.
  const down = (metres) => new THREE.Matrix4().makeTranslation(0, -metres, 0);
  const drop = down(COCKPIT.seatDrop), seatOnly = down(COCKPIT.chairDrop);
  const lowered = (solids, by = drop) => ({
    add: (geometry, color, position, rotation) => solids.add(geometry, color, position, rotation, by),
  });
  const lowDecals = (by = drop) => ({
    add: (w, h, draw, position, rotation, options) =>
      decals.add(w, h, draw, position, rotation, { ...options, parent: by }),
  });

  // The lowered floor would let the outer fuselage show through, so this covers it (back to the bulkhead).
  inside.add(rounded(0.9, 0.02, 2.1), HORNET.black, [0, -1.135, -0.26]);
  buildF18FrontPanel(inside, decals);
  buildF18Ramps(inside, decals); // the angled lower panels, one carrying the gear handle
  buildF18HudFrame(lowered(inside, down(COCKPIT.eyeDrop)));
  buildF18Consoles(lowered(inside), lowDecals());
  buildSeat(lowered(inside, seatOnly), lowDecals(seatOnly), THREE.MathUtils.degToRad(COCKPIT.seatLeanDeg));
  buildF18Canopy(lowered(outside, down(COCKPIT.railDrop)));
  buildF18Bulkhead(inside, lowered(outside, down(COCKPIT.railDrop)), COCKPIT.railDrop);
  // Each wing is its own mesh, so it can come off (world/wing-debris.js).
  const wingSolids = { left: createSolids(), right: createSolids() };
  const railed = down(COCKPIT.railDrop);
  const movers = {}; // flaps, ailerons, stabilators and rudders: they move (control-surfaces.js)
  buildF18Exterior(lowered(outside, railed), {
    movingNozzle: true, // stays level with the rails
    movers,
    wings: { left: lowered(wingSolids.left, railed), right: lowered(wingSolids.right, railed) },
  });
  const faces = decals.mesh();
  const screens = faces.userData.screens; // self-lit faces, by what powers them
  const paint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const wings = { left: wingSolids.left.mesh(paint), right: wingSolids.right.mesh(paint) };
  cockpit.add(inside.mesh(), outside.mesh(paint), wings.left, wings.right, faces, createF18Windscreen(), createF18Mirrors());
  const surfaces = createF18ControlSurfaces(movers, wings, paint); // the flaps ride on their wings
  cockpit.add(surfaces.group);
  const brakes = createF18SpeedBrake();
  cockpit.add(brakes.group);
  const tint = createF18HudTint();
  cockpit.add(tint);
  const hood = createF18CanopyHood();
  const canopyLever = createF18CanopyLever();
  cockpit.add(hood.group, canopyLever.group);

  const { stickPivot, stickGrip } = createF18Stick();
  const { lever, throttleGrip, housing } = createF18Throttle();
  cockpit.add(stickPivot, lever, housing);
  const pilot = createPilot(stickPivot, lever);
  pilot.group.position.y = -COCKPIT.pilotDrop;
  cockpit.add(pilot.group);
  const gearLever = createGearLever();
  const wheels = createF18Gear();
  const flame = createF18Afterburner();
  const nozzle = createF18Nozzles();
  cockpit.add(gearLever.group, wheels.group, flame.group, nozzle.group);
  const fuel = createF18FuelGauge();
  cockpit.add(fuel.group);
  const glass = createF18Glass(); // the live stores and compass pages and backup dials
  cockpit.add(glass.group, createF18Pod());
  // The F-18's live switches: on the consoles and on the main panel. updateCockpit calls one update().
  const consoleSwitches = createF18ConsoleSwitches(), panelKnobs = createF18PanelKnobs();
  const switches = { group: new THREE.Group(), update: (args) => { consoleSwitches.update(args); panelKnobs.update(args); } };
  switches.group.add(consoleSwitches.group, panelKnobs.group);
  const checklist = createChecklistCard();
  cockpit.add(switches.group);
  pilot.group.add(checklist.group);
  cockpit.userData = { wings, surfaces, brakes, stickPivot, stickGrip, lever, throttleGrip, pilot, gearLever, wheels, flame, nozzle, screens, switches, checklist, fuel, hood, canopyLever, glass };
  return cockpit;
}
