// The time-of-day slider row on the menu: where on the row means which hour, and how it is drawn.
import { clockText } from '../world/daylight-curve.js';

const SIDE = 20;   // the row's left and right gap, canvas pixels (the same as the other rows)
const KNOB = 14;   // half the width of the handle
const CANVAS = 512;

// across: 0 (left edge of the panel) to 1 (right edge). Returns an hour, 0 to 24 in tenths.
export const hourAt = (across) => {
  const track = (across * CANVAS - SIDE - KNOB) / (CANVAS - 2 * SIDE - 2 * KNOB);
  return Math.round(Math.min(1, Math.max(0, track)) * 240) / 10;
};

export function drawSlider(g, top, rowHeight, hour, picked) {
  const left = SIDE + KNOB, width = CANVAS - 2 * SIDE - 2 * KNOB, mid = top + rowHeight / 2;
  g.fillStyle = picked ? '#2f7d46' : '#232c38';
  g.fillRect(SIDE, top + 5, CANVAS - 2 * SIDE, rowHeight - 10);
  g.fillStyle = '#ffffff55';
  g.fillRect(left, mid + 12, width, 4);
  g.fillStyle = '#fff';
  g.fillRect(left + (hour / 24) * width - KNOB / 2, mid + 4, KNOB, 20);
  g.font = '30px sans-serif';
  g.fillText(`Time of day  ${clockText(hour)}`, CANVAS / 2, mid - 10);
  g.font = '36px sans-serif';
}
