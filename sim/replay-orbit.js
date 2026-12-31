// The right stick in the replay: swings the camera around what it follows, and raises or lowers it.
// The speed is eased, so the view never starts or stops with a jerk. No graphics code.

const RAD = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// C: CRASH.orbit.
export function createOrbit(C) {
  const spot = { around: 0, raise: 0 }; // radians from the usual place
  let turning = 0, rising = 0;          // degrees a second now
  const push = (v) => Math.sign(v) * clamp((Math.abs(v) - C.deadZone) / (1 - C.deadZone), 0, 1);
  const towards = (now, wanted, most) => now + clamp(wanted - now, -most, most);
  return {
    spot,
    // x: the stick to the right, y: the stick pushed forward, both -1 to 1.
    step(dt, x, y) {
      const change = (C.speed / C.ease) * dt;
      turning = towards(turning, push(x) * C.speed, change);
      rising = towards(rising, push(y) * C.speed, change);
      spot.around += turning * RAD * dt;
      spot.raise = clamp(spot.raise + rising * RAD * dt, -C.down * RAD, C.up * RAD);
    },
    reset() { spot.around = spot.raise = turning = rising = 0; },
  };
}
