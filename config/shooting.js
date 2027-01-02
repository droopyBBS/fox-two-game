// When the enemy's missiles can reach you (sim/can-reach.js): the radar fight's enemy, the area's
// Su-27s, the Igla teams and the Osa all hold their fire until theirs can. Their own config distances
// (config/bvr.js, config/enemy-jets.js, config/defences.js) still cap it. All numbers are guesses to tune.
export const SHOOTING = {
  // m/s the missile must still be doing when it gets to you, if you fly straight on. Higher: they wait
  // longer and are harder to outrun (the HUD calls 450 a good chance, config/amraam-cues.js).
  arrive: 400,
  // By the "Enemy:" skill: how much of that reach you must be inside. 1: as soon as it can just get
  // there (easy to outrun). Lower: it waits for you to be deeper in.
  share: { Rookie: 0.96, Pilot: 0.92, Ace: 0.85 },
  lead: 0.12,  // and this much nearer still (a share) when you cross its nose at right angles
  every: 0.25, // seconds between working it out again
};
