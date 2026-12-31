// The missions on the menu's "Missions" page. Each is a start of its own, under its name here: cold in
// the hangar, with a goal (sim/mission.js) and a briefing (mission-briefing.js).
export const MISSIONS = {
  strike: {
    jet: 'f16',                               // the only jet it can be flown in
    stores: { midL: 'gbu12', midR: 'gbu12' }, // hung on for this flight, over your own picks
    title: 'STRIKE AND RETURN',
    // The card in the cockpit, a paragraph each. The words on the radio are in config/radio.js.
    card: [
      'Destroy BOTH jet shelters at the enemy base, 33 miles north.',
      'You carry 2 GBU-12 bombs. The enemy will not defend it.',
      'Then land back on this runway.',
      'Start the jet, then call the tower to taxi.',
      'Before bombing: MASTER ARM and LASER ARM on.',
    ],
    aim: { north: 61080, east: 160 },       // where the targeting pod first looks: between the shelters
    attackRange: 20000,                     // metres from there: the card comes back with how to bomb
    attack: [
      'Touch A-G (top of the panel, under the HUD): the pod looks at the shelters.',
      'Holding the stick, tilt the right stick to put the sight on one, then let go.',
      'MASTER ARM and LASER ARM on.',
      'Hold the trigger until the bomb drops. Then do the other shelter.',
    ],
    radio: ['briefStrike1', 'briefStrike2', 'briefStrike3'],
  },
};

export const MISSION = {
  briefDelay: 1.5, // seconds after the start before the radio reads the orders
  airborne: 3,     // seconds off the ground before touching down counts as a landing
  slowedTo: 25,    // m/s: a landing is judged once you have slowed to this
  resultDelay: 3,  // seconds after that before the result card comes up
  bombWait: 45,    // seconds with no bomb left and a shelter up before saying so (the last may be falling)
  card: { width: 0.225, height: 0.18, position: [0.265, -0.16, -0.68] }, // metres, right of the HUD
};
