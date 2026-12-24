// The GBU-12 Paveway II, a 500 lb laser-guided bomb. Metres, seconds, m/s. Length, body diameter and
// tail span follow public figures (Wikipedia, FAS, Air & Space Forces); how it flies is estimated.
export const GBU12 = {
  name: 'GBU-12',
  length: 3.27, width: 0.273, // body
  canard: 0.46,               // across the guidance fins at the front
  tail: 1.34,                 // across the tail wings once they have sprung open
  drag: 0.00006,              // share of speed lost per metre flown
  eject: 3,                   // m/s the rack pushes it downwards
  arm: 1.5,                   // seconds after release before it steers
  steer: 3.5,                 // the hardest it can turn, m/s^2: this sets how wide the "in range" window is
  gain: 3,                    // how hard it goes after a predicted miss
  steerDrag: 0.012,           // extra drag while turning (per m/s^2 of turn)
  seeker: 70,                 // degrees off its own path it can see the laser spot
  cueMiss: 4,                 // "IN RNG" when a bomb dropped now would land this near the spot
  margin: 0.25,               // the cue shuts this many seconds before the late edge of the window
  spare: 1,                   // and opens this many seconds after the early edge, so it has steering to spare
  // The jolt as it leaves the rack: how long, and how hard against the cannon's shake (1 is about 4 mm).
  shake: { seconds: 0.2, strength: 0.4 },
  cueCone: 30,                // and the target is within this many degrees of your ground track
  blast: { radius: 32, strength: 100 }, // ground-target damage: full at the bomb, none at the radius
  // What the "Bombing run" start hangs on the jet, for that flight only.
  lend: {
    f16: { midL: 'gbu12', midR: 'gbu12' },
    f18: { midL: 'gbu12', midR: 'gbu12' },
    a10: { inL: 'gbu12', inR: 'gbu12' },
  },
  // Where that start is: metres north of the parking spot (the targets are at 13,500), and height.
  start: { north: -1500, altitude: 4572 }, // 15 km short at 15,000 ft
  explosion: { flash: 45, fire: 26, smoke: 34, column: 55, ring: 70, life: 22 }, // sizes m, and seconds the smoke lasts
};
