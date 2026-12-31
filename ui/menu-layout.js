// Where the menu is and which row a controller is pointing at. No graphics code.
import { COCKPIT } from '../config/cockpit.js';
import { MISSIONS } from '../config/missions.js';

export const MENU = {
  width: 0.4, height: 0.8906, y: -0.1786 - COCKPIT.eyeDrop, z: -0.6, // metres, in the cockpit
  canvasWidth: 512, canvasHeight: 1140, titleHeight: 90, rowHeight: 75,
};

// Anti stick drift: one row split in half. Left half stops the left stick, right half the right.
// The time of day: a slider, set by pointing along the row with the trigger held.
const TIME = { id: 'time', slider: true };
const DRIFT = { id: 'drift', split: ['driftLeft', 'driftRight'] };

// The pause menu, opened while flying.
export const ITEMS = [
  { id: 'resume', label: 'Resume' },
  { id: 'loadout', label: 'Loadout >' },
  { id: 'startups', label: 'Startups >' },
  { id: 'missions', label: 'Missions >' },
  { id: 'fighting', label: 'Fighting >' },
  { id: 'recenter', label: 'Recenter seat' },
  TIME,
  DRIFT,
  { id: 'captions', label: 'Captions' },
  { id: 'louder', label: 'Volume +' },
  { id: 'quieter', label: 'Volume -' },
];

// The page behind the pause menu's "Startups": start the flight again, somewhere else.
export const STARTUP_ITEMS = [
  { id: 'beginner', label: 'Beginner mode >' },
  { id: 'quick', label: 'Quick start (500 m)' },
  { id: 'hangar', label: 'Restart in hangar' },
  { id: 'runway', label: 'Restart on runway' },
  { id: 'carrier', label: 'Carrier takeoff' },
  { id: 'trap', label: 'Carrier landing' },
  { id: 'challenge', label: 'Landing challenge' },
  { id: 'bombing', label: 'Bombing run' },
  { id: 'enemy', label: 'Enemy territory' },
  { id: 'refuel', label: 'Refuelling practice' },
  { id: 'high', label: 'Restart at 10,000 ft' },
  { id: 'low', label: 'Restart at 500 ft' },
  { id: 'back', label: 'Back' },
];

// The main menu, shown when the game loads (after the opening): two pages behind it.
export const MAIN_ITEMS = [
  { id: 'play', label: 'Play >' },
  { id: 'missions', label: 'Missions >' },
  { id: 'fighting', label: 'Fighting >' },
  { id: 'loadout', label: 'Loadout >' },
  { id: 'options', label: 'Options >' },
];

// Fighting: a 1v1 against one enemy jet (fight-flight.js). The names are the start's in config/fight.js.
export const FIGHT_ITEMS = [
  { id: 'fightMerge', label: 'Head-on pass' },
  { id: 'fightOffense', label: 'You behind the enemy' },
  { id: 'fightDefense', label: 'Enemy behind you' },
  { id: 'fightBvr', label: 'Radar fight' },
  { id: 'skill', label: 'Enemy' }, // drawn as "Enemy: <skill>"; a press picks the next
  { id: 'enemyJet', label: 'Enemy jet' }, // "Enemy jet: <name>", for the Radar fight
  { id: 'back', label: 'Back' },
];

// Shown when a fight is over, under the result.
export const RESULT_ITEMS = [
  { id: 'fightAgain', label: 'Fight again' },
  { id: 'fighting', label: 'Fighting >' },
  { id: 'resume', label: 'Keep flying' },
  { id: 'leaveFight', label: 'Stop fighting' },
];

// Missions: a page of them (config/missions.js), and the card when one ends, under its title. A `note`
// row is words, not a button.
export const MISSION_ITEMS = [
  ...Object.entries(MISSIONS).map(([id, { title }]) => ({ id, label: title[0] + title.slice(1).toLowerCase() })),
  { id: 'back', label: 'Back' },
];
export const MISSION_LOST_ITEMS = [
  { id: 'reason', note: true },
  { id: 'retryMission', label: 'Retry' },
  { id: 'missionMenu', label: 'Menu' },
];
export const MISSION_WON_ITEMS = [
  { id: 'reason', note: true },
  { id: 'retryMission', label: 'Fly again' },
  { id: 'missionMenu', label: 'Menu' },
  { id: 'resume', label: 'Keep flying' },
];

