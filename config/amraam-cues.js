// The F-16's AIM-120 aiming symbols (launch zone scale, steering circle, timers), on the HUD and
// the radar page. All numbers are guesses to tune. Speeds in m/s, times in seconds.
export const AMRAAM_CUES = {
  every: 0.2,        // how often the launch zone is worked out again: one of its three searches each third of it
  halvings: 11,      // how finely each search narrows the range down (11: to about 75 m)
  aeroSpeed: 250,    // Raero: the farthest it still arrives at all, going at least this fast
  killSpeed: 450,    // Rpi and Rtr: it must arrive at least this fast to have a good chance
  turnG: 5,          // Rtr: the target turns this hard away from you as you fire, then runs
  armSeconds: 2.5,   // Rmin: seconds it needs before it can hit anything
  rminFloor: 900,    // and Rmin is never nearer than this, metres
  farthest: 150000,  // the search for the longest range stops here, metres
  step: 0.25,        // step of the prediction
  asec: [0.025, 0.055], // radius of the steering circle on the HUD: at Rmin or out of range, and at its largest
  steerHold: 0.1,    // the steering dot is held this far from the middle of the HUD at most (a slope)
  shootWord: true,   // flash the word SHOOT under the circle in range (false: only the diamond and circle flash)
  splash: 3,         // seconds a flashing X stays on the target after your missile's time runs out
};
