// The enemy area: a base in a dry valley far north of home. Shared by the ground (what stands there
// and how it is destroyed) and the enemy jets (where they come from). Metres; north and east are from
// where your jet parks; headings in degrees (0 = north). All numbers are guesses to tune.
export const ENEMY_BASE = {
  north: 60000, east: 0,        // the middle of the base. The land there is flat, at height 0.
  flat: { north: 3500, east: 3000 }, // flat at least this far either way of the middle

  // Runs north and south. Enemy jets take off southward, towards you, from its north end.
  runway: { north: 60000, east: 0, length: 2400, width: 45 },

  // One jet in each shelter, nose towards the runway (heading 270: facing west). The door is open.
  // width: across the door, length: front to back, height: at the top of the roof.
  hangarSize: { width: 20, length: 26, height: 8 },
  hangars: [
    { north: 61120, east: 160, heading: 270 },
    { north: 61040, east: 160, heading: 270 },
  ],

  // What shoots back: anti-aircraft guns, teams with shoulder-fired heat missiles, one radar launcher.
  defences: [
    { kind: 'aaa', north: 61500, east: -250 },
    { kind: 'aaa', north: 60000, east: 450 },
    { kind: 'aaa', north: 58500, east: -250 },
    { kind: 'manpad', north: 58200, east: 500 },
    { kind: 'manpad', north: 60400, east: -600 },
    { kind: 'sam', north: 62000, east: 700 },
  ],

  wakeRange: 20000,             // the jets scramble when you come this near the middle
  // The menu start short of the base: in level flight, heading north.
  start: { north: 30000, east: 0, altitude: 3000, speed: 220 },

  // ---- What stands there (sim/ground-targets.js, world/enemy-base-view.js) ----
  // Sizes m (length is along the heading). Health is in cannon-damage units: a 20 mm round takes 1, the
  // A-10's 30 mm takes 5, a GBU-12 takes up to 100 (config/gbu12.js blast). fire: how big it burns.
  kinds: {
    shelter: { length: 26, width: 20, height: 8, health: 80, fire: 2.2 },
    aaa: { length: 6.6, width: 3.1, height: 2.8, health: 20, fire: 1 },
    manpad: { length: 5, width: 5, height: 1.8, health: 4, fire: 0.5 },
    sam: { length: 9.2, width: 2.8, height: 4.2, health: 16, fire: 1.2 },
  },
  defenceHeading: 180, // they face south, where you come from

  // A shelter's solid pieces, for rounds, bombs and crashing into it, in its own axes: [back, front,
  // left, right, bottom, top]. The front (the door) is open. world/enemy-shelter-model.js draws the same.
  shelterParts: [
    [-13, 13, -10, -8.4, 0, 4.6], [-13, 13, 8.4, 10, 0, 4.6], // walls
    [-13, 13, -9.5, -6.2, 4.6, 6.5], [-13, 13, 6.2, 9.5, 4.6, 6.5], // shoulders of the arch
    [-13, 13, -8, 8, 6.5, 8], // roof
    [-13, -12, -8.4, 8.4, 0, 6.5], // back wall
    [12.2, 13, -15, -10, 0, 6], [12.2, 13, 10, 15, 0, 6], // the two door leaves, slid open
  ],
  rubbleParts: [[-12, 12, -9, 9, 0, 2.2]], // what is left of one

  // Buildings, to look at. Solid to fly into, not destroyable. length is north to south, width east to west.
  buildings: [
    { kind: 'tower', north: 60550, east: 170, length: 9, width: 9, height: 17 },
    { kind: 'barrack', north: 60480, east: 240, length: 36, width: 11, height: 5 },
    { kind: 'barrack', north: 60420, east: 240, length: 36, width: 11, height: 5 },
    { kind: 'store', north: 60650, east: 220, length: 24, width: 18, height: 7 },
    { kind: 'tank', north: 59700, east: 230, length: 12, width: 12, height: 6 },
    { kind: 'tank', north: 59680, east: 248, length: 12, width: 12, height: 6 },
  ],

  // Paved: from each shelter's door west to a taxiway running north, then west onto the runway's north end.
  taxi: { east: 90, north: 61190, width: 16 },

  // Only a bomb wrecks the runway: one going off on it, or this near its edge. Crater radius m.
  crater: { reach: 4, radius: 9, most: 6 },

  // A destroyed base object burns this long (s) and then dies down over `fade` seconds.
  burn: { time: 900, fade: 120 },

  // The land turns from green to dry brown between these distances north (the edge wanders).
  dry: { from: 22000, full: 40000 },
  flatBlend: 1500, // how far beyond the flat area the hills take to rise to full height
};

// Winning the area (sim/area-goal.js). Seconds: before the AREA CLEAR result comes up; between progress
// notes; with no GBU-12 left and the runway whole before saying so (the last bomb may still be falling).
export const AREA_GOAL = { resultDelay: 6, noteGap: 2.5, bombWait: 45 };
