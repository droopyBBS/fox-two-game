// The F-16's arming switches, MASTER ARM and LASER ARM (sim/arming.js). Whether a jet has them is
// `armSwitches` in config/f16.js.
export const ARMING = {
  // What one touch does to MASTER ARM (up ARM, middle OFF, down SIMULATE): the next in this list.
  masterSteps: ['off', 'arm', 'sim'],
  // Starts with both switches off. Every other start (in the air, ready to fight) has both on.
  safeStarts: ['hangar', 'runway', 'carrier', 'challenge', 'trap', 'strike'],
  keys: { KeyN: 'masterArm', KeyP: 'laserArm' }, // desktop
  // The switches beside the gear handle (input/gear-first.js), metres. A squeeze is a switch's, not
  // the handle's, when the fingertip is within panelTip of it, or is heading at it: still up to
  // panelShort short, on a line passing within panelAim. With the grip within gearGrip of the gear
  // knob the handle always wins. Handle will not grab: lower panelAim or raise gearGrip. Reaching
  // for a switch moves the gear: the other way round.
  panelTip: 0.035,
  panelAim: 0.035,
  panelShort: 0.13,
  gearGrip: 0.05,
};
