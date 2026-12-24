// Pictures for the Hornet's panels: a tiny drawing language (sizes in metres from the centre of the
// piece, y up), wear for the painted plates, and the circuit breaker wall used by consoles.js. The
// live screens are in glass.js and its page files.

export const WHITE = '#e6e6e0', GREEN = '#4be36a', AMBER = '#ffb020', RED = '#ff4a3a', DIM = '#1d4d7a', INK = '#0b0c0d';

// Item makers. Each returns (g, m) where m = { k: pixels per metre, X, Y: metres to pixels }.
export const T = (words, x, y, size, color = WHITE, align = 'center') => (g, m) => {
  g.fillStyle = color;
  g.font = `bold ${Math.max(5, Math.round(size * m.k))}px sans-serif`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(words, m.X(x), m.Y(y));
};
export const R = (x, y, w, h, color = WHITE) => (g, m) => { g.fillStyle = color; g.fillRect(m.X(x - w / 2), m.Y(y + h / 2), w * m.k, h * m.k); };
export const C = (x, y, r, color = WHITE, width = 0) => (g, m) => {
  g.beginPath();
  g.arc(m.X(x), m.Y(y), r * m.k, 0, Math.PI * 2);
  if (width) { g.strokeStyle = color; g.lineWidth = width * m.k; g.stroke(); } else { g.fillStyle = color; g.fill(); }
};
export const L = (x1, y1, x2, y2, width = 0.0008, color = WHITE) => (g, m) => {
  g.strokeStyle = color;
  g.lineWidth = Math.max(1, width * m.k);
  g.beginPath();
  g.moveTo(m.X(x1), m.Y(y1));
  g.lineTo(m.X(x2), m.Y(y2));
  g.stroke();
};
// Scuffs, dust and fine scratches on a painted plate, the same every run.
export const wear = (w, h) => (g, m) => {
  let n = Math.round((w * 1000 + h * 7000) * 13) || 1;
  const next = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const count = Math.round(w * h * 90000);
  for (let i = 0; i < count; i++) {
    g.fillStyle = next() < 0.65 ? 'rgba(190,196,200,0.13)' : 'rgba(0,0,0,0.3)';
    const size = Math.max(1, next() * 0.0014 * m.k);
    g.fillRect(m.X((next() - 0.5) * w), m.Y((next() - 0.5) * h), size, size);
  }
  g.strokeStyle = 'rgba(200,204,208,0.14)';
  g.lineWidth = 1;
  for (let i = 0; i < count / 40; i++) {
    const x = m.X((next() - 0.5) * w), y = m.Y((next() - 0.5) * h);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (next() - 0.5) * 0.014 * m.k, y + (next() - 0.5) * 0.005 * m.k);
    g.stroke();
  }
};
// A whole picture: background colour (or null to leave the surface clear), then the items.
export const sheet = (w, h, bg, items) => (g, pw, ph) => {
  const k = pw / w;
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, pw, ph); }
  const m = { k, X: (x) => pw / 2 + x * k, Y: (y) => ph / 2 - y * k };
  for (const item of items) item(g, m);
};

// A wall of circuit breakers, seen on the side walls behind the seat.
export const hornetBreakers = () => (g, w, h) => {
  fill(g, '#1a1d20', 0, 0, w, h);
  const cols = 14, rows = 9;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = w * (0.05 + (c / (cols - 1)) * 0.9), y = h * (0.08 + (r / (rows - 1)) * 0.84);
      g.beginPath(); g.arc(x, y, w * 0.022, 0, Math.PI * 2); g.fillStyle = (r * 7 + c * 3) % 11 ? '#0a0b0c' : '#555a60'; g.fill();
      g.beginPath(); g.arc(x, y, w * 0.012, 0, Math.PI * 2); g.fillStyle = (r + c) % 5 ? '#c9ccd0' : '#d8b21a'; g.fill();
    }
  }
};
