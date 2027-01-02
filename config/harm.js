// The AGM-88C HARM, the anti-radar missile: what it looks like and how it hangs on the F-16's inner
// stations (3 and 7) under its LAU-118 launcher. Metres. Length, body diameter and wing span are
// public figures; the fin outlines and section places are read off a published side drawing and
// photos; the rest are estimates. Seeker numbers are here too; flight numbers are in config/missile.js.
// `d` is metres back from the nose tip, `out` is metres out from the missile's centre line.
export const HARM = {
  name: 'AGM-88',
  code: 'AG88',       // the F-16 stores page's code for it (estimate)
  length: 4.17,
  width: 0.254,       // body diameter
  // The moving wings at mid body (span 1.13) and the fixed tail fins: outlines as [d, out], four of
  // each in an X.
  wing: [[1.68, 0.118], [1.74, 0.175], [1.915, 0.355], [2.025, 0.565], [2.10, 0.565], [2.10, 0.118]],
  tail: [[3.66, 0.118], [3.82, 0.34], [4.17, 0.34], [4.155, 0.118]],
  // On the jet: metres below the station point (it hangs under its own launcher), and metres
  // ahead of it.
  hang: 0.17,
  ahead: 0.45,
  // The LAU-118 launcher: from and to as d along the missile, its width and height, and its top
  // above the station point.
  launcher: { from: 1.8, to: 3.65, width: 0.1, height: 0.14, top: 0.11, color: 0x8b939b, dark: 0x3f464d },
  // The seeker as a sensor (HAS), all estimates: how far it hears a radar (metres), how far off the
  // nose it looks, sideways and up or down (degrees), how often it checks that no hill is in the way,
  // and how long after a radar is no longer heard it drops to a known position, POS (seconds).
  seeker: { range: 100000, azimuth: 60, elevation: 60, look: 0.25, memory: 3 },
  // A known-position shot (the real missile's POS mode): an enemy radar's place is known, so it stays on
  // the list while it is not heard and can still be fired at. This near (metres) and within this angle
  // of the nose (degrees, sideways and down together; much over 65 the missile cannot turn onto it).
  // Guesses. The missile gets about 30 to 40 km from low down, 60 km from 10,000 m.
  known: { range: 50000, cone: 60 },
  // The enemy radars it can tell apart, by the kind of defence (config/defences.js, whose `label` is
  // the threat code: "A" and "8"). The Igla teams have no radar.
  radars: { aaa: { name: 'ZSU-23' }, sam: { name: 'SA-8' } },
  // The pretend crews' answer (sim/harm-crews.js), all guesses to tune. chance: the share of launches
  // after which the crew flown at switches its radar off. delay: seconds from the launch until it does
  // (least, most). back: how long it stays off once no HARM is coming (seconds, least, most). A HARM that
  // has lost its radar comes down up to `miss` metres from it, and destroys the unit only within `kill`
  // metres: about kill / miss of them still hit.
  crews: { chance: 1 / 3, delay: [2, 4], back: [20, 40], miss: 60, kill: 20 },
  // Its own launch sounds (audio/missile-sound.js, missileBang), by ear and not yet heard on the headset.
  // gain: loudness; high to low: the filter closing over decay seconds (Hz); from and attack: it first
  // opens from `from` up to `high` while it swells, in attack seconds; thump: the deep knock under it;
  // clack: a short metal knock (pitch Hz, loudness, seconds); crackle: flutter (times a second, depth 0..1).
  // launch: it lets go and slides off the rail. ignite: the motor lights (MISSILES.harm.drop later).
  sound: {
    launch: { gain: 2.1, from: 600, attack: 0.15, high: 5000, low: 1200, decay: 0.6, clack: { hz: 1500, gain: 4, time: 0.07 } },
    ignite: { gain: 2.8, low: 350, high: 7000, decay: 2.8, thump: 1.8, crackle: { hz: 37, depth: 0.45 } },
  },
  // The list on the centre screen: each row's share of the cursor's travel.
  rowShare: 0.15,
};
