// What the F-16's small displays show, worked out from the jet's state. No graphics code.
import { DISPLAYS } from '../config/displays.js';
import { MISSILES } from '../config/missile.js';
import { GBU12 } from '../config/gbu12.js';
import { HARM } from '../config/harm.js';
import { loadout } from './loadout.js';

// weapon: the picked one's name, as the weapon status gives it (null is the gun).
const storeOf = (weapon) => (weapon === null ? null
  : weapon === GBU12.name ? 'gbu12' : weapon === HARM.name ? 'harm'
    : weapon === MISSILES.aim9.name ? 'aim9' : 'aim120');

// The stores page. The real one follows the master mode: the inventory, the air-to-air missile
// page, or an air-to-ground page. ground: A-G is on. master: MASTER ARM, 'arm', 'off' or 'sim'.
export function smsPage({ weapon, ground, master, rounds }) {
  const store = storeOf(weapon);
  const mode = store === 'gbu12' || store === 'harm' ? 'ag' : store ? 'aam' : ground ? 'strafe' : 'inventory';
  const next = store ? loadout.next(store, 'f16')?.id : null;
  const stations = loadout.stations('f16').map((s) => {
    const on = loadout.on(s.id, 'f16');
    return {
      number: DISPLAYS.stations[s.id],
      code: on ? DISPLAYS.storeCodes[on] : '',
      count: loadout.slots(s.id, 'f16').filter(Boolean).length,
      carries: !!store && on === store, // holds the picked store
      next: s.id === next,              // the one that goes next
    };
  }).sort((a, b) => a.number - b.number);
  return {
    mode,
    bomb: store === 'gbu12',
    status: { arm: 'RDY', sim: 'SIM', off: '' }[master],
    code: store ? DISPLAYS.storeCodes[store] : 'GUN',
    count: store ? loadout.count(store, 'f16') : rounds,
    gun: `${Math.floor(rounds / 10)}GUN`, // the real jet counts the gun in tens of rounds
    stations,
  };
}

// The fuel quantity indicator. pounds: what is in the tanks. The totalizer reads to 100 lb.
export function fuelReading(pounds) {
  const total = Math.round(pounds / 100) * 100;
  return { total, aft: total / 2, forward: total / 2 };
}

// The keypad window's first page. seconds: the time of day, in seconds past midnight.
export function cniLines(seconds) {
  const t = ((Math.floor(seconds) % 86400) + 86400) % 86400;
  const two = (n) => String(n).padStart(2, '0');
  const clock = `${two(Math.floor(t / 3600))}:${two(Math.floor(t / 60) % 60)}:${two(t % 60)}`;
  const { uhf, vhf, steerpoint, iff, tacan } = DISPLAYS.ded;
  const row = (left, right) => left + right.padStart(24 - left.length);
  return [row(' UHF  ' + uhf, `STPT ${String(steerpoint).padStart(2)} `), '',
    row(' VHF  ' + vhf, `${clock} `), '', row(` ${iff}`, `${tacan} `)];
}

// The stand-by flight display's numbers, rounded to what can be seen on it, so it is only
// redrawn when one of them has moved.
export function standbyValues(r) {
  const whole = (v) => Math.round(v) || 0; // never -0
  return {
    pitch: whole(r.pitch * 2) / 2,
    bank: whole(r.bank),
    knots: whole(Math.max(0, r.knots)),
    feet: whole(r.feet / 10) * 10,
    heading: (whole(r.heading) + 360) % 360,
  };
}
