// The KC-135R's lights (world/tanker-lights.js). Places are metres in the tanker model's frame
// (config/tanker-model.js): right +X, up +Y, aft +Z, origin at the boom pivot. Which lights exist is
// from public accounts of the real one; their places, sizes and timing are estimates.
export const TANKER_LIGHTS = {
  // Position lights, steady: red left wingtip, green right, white tail.
  position: [
    { at: [-20.1, 2.26, -7.0], hex: 0xff2418, size: 1.4 },
    { at: [20.1, 2.26, -7.0], hex: 0x20ff60, size: 1.4 },
    { at: [0, 2.7, 8.75], hex: 0xfff6e0, size: 1.0 },
  ],
  // Red anti-collision beacons. every: seconds between flashes, lit: how long each lasts. The lower
  // one is dark while you are close (it would blind you) and comes on, fast, for a breakaway.
  beacons: { upper: [0, 3.98, -15], lower: [0, -1.34, -14.5], hex: 0xff2010, size: 1.6, every: 1.3, lit: 0.18, fastEvery: 0.3, fastLit: 0.13, fastSize: 3.2 },
  breakaway: { seconds: 8, director: 0.25 }, // how long the signal lasts; seconds the director lamps are on, then off
  quietRange: 300,  // metres from the contact place: inside this, door open, the lower beacon goes dark
  lampDay: 0.35,    // how strong the position and beacon glows are by day (1 at night)
  minAngle: 0.003, // radians: a far lamp never looks smaller than this, so you can find the tanker at night

  // The floodlights that are on at night. No real lights: the tanker's own paint is brightened in the
  // shader. Each is [x, y, z, reach] of where the light comes from, and its strength.
  flood: {
    hex: 0xfff0d2,
    airframe: [
      { from: [0, -6, -22, 20], power: 0.75 },   // belly, behind the nose wheel
      { from: [-6, -6, -18, 19], power: 0.6 },   // left wing and engines
      { from: [6, -6, -18, 19], power: 0.6 },    // right wing and engines
      { from: [0, -5, 3, 14], power: 0.7 },      // under the tail, round the boom pod
    ],
    boom: [                                      // in the boom's own frame: aft along it is +Z
      { from: [0, -2.5, 2, 9], power: 0.8 },
      { from: [0, -2.2, 8.5, 8], power: 0.9 },   // the little lamp by the end
    ],
  },
  // The glows you see where the floodlights and the boom's lamp are.
  lamps: [[-0.45, -1.05, -22.2], [0.45, -1.05, -22.2], [-0.9, -0.55, -3.4], [0.9, -0.55, -3.4]],
  lamp: { size: 0.55, glow: 0.8 },
  boomLamp: { at: [0, -0.42, 7.85], size: 0.45 },
};
