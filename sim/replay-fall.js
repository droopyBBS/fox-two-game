// Where a loose piece gets to after the recording stops: it falls on while the replay holds on its
// last moment, so a wing or the gear does not hang in the air. In the drawing's axes (y up), any age
// in any order. No graphics code.
const G = 9.81, DRAG = 0.05, STEP = 0.1; // the drag as world/wing-debris.js flies the pieces

// p, v: where it was and how fast, [x, y, z]. floor(x, z): the lowest it may be there.
export function createFallPath(p, v, floor) {
  const lies = p[1] <= floor(p[0], p[2]) + 0.05;
  const points = [{ x: p[0], y: p[1], z: p[2], flown: 0 }];
  const speed = lies ? [0, 0, 0] : [...v];
  let down = lies;
  function extend() {
    const last = points[points.length - 1];
    if (down) return points.push(last);
    speed[1] -= G * STEP;
    for (let k = 0; k < 3; k++) speed[k] *= 1 - DRAG * STEP;
    const next = { x: last.x + speed[0] * STEP, y: last.y + speed[1] * STEP, z: last.z + speed[2] * STEP, flown: last.flown + STEP };
    const ground = floor(next.x, next.z);
    if (next.y <= ground) { next.y = ground; down = true; }
    return points.push(next);
  }
  return {
    // { x, y, z, flown: seconds it has been in the air }.
    at(age) {
      const f = Math.max(0, age) / STEP, i = Math.floor(f), k = f - i;
      // Once it lies still the last point stands for all later ones.
      while (points.length < i + 2 && !(down && points.length > 1 && points[points.length - 1] === points[points.length - 2])) extend();
      const a = points[Math.min(i, points.length - 1)], b = points[Math.min(i + 1, points.length - 1)];
      const mix = (key) => a[key] + (b[key] - a[key]) * k;
      return { x: mix('x'), y: mix('y'), z: mix('z'), flown: mix('flown') };
    },
  };
}
