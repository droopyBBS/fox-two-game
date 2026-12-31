// The menu's rows that are two buttons side by side: the anti stick drift row and the loadout rows.
import { loadout } from '../sim/loadout.js';
import { STATION_NAMES, STATION_SIDES, STORE_NAMES } from '../config/loadout.js';
import { MENU } from './menu-layout.js';

// Anti stick drift row: two buttons side by side. Red while that stick is stopped.
export function drawSplit(g, width, item, row, top, { selected, half, stopped }) {
  if (item.stations) { drawStores(g, width, item, row, top, { selected, half }); return; }
  const wide = (width - 40) / 2;
  g.font = '28px sans-serif';
  ['left', 'right'].forEach((side, k) => {
    const off = stopped(side);
    const picked = row === selected && k === half;
    g.fillStyle = off ? (picked ? '#b03a3a' : '#7d2f2f') : picked ? '#2f7d46' : '#232c38';
    g.fillRect(20 + k * wide + (k ? 3 : 0), top + 5, wide - 3, MENU.rowHeight - 10);
    g.fillStyle = '#fff';
    const name = side === 'left' ? 'Left' : 'Right';
    g.fillText(off ? `${name}: STOPPED` : `Stop ${side} stick`, 20 + (k + 0.5) * wide, top + MENU.rowHeight / 2);
  });
  g.font = '36px sans-serif';
}

// A row of words, not a button: why a mission ended, on up to two lines.
export function drawNote(g, width, text, top) {
  g.font = '24px sans-serif';
  const rows = [''];
  for (const word of text.split(' ')) {
    const longer = rows.at(-1) ? `${rows.at(-1)} ${word}` : word;
    if (rows.at(-1) && g.measureText(longer).width > width - 40) rows.push(word);
    else rows[rows.length - 1] = longer;
  }
  rows.forEach((row, i) => g.fillText(row, width / 2, top + MENU.rowHeight / 2 + (i - (rows.length - 1) / 2) * 28));
  g.font = '36px sans-serif';
}

// A loadout row: one button per wing, showing what hangs there.
function drawStores(g, width, item, row, top, { selected, half }) {
  const wide = (width - 40) / 2;
  g.font = '25px sans-serif';
  item.stations.forEach((station, k) => {
    const store = loadout.fitted(station);
    const fits = loadout.stations().find((x) => x.id === station)?.twin;
    const twin = item.adapters && loadout.twin(station);
    const picked = row === selected && k === half;
    const fixed = item.fixed?.[station];
    g.fillStyle = picked ? '#2f7d46' : fixed ? '#161b22' : item.adapters ? (twin ? '#5a4a2d' : fits ? '#232c38' : '#161b22') : store ? '#2d4a63' : '#232c38';
    g.fillRect(20 + k * wide + (k ? 3 : 0), top + 5, wide - 3, MENU.rowHeight - 10);
    g.fillStyle = '#fff';
    const here = loadout.stations().some((x) => x.id === station); // the A-10 has no wingtip or inner stations
    const text = item.adapters ? (fits ? (twin ? 'twin x2' : 'single') : 'F-18 only') : fixed ?? (here ? STORE_NAMES[store] ?? 'empty' : 'none');
    const label = item.names?.[k] ?? `${STATION_NAMES[item.id]} ${(STATION_SIDES[item.id] ?? ['L', 'R'])[k]}`;
    g.fillText(`${label}: ${text}`, 20 + (k + 0.5) * wide, top + MENU.rowHeight / 2);
  });
  g.font = '36px sans-serif';
}
