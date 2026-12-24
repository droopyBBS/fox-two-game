// Blackout (hard pull) and redout (hard push). All estimates, to be tuned on the headset.
// "Strain" builds by one for every second spent one G past the limit, and drains below it.
export const G_LOAD = {
  blackout: {
    above: 4.5,    // G where strain starts to build
    grey: 1.5,     // strain where the view starts to grey
    tunnel: 2.5,   // strain where the edges start closing in
    black: 7,      // strain where the view is black and the stick goes limp
    wake: 4,       // once out, the stick stays limp until strain drains to this
    drain: 1.5,    // strain lost per second once the G is below the limit
  },
  redout: {
    below: -1.5,   // G where strain starts to build
    start: 1,      // strain where the view starts to redden
    full: 5,
    drain: 2,
  },
  fade: 1.5,       // fastest the view changes, share of full per second
  clamp: [-4, 10], // G outside this is a jolt, not something felt for long
};
