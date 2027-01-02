import { HARM } from './harm.js';

// The loadout view: you stand in your hangar and look at the jet, nose towards
// you. The jet stands where it parks (`PARKING` in config/airfield.js). Estimates.
export const LOADOUT = {
  distance: 5,     // metres from your eye to the tip of the nose
  eyeHeight: 1.7,  // metres your eye is above the floor: a standing pilot
  turn: 35,        // degrees you look to the left of the jet, so the menu panel does not hide it
  back: { su27: 6, f18: 1.2 }, // metres a long jet stands further out of the hangar, so its tail stays inside
};

// What a jet can carry, and where. Each station is a place on a wing: `kinds` is what it may hold,
// in the order a press on the loadout page steps through them (then empty). `at` is the middle of
// the missile in the outside model's own axes: x right, y up, z behind the pilot's eye (before the
// outside is lowered by COCKPIT.railDrop). `tip` stations hang on the wingtip rail, `wing` ones on
// a pylon under the wing. All positions are estimates, tune them here.
// twin: the station can take a twin-missile adapter (see TWIN), picked on the loadout page.
const station = (id, side, kinds, put, at, twin) => ({ id, side, kinds, mount: put, at, twin });
const pair = (name, kinds, put, x, y, z, twin = false) => [
  station(`${name}L`, -1, kinds, put, [-x, y, z], twin),
  station(`${name}R`, 1, kinds, put, [x, y, z], twin),
];
export const STATIONS = {
  f16: [
    ...pair('tip', ['aim9'], 'tip', 4.87, -1.07, 5.55),
    ...pair('mid', ['aim120', 'aim9', 'gbu12'], 'wing', 3.55, -1.47, 4.7),
    ...pair('in', ['aim120', 'harm'], 'wing', 2.3, -1.5, 4.3),             // stations 3 and 7
  ],
  f18: [
    ...pair('tip', ['aim9'], 'tip', 5.72, -0.95, 5.5),
    ...pair('mid', ['aim120', 'aim9', 'gbu12'], 'wing', 4.2, -1.35, 5.2, true), // stations 2 and 8
    ...pair('in', ['aim120', 'gbu12'], 'wing', 2.9, -1.4, 4.9, true),           // stations 3 and 7
  ],
  // The A-10 has no radar, so only AIM-9s, on stations 1 and 11 (the real one has no wingtip rails), and
  // GBU-12s on 2, 3, 4, 5, 7, 8 and 9, empty unless picked. The targeting pod is on station 10 (a10/pod.js);
  // station 6 takes no GBU-12. midL/R are stations 1/11, inL/R 3/9, stn2L station 2, stn4L/R 4/8, stn5L/R 5/7.
  a10: [
    ...pair('mid', ['aim9'], 'wing', 6.9, -1.82, 4.6),
    ...pair('in', ['gbu12'], 'wing', 3.5, -2.17, 4.6),
    station('stn2L', -1, ['gbu12'], 'wing', [-5.6, -1.97, 4.6]),
    ...pair('stn4', ['gbu12'], 'wing', 2.05, -2.21, 4.6),
    // body: under the fuselage, so it stays on when a wing comes off.
    ...pair('stn5', ['gbu12'], 'wing', 0.5, -2.2, 4.6).map((s) => ({ ...s, body: true })),
  ],
  // The Su-27S's ten stations: R-73 on the wingtip rails and outer pylons, R-27 on the inner pylons,
  // under the engine nacelles and two in tandem between them (cenL is the front one; side 0).
  su27: [
    ...pair('tip', ['r73'], 'tip', 7.36, -1.36, 9.2),
    ...pair('mid', ['r73'], 'wing', 5.5, -1.52, 8.9),
    ...pair('in', ['r27r', 'r27et', 'r73'], 'wing', 3.9, -1.55, 8.1),
    ...pair('nac', ['r27r', 'r27et'], 'wing', 1.27, -2.55, 6.4),
    station('cenL', 0, ['r27r'], 'wing', [0, -1.68, 4.5]),
    station('cenR', 0, ['r27r'], 'wing', [0, -1.68, 8.9]),
  ],
};
// What each jet starts with: the same rows as the loadout page. Station id -> store.
export const DEFAULT_LOADOUT = { tip: 'aim9', mid: 'aim120', in: 'aim120', nac: 'r27et', cen: 'r27r' }; // nac, cen: Su-27
// The names the loadout page shows for each row, and for each store.
export const STATION_NAMES = { tip: 'Wingtip', mid: 'Outer', in: 'Inner', nac: 'Nacelle', cen: 'Centre' };
export const STATION_SIDES = { cen: ['front', 'rear'] }; // a row's two halves, if not L and R
export const STORE_NAMES = { aim9: 'AIM-9', aim120: 'AIM-120', gbu12: 'GBU-12', r73: 'R-73', r27r: 'R-27R', r27et: 'R-27ET', harm: HARM.name };
// Metres a store hangs lower than a missile on the same pylon, being fatter.
export const STORE_HANG = { gbu12: 0.05, harm: HARM.hang };
// Metres a store sits ahead of its station point.
export const STORE_AHEAD = { harm: HARM.ahead };
// The twin-missile adapter (F-18 only, one per wing station that is not a wingtip: four in all). It
// holds two of the station's store side by side, so one slot carries two missiles. Estimates.
export const TWIN = {
  spread: 0.3, // metres each missile sits to the side of the station's middle (AIM-120 fins reach 0.28 each way)
  drop: 0.12,  // metres the missiles hang lower than a single one, below the adapter beam
};
