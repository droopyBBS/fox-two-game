// Whether the airframe is shaking at this moment. The cannon sets it; the view and the
// controllers read it. It runs out by itself, so a pause or a crash cannot leave it stuck on.
export const vibration = { until: 0, strength: 1 }; // strength: a multiple of the cannon's shake

export const shake = (seconds = 0.12, strength = 1) => {
  vibration.until = performance.now() + seconds * 1000;
  vibration.strength = strength;
};
export const shaking = (now = performance.now()) => now < vibration.until;
