// The cannon. These are the M61A1 Vulcan's numbers (F-16 and F-18); another jet puts its own over them
// (config/airframes.js, `gun`), so read GUN live and give every key a jet changes a value here.
// All numbers are estimates from public figures.
export const GUN = {
  rounds: 511,          // the F-16's load of 20 mm rounds
  rate: 100,            // rounds per second (6,000 a minute)
  muzzleSpeed: 1050,    // m/s, on top of the jet's own speed
  muzzle: [4.5, -0.6, 0.0], // forward, right, down from the centre of gravity: the left side of the nose
  spread: 0.004,        // radians; each round strays this much at most (the guns shake)
  drag: 0.00022,        // per metre: a round keeps about 80 % of its speed over 1 km
  life: 3,              // seconds before a round is spent
  tracerEvery: 5,       // every this-many-th round glows
  roundRadius: 0.1,     // metres, added to the size of each ball of a jet
  health: 30,           // hits a jet takes before it comes apart (20 mm rounds, estimate)
  damage: 1,            // how much of that health one round takes
  respawn: 45,          // seconds before a shot-down jet is back in the circle
  burst: { colour: 0xffe9a0, size: 1.2, life: 0.2 }, // the flash where a round strikes, and how long it lasts
  tracer: { colour: 0xffa640, width: 0.25, streak: 0.025, most: 200 }, // glowing rounds: width m, streak = seconds of flight drawn
  // The flame and glow at the gun port. at: right, up, back from the pilot's eye (metres), just outside
  // the left side of the nose. length, width, lean (tip away from the body), glow, spill (radius of the tight glow and of the faint wide one): metres.
  // flicker: changes a second; dim, short: the least brightness and length in a flicker (0..1);
  // wobble: radians the flame rolls; hold: seconds it stays lit after the last round.
  // front: the glows turn to face you instead of facing out to the side (a gun on the centre line),
  // and the wide one sits lift metres above the port, so it shows over the nose from the seat.
  flash: { at: [-0.72, -0.95, -0.05], length: 0.9, width: 0.11, lean: 0.1, glow: 0.45, core: 0xfff0c0, colour: 0xffa040, glowColour: 0xff8a30, glowStrength: 0.9, spill: 0.65, spillStrength: 0.25, flicker: 30, dim: 0.75, short: 0.65, wobble: 0.7, hold: 0.03, front: false, lift: 0 },
  shake: { amount: 0.004, attack: 0.08, release: 0.25, buzz: 0.35, strength: 1 }, // view shake in metres at most, how fast it builds and fades (s), controller buzz 0..1; strength multiplies this gun's shake and buzz
  // The sound (audio/gun-sound.js); it buzzes at `rate`. idle: where the whirr dies away to (Hz); body: its
  // lowpass (Hz) and level; growl: level of a second buzz at twice the rate; crack: band (Hz), sharpness
  // and level of the chopped noise; top: the highest heard (Hz); loud: times volume.gun.
  sound: { idle: 25, bodyLow: 700, body: 0.7, growl: 0, crackBand: 1600, crackQ: 0.6, crack: 0.9, top: 4200, loud: 3 },
  sight: { span: 10, near: 150, far: 1800, defaultRange: 1000, ticks: [500, 1000, 1500], ring: 11 }, // the funnel: target size (m) it is drawn for, ranges drawn (m), the range the ring sits at with no lock, ticks (m), ring radius (px)
};
