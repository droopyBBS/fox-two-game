// The picked guided missile's word on the HUD, and whether it may show as ready to fire (LOCK, the
// seeker tone, the lock call). With none left it is EMPTY, though the radar lock stays: a missile
// still in flight may need it. No graphics code.
// seen: the jet a launch would go for, or null. cue: the word from the last step. outOfZone: the F-16's
// AIM-120 is locked but not (yet) inside its launch zone.
export function weaponLine({ type, seen, left, cue, outOfZone }) {
  if (left <= 0) return { left, cue: 'EMPTY', ready: false, tone: false };
  const ready = seen !== null;
  return { left, cue: ready && outOfZone ? 'RDY' : cue, ready, tone: ready && type === 'aim9' };
}
