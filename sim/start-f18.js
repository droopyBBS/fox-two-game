// The F-18's cold start: what the list says and when each line is ticked off. No graphics code.
// The jet has two engines but one throttle lever: both are at IDLE together, and each one lights
// when it is being cranked at 20% RPM or more with the lever at IDLE. Figures are estimates.
export const STEPS_F18 = [
  ['BATT switch', 'ON'],
  ['APU switch', 'ON'],
  ['APU READY light', 'tap: check on'],
  ['ENG CRANK switch', 'R'],
  ['Throttles', 'IDLE at 20% RPM'],
  ['ENG CRANK switch', 'L'],
  ['Throttles', 'IDLE (left engine)'],
  ['FCS RESET button', 'tap'],
  ['L / R GEN lights', 'tap: check out'],
  ['Engine instruments', 'tap: check normal'],
];

export const APU = { seconds: 8 }; // from APU ON to the READY light, an estimate (the real one takes about 30)

// s: the start state (the right engine is s itself, the left is s.e2), start: the START numbers.
// Returns, for each line of STEPS_F18, whether it has been done.
export function readyF18(s, tapped, start) {
  const both = s.lit && s.e2.lit;
  return [
    s.battery,
    s.apu,
    tapped === 'apuReady' && s.apu && s.apuT >= 1,
    s.crank === 1 || s.lit,
    s.lit,
    s.crank === 2 || s.e2.lit,
    s.e2.lit,
    s.fcs,
    tapped === 'gens' && both && s.rpm >= start.generatorRpm && s.e2.rpm >= start.generatorRpm,
    tapped === 'gauges' && both && s.rpm >= start.idleRpm - 2 && s.e2.rpm >= start.idleRpm - 2 && s.ftit < 650,
  ];
}
