// Pictures printed on the Hornet's console panels: labels, titles, dial faces and breaker walls.
// Each returns a draw(ctx, widthPx, heightPx) for the decal system (cockpit/parts.js). A panel's
// picture is laid flat: its top edge is the front (-Z), its left edge is the lower X.
import { PAPER } from './console-numbers.js';

function words(g, text, x, y, size, color = PAPER.text) {
  g.fillStyle = color;
  g.font = `bold ${Math.round(size)}px monospace`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, x, y);
}

// A round dial: tick marks over three quarters of a circle and a needle.
function dial(g, x, y, r, face) {
  g.fillStyle = '#07080a';
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = PAPER.text;
  g.lineWidth = Math.max(1, r * 0.06);
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * (0.75 + i * 0.19);
    g.beginPath();
    g.moveTo(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72);
    g.lineTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9);
    g.stroke();
  }
  g.strokeStyle = face === 'volts' ? PAPER.yellow : PAPER.text;
  g.lineWidth = Math.max(1.5, r * 0.1);
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + r * 0.5, y - r * 0.45);
  g.stroke();
}

// One panel: dark plate, an edge line, the title and the label of every control.
export function panelFace({ title, titleAt = 'fore', box, items }) {
  const [x0, x1, z0, z1] = box;
  return (g, w, h) => {
    const px = w / (x1 - x0), pz = h / (z1 - z0), size = Math.max(9, px * 0.0054);
    g.fillStyle = PAPER.panel;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = PAPER.edge;
    g.lineWidth = 2;
    g.strokeRect(1.5, 1.5, w - 3, h - 3);
    if (titleAt !== 'none') words(g, title, w / 2, titleAt === 'aft' ? h - size * 0.9 : size * 0.9, size * 0.95, PAPER.dim);
    for (const it of items) {
      const cx = (it.x - x0) * px, cz = (it.z - z0) * pz;
      if (it.k === 'd' || it.k === 'x') dial(g, cx, cz, (it.r ?? 0.015) * px, it.face);
      if (!it.label) continue;
      const lines = Array.isArray(it.label) ? it.label : [it.label];
      const below = (it.r ?? (it.k === 'kb' ? 0.014 : 0.011)) * pz + size * 0.5;
      lines.forEach((t, i) => words(g, t, cx, cz + below + i * size * 1.05, size * (i ? 0.8 : 1), i ? PAPER.dim : PAPER.text));
    }
  };
}

// A small plate with a word or two: the canopy switch and the FCS BIT switch on the walls.
export const plate = (text) => (g, w, h) => {
  g.fillStyle = PAPER.panel;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = PAPER.yellow;
  g.lineWidth = 2;
  g.strokeRect(1.5, 1.5, w - 3, h - 3);
  words(g, text, w / 2, h / 2, Math.min(h * 0.5, w / (text.length * 0.65)), PAPER.yellow);
};

// A wall of circuit breakers in labelled groups. groups: [[title, columns]], 5 rows each.
export const breakers = (groups) => (g, w, h) => {
  g.fillStyle = '#15181b';
  g.fillRect(0, 0, w, h);
  const gw = w / groups.length;
  groups.forEach(([title, cols], gi) => {
    words(g, title, gw * (gi + 0.5), h * 0.07, h * 0.055, PAPER.dim);
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < cols; c++) {
        const x = gw * gi + gw * (0.12 + (c / Math.max(1, cols - 1)) * 0.76), y = h * (0.2 + r * 0.17);
        g.fillStyle = '#0a0b0c';
        g.beginPath();
        g.arc(x, y, h * 0.052, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = (r * 5 + c + gi) % 7 ? '#c9ccd0' : PAPER.yellow;
        g.beginPath();
        g.arc(x, y, h * 0.03, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
};
