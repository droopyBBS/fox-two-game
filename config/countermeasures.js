// Chaff and flares. Counts, timing and how they fly are all estimates: tune them here.
export const CM = {
  // [chaff, flares] carried, by jet. A jet not listed gets the F-16's.
  load: { f16: [60, 60], f18: [60, 30], a10: [240, 120], su27: [48, 48] },
  // Where they leave each jet, from its centre of gravity: metres forward, to each side, down.
  from: { f16: [-5, 1.1, 0.5], f18: [-2, 0.8, 0.9], a10: [-3, 2.6, 0.6], su27: [-9, 0.4, 0] },
  program: { shots: 4, interval: 0.25 }, // one press: this many shots, each one chaff and one flare
  eject: { down: 25, side: 8 },          // m/s away from the jet
  // drag slows them (bigger stops sooner; a flare's is small, so you can watch it fall behind).
  flare: { life: 4, drag: 0.006, size: 3, colour: [1, 0.55, 0.18], smoke: 3 }, // smoke: metres between puffs
  chaff: { life: 4, drag: 0.15, bits: 14, spread: 6, size: 0.35, colour: [0.85, 0.88, 0.92] },
  gravity: 9.81,
  volume: 0.55,
};
