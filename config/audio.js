// Sound levels and warning thresholds. Speeds in knots, heights in metres, angles in degrees.
export const AUDIO = {
  // Wind and gear come through the canopy: highs above this are cut, and the level lowered.
  // (The engine has its own canopy numbers, in engine below.)
  canopy: { cutoff: 550, level: 0.45 },
  // The engine (audio/engine-sound.js). Pairs are [at idle, at military power]; pitches and filters in Hz.
  // How loud all of it is: volume.engine; the afterburner: volume.afterburner.
  engine: {
    // Shut: highs above cutoff are lost. Open: much brighter and louder.
    canopy: { cutoff: 2600, level: 0.75, openCutoff: 9000, openLevel: 1.2 },
    lowPitch: 0.3,  // how low the pitch starts while the engine winds up, as a share of the pitch at idle
    unlit: 0.4,     // how loud a turning but unlit engine is
    // The turbine: tones at [times the pitch, share]. reheat: how much higher in full afterburner.
    whine: { pitch: [620, 1350], level: [0.045, 0.055], reheat: 0.06, parts: [[1, 1], [1.52, 0.5], [2.31, 0.25]] },
    // The core's buzz, heard through a band around `band`. detune: the second saw, so the two beat.
    drone: { pitch: [105, 235], band: [420, 700], q: 0.9, detune: 1.011, level: [0.09, 0.19] },
    // The rush of air, between bottom and top. flutter: how fast it swells (Hz), depth: how much.
    roar: { bottom: 180, top: [800, 1500], reheatTop: 600, level: [0.09, 0.43], flutter: 14, depth: 0.2 },
    rumble: { top: 220, level: [0.12, 0.37] },
    // first: share of its loudness as soon as it lights; thump: how hard it lights, times its level.
    burner: { top: 1300, level: 0.8, first: 0.7, thump: 2, flutter: 35, depth: 0.45 },
    // While you hold the talk button the engine drops to this, and stays down `hold` seconds.
    // (Radio calls and warnings leave it alone: the user's choice.)
    // At touchdown it drops to `touchdown` for `touchdownHold` seconds. Paused, it is silent.
    duck: { level: 0.3, hold: 0.3, touchdown: 0.25, touchdownHold: 1.8 },
  },
  // The warning receiver's launch sound: the missile warning played this much faster, for this many
  // seconds. All warnings share volume.rwr.
  rwr: { launchRate: 1.3, launchTime: 2 },
  // Blacking out silences everything; back: seconds to hear fully again once the view clears.
  hearing: { back: 6 },
  // Air over the canopy (volume.wind): it grows with speed to the power `curve`; brake: how much
  // more with the speed brake out.
  wind: { curve: 1, brake: 1.2 },
  // The touchdown (volume.landing), times that: the tyres' slap (how loud, the highest heard in Hz,
  // how long in seconds) and the airframe's creaks.
  landing: { slap: 7, slapTop: 2200, slapTime: 0.22, creak: 10 },
  volume: { master: 0.8, engine: 0.85, afterburner: 1, wind: 0.4, horn: 0.18, voice: 1.0, gear: 0.3, start: 0.12, radio: 1.0, eject: 0.9, landing: 0.25, gun: 0.5, missile: 1.0, crash: 0.5, breaking: 0.5, flyby: 1.0, catapult: 0.6, wreckBoom: 1.2, rwr: 0.7, refuel: 0.35, flak: 0.5 },
  stall: {
    alpha: 22, alphaKnots: 220,     // very high angle of attack while not fast
    slowKnots: 130,                 // too slow at any attitude
    steepPitch: 45, steepKnots: 200 // nose high and running out of speed
  },
  pullUp: {
    lookAhead: 12,   // seconds of flight path checked for rising ground
    climbAccel: 20,  // m/s², upward acceleration assumed in a pull over it
    landingSink: 6,  // m/s: with the gear down, slower descents are a landing, not a dive
    loadFactor: 5,   // G assumed for the recovery
    reaction: 1.5,   // seconds before the pilot starts to pull
    rollRate: 150,   // degrees per second to get wings level
    margin: 20,      // extra height kept in hand
    minSink: 5,      // no warning unless descending at least this fast, m/s
  },
};
