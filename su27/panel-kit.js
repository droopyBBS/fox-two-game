// Drawing tools for the Su-27's painted faces. A sheet is one flat face whose picture is drawn in
// cockpit metres: on the front panel (x, y up), on a console (x, z, forward up), on a side wall
// (metres to the viewer's right, y). They all share one canvas (createDecals in cockpit/parts.js).
// Labels are Russian, as in the real jet. The paint is worn by wear(), the same on every run.

export const TEAL = '#76999a';   // the Soviet turquoise-grey panel paint
export const TEAL_DARK = '#5d7d80';
export const BLACK = '#17191b';
export const DIAL = '#0b0c0d';
export const INK = '#e8ebe6';
export const ORANGE = '#ee7a22';
export const RED = '#c4332a';

let seed = 27;
export const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// place: { left, right, top, bottom } in metres; on a console top and bottom are z values
// (top the forward one). at: the centre in space, rotation as three takes it. turn: lay the picture
// on its side on the shared canvas (for long narrow consoles; the caller turns the face to match).
export function sheet(decals, { left, right, top, bottom }, at, rotation, draw, density = 2600, turn = false) {
  const w = right - left, h = Math.abs(top - bottom), flip = top < bottom ? 1 : -1; // flip 1: y grows down (z)
  decals.add(turn ? h : w, turn ? w : h, (g, cw, ch) => {
    const pw = turn ? ch : cw;
    if (turn) g.transform(0, -1, 1, 0, 0, ch); // design across -> canvas up, design down -> canvas right
    const k = pw / w;
    const X = (x) => (x - left) * k, Y = (y) => (y - top) * flip * k;
    const rad = (a) => (a - 90) * Math.PI / 180; // degrees clockwise from 12 o'clock
    const c = {
      g, k, X, Y, flip,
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
      line(points, colour = INK, thick = 0.001) { // points in metres
        g.strokeStyle = colour;
        g.lineWidth = thick * k;
        g.beginPath();
        points.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
        g.stroke();
      },
      // Text `size` metres tall, centred. wide: squeeze it to this many metres.
      text(value, x, y, size, colour = INK, wide) {
        g.fillStyle = colour;
        g.font = `bold ${size * k}px Arial, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(value, X(x), Y(y), wide && wide * k);
      },
      screw(x, y, r = 0.0032) {
        c.disc(x + r * 0.15, y + flip * -r * 0.2, r * 1.25, 'rgba(0,0,0,0.45)');
        c.disc(x, y, r, '#8f999b');
        c.disc(x - r * 0.25, y - flip * -r * 0.25, r * 0.5, '#b9c1c2');
        const a = random() * Math.PI, dx = Math.cos(a) * r * 0.75, dy = Math.sin(a) * r * 0.75;
        c.line([[x - dx, y - dy], [x + dx, y + dy]], '#26383a', r * 0.32);
      },
      // Speckle, scuffs and chips in the paint over a box.
      wear(x, y, width, height, amount = 1) {
        const n = Math.round(width * height * 26000 * amount);
        for (let i = 0; i < n; i++) {
          const px = x + (random() - 0.5) * width, py = y + (random() - 0.5) * height, dark = random() < 0.6;
          c.fill(px, py, 0.0006 + random() * 0.002, 0.0005 + random() * 0.0012, dark ? 'rgba(10,20,22,0.22)' : 'rgba(215,232,230,0.2)');
        }
        for (let i = 0; i < n / 25; i++) { // chips down to the primer, mostly near the edges
          const px = x + (random() < 0.5 ? -1 : 1) * (width / 2 - random() * random() * width / 3), py = y + (random() - 0.5) * height;
          c.disc(px, py, 0.0004 + random() * 0.0011, random() < 0.5 ? 'rgba(196,200,190,0.75)' : 'rgba(30,30,28,0.6)');
        }
      },
      // A raised plate: its shadow below, a lit upper edge and a dark lower one.
      raised(x, y, width, height, colour = TEAL) {
        const down = flip; // the value of y that is one step down the picture
        c.fill(x + 0.0016, y + down * 0.0022, width, height, 'rgba(0,0,0,0.5)');
        c.fill(x, y, width, height, colour);
        c.fill(x, y - down * (height / 2 - 0.0007), width, 0.0014, 'rgba(225,240,240,0.45)');
        c.fill(x - width / 2 + 0.0006, y, 0.0012, height, 'rgba(225,240,240,0.25)');
        c.fill(x, y + down * (height / 2 - 0.0007), width, 0.0014, 'rgba(0,0,0,0.4)');
        c.fill(x + width / 2 - 0.0006, y, 0.0012, height, 'rgba(0,0,0,0.3)');
      },
      // A raised plate with screws in its corners and an optional title along the top.
      panel(x, y, width, height, title, colour = TEAL) {
        c.raised(x, y, width - 0.002, height - 0.002, colour);
        c.wear(x, y, width - 0.004, height - 0.004, 0.55);
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) c.screw(x + sx * (width / 2 - 0.0055), y + sy * (height / 2 - 0.0055), 0.0028);
        if (title) c.plate(title, x, y - flip * (height / 2 - 0.0075), 0.0062);
      },
      // White lettering on a small black plate, as on the real panels.
      plate(value, x, y, size = 0.0055, colour = INK) {
        g.font = `bold ${size * k}px Arial, sans-serif`;
        const width = g.measureText(value).width / k + size * 0.6;
        c.fill(x, y, width, size * 1.4, BLACK);
        c.text(value, x, y, size, colour);
      },
      // A dark push lamp or key with a bevel, lettered if asked.
      lamp(x, y, width, height, colour = '#232527', label, ink = '#c9ccc4') {
        c.fill(x, y, width + 0.003, height + 0.003, '#0c0d0e');
        c.fill(x, y, width, height, colour);
        c.fill(x, y - flip * (height / 2 - 0.0008), width, 0.0014, 'rgba(255,255,255,0.22)');
        c.fill(x, y + flip * (height / 2 - 0.0008), width, 0.0014, 'rgba(0,0,0,0.5)');
        if (label) c.text(label, x, y, Math.min(height * 0.5, 0.0062), ink, width * 0.9);
      },
      // A point so far (a share of r) from a dial's middle, at an angle: in pixels.
      point: (x, y, r, a, d) => [X(x) + Math.cos(rad(a)) * d * r * k, Y(y) + Math.sin(rad(a)) * d * r * k],
      // A round instrument in its eight-sided case. ticks: [from, to, step]; labels: [[angle, text]];
      // arcs: [from, to, colour].
      dial(x, y, r, { ticks, labels = [], title, title2, arcs = [], size = 0.2, plain = false } = {}) {
        if (!plain) {
          const corners = Array.from({ length: 9 }, (_, i) => {
            const a = (i + 0.5) * Math.PI / 4;
            return [x + Math.cos(a) * r * 1.22, y + Math.sin(a) * r * 1.22];
          });
          g.fillStyle = '#1b1e20';
          g.beginPath(); corners.forEach(([px, py], i) => (i ? g.lineTo(X(px), Y(py)) : g.moveTo(X(px), Y(py)))); g.fill();
          c.line(corners, '#3d4346', 0.0012);
          for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) c.screw(x + sx * r * 0.86, y + sy * r * 0.86, 0.0026);
        }
        c.disc(x, y, r, DIAL);
        for (const [from, to, colour] of arcs) {
          g.strokeStyle = colour;
          g.lineWidth = r * 0.12 * k;
          g.beginPath(); g.arc(X(x), Y(y), r * 0.9 * k, rad(from), rad(to)); g.stroke();
        }
        if (ticks) {
          g.strokeStyle = INK;
          g.lineWidth = Math.max(1, r * 0.035 * k);
          for (let a = ticks[0]; a <= ticks[1] + 0.01; a += ticks[2]) {
            g.beginPath(); g.moveTo(...c.point(x, y, r, a, 0.83)); g.lineTo(...c.point(x, y, r, a, 0.96)); g.stroke();
          }
        }
        g.fillStyle = INK;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = `bold ${r * size * k}px Arial, sans-serif`;
        for (const [a, value] of labels) g.fillText(value, ...c.point(x, y, r, a, 0.64));
        g.font = `bold ${r * 0.16 * k}px Arial, sans-serif`;
        if (title) g.fillText(title, X(x), Y(y) - r * 0.28 * k);
        if (title2) g.fillText(title2, X(x), Y(y) + r * 0.32 * k);
      },
    };
    draw(c);
  }, at, rotation, { density });
}
