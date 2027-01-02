// The radar picture on the centre screen, laid out like the F-16's: left to right is the angle
// off the nose, bottom to top is distance. The F-18 has its own page (f18/page-radar.js), drawn
// on the same canvas, which sits on its right DDI. With the HARM picked, the F-16's screen shows that
// missile's page instead (page-harm.js), and the radar goes on working underneath.
import * as THREE from 'three';
import { CENTRE } from '../cockpit/centre-screen.js';
import { RADAR } from '../config/radar.js';
import { createRadar } from '../sim/radar.js';
import { createRadarCursor } from './radar-cursor.js';
import { tgp } from '../sim/tgp.js';
import { createTargetLock } from './target-lock.js';
import { drawHornetRadar } from '../f18/page-radar.js';
import { airframe } from '../sim/airframe.js';
import { drawSu27Radar } from '../su27/page-radar.js';
import { su27Wcs } from '../sim/su27-wcs.js';
import { armament } from '../sim/arming.js';
import { amraamCues } from '../sim/amraam-cues.js';
import { drawAmraamRadar } from './radar-amraam.js';
import { harm } from '../sim/harm.js';
import { drawHarmPage } from './page-harm.js';

const WIDE = 512, TALL = 500;
const LEFT = 36, RIGHT = 476, TOP = 98, BOTTOM = 458; // the scope itself
const GREEN = '#3f6', DIM = '#174', WHITE = '#fff', AMBER = '#fc3', RED = '#f43';

const across = (azimuth) => LEFT + ((azimuth / RADAR.azimuth + 1) / 2) * (RIGHT - LEFT);
const along = (share) => BOTTOM - share * (BOTTOM - TOP); // share of the range, 0 to 1
// Where on the picture a height on the centre screen falls (the picture is 0.147 m tall).
const beside = (y) => ((-0.0815 + 0.147 / 2 - y) / 0.147) * TALL;

