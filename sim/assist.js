// Beginner mode's "some leveling": with the stick let go in the air, the wings roll level
// and, gear up, the flight path eases back to level. No graphics code.
const DEG = 180 / Math.PI;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export const ASSIST = {
  letGo: 0.03,      // stick input this small counts as let go
  rollGain: 1 / 90, // stick per degree of bank
  maxRoll: 0.35,
  pitchGain: 0.012, // stick per degree of climb or dive
  maxPitch: 0.15,
};

// input: the controls. r: sim.readings. Returns the controls to fly with.
export function level(input, r) {
  if (r.onGround || Math.abs(input.pitch) > ASSIST.letGo || Math.abs(input.roll) > ASSIST.letGo) return input;
  // Near straight up or down, bank means nothing.
  if (Math.abs(r.pitch) > 70) return input;
  const roll = clamp(-r.bank * ASSIST.rollGain, -ASSIST.maxRoll, ASSIST.maxRoll);
  // Gear down means landing: the jet must be free to sink. Banked steeply, roll first.
  let pitch = input.pitch;
  if (!input.gearDown && Math.abs(r.bank) < 60) {
    const path = Math.asin(clamp(r.climb / Math.max(r.speed, 1), -1, 1)) * DEG;
    pitch = clamp(-path * ASSIST.pitchGain, -ASSIST.maxPitch, ASSIST.maxPitch);
  }
  return { ...input, pitch, roll };
}
