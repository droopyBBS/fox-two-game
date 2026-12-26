// Puts the cockpit together. The origin is the pilot's eye. Forward is -Z, right is +X.
// Each area has its own file, so work on one does not collide with another.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { createSolids, createDecals, rounded, COLORS } from './parts.js';
import { buildFrontPanel } from './front-panel.js';
import { buildHudFrame, createHudTint } from './hud-frame.js';
import { buildConsoles } from './consoles.js';
import { buildSeat } from './seat.js';
import { buildCanopy } from './canopy.js';
import { buildExterior } from './exterior.js';
import { createControlSurfaces } from './control-surfaces.js';
import { createSpeedBrakes } from './speed-brakes.js';
import { createCanopyHood } from './canopy-hood.js';
import { createCanopyLever } from './canopy-lever.js';
import { buildRamps } from './ramp-panels.js';
import { createStick } from './stick.js';
import { createThrottle } from './throttle.js';
import { createPilot } from './pilot.js';
import { createGearLever } from './gear-lever.js';
import { createExteriorGear } from './exterior-gear.js';
import { createAfterburner } from './afterburner.js';
import { createNozzle } from './engine-nozzle.js';
import { createFuelGauge } from './fuel-gauge.js';
import { createStartSwitches } from './start-switches.js';
import { createChecklistCard } from './checklist-card.js';
import { createPodScreen } from './pod-screen.js';
import { createArmSwitches } from './arm-switches.js';
import { createF16Displays } from './live-displays.js';
import { createRwrPanel } from './rwr-panel.js';
import { createRefuelDoor } from './refuel-door.js';
import { createRefuelLights } from './refuel-lights.js';

export function createCockpit() {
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

  // The lowered floor would let the outer fuselage show through, so this covers it.
  inside.add(rounded(0.9, 0.02, 2.0), COLORS.black, [0, -1.135, -0.3]);
  buildFrontPanel(inside, decals);
  buildRamps(inside, decals);
  buildHudFrame(lowered(inside, down(COCKPIT.eyeDrop)));
  buildConsoles(lowered(inside), lowDecals(), inside, decals);
  buildSeat(lowered(inside, seatOnly), lowDecals(seatOnly), THREE.MathUtils.degToRad(COCKPIT.seatLeanDeg));
  buildCanopy(lowered(outside, down(COCKPIT.railDrop)));
  // Each wing is its own mesh, so it can come off (world/wing-debris.js).
  const wingSolids = { left: createSolids(), right: createSolids() };
  const railed = down(COCKPIT.railDrop);
  const movers = {}; // flaperons, tailplanes and rudder: they move (control-surfaces.js)
  buildExterior(lowered(outside, railed), {
    movingNozzle: true, // stays level with the rails
    tipMissiles: false, // the loadout draws them (world/jet-stores.js)
    movers,
    pod: true, // the targeting pod under the intake
    wings: { left: lowered(wingSolids.left, railed), right: lowered(wingSolids.right, railed) },
  });
  const faces = decals.mesh();
  const screens = faces.userData.screens; // self-lit faces, by what powers them
  const paint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const wings = { left: wingSolids.left.mesh(paint), right: wingSolids.right.mesh(paint) };
  const outer = outside.mesh(paint); // the F-16's own outside (the Su-27 takes it off: su27/cockpit.js)
  cockpit.add(inside.mesh(), outer, wings.left, wings.right, faces);
  const surfaces = createControlSurfaces(movers, wings, paint); // the flaperons ride on their wings
  cockpit.add(surfaces.group);
  const brakes = createSpeedBrakes();
  cockpit.add(brakes.group);
  const tint = createHudTint();
  tint.position.y -= COCKPIT.eyeDrop; // moves down with the HUD frame
  cockpit.add(tint);
  const hood = createCanopyHood();
  const canopyLever = createCanopyLever();
  cockpit.add(hood.group, canopyLever.group);

  const { stickPivot, stickGrip } = createStick();
  const { lever, throttleGrip, housing } = createThrottle();
  cockpit.add(stickPivot, lever, housing);
  const pilot = createPilot(stickPivot, lever);
  pilot.group.position.y = -COCKPIT.pilotDrop;
  cockpit.add(pilot.group);
  const gearLever = createGearLever();
  const wheels = createExteriorGear();
  const flame = createAfterburner();
  const nozzle = createNozzle();
  cockpit.add(gearLever.group, wheels.group, flame.group, nozzle.group);
  const fuel = createFuelGauge();
  cockpit.add(fuel.group);
  const switches = createStartSwitches();
  const checklist = createChecklistCard();
  cockpit.add(switches.group);
  pilot.group.add(checklist.group);
  const podScreen = createPodScreen();
  cockpit.add(podScreen.mesh);
  const armSwitches = createArmSwitches();
  cockpit.add(armSwitches.group);
  const glass = createF16Displays(); // after the panels, which say where they go
  cockpit.add(glass.group);
  const rwrPanel = createRwrPanel();
  cockpit.add(rwrPanel.group);
  const refuelDoor = createRefuelDoor(paint), refuelLights = createRefuelLights();
  cockpit.add(refuelDoor.group, refuelLights.group);
  cockpit.userData = { outer, glass, wings,surfaces, brakes, stickPivot, stickGrip, lever, throttleGrip, pilot, gearLever, wheels, flame, nozzle, screens, switches, checklist, fuel, hood, canopyLever, podScreen, armSwitches, refuelDoor, refuelLights, rwrPanel };
  return cockpit;
}

