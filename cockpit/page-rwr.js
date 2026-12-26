// The warning scope's picture, after the F-16's AN/ALR-56M: your jet in the middle, nose up, each radar
// at its bearing, the dangerous ones nearer the middle. A diamond marks the worst, a square one that
// has you locked, a flashing circle one guiding a missile. New symbols blink.
import { scope } from './faces.js';
import { RWR } from '../config/bvr.js';
import { RWR_PANEL } from '../config/rwr-panel.js';

export const RWR_SIZE = [256, 256];
const GREEN = '#4dff6a';

// TGT SEP: the worst keeps its place, each other that would cover one already placed is pushed out
// towards the edge, or failing that round the scope.
function apart(symbols, list) {
  const placed = [];
  const order = list.map((t, i) => i).sort((a, b) => list[a].priority - list[b].priority);
  for (const i of order) {
    const s = symbols[i], radius = Math.hypot(s.x - 128, s.y - 128), angle = Math.atan2(s.x - 128, 128 - s.y);
    const clear = (x, y) => placed.every((o) => Math.hypot(o.x - x, o.y - y) >= RWR_PANEL.gap);
    search: for (let turn = 0; turn <= 24; turn++) {
      const a = angle + (turn % 2 ? 1 : -1) * Math.ceil(turn / 2) * (Math.PI / 12);
      for (let r = radius; r <= Math.max(radius, 104); r += 8) {
        const x = Math.round(128 + Math.sin(a) * r), y = Math.round(128 - Math.cos(a) * r);
        if (!clear(x, y)) continue;
        Object.assign(s, { x, y });
        break search;
      }
    }
    placed.push(s);
  }
  return symbols;
}

// What the picture depends on, to redraw only when it changes. flash: the blink, on or off.
// separate: TGT SEP is on.
export function rwrSymbols(list, flash, separate = false) {
  const symbols = list.map((t) => {
    const radius = 14 + (1 - t.strength) * 90; // pixels from the middle
    const angle = (t.bearing * Math.PI) / 180;
    return {
      label: t.label,
      x: Math.round(128 + Math.sin(angle) * radius),
      y: Math.round(128 - Math.cos(angle) * radius),
      shown: t.age >= RWR.pulse || flash,
      diamond: t.diamond ?? t.priority === 1, // HANDOFF moves it (sim/rwr-panel.js)
      square: t.state === 'track' || t.state === 'launch',
      circle: (t.state === 'launch' || t.state === 'missile') && flash,
    };
  });
  return separate ? apart(symbols, list) : symbols;
}

export function drawRwr(g, symbols, test = false) {
  scope()(g, 256, 256);
  g.strokeStyle = g.fillStyle = GREEN;
  g.lineWidth = 3;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 28px monospace';
  if (test) { // SYS TEST: the self test takes the picture
    ['ALR-56M', 'SYS TEST', 'GO'].forEach((words, i) => g.fillText(words, 128, 88 + i * 40));
    return;
  }
  for (const { label, x, y, shown, diamond, square, circle } of symbols) {
    if (shown) g.fillText(label, x, y + 1);
    if (diamond) {
      g.beginPath();
      g.moveTo(x, y - 27);
      g.lineTo(x + 27, y);
      g.lineTo(x, y + 27);
      g.lineTo(x - 27, y);
      g.closePath();
      g.stroke();
    }
    if (square) g.strokeRect(x - 19, y - 16, 38, 32);
    if (circle) {
      g.beginPath();
      g.arc(x, y, 30, 0, Math.PI * 2);
      g.stroke();
    }
  }
}
