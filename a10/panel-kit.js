// Drawing tools for the A-10's painted panel faces. A sheet is one flat face whose picture is drawn
// in cockpit metres: on the front panel (x, y up), on a console (x, z, forward up). They all share
// one canvas (createDecals in cockpit/parts.js).

export const INK = '#e4e7e8';
export const PLATE = '#17191b';
export const DIAL = '#0a0b0c';

// place: { left, right, top, bottom } in cockpit metres; on a console top and bottom are z values
// (top the forward one). at: the centre in space, rotation as three takes it.
export function sheet(decals, { left, right, top, bottom }, at, rotation, draw, density = 2600) {
  const w = right - left, h = Math.abs(top - bottom), flip = top < bottom ? 1 : -1; // flip 1: y grows down (z)
  decals.add(w, h, (g, pw, ph) => {
    const k = pw / w;
    const X = (x) => (x - left) * k, Y = (y) => (y - top) * flip * k;
    const c = {
      g, k, X, Y,
      fill(x, y, width, height, colour) { // centred
        g.fillStyle = colour;
        g.fillRect(X(x) - width * k / 2, Y(y) - height * k / 2, width * k, height * k);
      },
      frame(x, y, width, height, colour = INK, thick = 0.0008) {
        g.strokeStyle = colour;
        g.lineWidth = thick * k;
        g.strokeRect(X(x) - width * k / 2, Y(y) - height * k / 2, width * k, height * k);
      },
      disc(x, y, r, colour) {
        g.fillStyle = colour;
        g.beginPath(); g.arc(X(x), Y(y), r * k, 0, Math.PI * 2); g.fill();
      },
      // Text `size` metres tall, centred.
      text(value, x, y, size, colour = INK) {
        g.fillStyle = colour;
        g.font = `bold ${size * k}px sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(value, X(x), Y(y));
      },
      screw(x, y) {
        c.disc(x, y, 0.0028, '#6d7175');
        c.fill(x, y, 0.004, 0.0007, '#222');
      },
      // A black panel with screws in its corners and an optional title along the top.
      panel(x, y, width, height, title) {
        c.fill(x, y, width, height, PLATE);
        c.frame(x, y, width, height, '#050505', 0.0016);
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) c.screw(x + sx * (width / 2 - 0.0045), y + sy * (height / 2 - 0.0045));
        if (title) c.text(title, x, y - flip * (height / 2 - 0.0065), 0.006);
      },
      // Yellow and black hazard stripes.
      stripes(x, y, width, height) {
        g.save();
        g.beginPath(); g.rect(X(x) - width * k / 2, Y(y) - height * k / 2, width * k, height * k); g.clip();
        c.fill(x, y, width, height, '#e0b416');
        g.strokeStyle = '#111';
        g.lineWidth = 0.004 * k;
        for (let d = -width; d < width + height; d += 0.009) {
          g.beginPath(); g.moveTo(X(x) + d * k, Y(y) - height * k); g.lineTo(X(x) + (d - height * 2) * k, Y(y) + height * k); g.stroke();
        }
        g.restore();
      },
      // A printed round dial face. Angles in degrees clockwise from 12 o'clock.
      // ticks: [from, to, step]; labels: [[angle, text]]; arc: [from, to, colour].
      dial(x, y, r, { ticks, labels = [], title, title2, arcs = [], size = 0.23 } = {}) {
        const rad = (a) => (a - 90) * Math.PI / 180;
        c.disc(x, y, r, DIAL);
        for (const [from, to, colour] of arcs) {
          g.strokeStyle = colour;
          g.lineWidth = r * 0.11 * k;
          g.beginPath(); g.arc(X(x), Y(y), r * 0.92 * k, rad(from), rad(to)); g.stroke();
        }
        const point = (a, d) => [X(x) + Math.cos(rad(a)) * d * r * k, Y(y) + Math.sin(rad(a)) * d * r * k];
        if (ticks) {
          g.strokeStyle = INK;
          g.lineWidth = Math.max(1, r * 0.035 * k);
          for (let a = ticks[0]; a <= ticks[1] + 0.01; a += ticks[2]) {
            g.beginPath(); g.moveTo(...point(a, 0.82)); g.lineTo(...point(a, 0.95)); g.stroke();
          }
        }
        g.fillStyle = INK;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = `bold ${r * size * k}px sans-serif`;
        for (const [a, value] of labels) g.fillText(value, ...point(a, 0.63));
        g.font = `bold ${r * 0.17 * k}px sans-serif`;
        if (title) g.fillText(title, X(x), Y(y) - r * 0.27 * k);
        if (title2) g.fillText(title2, X(x), Y(y) + r * 0.3 * k);
      },
    };
    draw(c);
  }, at, rotation, { density });
}
