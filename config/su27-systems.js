// The Su-27's cold start figures (sim/start-su27.js) and HUD choices (ui/hud-su27.js). Estimates.
export const SU27_START = {
  cutOut: 53,       // % RPM at which the starter switches itself off
  starterLimit: 50, // seconds the starter may run
  egtStart: 620,    // degrees C while starting, and at idle
  egtIdle: 420,
  lampSeconds: 2,   // how long the lamp test stays lit
};

export const SU27_HUD = {
  pitchSlope: 0.0028,  // how far the horizon line moves per degree of pitch (compressed, as a slope)
  radioBelow: 1500,    // metres above ground: below this the height is the radio altimeter's
  alphaAndG: true,     // not on the real HUD: false shows only the real symbols
};
