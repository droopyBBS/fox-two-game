// The long-range radar fight: the enemy's radar and your warning receiver. All numbers are guesses to
// tune after flying it (real behaviour from simulator manuals). Distances in metres, times in seconds,
// angles in degrees.
export const BVR = {
  // The enemy's radar (sim/enemy-radar.js).
  radar: {
    label: '16',            // what your warning scope calls it
    azimuth: 60, elevation: 60, // the cone it searches, either side of its nose
    range: 74080,           // it finds you this near: 40 nautical miles
    lockRange: 59264,       // and can lock you this near: 32 nautical miles
    memory: 4,              // seconds out of the cone before it forgets you
    trackMemory: 1.5,       // and before a lock drops back to searching
    // By the enemy's skill (config/fight.js). find: seconds in the cone before it sees you.
    // lock: further seconds before it locks you.
    skills: {
      Rookie: { find: 8, lock: 12 },
      Pilot: { find: 4, lock: 8 },
      Ace: { find: 2, lock: 5 },
    },
  },
};

// The notch (sim/notch.js): every pulse-Doppler radar, both jets' and a radar missile's seeker, loses a
// jet that flies roughly across its line of sight. With the threat at 3 or 9 o'clock on your warning
// scope you are in it. Speeds m/s, angle degrees, times seconds.
export const NOTCH = {
  always: false,    // false: only in fights. true: also against the circling practice jets and on ordinary flights
  nearBase: 45000,  // m: it also counts this near the enemy base (config/enemy-base.js)
  speed: 75,        // looking down at it: hidden while it closes or opens slower than this (about 20 degrees off the beam at 430 kt)
  level: 25,        // looking level or up, with no ground behind it: only this near the beam
  below: 0.5,       // "looking down": it is at least this far under the radar's level
  coast: 2,         // your radar holds a mark this long after it is hidden, then drops it and any lock
  seekerCoast: 1,   // a missile's seeker guesses this long, then has lost the jet and must search
  seekerMemory: 1.5, // once it has, it moves its aim point on this much further, then holds it still
};

// The enemy's radar missiles (sim/bandit-shot.js). It fires one when its radar has had you locked for
// `delay` seconds, you are within `range` and within `nose` degrees of its nose, the missile can reach
// you (config/shooting.js), `gap` seconds after the last one, with fewer than `most` still on their way. Nearer than minRange it uses heat missiles.
export const SHOT = {
  nose: 30,
  minRange: 4500,
  skills: {
    Rookie: { range: 27780, delay: 8, gap: 25, most: 1 }, // 15 nautical miles
    Pilot: { range: 33336, delay: 4, gap: 18, most: 1 },  // 18
    Ace: { range: 40744, delay: 2, gap: 12, most: 2 },    // 22
  },
};

// The enemy area's two Su-27s (sim/enemy-jet-radar.js): each has a radar like the one above and R-27R
// radar missiles (held on you until they hit). By the "Enemy:" skill, as SHOT above. range is the
// farthest they ever try; flying away or low, they wait until nearer (config/shooting.js).
export const AREA_JETS = {
  label: '29',        // what your warning scope calls an Su-27
  missiles: 2,        // R-27Rs each
  look: 0.2,          // seconds between checks that no hill is in the way
  skills: {
    Rookie: { range: 18000, delay: 8, gap: 25, most: 1 },
    Pilot: { range: 24000, delay: 4, gap: 18, most: 1 },
    Ace: { range: 28000, delay: 2, gap: 12, most: 1 },
  },
};

// The warning scope (sim/rwr.js, cockpit/page-rwr.js). Distance from the middle is how dangerous a
// threat is, not how far: strength 0 is the outer edge, 1 the middle.
export const RWR = {
  strength: { search: 0.15, track: 0.45, launch: 0.7, missile: 0.85 },
  nearer: 0.15,  // added on top as it comes from `far` down to nothing
  far: 148160,   // 80 nautical miles
  // Does an AIM-120-type launch give you the launch warning while it still flies on the datalink? false:
  // only the lock shows until its seeker goes active ('M'). A semi-active R-27 always warns.
  datalinkLaunch: true,
  pulse: 4,      // seconds a new symbol blinks
  forget: 6,     // seconds gone before the same threat counts as new again
};

// How the enemy fights at long range (sim/bandit-bvr.js). Metres, m/s, seconds, degrees.
export const TACTICS = {
  merge: 9000,      // nearer than this it dogfights
  visual: 9000,     // and this near it sees you with its eyes, whatever its radar says
  carry: 10,        // lost, it expects you to have flown on this long, then looks at that place
  arrive: 4000,     // this near the place with nothing found, it turns and searches
  control: 60,      // with nothing for this long, ground control gives it your position
  low: 1500,        // under this height over the ground it stops diving
  steep: 17,        // the steepest it climbs or dives after you
  beam: 25,         // it drops chaff while this near the beam
  chaffEvery: 1.2,  // a burst this often
  // speed: what it closes at. notice: chance it takes in your active missile's warning. react: seconds
  // it takes (also to your lock). crank: how far it turns off while its missile needs the lock (its radar
  // holds 60), diving crankDive. abandon: yours this near, it gives up its own shot to defend.
  // notches: it uses the notch and chaff (else it only turns away). dragBeyond: farther off than this it
  // runs from the missile rather than notch. dive: how steeply it goes down. breakAt: the last hard turn.
  // wary: locked by you nearer than this after it has shot, it turns to the notch for cold seconds, at
  // most times times a fight, again seconds apart.
  skills: {
    Rookie: { speed: 230, notice: 0.7, react: 7, crank: 0, crankDive: 0, abandon: Infinity, notches: false, dragBeyond: 0, dive: 0, breakAt: 1200, breakClimb: 0, wary: 0, cold: 0, times: 0, again: 0 },
    Pilot: { speed: 260, notice: 0.9, react: 2.5, crank: 40, crankDive: 5, abandon: 14000, notches: true, dragBeyond: Infinity, dive: 12, breakAt: 2000, breakClimb: 25, wary: 25000, cold: 10, times: 1, again: 30 },
    Ace: { speed: 290, notice: 1, react: 1, crank: 50, crankDive: 10, abandon: 11000, notches: true, dragBeyond: 13000, dive: 18, breakAt: 2500, breakClimb: 35, wary: 32000, cold: 14, times: 2, again: 25 },
  },
};

// The short helper lines (sim/helper-calls.js): how long one stays, and how many at once.
export const HELPER = { seconds: 4, most: 2 };
