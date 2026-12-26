// The parked column the player can destroy: where it stands, what takes how much, and how it burns.
// Metres; north and east are from where the jet parks. All numbers are estimates.
// Health is in cannon-damage units (config/gun.js `damage`): a 20 mm round takes 1, the A-10's 30 mm takes 5.
export const GROUND_TARGETS = {
  // 5 km beyond the crest of the northern range (rangeCrest 8500), on the runway centreline, flat land.
  north: 13500, east: 0,
  // Sizes are the box a round or a blast has to reach: a Ural-4320 truck with its canvas up, and a
  // T-72 tank without its gun barrel (the barrel is drawn but cannot be hit).
  kinds: {
    truck: { length: 7.4, width: 2.5, height: 3.0, health: 12 },
    tank: { length: 7.0, width: 3.6, height: 2.3, health: 40 },
  },
  // The column: metres north and east of the spot above, heading in degrees (0 = north).
  column: [
    { kind: 'tank', north: -90, east: 0.5, heading: 2 },
    { kind: 'truck', north: -55, east: -1.0, heading: 357 },
    { kind: 'truck', north: -22, east: 0.8, heading: 1 },
    { kind: 'truck', north: 14, east: -0.4, heading: 359 },
    { kind: 'tank', north: 50, east: 1.2, heading: 355 },
    { kind: 'truck', north: 86, east: -0.6, heading: 3 },
  ],
  respawn: 180, // seconds before a destroyed one is back (longer than it burns)

  // The fire and smoke of a destroyed vehicle (world/ground-target-view.js). Sizes m, times s.
  burn: {
    time: 100, fade: 25, // how long it burns, and how long it takes to die down at the end
    flame: { every: 0.1, life: 0.8, size: 4, rise: 4 },
    smoke: { every: 0.35, life: 16, from: 3, to: 18, rise: 7, drift: 2, opacity: 0.7 },
    burst: { puffs: 16, size: 7, speed: 14, life: 1 }, // as it is destroyed
    glow: { size: 9, minAngle: 0.0012 },               // never smaller on screen than this (radians)
    charred: 0x3c3834,                                 // the paint of a burnt-out vehicle is darkened by this
    most: { smoke: 800, fire: 220 },                   // puffs at once, for the column and the enemy base together
  },
  // The dirt track they stand on, so they show up from far above.
  track: { width: 11, before: 50, after: 50, colour: 0xa8936b, rut: 0x8a7654 },
};
