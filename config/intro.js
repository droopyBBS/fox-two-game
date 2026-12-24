// The opening scene: you float in the sky and an F-16 roars past from behind. Numbers are estimates.
export const INTRO = {
  altitude: 3048,   // metres, where you float
  wait: 1.5,        // seconds of quiet before the jet appears
  behind: 1100,     // metres behind you where it first shows
  speed: 320,       // metres per second, about 620 knots
  side: 22,         // metres to your right when it passes
  above: 6,         // metres above your eye
  afterPass: 2.5,   // seconds after it passes until the menu pops up
  rollDelay: 0.4,   // it rolls once after passing: when it starts, and how long it takes
  rollTime: 1.8,
  soundWait: 5,     // seconds the opening waits for sound to be switched on by a first press
  gone: 25,         // seconds after it appeared that it is taken away
};
