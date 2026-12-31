// The player's A-10: its outside and its inside, in one group with the pilot's eye at the origin,
// forward -Z, right +X. The userData has the same keys as the F-16's (cockpit/cockpit.js), so
// updateCockpit there drives this one unchanged. Nothing drawn here is the F-16's or F-18's except
// the pilot and the checklist card on his leg. No afterburner or moving nozzle: the flame is an empty
// stand-in, and the nozzle's place in updateCockpit drives the engine fans.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { createSolids, createDecals } from '../cockpit/parts.js';
import { createPilot } from '../cockpit/pilot.js';
import { createChecklistCard } from '../cockpit/checklist-card.js';
import { buildA10Exterior } from './exterior.js';
import { createA10Surfaces } from './surfaces.js';
import { createA10Fans } from './fan.js';
import { createA10Windscreen, createA10Hood } from './canopy.js';
import { createA10Gear } from './gear.js';
import { buildA10Interior } from './interior.js';
import { createA10Stick, createA10Throttle, createA10GearLever, createA10CanopyLever } from './controls.js';
import { createA10Switches } from './switches.js';
import { buildA10Panel } from './front-panel.js';
import { buildA10Consoles } from './consoles.js';
import { buildA10HudFrame, createA10HudTint } from './hud-frame.js';
import { createA10Instruments } from './instruments.js';
import { createA10Displays } from './mfcd.js';
import { createA10Pod } from './pod.js';
import { createA10Stencils } from './stencils.js';
import { createA10Rwr } from './rwr-scope.js';
import { createA10RefuelDoor } from './refuel-door.js';
import { createA10RefuelLights } from './refuel-lights.js';
import { createA10SlipwayLights } from './slipway-lights.js';

const nothing = () => ({ group: new THREE.Group(), update: () => {} });

export function createA10Cockpit() {
  const cockpit = new THREE.Group();
  const inside = createSolids({ shade: true });
  const outside = createSolids();
  const lowered = new THREE.Matrix4().makeTranslation(0, -COCKPIT.railDrop, 0);
  const low = (solids) => ({ add: (g, color, position, rotation) => solids.add(g, color, position, rotation, lowered) });
  buildA10Interior(inside);
  const decals = createDecals(); // every painted panel face, on one picture
  buildA10Panel(inside, decals);
  buildA10Consoles(inside, decals);
  buildA10HudFrame(inside, decals);

  // Each wing is its own mesh, so it can come off (world/wing-debris.js).
  const wingSolids = { left: createSolids(), right: createSolids() };
  const movers = {};
  buildA10Exterior(low(outside), { wings: { left: low(wingSolids.left), right: low(wingSolids.right) }, movers, fans: true });
  const fans = createA10Fans(); // the engine fans, which turn
  const windscreen = createA10Windscreen(low(outside));
  const paint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const wings = { left: wingSolids.left.mesh(paint), right: wingSolids.right.mesh(paint) };
  const moving = createA10Surfaces(movers, wings, paint); // flaps and ailerons ride on their wings
  const hood = createA10Hood();
  cockpit.add(inside.mesh(), decals.mesh(), createA10HudTint(), outside.mesh(paint), wings.left, wings.right, windscreen, moving.group, hood.group, createA10Stencils());

  const { stickPivot, stickGrip } = createA10Stick();
  const { lever, throttleGrip, housing } = createA10Throttle();
  const gearLever = createA10GearLever();
  const canopyLever = createA10CanopyLever();
  const switches = createA10Switches();
  // The moving instruments and the two displays, fed together (main.js: userData.glass and fuel).
  const dials = createA10Instruments();
  const displays = createA10Displays();
  const warning = createA10Rwr(); // the radar warning scope
  const glass = {
    update(r, startup) {
      dials.update(r, startup);
      displays.update(r, startup.avionics('mfd'));
      warning.update(r, startup);
      fans.setEngine(startup); // the fans turn with its RPM (their update comes as nozzle.update)
    },
    set: dials.set,
    power: dials.power,
  };
  const wheels = createA10Gear();
  const pod = createA10Pod(); // the targeting pod, on the right wing
  const refuelDoor = createA10RefuelDoor(paint);
  // The three status lights on the canopy bow, and the night lamps outside, fed together.
  const statusLights = createA10RefuelLights(), nightLights = createA10SlipwayLights(paint);
  const refuelLights = { update(powered) { statusLights.update(powered); nightLights.update(powered); } };
  // The main wheels are not part of the wing meshes: take one away with a torn-off gear or a wing that
  // came off (wingL or wingR 1; a dug-in wing, 2, stays on).
  const surfaces = {
    group: moving.group,
    update(state, stick) {
      moving.update(state, stick);
      pod.visible = state?.wingR !== 1;
      wheels.mains[0].visible = !state?.gearOff && state?.wingL !== 1;
      wheels.mains[1].visible = !state?.gearOff && state?.wingR !== 1;
    },
  };
  cockpit.add(stickPivot, lever, housing, gearLever.group, canopyLever.group, switches.group, dials.group, displays.group, warning.group, wheels.group, fans.group, pod, refuelDoor.group, statusLights.group, nightLights.group);

  const pilot = createPilot(stickPivot, lever);
  pilot.group.position.y = -COCKPIT.pilotDrop;
  cockpit.add(pilot.group);
  const checklist = createChecklistCard();
  pilot.group.add(checklist.group);

  cockpit.userData = {
    wings, surfaces, brakes: nothing(), stickPivot, stickGrip, lever, throttleGrip, pilot, gearLever, wheels,
    flame: nothing(), nozzle: fans, screens: {}, switches, checklist, fuel: glass, hood, canopyLever, glass, refuelDoor, refuelLights,
  };
  return cockpit;
}