// Move the stick and throttle to match the inputs, and light them when in reach or held.
// start: the engine-start state from sim/engine-start.js. inReach: the switch a hand is at.
// surfaces: the flight computer's elevator, aileron and rudder angles, for the outside surfaces.
export function updateCockpit(cockpit, controls, hands, gear, dt, power, start, inReach, surfaces) {
  const { stickPivot, stickGrip, lever, throttleGrip, pilot, gearLever, wheels, flame, nozzle, screens, switches, checklist, fuel } = cockpit.userData;
  const { master, test, jfs, mfd, ufc, hud, hmcs, done } = start.state;
  switches.update({ master, test, jfs, mfd, ufc, hud, hmcs, inReach, powered: start.powered(), lights: start.lights(), gauges: start.gauges() });
  checklist.update(done);
  cockpit.userData.podScreen?.update(start.avionics('mfd')); // the F-16's only
  cockpit.userData.armSwitches?.update(inReach); // the F-16's only
  cockpit.userData.rwrPanel?.update(start.lights().mainGen, inReach);
  cockpit.userData.refuelDoor?.update(dt); // and these two
  cockpit.userData.refuelLights?.update(start.powered());
  fuel.power(start.powered());
  for (const [power, material] of Object.entries(screens)) {
    // Displays need their switch; the standby instruments only need aircraft power.
    const lit = power === 'on' ? start.powered() : start.avionics(power);
    material.color.set(lit ? 0xd8d8d8 : 0x000000);
  }
  flame.update(power, dt);
  nozzle.update(power, dt);
  gearLever.update({ gear, selected: controls.state.gearDown, inReach: controls.inReach.gear, powered: start.powered(), dt });
  wheels.update(gear);
  cockpit.userData.surfaces.update(surfaces, controls.state);
  cockpit.userData.brakes.update(surfaces?.brake);
  const { pitch, roll, throttle } = controls.state;
  const tilt = THREE.MathUtils.degToRad(COCKPIT.stickVisualTilt);
  stickPivot.rotation.set(pitch * tilt, 0, -roll * tilt);
  lever.position.z = COCKPIT.throttle.z + COCKPIT.throttleTravel * (0.5 - throttle)
    + (controls.state.cutoff ? COCKPIT.throttleOff : 0);
  const held = controls.held();
  stickGrip.emissive.set(held.stick ? 0x1f6f2a : controls.inReach.stick ? 0x6a5a10 : 0x000000);
  throttleGrip.emissive.set(held.throttle ? 0x1f6f2a : controls.inReach.throttle ? 0x6a5a10 : 0x000000);

  pilot.update(held, hands, controls.state.yaw);
}
