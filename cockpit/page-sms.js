// The F-16's stores page, drawn from sim/f16-pages.js. Labels sit beside the screen's 20 buttons,
// five an edge, numbered as on the real display: 1-5 along the top, 6-10 down the right, 11-15 back
// along the bottom and 16-20 up the left. The buttons themselves do nothing in the game.
import { DISPLAYS } from '../config/displays.js';
import { WHITE, GREEN, text, fill, line } from './faces-draw.js';

export const SMS_SIZE = 512;
const S = SMS_SIZE;
const SMALL = 25, BIG = 30;
const place = (i) => S * (0.5 + (i - 2) * 0.19); // the middle of button i (0 to 4) along an edge

function box(g, x, y, w, h, color = WHITE) {
  g.strokeStyle = color;
  g.lineWidth = 3;
  g.strokeRect(x - w / 2, y - h / 2, w, h);
}

// A label beside a button. number: the button (1 to 20). boxed: highlighted.
function osb(g, number, words, boxed = false) {
  const i = (number - 1) % 5, edge = Math.floor((number - 1) / 5);
  const wide = words.length * SMALL * 0.6;
  const [x, y] = [[place(i), 22], [S - 8 - wide / 2, place(i)], [place(4 - i), S - 22], [8 + wide / 2, place(4 - i)]][edge];
  text(g, words, x, y, SMALL);
  if (boxed) box(g, x, y, wide + 8, SMALL + 6);
}

// The wing from station 1 to 9, as the pilot looks at it, on the inventory page.
function inventory(g, page) {
  text(g, page.gun, S / 2, 70, BIG);
  text(g, DISPLAYS.gunAmmo, S / 2, 102, BIG);
  text(g, page.status, S / 2, 134, BIG);
  line(g, S * 0.47, 165, S * 0.47, 440, 3, GREEN); // the fuselage
  line(g, S * 0.53, 165, S * 0.53, 440, 3, GREEN);
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
    const station = page.stations.find((s) => s.number === n);
    const side = Math.sign(n - 5);
    const x = S / 2 + side * S * 0.27;
    const y = side ? 190 + (4 - Math.abs(n - 5)) * 72 : 300; // inboard at the top, the tips at the bottom
    text(g, String(n), side ? S / 2 + side * S * 0.08 : x, side ? y : y - 28, 22, GREEN);
    if (side) line(g, S / 2 + side * S * 0.03, y, S / 2 + side * S * 0.05, y, 3, GREEN);
    text(g, station?.count ? `${station.count} ${station.code}` : '-----', x, y, BIG);
  }
}

// The missile and bomb pages: what is picked, whether it is armed, and where it hangs.
function weapon(g, page) {
  osb(g, 6, `${page.count} ${page.code}`);
  text(g, page.status, S / 2, S * 0.56, 52);
  const carrying = page.stations.filter((s) => s.carries);
  carrying.forEach((s, i) => {
    const x = S / 2 + (i - (carrying.length - 1) / 2) * 62, y = S * 0.82;
    text(g, String(s.number), x, y, 34);
    if (s.next) box(g, x, y, 42, 44);
  });
}

export function drawSms(g, page) {
  fill(g, '#02060c', 0, 0, S, S);
  if (page.mode === 'inventory') {
    osb(g, 1, 'STBY');
    osb(g, 4, 'INV', true);
    inventory(g, page);
  } else if (page.mode === 'strafe') {
    osb(g, 1, 'A-G');
    osb(g, 2, 'STRF');
    osb(g, 4, 'INV');
    text(g, page.gun, S / 2, S * 0.42, 52);
    text(g, DISPLAYS.gunAmmo, S / 2, S * 0.52, BIG);
    text(g, page.status, S / 2, S * 0.64, 52);
  } else {
    osb(g, 1, page.mode === 'ag' ? 'A-G' : 'AAM');
    if (page.mode === 'ag') {
      osb(g, 2, 'CCRP'); // released on the pod's point
      osb(g, 8, '1 SGL');
    }
    osb(g, 4, 'INV');
    weapon(g, page);
  }
  osb(g, 11, 'S-J');
  osb(g, 14, 'SMS', true);
  osb(g, 15, 'SWAP');
}
