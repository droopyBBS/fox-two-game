// What the A-10's and F-18's ground HUDs share: where the pod's spot falls on the glass.
export const LIMIT = { x: 0.12, top: 0.06, bottom: -0.155 }; // where the box is held on the glass (slopes)

// sight: [forward, right, down] from the pilot's eye. Returns the slopes, held at the glass's edge,
// and whether the spot is really inside it.
export function spotOnGlass([forward, right, down]) {
  let x = right / Math.max(forward, 1e-3), y = -down / Math.max(forward, 1e-3);
  const inside = forward > 0 && Math.abs(x) <= LIMIT.x && y <= LIMIT.top && y >= LIMIT.bottom;
  if (!inside) {
    if (forward <= 0) [x, y] = [right * 1e3, -down * 1e3];
    const scale = Math.min(1, LIMIT.x / (Math.abs(x) || 1e-9), (y > 0 ? LIMIT.top : -LIMIT.bottom) / (Math.abs(y) || 1e-9));
    [x, y] = [x * scale, y * scale];
  }
  return { x, y, inside };
}
