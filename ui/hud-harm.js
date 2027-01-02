// The HUD's mark for the radar the HARM has been given: a diamond in its direction with its threat code
// (a stand-in: the real symbol is not modelled), held at the edge of the glass and crossed when outside.
// POS after the code: not heard, only its place is known.
const LIMIT = { x: 0.12, top: 0.06, bottom: -0.155 }; // as the ground box (hud-ground.js)
const HALF = 20;

// pen: { px, py, text } from hud.js. cue: harm.cue() { sight: [forward, right, down], code, on, known }.
export function drawHarmCue(g, { px, py, text }, { sight: [forward, right, down], code, on, known }) {
  let x = right / Math.max(forward, 1e-3), y = -down / Math.max(forward, 1e-3);
  const inside = forward > 0 && Math.abs(x) <= LIMIT.x && y <= LIMIT.top && y >= LIMIT.bottom;
  if (!inside) {
    if (forward <= 0) [x, y] = [right * 1e3, -down * 1e3];
    const scale = Math.min(1, LIMIT.x / (Math.abs(x) || 1e-9), (y > 0 ? LIMIT.top : -LIMIT.bottom) / (Math.abs(y) || 1e-9));
    [x, y] = [x * scale, y * scale];
  }
  const cx = px(x), cy = py(y);
  g.lineWidth = 3;
  g.setLineDash(on ? [] : [6, 5]); // dashed while the radar is quiet
  g.beginPath();
  g.moveTo(cx, cy - HALF); g.lineTo(cx + HALF, cy); g.lineTo(cx, cy + HALF); g.lineTo(cx - HALF, cy);
  g.closePath();
  g.stroke();
  g.setLineDash([]);
  if (!inside) {
    g.beginPath();
    g.moveTo(cx - HALF, cy - HALF); g.lineTo(cx + HALF, cy + HALF);
    g.moveTo(cx + HALF, cy - HALF); g.lineTo(cx - HALF, cy + HALF);
    g.stroke();
  }
  text(known ? `${code} POS` : code, cx, cy + HALF + 16);
  g.lineWidth = 4;
}
