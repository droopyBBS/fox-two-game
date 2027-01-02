import { HARM } from './harm.js';

// The F-16's small live displays: the stores page, the keypad's text window, the stand-by flight
// display, the fuel quantity indicator and the warning scope (cockpit/live-displays.js).
export const DISPLAYS = {
  // The real station numbers behind the loadout page's rows: 1 and 9 are the wingtips, 5 the
  // centreline (nothing hangs there in the game).
  stations: { tipL: 1, midL: 2, inL: 3, inR: 7, midR: 8, tipR: 9 },
  storeCodes: { aim9: 'A9X', aim120: 'A120C', gbu12: 'GB12', harm: HARM.code },
  gunAmmo: 'PGU28', // the round's name under the gun's count
  // The keypad window's first page (communications, navigation, identification). The game has no
  // radio tuning, TACAN or IFF, so these stay as typed here.
  ded: { uhf: '305.00', vhf: '127.00', steerpoint: 1, iff: 'M1 3 C', tacan: 'T 64X' },
  // Stand-by flight display: what one screen height of each tape covers.
  standby: { speedSpan: 80, altitudeSpan: 500, pitchSpan: 50, baro: '29.92' },
  // Fuel quantity indicator. Each needle reads half the fuel (the aft and left, and the forward and
  // right, tanks kept level). The real dial stops at 42 (hundreds of pounds): the game's tank is
  // about twice the real one, so this one goes further.
  fuel: { dialMost: 10000, dialStep: 1000, sweep: 270 }, // pounds, pounds, degrees
};
