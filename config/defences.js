// The enemy base's defences shooting back (sim/defences.js, sim/defence-guns.js). Where they stand is
// in config/enemy-base.js. Metres, seconds, m/s, radians unless said. All numbers are guesses to tune,
// started from public figures.
export const DEFENCES = {
  memory: 3,          // out of sight this long, a crew has lost you and must react to you again
  look: 0.1,          // seconds between checks that hills are not in the way

  // ZSU-23-4: four 23 mm guns, Gun Dish radar.
  aaa: {
    label: 'A',         // on the warning scope
    searchRange: 18000, // the radar sees you searching
    trackRange: 8000,   // and follows you
    acquire: 2,         // seconds in track range before the scope shows a track
    reaction: 5,        // seconds after first seeing you before it may fire (your fair chance)
    range: 2500,        // farthest it opens fire
    ceiling: 1500,      // highest above itself it fires at
    muzzle: 0.8,        // the barrels, above the middle of the vehicle
    slew: 1.2,          // rad/s the turret turns at most (about 70 degrees)
    onTarget: 0.05,     // it fires only with the barrels this near to where they should point
    lag: 0.6,           // how far behind its radar is on your changes of course (seconds): jink to beat it
    error: 0.01,        // each burst is aimed this far wrong, at most
    spread: 0.009,      // and each round strays this much more
    bite: 0.5,          // the share of rounds touching your jet that do damage (your fair chance)
    burst: [0.6, 1.4], rest: [1.4, 2.6],
    rate: 56,           // rounds a second, all four barrels
    speed: 970,         // muzzle speed
    drag: 0.00035,      // per metre
    selfDestruct: 9,    // a round that has hit nothing bursts after this long
    puffEvery: 3,       // every this-many-th of those bursts shows a small dark puff
    tracerEvery: 2,
  },

  // Igla team: a heat missile from the shoulder (config/missile.js `igla`). No radar.
  manpad: {
    sight: 6500,            // they see you out to here
    reaction: 5,            // seconds after first seeing you before the seeker is tried
    lock: 3,                // seconds the seeker must hold you
    minRange: 500,
    // The seeker's farthest, at a jet flying away or coming at them (cooler). The missile must also be
    // able to catch you (config/shooting.js): going away that is nearer, about 2 km.
    rear: 5200, front: 3500,
    idle: 0.7,              // times that with your throttle at idle
    floor: 10, ceiling: 3500, // your height above them, lowest and highest
    missiles: 2,            // for each team, until the flight restarts
    gap: 14,                // seconds between a team's missiles
    eject: 30,              // m/s it leaves the tube at, before the motor
    tube: 1.6,              // the tube, above the ground
  },

  // 9K33 Osa: search and track radar, and command guided missiles (config/missile.js `osa`, sim/sam-missile.js).
  // The real one: 6 missiles, about 1.5 to 10 km, 25 m to 5,000 m up.
  sam: {
    label: '8',
    searchRange: 30000,
    trackRange: 20000,
    acquire: 6,           // seconds in track range before it has a track
    reaction: 8,          // seconds after first seeing you before a missile may go
    floor: 25,            // lower than this over it you are lost in the ground clutter
    ceiling: 5000,
    antenna: 2.5,         // above the middle of the vehicle
    missileRange: [1500, 10000], // and only when the missile can reach (config/shooting.js)
    launchDelay: 4,       // seconds of steady track before the first may go (your warning)
    missiles: 6,          // until the flight restarts
    gap: 12,              // seconds between them at least; one in the air at a time
    notch: 40,            // m/s: closing or opening slower than this, you are lost to its radar
    coast: 1,             // seconds its guidance lasts without a track, then the missile is lost
    eject: 30,            // m/s it leaves the rail at, towards you
    loft: 10,             // m/s upwards on top of that
    lead: 500,            // m/s: how it guesses where you will be, to point the rail
  },

  // What is drawn. width, streak: of a tracer (m, seconds of flight). glow: metres across its head,
  // and the smallest it looks (radians).
  view: {
    tracer: { colour: 0xff6a30, width: 0.35, streak: 0.035, most: 700, glow: 1.2, minAngle: 0.0022 },
    flash: { size: 4, colour: [1, 0.72, 0.35] },
    puff: { size: 5, life: 2.5, most: 250, colour: [0.12, 0.12, 0.12], opacity: 0.6 },
  },

  // The guns heard from far off (audio/flak-sound.js): half as loud at `near`, silent beyond `far`.
  sound: { near: 900, far: 6000, speedOfSound: 340 },
};
