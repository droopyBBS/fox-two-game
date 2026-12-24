// What happens after a crash: flames over the view, black, a replay from outside, then a restart.
// Seconds and metres. Tuned for feel.
export const CRASH = {
  fire: 0.4,       // the view goes red almost at once, then black
  black: 2,        // seconds of black screen
  replay: 3,       // seconds of flight before the crash that are replayed
  hold: 2,         // seconds the burning wreck stays in view after the replayed impact
  distance: 100,   // metres from the crash point to the replay camera
  height: 6,       // metres above the crash point (never lower than 3 m above the ground)
  follow: 6,       // how quickly the replay camera turns to keep the jet centred (higher is snappier)
  fadeIn: 0.5,     // seconds to fade from black into the replay
};