export function createRadarScreen() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDE;
  canvas.height = TALL;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.147), new THREE.MeshBasicMaterial({ map: texture }));
  // Over the map picture on the centre screen. The top of the canvas is blank, behind the buttons.
  mesh.rotation.set(...CENTRE.rotation);
  mesh.position.set(0, -0.0815, 0.006).applyEuler(mesh.rotation).add(new THREE.Vector3(...CENTRE.position));

  const radar = createRadar();
  const cursor = createRadarCursor();
  const lock = createTargetLock();
  let sinceDrawn = Infinity;

  function line(x0, y0, x1, y1, color, width = 2) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  function words(text, x, y, color = GREEN, size = 32) {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px monospace`;
    ctx.fillText(text, x, y);
  }

  // What the Su-27's page and HUD show of this radar.
  const scope = () => ({
    range: radar.range(), contacts: radar.contacts(), antenna: radar.antenna(), locked: lock.id(),
    cursor: { ...cursor.at(), on: cursor.target() !== null },
  });

  const harmUp = () => airframe() === 'f16' && harm.selected();

  function draw(r) {
    if (harmUp()) {
      drawHarmPage(ctx);
      texture.needsUpdate = true;
      return;
    }
    if (airframe() === 'su27') { // its display shows the radar only with the weapons armed (su27/page-radar.js)
      drawSu27Radar(ctx, scope());
      texture.needsUpdate = true;
      return;
    }
    if (airframe() === 'f18') {
      drawHornetRadar(ctx, r, {
        range: radar.range(), contacts: radar.contacts(), antenna: radar.antenna(), locked: lock.id(),
        cursor: { ...cursor.at(), on: cursor.target() !== null },
      });
      texture.needsUpdate = true;
      return;
    }
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, WIDE, TALL);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Grid: a line every 30 degrees and every quarter of the range.
    for (let a = -30; a <= 30; a += 30) line(across(a), TOP, across(a), BOTTOM, DIM);
    for (let i = 1; i < 4; i++) line(LEFT, along(i / 4), RIGHT, along(i / 4), DIM);
    ctx.strokeStyle = GREEN;
    ctx.lineWidth = 2;
    ctx.strokeRect(LEFT, TOP, RIGHT - LEFT, BOTTOM - TOP);

    const range = radar.range();
    const miles = Math.round(range / 1852);
    const contacts = radar.contacts();
    words(radar.tws() ? 'TWS' : 'RWS', 34, beside(RADAR.modeButton)); // next to its button
    words(`${miles} NM`, WIDE / 2, 76);
    words(`TGT ${contacts.length}`, WIDE - 80, 76);
    for (const a of [-60, 0, 60]) words(String(Math.abs(a)), across(a), BOTTOM + 22);
    words(String(miles / 2), 18, along(0.5), GREEN, 24);
    // Arrows next to the two range buttons.
    words('▲', 18, beside(RADAR.rangeButtons.rangeUp));
    words('▼', 18, beside(RADAR.rangeButtons.rangeDown));

    for (const edge of radar.scan() ?? []) line(across(edge), TOP, across(edge), BOTTOM, GREEN, 3);

    // Where the antenna is pointing.
    const x = across(radar.antenna());
    line(x, TOP, x, BOTTOM, '#2a8', 3);

    for (const c of contacts) {
      const cx = across(c.azimuth), cy = along(c.range / range);
      const turn = (c.course * Math.PI) / 180;
      const bugged = radar.tws() && c.id === lock.id(), locked = !bugged && c.id === lock.id();
      ctx.fillStyle = locked ? RED : bugged ? AMBER : WHITE;
      ctx.fillRect(cx - 9, cy - 9, 18, 18);
      if (bugged) { // the F-16's ring round the bugged track
        ctx.strokeStyle = WHITE;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, 19, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (locked) {
        ctx.strokeStyle = RED;
        ctx.lineWidth = 4;
        ctx.strokeRect(cx - 17, cy - 17, 34, 34);
      }
      line(cx, cy, cx + Math.sin(turn) * 32, cy - Math.cos(turn) * 32, WHITE, 4); // its heading
      words(String(Math.round((c.altitude * 3.28084) / 1000)), cx, cy + 27, WHITE, 30); // thousands of feet
    }
    const amraam = amraamCues.info(); // with the AIM-120 picked (radar-amraam.js)
    if (amraam) drawAmraamRadar(ctx, { left: LEFT, right: RIGHT, top: TOP, bottom: BOTTOM, across, along }, amraam, contacts, range);
    // The thumbstick's circle: amber and thicker once it is on a plane.
    const at = cursor.at(), locked = cursor.target() !== null;
    ctx.strokeStyle = locked ? AMBER : GREEN;
    ctx.lineWidth = locked ? 5 : 3;
    ctx.beginPath();
    ctx.arc(across(at.x * RADAR.azimuth), along(at.y), 20, 0, Math.PI * 2);
    ctx.stroke();
    texture.needsUpdate = true;
  }

  function reset() {
    radar.reset();
    cursor.reset();
    lock.reset();
  }

  // Call every frame. active is false while the game is frozen; r: the jet's readings.
  // hand is the right controller; onStick: it is holding the stick. tapped: what was just touched.
  function update(dt, r, targets, powered, active, hand, onStick, tapped) {
    mesh.visible = powered;
    if (!powered) {
      su27Wcs.setScope(null);
      reset();
      return;
    }
    const hidden = harmUp(), touched = active && !hidden ? tapped : null; // the radar's buttons, while its page shows
    if (touched === 'rangeUp') radar.changeRange(1);
    if (touched === 'rangeDown') radar.changeRange(-1);
    if (touched === 'radarMode' && airframe() === 'f16') radar.toggleMode(); // the F-16's only
    radar.update(active ? dt : 0, r, targets, { bug: lock.id(), aim: cursor.at().x * RADAR.azimuth });
    amraamCues.scale(radar.range());
    lock.keep(radar.seen(r, targets));
    const ground = tgp.on(); // ground mode: the thumbstick is the pod's, and the air lock stays as it is
    const taken = ground || hidden; // with the HARM's page up it is that list's
    if (taken) cursor.drop();
    const snapped = cursor.update(active ? dt : 0, radar.contacts(), taken ? undefined : hand, active && onStick, radar.range());
    if (snapped !== null) lock.select(snapped); // the circle landing on a plane locks it, like B
    if (airframe() === 'su27') {
      su27Wcs.setScope(scope());
      mesh.visible = armament.master() === 'arm'; // else the navigation picture under it shows
    }
    sinceDrawn += dt;
    if (sinceDrawn < 0.05) return;
    sinceDrawn = 0;
    draw(r);
  }

  // For the helmet display. Nothing while the screen has no power (its contacts are cleared).
  return { mesh, update, reset, seen: radar.seen, lock };
}
