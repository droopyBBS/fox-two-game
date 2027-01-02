// Sets the game up and runs the frame loop, wiring the parts together. Each job has its own file.
import * as THREE from 'three';
import { createScreen } from './screen.js';
import * as sim from './sim/flight.js';
import { createOutside } from './world/outside.js';
import { createIntro, QUIET } from './world/intro.js';
import { createLoadoutView } from './world/loadout-view.js';
import { updateCockpit } from './cockpit/cockpit.js';
import { createCockpitHost, createAirframeSwitch, airframeName } from './airframe-switch.js';
import { createReadout } from './cockpit/readout.js';
import { createHandMarker } from './cockpit/hand.js';
import { createHands } from './input/hands.js';
import { sticks } from './input/stick-switch.js';
import { createControls } from './input/controls.js';
import { createHud } from './ui/hud.js';
import { createRadarScreen } from './ui/radar.js';
import { createHelmet } from './ui/helmet.js';
import { createTargetBoxes } from './ui/target-boxes.js';
import { createSound } from './audio/sound.js';
import { createMenu } from './ui/menu.js';
import { createDesktopInput } from './input/desktop.js';
import { createExternalView } from './ui/external-view.js';
import { createFlight } from './flight-loop.js';
import { enemyBase } from './sim/enemy-base.js';
import { createStartup } from './sim/engine-start.js';
import { createCanopy } from './sim/canopy.js';
import { createRadioSession } from './audio/radio-session.js';
import { unlockSoundOnPress } from './audio/unlock.js';
import { createHeadPosition } from './ui/head-position.js';
import { createFlightData } from './ui/flight-data.js';
import { createReadoutText } from './ui/readout-text.js';
import { createCommands } from './input/commands.js';
import { createSwitchInput } from './input/switch-input.js';
import { createInfoLabel } from './cockpit/info-label.js';
import { createBlackout } from './ui/blackout.js';
import { createTutorial } from './ui/tutorial.js';
import { createMissionBriefing } from './mission-briefing.js';
import { createEjectionView } from './world/ejection-view.js';
import { followWindowSize } from './ui/window-size.js';

const { renderer, camera } = createScreen();

const scene = new THREE.Scene();
const head = createHeadPosition(camera, renderer);
// Everything that is part of the jet rotates together. The world only slides past.
// jet is where the player is; plane is the aircraft, which leaves them on ejecting.
const jet = new THREE.Group();
const plane = new THREE.Group();
jet.add(head.seat, plane);
scene.add(jet);

const { daylight, world, terrain, traffic } = createOutside(scene); // sky, lights, land, other jets
const cockpit = createCockpitHost(); // the F-16's or the F-18's, as picked on the Loadout page
plane.add(cockpit);
const controls = createControls();
const readHand = createHands(renderer, head.seat, createHandMarker);

const readout = createReadout();
plane.add(readout.mesh);
const hud = createHud();
plane.add(hud.mesh);
const helmet = createHelmet(camera, head.seat);
const blackout = createBlackout(scene);
const sound = createSound();
unlockSoundOnPress(renderer, sound);

const startup = createStartup();
const canopy = createCanopy();
const radar = createRadarScreen();
plane.add(radar.mesh);
const targetBoxes = createTargetBoxes(scene, camera, jet, radar.lock);
// The ground starts are cold, canopy open; the air starts are already running.
const radio = createRadioSession(renderer, sound);
jet.add(radio.mesh);
const tutorial = createTutorial({ restart: (where) => flight.restart(where) });
jet.add(tutorial.mesh);
const briefing = createMissionBriefing(); jet.add(briefing.mesh); // a mission's orders
const flight = createFlight(controls, jet, plane, world, (start) => { // what the start means: sim/starts.js
  startup.reset(start.cold);
  canopy.reset(start.cold);
  radio.reset(start.onGround, start.cleared);
  radar.reset();
  tutorial.restarted();
}, enemyBase);
const { aircraft } = flight;
flight.useLock(radar.lock.id); // missiles go for the radar lock

const menu = createMenu(jet, {
  volume: sound.volume, stopped: sticks.isStopped, time: { get: daylight.hour, set: daylight.set },
  onChoose: (id) => commands.choose(id), jetName: airframeName,
});

const loadout = createLoadoutView({ jet, plane, world });
const airframe = createAirframeSwitch({ host: cockpit, loadout, flight, screens: { radar: radar.mesh, readout: readout.mesh } });
const intro = createIntro({ renderer, world, plane, flight, sound, menu }); // the opening, then the main menu

const label = createInfoLabel();
cockpit.add(label.mesh);
const switches = createSwitchInput({
  camera, renderer, cockpit, claimAsk: targetBoxes.pick,
  onOperate(id) {
    if (menu.isOpen()) return;
    startup.operate(id);
    canopy.operate(id, startup, aircraft.onGround);
    sound.click();
  },
});

