// The 1v1 fight: the enemy's skill, the starting places and what damage does. All numbers are guesses
// to tune after flying it. Distances in metres, speeds m/s, times in seconds, angles in degrees.
export const FIGHT = {
  jet: 'f16', // both fly it, for now
  north: 1350, east: 0, altitude: 4500, speed: 220, // where a fight happens (about 15,000 ft, 430 kt over the ground)
  // Each start: where the enemy is from you, along your nose (ahead +), and which way it faces (180: at you).
  starts: {
    fightMerge: { ahead: 6000, across: 150, heading: 180 },
    fightOffense: { ahead: 900, across: 0, heading: 0 },
    fightDefense: { ahead: -900, across: 0, heading: 0 },
    // Long range, 30 nautical miles apart. altitude and speed: its own (else those above). radarRange:
    // what your radar starts on. lend: your stores, 4 AIM-120 and 2 AIM-9.
    fightBvr: {
      ahead: 55560, across: 1500, heading: 180, altitude: 7620, speed: 220, radarRange: 74080,
      radarMissiles: 4, // the enemy's AIM-120s, besides its AIM-9s
      lend: { tipL: 'aim9', tipR: 'aim9', midL: 'aim120', midR: 'aim120', inL: 'aim120', inR: 'aim120' },
    },
  },
  mergeHold: true,   // head-on: no weapons for either side until you have passed each other
  mergeRange: 700,   // "passed" means this close, or the distance has started to grow
  lend: { tipL: 'aim9', tipR: 'aim9', midL: null, midR: null, inL: null, inR: null }, // your stores in a fight
  missiles: 2,       // the enemy's AIM-9s
  resultDelay: 6,    // seconds after winning before the result comes up
  // g: the most it pulls. think: seconds between looking at you. aim: how far off its gun aim wanders (m at 1 km).
  // lockTime: seconds it holds you before firing a missile. grace: no firing for this long after a start.
  // flare: chance it notices your missile in time. react: seconds it takes to.
  skills: [
    { name: 'Rookie', g: 5, think: 0.5, aim: 22, lockTime: 3.5, grace: 12, missileRange: 2500, gunRange: 600, flare: 0.35, react: 1.8, throttleBack: false, hold: 6, sustain: 4.5, yoyo: false, moves: ['break', 'high', 'slice'] },
    { name: 'Pilot', g: 7, think: 0.25, aim: 10, lockTime: 2, grace: 7, missileRange: 3500, gunRange: 800, flare: 0.7, react: 1.0, throttleBack: false, hold: 4.5, sustain: 5.5, yoyo: true, moves: ['break', 'high', 'slice', 'reverse', 'jink'] },
    { name: 'Ace', g: 9, think: 0.1, aim: 3, lockTime: 1, grace: 3, missileRange: 4500, gunRange: 950, flare: 0.95, react: 0.5, throttleBack: true, hold: 3.5, sustain: 6, yoyo: true, moves: ['break', 'high', 'slice', 'reverse', 'jink', 'brake'] },
  ],
  // Its tactics. corner: the speed (m/s over the ground) it holds in a close fight. fast, slow: speeds
  // (m/s) above which it turns upward and below which it saves speed. patience: seconds of circling
  // with nothing gained before it tries something else. hold, sustain, moves are in each skill above:
  // seconds it holds a defensive move, the g it pulls when slow, and the moves it knows.
  tactics: { corner: 220, fast: 240, slow: 180, patience: 6 },
  cruise: { beyond: 15000, speed: 225 }, // farther off than this (metres) it holds this speed (m/s over the ground)
  floor: 700,        // the enemy pulls up so as not to go below this height over the ground
  // Near the ground it does not pull itself into a blackout: under this height, once its strain
  // (config/g-load.js) is past this, it pulls no more than g.
  careful: { height: 3000, strain: 3.5, g: 4.3 },
  avoid: { range: 200, seconds: 1.5 }, // it breaks off when this near, plus this long of closing
  burst: { fire: 0.35, rest: 1.1 },     // its cannon: seconds firing, then not
  missileGap: 9,     // seconds between its missiles
  minMissileRange: 500,
};

// Damage builds up, for both jets. Health starts at 100.
export const DAMAGE = {
  health: 100,
  round: 4,                 // one cannon hit
  missile: { kill: 0.4, hurt: [55, 85] }, // chance a missile burst destroys outright, otherwise what it takes
  engineBelow: 70, engine: 0.6,     // under this health the engine gives this share of its thrust
  controlsBelow: 45, controls: 0.6, // and the stick and pedals this share of their travel
  fireBelow: 25, burn: 2,           // on fire: health lost a second, until it comes apart
};

// Flares draw off the AIM-9, chaff the AIM-120: the chance one of them does it. A missile drawn off
// does not burst; once it loses the decoy it may find the jet again.
export const DECOY = {
  chance: 0.13,       // a flare, engine at military power, seen from the side
  chaff: 0.02,        // a chaff bundle against a radar missile: nearly useless on its own
  chaffNotch: 0.3,    // and while the jet is also flying across the missile's line of sight
  hold: 1.5,          // seconds it follows the decoy
  relock: 0.35,       // chance it then picks the jet up again, if the jet is still in front of it
  idle: 1.8, ab: 0.4, // times that with the throttle at idle, or in afterburner
  front: 1.4, rear: 0.7, // seen from the front (cooler) or from behind (hot tailpipe)
  fresh: 0.5,         // only a flare younger than this is looked at
};
