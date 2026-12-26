// The F-16 radar page's AIM-120 symbols: the locked jet's numbers along the top, the launch zone
// scale at the right edge (drawn to the radar range), the tail on a jet your missile is after
// (flashing once the missile's seeker is on), and a flashing X when its time runs out.
import { zoneMarks, caret } from './hud-amraam.js';

const WHITE = '#fff', GREEN = '#3f6', AMBER = '#fc3', RED = '#f43';

// page: { left, right, top, bottom, across(azimuth), along(share) }. info: sim/amraam-cues.js.
export function drawAmraamRadar(g, page, info, contacts, range) {
  const { left, right, top, across, along } = page;
  const { aim, shot } = info;
  g.textBaseline = 'middle';
  g.font = 'bold 26px monospace';
  g.lineWidth = 3;

  const place = (id) => {
    const c = contacts.find((x) => x.id === id);
    return c ? { c, x: across(c.azimuth), y: along(Math.min(1, c.range / range)) } : null;
  };
  const hit = shot && place(shot.target);
  if (hit && (!shot.active || info.blink)) { // the tail, opposite to where it is heading
    const turn = (hit.c.course * Math.PI) / 180;
    const dx = -Math.sin(turn), dy = Math.cos(turn);
    g.strokeStyle = AMBER;
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(hit.x + dx * 16, hit.y + dy * 16);
    g.lineTo(hit.x + dx * 50, hit.y + dy * 50);
    g.stroke();
    g.lineWidth = 3;
  }
  const done = info.splash !== null && place(info.splash);
  if (done && info.blink) {
    g.strokeStyle = RED;
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(done.x - 22, done.y - 22); g.lineTo(done.x + 22, done.y + 22);
    g.moveTo(done.x + 22, done.y - 22); g.lineTo(done.x - 22, done.y + 22);
    g.stroke();
    g.lineWidth = 3;
  }

  if (shot) { // the same words as the HUD
    g.fillStyle = shot.state === 'LOST' ? RED : WHITE;
    g.textAlign = 'left';
    if (shot.state !== 'LOST' || info.blink) g.fillText(shot.state === 'LOST' ? 'LOST' : `${shot.state} ${Math.ceil(shot.seconds)}`, left + 8, page.bottom - 18);
  }
  if (!aim) return;

  // Aspect (tens of degrees from its tail, left or right), its heading, speed and the closure.
  g.fillStyle = WHITE;
  g.textAlign = 'center';
  const knots = (v) => Math.round(v * 1.94384);
  const closing = knots(aim.closure);
  g.fillText(`${String(aim.aspect).padStart(2, '0')}${aim.side}  ${String(Math.round(aim.heading) % 360).padStart(3, '0')}  ${knots(aim.speed)}  ${closing < 0 ? '' : '+'}${closing}K`,
    (left + right) / 2, top + 18);

  g.strokeStyle = g.fillStyle = GREEN;
  const x = right - 10;
  const y = (metres) => along(Math.min(1, Math.max(0, metres / range)));
  zoneMarks(g, x, y, 14, aim);
  g.strokeStyle = g.fillStyle = WHITE;
  g.font = 'bold 22px monospace';
  caret(g, x - 16, y(aim.range), 9, aim.closure);
}