// Play: where to start.
export const PLAY_ITEMS = [
  { id: 'hangar', label: 'Cold start in hangar' },
  { id: 'beginner', label: 'Beginner mode >' },
  { id: 'runway', label: 'Start on runway' },
  { id: 'carrier', label: 'Carrier takeoff' },
  { id: 'trap', label: 'Carrier landing' },
  { id: 'bombing', label: 'Bombing run' },
  { id: 'enemy', label: 'Enemy territory' },
  { id: 'refuel', label: 'Refuelling practice' },
  { id: 'challenge', label: 'Landing challenge' },
  { id: 'quick', label: 'Quick start (500 m)' },
  { id: 'high', label: 'Start at 10,000 ft' },
  { id: 'low', label: 'Start at 500 ft' },
  { id: 'back', label: 'Back' },
];

// Loadout: the view of the jet from the floor (world/loadout-view.js). Each stores row is a split
// row, the left wing station on the left half and the right on the right; a press steps that station
// through what it may carry, then empty (sim/loadout.js). The row names are in config/loadout.js.
export const LOADOUT_ITEMS = [
  { id: 'airframe', label: 'Jet' }, // drawn as "Jet: <name>" (menu.js); a press picks the other jet
  { id: 'tip', stations: ['tipL', 'tipR'], split: ['tipL', 'tipR'] },
  { id: 'mid', stations: ['midL', 'midR'], split: ['midL', 'midR'] },
  { id: 'in', stations: ['inL', 'inR'], split: ['inL', 'inR'] },
  // Twin-missile adapters (F-18 only): four in all, a '+' on a button id means the adapter of that station.
  { id: 'mid', adapters: true, stations: ['midL', 'midR'], split: ['midL+', 'midR+'] },
  { id: 'in', adapters: true, stations: ['inL', 'inR'], split: ['inL+', 'inR+'] },
  { id: 'back', label: 'Back' },
];

// The A-10's page: its stations by number, as the real jet counts them. `names` label the two halves
// and `fixed` says what a half holds that cannot be changed (no such station, so a press does nothing).
const a10Row = (id, stations, names, fixed) => ({ id, stations, split: stations, names, fixed });
export const A10_LOADOUT_ITEMS = [
  { id: 'airframe', label: 'Jet' },
  a10Row('s1', ['midL', 'midR'], ['Stn 1', 'Stn 11']),
  a10Row('s2', ['stn2L', 'stn2R'], ['Stn 2', 'Stn 10'], { stn2R: 'TGP pod' }),
  a10Row('s3', ['inL', 'inR'], ['Stn 3', 'Stn 9']),
  a10Row('s4', ['stn4L', 'stn4R'], ['Stn 4', 'Stn 8']),
  a10Row('s5', ['stn5L', 'stn5R'], ['Stn 5', 'Stn 7']),
  { id: 'back', label: 'Back' },
];

// The Su-27's page: its own five rows of stations and no adapters.
export const SU27_LOADOUT_ITEMS = [
  { id: 'airframe', label: 'Jet' },
  ...['tip', 'mid', 'in', 'nac', 'cen'].map((id) => ({ id, stations: [`${id}L`, `${id}R`], split: [`${id}L`, `${id}R`] })),
  { id: 'back', label: 'Back' },
];

// Options.
export const OPTIONS_ITEMS = [
  TIME,
  DRIFT,
  { id: 'noMic', label: 'No microphone' },
  { id: 'captions', label: 'Captions' },
  { id: 'louder', label: 'Volume +' },
  { id: 'quieter', label: 'Volume -' },
  { id: 'recenter', label: 'Recenter seat' },
  { id: 'back', label: 'Back' },
];

// The page behind "Beginner mode": easier flying, and the lessons.
export const BEGINNER_ITEMS = [
  { id: 'easy', label: 'Quick start, easy flying' },
  { id: 'lessonFly', label: 'Lesson: fly and land' },
  { id: 'lessonStart', label: 'Lesson: start up' },
  { id: 'back', label: 'Back' },
];

// How tall the drawn part of the panel is, in canvas pixels: short lists get a short panel.
export const panelHeight = (items) => MENU.titleHeight + items.length * MENU.rowHeight;

// origin and direction are {x, y, z} in cockpit space. items is the list being shown.
// Returns { row (or -1), half (0 left, 1 right), x, y, z } where the ray meets the menu, or null if it misses.
export function pointAt(origin, direction, items = ITEMS) {
  if (direction.z >= -1e-4) return null;
  const distance = (MENU.z - origin.z) / direction.z;
  if (distance <= 0) return null;
  const x = origin.x + direction.x * distance;
  const y = origin.y + direction.y * distance;
  const across = x / MENU.width + 0.5;
  const down = ((MENU.y + MENU.height / 2 - y) / MENU.height) * MENU.canvasHeight; // pixels below the top
  if (across < 0 || across > 1 || down < 0 || down > panelHeight(items)) return null;
  const row = Math.floor((down - MENU.titleHeight) / MENU.rowHeight);
  return { row: row >= 0 && row < items.length ? row : -1, half: across < 0.5 ? 0 : 1, across, x, y, z: MENU.z };
}
