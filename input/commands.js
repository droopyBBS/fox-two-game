// What the buttons, keys and menu rows do: restart, recenter, volume, menu and views.
import { F16 } from '../config/f16.js';
import { sticks } from './stick-switch.js';
import { mic } from './mic-switch.js';
import { captions } from '../ui/captions.js';
import { loadout } from '../sim/loadout.js';
import { tgp } from '../sim/tgp.js';
import { ARMING } from '../config/arming.js';
import { FIGHT } from '../config/fight.js';
import { REFUEL } from '../config/refuel.js';
import { CARD } from '../config/card.js';
import { SCRAMBLE } from '../config/scramble.js';
import { MISSIONS } from '../config/missions.js';
import { airframe as jetNow } from '../sim/airframe.js';
import { skill } from '../sim/bandit-pilot.js';
import { enemyKind } from '../sim/enemy-kind.js';

// A hold, so a bump while working the rudder does not pause the flight.
export const MENU_HOLD_MS = 400;

export function createCommands({ renderer, menu, flight, sound, outside, switches, recenter, talk, tutorial, airframe }) {
  // Holding the left stick pushed in opens or closes the menu. Recenter is a menu row only.
  const held = {};
  function pressed(name, down) {
    const first = down && !held[name];
    held[name] = down;
    return first;
  }
  let pushedSince = null;
  function buttons(hands, now = performance.now()) {
    if (!hands.left?.thumbPress) pushedSince = null;
    else pushedSince ??= now;
    if (pressed('menu', pushedSince !== null && now - pushedSince >= MENU_HOLD_MS)) menu.toggle();
  }

  // Desktop keys that act once per press.
  function key(code) {
    if (code === 'KeyM' || code === 'Escape') {
      outside.off(); // the menu is in the cockpit
      menu.toggle();
    }
    else if (menu.isOpen() || menu.onTitle()) menu.key(code); // not R during the opening
    else if (code === 'Enter' && flight.crashed()) flight.skipReplay(); // the replay's Skip and Done
    else if (code === 'KeyV' && flight.replaying()) flight.cycleView(); // what the replay follows
    else if (flight.replayKey?.(code)) return; // pause, rewind and slow motion (config/crash.js)
    else if (code === 'KeyR') flight.restart();
    else if (code === 'KeyI') switches.ask();
    else if (ARMING.keys[code] && F16.armSwitches) switches.press(ARMING.keys[code]); // MASTER ARM and LASER ARM (F-16)
    else if (code === 'KeyH' && REFUEL.jets[jetNow()]) switches.press('airRefuel'); // the AIR REFUEL switch
    else if (code === 'KeyC') talk();
    else if (code === CARD.key) switches.flipCard(); // the checklist card, over
    else if (code === 'KeyO') tgp.cycleView(); // the pod's WIDE and NARO
    else if (code === 'KeyV' && !renderer.xr.isPresenting) outside.toggle();
  }

  // A row chosen on the menu.
  const FIGHTS = Object.keys(FIGHT.starts);
  const STARTS = ['quick', 'hangar', 'runway', 'challenge', 'carrier', 'trap', 'bombing', 'refuel', 'enemy', 'high', 'low', ...FIGHTS, 'fightAgain', 'leaveFight', ...Object.keys(MISSIONS), 'retryMission'];
  const BEGINNER = ['easy', 'lessonFly', 'lessonStart']; // easy flying, with or without a lesson
  function choose(id) {
    if (STARTS.includes(id) || BEGINNER.includes(id)) {
      flight.setBeginner(BEGINNER.includes(id));
      tutorial.stop();
    }
    // What the picked jet cannot do is flown in the F-16 (config/airframes.js).
    if (((id === 'carrier' || id === 'trap') && !F16.carrier) || (id === 'lessonFly' && !F16.lessons) || (id === 'bombing' && !F16.bombs)) airframe?.choose('f16');
    if (id === 'refuel' && !REFUEL.jets[jetNow()]) airframe?.choose('f16');
    if (id === 'enemy' && !SCRAMBLE.jets.includes(jetNow())) airframe?.choose('f16');
    if (id === 'easy' || id === 'lessonFly') flight.restart(F16.quickStartAltitude);
    if (id === 'lessonFly') tutorial.start('fly');
    if (id === 'lessonStart') {
      airframe?.choose('f16'); // the start-up lesson follows the F-16's list
      flight.restart('hangar');
      tutorial.start('startUp');
    }
    if (['hangar', 'runway', 'challenge', 'carrier', 'trap', 'bombing', 'refuel', 'enemy'].includes(id)) flight.restart(id);
    if (id === 'high') flight.restart(F16.startAltitude);
    if (id === 'low') flight.restart(F16.lowAltitude);
    if (id === 'quick') flight.restart(F16.quickStartAltitude);
    if (FIGHTS.includes(id)) { airframe?.choose(FIGHT.jet); flight.restart(id); } // both fly the F-16 for now
    if (MISSIONS[id] || id === 'retryMission') loadout.lend(null); // fresh bombs, whatever was taken off
    if (id === 'fightAgain' || id === 'retryMission') flight.restart();
    if (MISSIONS[id]) { airframe?.choose(MISSIONS[id].jet); flight.restart(id); }
    if (id === 'leaveFight') flight.restart(F16.quickStartAltitude);
    if (id === 'skill') skill.cycle();
    if (id === 'enemyJet') enemyKind.cycle();
    if (id === 'recenter') recenter();
    if (id === 'airframe') {
      airframe.choose();
      if (!F16.lessons) tutorial.stop(); // picked in the middle of a lesson it cannot fly
    }
    if (loadout.stations().some((s) => s.id === id)) { // a wing station on the loadout page
      loadout.cycle(id);
      flight.restart(); // what hangs on the wings cannot change in the middle of a flight
    }
    if (id.endsWith('+') && loadout.toggleTwin(id.slice(0, -1))) flight.restart(); // a twin adapter
    if (id === 'driftLeft') sticks.toggle('left');
    if (id === 'driftRight') sticks.toggle('right');
    if (id === 'noMic') mic.toggle();
    if (id === 'captions') captions.toggle();
    if (id === 'louder') sound.setVolume(sound.volume() + 0.1);
    if (id === 'quieter') sound.setVolume(sound.volume() - 0.1);
    if (STARTS.includes(id) || BEGINNER.includes(id)) menu.close(); // and fly
  }

  return { buttons, key, choose };
}
