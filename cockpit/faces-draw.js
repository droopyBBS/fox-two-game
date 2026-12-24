// The drawing tools shared by the cockpit faces (faces.js, faces-front.js).
export const WHITE = '#e6e6e0';
export const GREEN = '#4be36a';

export function text(g, words, x, y, size, color = WHITE) {
  g.fillStyle = color;
  g.font = `bold ${Math.round(size)}px monospace`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(words, x, y);
}
export function fill(g, color, x, y, w, h) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}
export function line(g, x1, y1, x2, y2, width, color = WHITE) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
}
export function circle(g, x, y, r, color, stroke) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  if (stroke) { g.strokeStyle = color; g.lineWidth = stroke; g.stroke(); }
  else { g.fillStyle = color; g.fill(); }
}
export function screw(g, x, y, r) {
  circle(g, x, y, r, '#6d7278');
  line(g, x - r * 0.6, y - r * 0.6, x + r * 0.6, y + r * 0.6, r * 0.35, '#222');
}

export const stripes = () => (g, w, h) => {
  fill(g, '#111', 0, 0, w, h);
  g.strokeStyle = '#d8b21a';
  g.lineWidth = h * 0.45;
  for (let x = -h; x < w + h; x += h * 1.1) line(g, x, h, x + h, 0, h * 0.45, '#d8b21a');
};
