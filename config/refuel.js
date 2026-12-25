// Mid-air refuelling behind a KC-135R: metres, seconds, degrees. Envelope from public figures
// (boom 20 to 35 degrees down, 10 to each side, 6 to 18 ft out), widened a little; the rest is estimated.
// The boom's angles: elevation below level pointing aft, azimuth to the right, extension past its
// 8.5 m. Tanker places are [right, up, aft] from the boom's pivot.
export const REFUEL = {
  altitude: 6706,          // the tanker's height, about 22,000 ft
  fuel: 4000,              // pounds left at the practice start
  rate: 62,                // pounds a second: low to full in about 3 minutes
  full: 0.999,             // share of the tank that counts as full
  start: { back: 18, below: 6 }, // your socket at the practice start, behind and below the contact place

  // The racetrack it flies: two straights and two gentle left turns (bank and roll rate in degrees),
  // about 10 minutes a lap. north, east, heading: where every flight finds it, at the start of a
  // straight just west of the airfield. practiceFirst: metres the practice start flies straight
  // before the first turn (60 km is about 4.5 minutes, enough to fill up without turning).
  route: { straight: 20000, bank: 20, rollRate: 2, north: -10000, east: -6000, heading: 0, practiceFirst: 60000 },

  // The boom operator's radio. Metres and m/s unless said.
  radio: {
    autoRange: 3000,   // this near (or with the door open and the gear up) the no-microphone press talks to the boom, not the tower
    speedAt: 1000,     // inside this he gives the speed to set
    feet: [2000, 1500, 1000, 900, 800, 700, 600, 500, 400, 300, 200, 100, 90, 80, 70, 60, 50, 40, 30, 20, 10],
    // He waves you off inside `from` if you close faster than slow + far x distance, or, inside
    // lineUpFrom and still coming, you are this far off line: to the side `right` + a share of the
    // distance still behind, `high` above, `low` below, or `ahead` of the contact place. Then he
    // will not plug in until you have dropped back past `clear`.
    waveOff: { from: 300, slow: 2.5, far: 0.08, lineUpFrom: 45, right: 8, share: 0.15, high: 5, low: 15, ahead: 8, clear: 60 },
    rejoin: 150,       // after your thanks, past this distance the boom is ready for you again
  },

  boom: {
    length: 8.5, most: 6.1,               // retracted length, and how much more it can extend
    ideal: { elevation: 30, extend: 3.66 },
    ready: { elevation: 30, azimuth: 0, extend: 0 },  // held so while nobody is close
    away: { elevation: 12, azimuth: 0, extend: 0 },   // swung up out of the way after a breakaway
    // You are close, but the door is shut or your socket is not yet inside `reach` (the contact zone and a
    // little round it): held so, in and high, so it cannot swing into your canopy. margin: it never
    // moves closer to your jet than this.
    clear: { elevation: 14, azimuth: 0, extend: 0 },
    reach: { elevation: [19, 40], azimuth: 12, extend: [-1.5, 6.7] },
    margin: 0.03,
    standoff: 1.2,                        // the tip waits this far short of the socket
    turn: 15, slide: 2.5,                 // how fast the operator moves it: degrees and metres a second
    // Follows your socket inside this, within these limits of its own.
    track: { distance: 35, azimuth: 40, limits: { elevation: [15, 45], azimuth: 20 } },
    contact: { elevation: [22, 37], azimuth: 9, extend: [2, 5.2], speed: 2.5 }, // plugs in (speed: m/s against the tanker)
    envelope: { elevation: [19, 40], azimuth: 13, extend: [1.3, 6] },           // stays in
    discLight: 3,          // DISC stays lit this long, then RDY
    replug: 8,             // after your own disconnect or a breakaway, no new contact this long
    radius: 0.25,          // thickness, for bumping it: the fixed tube
    slideRadius: 0.1,      // and the thinner one that slides out of it
  },
  // While connected (sim/boom-hold.js). dead: the stick pushed less than this share of the way
  // does nothing. stick: how much gets through at full push (between the two it grows evenly). The rudder is off.
  // pull: how hard you are drawn back to the contact place. damp: how hard your speed is matched to
  // the tanker's. Raise them to be held tighter.
  hold: { dead: 0.4, stick: 0.5, pull: 2, damp: 3 },
  hardHit: 4,              // m/s against the tanker: a bump on the boom faster than this is a crash
  director: { elevation: 8, extend: 1.8, near: 12 }, // error for a full light; how near (m) they come on

  // Per jet, what takes fuel from what. socket: the receptacle in cockpit coordinates [right, up,
  // back]. knots: calibrated speed the tanker flies for it. altitude: its height for this jet, if not
  // the one above. cycleDoor: after a disconnect the DISCONNECT light stays and the boom will not plug
  // in again until the door has been shut and reopened (the real A-10). bumps: little balls that strike
  // the boom, [forward, right, down, radius] from the centre of gravity (canopy, nose, wings, fins).
  jets: {
    f16: {
      kind: 'boom', knots: 310, socket: [0, -0.265, 2.2],
      bumps: [[4.45, 0, -1.05, 0.3], [5.3, 0, -0.8, 0.4], [7, 0, 0.1, 0.5],
        [-2, 3, 0.3, 0.5], [-2, -3, 0.3, 0.5], [-3, 4.8, 0.3, 0.5], [-3, -4.8, 0.3, 0.5],
        [-6.3, 0, -3, 0.5], [-6.6, 0, -4.5, 0.4]],
    },
    // The A-10C: socket in the nose ahead of the windscreen (a10/refuel-door.js). 210 kt at 15,000 ft
    // (the flight manual's figure is 220; pilots quote about 200).
    a10: {
      kind: 'boom', knots: 210, altitude: 4572, socket: [0, -0.66, -1.95], cycleDoor: true,
      bumps: [[7.4, 0, 0.1, 0.4], [5.1, 0, -1.05, 0.35], [4.3, 0, -1.1, 0.45], [2, 0, -0.6, 0.5],
        [0, 3, 0.8, 0.5], [-0.3, 6, 0.6, 0.5], [-0.4, 8.5, 0.2, 0.4], [0, -3, 0.8, 0.5], [-0.3, -6, 0.6, 0.5], [-0.4, -8.5, 0.2, 0.4],
        [-2.5, 1.5, -0.5, 0.75], [-4.2, 1.5, -0.5, 0.75], [-2.5, -1.5, -0.5, 0.75], [-4.2, -1.5, -0.5, 0.75],
        [-7.2, 2.9, -1.6, 0.4], [-7.2, 2.9, -0.3, 0.4], [-7.2, -2.9, -1.6, 0.4], [-7.2, -2.9, -0.3, 0.4]],
    },
  },

  // The KC-135R as tubes [from, to, radius], for flying into it. Follows config/tanker-model.js.
  hull: [
    [[0, 1.5, -31], [0, 1.5, -3], 1.95], [[0, 1.8, -3], [0, 2.7, 7.5], 1.1], [[0, 0, -21], [0, 0, -11], 1.2],
    [[0, 0.3, -18], [8.2, 0.9, -14.5], 0.7], [[0, 0.3, -18], [-8.2, 0.9, -14.5], 0.7],
    [[8.2, 0.9, -14.5], [19.9, 2.3, -6.3], 0.5], [[-8.2, 0.9, -14.5], [-19.9, 2.3, -6.3], 0.5],
    [[0, 0.2, -13], [8.2, 0.8, -11.8], 0.6], [[0, 0.2, -13], [-8.2, 0.8, -11.8], 0.6],
    [[8.1, -1.45, -20.4], [8.1, -1.45, -15.7], 1.1], [[-8.1, -1.45, -20.4], [-8.1, -1.45, -15.7], 1.1],
    [[13.9, -0.55, -15.6], [13.9, -0.55, -10.9], 1.1], [[-13.9, -0.55, -15.6], [-13.9, -0.55, -10.9], 1.1],
    [[0, 2.3, 3], [6.2, 3, 7], 0.5], [[0, 2.3, 3], [-6.2, 3, 7], 0.5],
    [[0, 3.6, 2], [0, 12, 6], 0.5],
  ],
};
