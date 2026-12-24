// What the Hornet's display pages share: the green of the glass, lines and words, and the labels
// beside the 20 push buttons. Pages are drawn on a square canvas of SIZE pixels.
import { OSB, DDU } from './panel-numbers.js';

export const SIZE = 512;
export const GREEN = '#52f27a', DIM = '#1f7a3c', BLACK = '#020604';
const STEP = (OSB / DDU.active) * SIZE; // pixels between two buttons

export function line(g, x0, y0, x1, y1, width = 2.5, color = GREEN) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.stroke();
}

export function words(g, text, x, y, size = 24, align = 'center', color = GREEN) {
  g.fillStyle = color;
  g.font = `bold ${size}px monospace`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(text, x, y);
}

export function box(g, x, y, w, h, width = 2.5, color = GREEN) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.strokeRect(x - w / 2, y - h / 2, w, h);
}

// Where button n (1 to 20) has its label. The Hornet counts clockwise from the bottom of the left
// side: 1-5 left (upwards), 6-10 top (rightwards), 11-15 right (downwards), 16-20 bottom (leftwards).
export function osb(n) {
  const side = Math.floor((n - 1) / 5), off = (((n - 1) % 5) - 2) * STEP, mid = SIZE / 2;
  if (side === 0) return { x: 10, y: mid - off, align: 'left' };
  if (side === 1) return { x: mid + off, y: 34, align: 'center' };
  if (side === 2) return { x: SIZE - 10, y: mid + off, align: 'right' };
  return { x: mid - off, y: SIZE - 18, align: 'center' };
}

// names: { button number: word }. Words on the sides are written one letter under another.
// top: where the top row's words sit, lower on a screen that is looked down on more steeply.
export function labels(g, names, top = 34) {
  for (const [n, name] of Object.entries(names)) {
    const { x, y, align } = osb(Number(n));
    if (align === 'center') { words(g, name, x, y < SIZE / 2 ? top : y, 21); continue; }
    const tall = 19, first = Math.max(14, y - ((name.length - 1) * tall) / 2); // a long word at the top button stays on the glass
    [...name].forEach((letter, i) => words(g, letter, x + (align === 'left' ? 5 : -5), first + i * tall, 19));
  }
}
