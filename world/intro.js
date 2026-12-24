// The opening: you float in the sky with no jet around you, then an F-16 roars past from behind.
// After that the main menu pops up. Any key, or a trigger pull, skips it.
import * as THREE from 'three';
import { CG } from '../config/landing-gear.js';
import { INTRO } from '../config/intro.js';
import { buildJet } from './traffic.js';
import { createAfterburner } from '../cockpit/afterburner.js';
import { createNozzle } from '../cockpit/engine-nozzle.js';

// What the engine and wind sounds are fed while the title screens are up: silence.
export const QUIET = { power: 0, knots: 0, lit: false, spool: 0 };

// flight: restarts the sim (it stays frozen while the intro or menu is up). The menu pops up when it ends.
// Entering VR plays it again, as long as no start has been chosen.
export function createIntro({ renderer, world, plane, flight, sound, menu }) {
  const onDone = menu.show;
  const body = buildJet();
  const flame = createAfterburner(); // full afterburner, as it blasts past
  const nozzle = createNozzle();
  body.add(flame.group, nozzle.group);
  body.position.set(-CG[0], -CG[1], -CG[2]); // so it rolls about its centre of gravity
  const jet = new THREE.Group();
  jet.add(body);
  jet.visible = false;
  world.add(jet);

  const pass = INTRO.wait + INTRO.behind / INTRO.speed; // seconds from the start until it is level with you
  const total = pass + INTRO.afterPass;
  let seconds = Infinity; // not playing
  let heard = false;
  let skipped = false;
  let waited = 0; // seconds spent waiting for sound to be switched on
  let from = { north: 0, east: 0, altitude: 0 };

  // Starts (or restarts) the opening: you float, frozen, with the cockpit hidden.
  function play() {
    flight.restart(INTRO.altitude);
    plane.visible = false; // until a start is chosen, which restarts the flight
    from = flight.readings();
    seconds = 0;
    heard = skipped = false;
    waited = 0;
    jet.visible = false;
  }

  function skip() {
    if (seconds >= total) return;
    seconds = total;
    skipped = true;
    jet.visible = false;
    onDone();
  }
  window.addEventListener('keydown', skip);
  renderer.xr.addEventListener('sessionstart', () => { if (menu.onTitle()) { sound.unlock(); menu.hide(); play(); } });
  play();

  // Call every frame, also while the menu is up (the jet flies on behind it). True while the opening plays.
  function update(dt, hands) {
    if (seconds === Infinity) return false;
    // Browsers keep sound off until the first press, so hold the opening a few seconds for one.
    const status = document.getElementById('status');
    if (seconds < total && !sound.isOn() && waited < INTRO.soundWait) {
      waited += dt;
      if (status) status.textContent = 'Click or press a button for sound';
      return true;
    }
    if (status?.textContent.startsWith('Click or')) status.textContent = 'Runway ready';
    if (seconds < total) {
      seconds += dt;
      if (seconds > 1 && (hands.left?.trigger || hands.right?.trigger)) skip(); // not the press that entered VR
      else if (seconds >= total) onDone();
    } else seconds += dt;
    const since = seconds - INTRO.wait;
    jet.visible = !skipped && since >= 0 && seconds < INTRO.gone;
    if (!jet.visible) return seconds < total;
    if (!heard) { heard = true; sound.flyby(pass - INTRO.wait); }
    // The player faces north at the start; world x is east, and north is -z.
    jet.position.set(
      from.east + INTRO.side,
      from.altitude + INTRO.above,
      -from.north + INTRO.behind - since * INTRO.speed,
    );
    flame.update(100, dt);
    nozzle.update(100, dt);
    const roll = THREE.MathUtils.clamp((seconds - pass - INTRO.rollDelay) / INTRO.rollTime, 0, 1);
    jet.rotation.z = -roll * roll * (3 - 2 * roll) * Math.PI * 2; // right wing down first
    return seconds < total;
  }

  return { play, update };
}
