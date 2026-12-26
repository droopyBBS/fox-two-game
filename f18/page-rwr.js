// What the Hornet's standby azimuth indicator and threat lights show: your jet in the middle, nose up,
// each radar's code at its bearing in the non-lethal (outer), lethal or critical (inner) band. A
// half circle under a code: that radar is tracking you. Flashing: it is guiding a missile (or is the
// missile, 'M'), and in the critical band a line runs out towards it. No canvas is made here.
import { F18_RWR } from '../config/f18-rwr.js';

const BRIGHT = '#5dff70', DIM = '#1d6b33';
const flashing = (state) => state === 'launch' || state === 'missile';
const kindOf = (label) => F18_RWR.ground[label] ?? 'AI';

// list: from rwr.list(own). seconds: the flight's clock. Returns everything the picture and the
// lights depend on, so both redraw only when it changes.
export function f18RwrPicture(list, seconds) {
  const on = Math.floor(seconds * F18_RWR.flash) % 2 === 0;
  const lamps = { sam: false, ai: false, aaa: false, cw: false };
  const symbols = [...list].sort((a, b) => a.priority - b.priority).slice(0, F18_RWR.max).map((t) => {
    const band = F18_RWR.band[kindOf(t.label)][t.state];
    const radius = F18_RWR.bands[band] + (0.5 - t.strength) * F18_RWR.spread;
    const angle = (t.bearing * Math.PI) / 180;
    return {
      label: t.label,
      x: Math.round(128 + Math.sin(angle) * radius),
      y: Math.round(128 - Math.cos(angle) * radius),
      shown: !flashing(t.state) || on,
      tracking: t.state === 'track' || t.state === 'launch',
      line: flashing(t.state) && band === 'critical' ? Math.round(t.bearing) : null,
    };
  });
  for (const t of list) { // the lights: the kinds of radar in the lethal or critical band
    if (t.state === 'missile') continue; // a missile's own seeker: only the scope's M
    const kind = kindOf(t.label);
    if (F18_RWR.band[kind][t.state] === 'nonlethal') continue;
    const name = kind.toLowerCase();
    lamps[name] ||= t.state !== 'launch' || on; // steady while it tracks, flashing at a launch
    if (kind === 'AI' && t.state === 'launch') lamps.cw = true; // its radar is lighting you for the missile
  }
  return { symbols, lamps };
}

function line(g, x1, y1, x2, y2) {
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
}

// g: a 2d context 256 pixels square. picture: null with the receiver unpowered (the bare face).
export function drawF18Rwr(g, picture) {
  g.fillStyle = '#031208';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = DIM;
  g.lineWidth = 3;
  for (const r of F18_RWR.rings) {
    g.beginPath();
    g.arc(128, 128, r, 0, Math.PI * 2);
    g.stroke();
  }
  // Tick marks every 30 degrees in the outer part of the critical band, longer every 90.
  const edge = F18_RWR.rings[1];
  for (let a = 0; a < 360; a += 30) {
    const sin = Math.sin((a * Math.PI) / 180), cos = Math.cos((a * Math.PI) / 180);
    const from = edge - (a % 90 ? 8 : 18);
    line(g, 128 + sin * from, 128 - cos * from, 128 + sin * edge, 128 - cos * edge);
  }
  if (!picture) return;
  g.fillStyle = g.strokeStyle = BRIGHT;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 16px monospace';
  g.fillText('N', 119, 121); // display type normal, the status circle's upper left
  g.font = 'bold 32px monospace';
  for (const { label, x, y, shown, tracking, line: towards } of picture.symbols) {
    if (towards !== null) {
      const sin = Math.sin((towards * Math.PI) / 180), cos = Math.cos((towards * Math.PI) / 180);
      if (shown) line(g, x + sin * 24, y - cos * 24, x + sin * 48, y - cos * 48);
    }
    if (!shown) continue;
    g.fillText(label, x, y + 1);
    if (tracking) {
      g.beginPath();
      g.arc(x, y + 6, 21, 0.12 * Math.PI, 0.88 * Math.PI);
      g.stroke();
    }
  }
}
