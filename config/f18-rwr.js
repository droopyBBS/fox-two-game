// The F/A-18C's radar warning receiver, the AN/ALR-67(V): the standby azimuth indicator under the right
// DDI and the SAM, AI, AAA and CW lights (game/f18/rwr-scope.js, page-rwr.js). Arrangement from public
// descriptions of the DCS F/A-18C; sizes, colours and rates are estimates. Where the scope is on the
// panel: DIALS.warning in game/f18/standby.js.
import { DEFENCES } from './defences.js';

export const F18_RWR = {
  // Distance from the middle of a symbol's band, in pixels of a picture 256 across: the critical band is
  // the inner one, then lethal, then non-lethal.
  bands: { critical: 46, lethal: 79, nonlethal: 108 },
  rings: [22, 64, 96, 124], // the status circle and the outer edge of each band
  spread: 12,               // within a band, a stronger threat sits this many pixels further in
  // Which band each kind of radar is in while it searches, tracks, or guides a missile.
  band: {
    AI: { search: 'nonlethal', track: 'lethal', launch: 'critical', missile: 'critical' },
    SAM: { search: 'nonlethal', track: 'critical', launch: 'critical', missile: 'critical' },
    AAA: { search: 'nonlethal', track: 'critical', launch: 'critical', missile: 'critical' },
  },
  // Which scope labels are ground radars; any other is a fighter's (AI).
  ground: { [DEFENCES.sam.label]: 'SAM', [DEFENCES.aaa.label]: 'AAA' },
  max: 16,   // most symbols shown, the worst first
  flash: 4,  // half-blinks a second of a symbol guiding a missile, and of its light
  // The four lights, on the front of the hood above the right DDI: centres (cockpit metres) and size.
  lamps: { at: [[0.128, -0.276, -0.642], [0.155, -0.276, -0.642], [0.182, -0.276, -0.642], [0.209, -0.276, -0.642]], size: [0.024, 0.012] },
  // The real Hornet has no missile approach warner, so no heat missile ever shows on the scope. The beep
  // for one is the game's own help, as on the F-16. false: silent in the F-18, like the real jet.
  heatBeep: true,
};
