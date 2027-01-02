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

// The score on the clipboard when a mission ends (sim/mission-score.js). Points add up to 100.
export const SCORE = {
  takeoff: 10, shelter: 25, home: 10, // the parts done
  bombs: 10,                          // all of it when every bomb dropped took out a shelter
  time: 10, quick: 600, slow: 1200,   // takeoff to stopped, seconds: all points up to quick, none from slow
  touchdown: 10, soft: 1.5, hard: 5,  // sink rate at touchdown, m/s: all points up to soft, none from hard
  // The least total for each grade, best first.
  grades: [['A+', 97], ['A', 93], ['A-', 90], ['B+', 87], ['B', 83], ['B-', 80], ['C+', 77], ['C', 73], ['C-', 70],
    ['D+', 67], ['D', 63], ['D-', 60], ['F+', 50], ['F', 30], ['F-', 0]],
};

// The clipboard the score is on. Metres, in the cockpit.
export const CLIPBOARD = {
  width: 0.24, height: 0.33,
  position: [0, -0.25, -0.46], // where it pops up (your eyes are at y -0.12)
  grab: 0.06,                  // a squeeze this near it, or pointing at it, picks it up
};