const outside = createExternalView(jet, world); // keyboard and mouse only
renderer.xr.addEventListener('sessionstart', outside.off);

const commands = createCommands({
  renderer, menu, flight, sound, outside, switches, recenter: head.recenter, talk: radio.talk, tutorial, airframe,
});
const keys = createDesktopInput(camera, renderer, commands.key, outside.drag,
  () => !outside.active()); // outside, the wheel moves that camera

const ejection = createEjectionView({ jet, cockpit, camera, world });
const flightData = createFlightData({ controls, flight, startup, canopy });
const readoutText = createReadoutText({ readout, controls, startup, sound });
let last = performance.now();

renderer.setAnimationLoop((time) => {
  const now = time; // the frame's own timestamp, steadier than reading the clock
  const dt = THREE.MathUtils.clamp((now - last) / 1000, 0, 0.1);
  last = now;

  head.update();
  const hands = { left: readHand('left'), right: readHand('right') };
  commands.buttons(hands);
  const paused = menu.isOpen() || intro.update(dt, hands); // true while the opening plays
  let used = { held: [] };
  if (paused) {
    if (menu.onClipboard()) controls.letGo(); menu.update(hands); // the jet is frozen while either is up
  } else {
    const held = controls.held();
    used = switches.update(hands, { left: held.throttle, right: held.stick });
    startup.holdTest(used.held.includes('flcsTest'));
    startup.step(dt, used.tapped);
    startup.setIdle(!controls.state.cutoff);
    canopy.step(dt);
    if (used.asked) label.show(used.asked);
    label.update(dt);
    traffic.update(dt);
    controls.update(hands, keys, dt);
    controls.state.engine = startup.thrust();
    controls.state.ready = startup.complete() && radio.mayMove(); // brakes hold
    controls.state.chocked = controls.state.parked && !controls.state.ready;
    flight.advance(dt, now, hands);
    if (!flight.crashed()) startup.burn(dt, aircraft.state[sim.POW]);
    menu.result(flight.takeResult()); // a fight is over
  }
  flight.place(paused);
  loadout.show(menu.onLoadout());

  const r = flight.readings(), shown = flight.shown(r, controls); // shown: in a crash replay, the past
  world.userData.follow(shown.north, shown.east);
  terrain.update(shown.north, shown.east);
  cockpit.userData.hood.set(canopy.open());
  cockpit.userData.canopyLever.update(canopy.selectedOpen(), used.inReach === 'canopy');
  updateCockpit(cockpit, shown.controls, hands, shown.gear, dt * shown.rate, shown.power * startup.thrust(), startup, used.inReach, flight.surfaces()); // also while paused, so your hands keep moving
  const gearTravelling = flightData(r, { now, paused, hands });
  cockpit.userData.fuel?.set(startup.fuel()); cockpit.userData.glass?.update(r, startup); // fuel bar, F-18 screens
  ejection.update(r, paused ? 0 : dt, hands, controls.inReach.eject);
  radar.update(dt, r, traffic.targets(), startup.avionics('radar'), !paused && !flight.crashed(), hands.right, controls.held().stick, used.tapped);
  sound.update(menu.onTitle() ? QUIET : r, flight.vision());
  const active = !paused && !flight.crashed() && !r.ejected;
  const lines = [...tutorial.update(dt, { active, r, controls, startup, cleared: radio.cleared() }), ...briefing.update(dt, active, flight.mission())];
  radio.update(dt, { active, hands, r, startup, controls, lines });
  const lockedWay = targetBoxes.lockedDirection(traffic.targets(), world.position);
  r.lockRange = targetBoxes.lockedRange(); // for the gun sight
  hud.draw(r, jet.quaternion, lockedWay);
  helmet.update(r, dt, lockedWay, jet.quaternion);
  blackout.update(paused || outside.active() ? null : flight.vision());
  const helmetOn = !menu.onTitle() && !menu.onLoadout() && !r.ejected && startup.avionics('hmcs'); // the helmet display has its own switch
  readout.mesh.visible = startup.avionics('readout');

  readoutText(now, r, gearTravelling);
  // From outside, hide what only makes sense from the seat.
  const away = flight.replaying(), external = outside.active() && !renderer.xr.isPresenting && !away; // away: watching a crash replay
  camera.visible = !external && !away && helmetOn; // carries the helmet display
  hud.mesh.visible = !external && !away && startup.avionics('hud');
  targetBoxes.update(radar.seen(r, traffic.targets()), traffic.targets(), world.position, camera.visible && !paused && !r.ejected, helmet.showing());
  if (external) outside.update();
  renderer.render(scene, external ? outside.camera : camera);
});

followWindowSize(renderer, camera, outside);

document.getElementById('status').textContent = 'Runway ready';
