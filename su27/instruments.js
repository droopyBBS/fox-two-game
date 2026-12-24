// What moves on the Su-27's round instruments: every needle (one instanced mesh, one draw call), the
// attitude indicator and the compass card of the HSI. Readings only; the faces are painted by
// dials.js. The attitude indicator is the Russian kind: the horizon drum moves only in pitch, and
// the little aeroplane rolls.
import * as THREE from 'three';
import { PANEL, GAUGES } from '../config/su27-layout.js';
import { runwayCue } from '../ui/runway-cue.js';
import { canvas2d } from './canvas.js';
import { SCALES, sweep } from './dials.js';

const RAD = Math.PI / 180;
const PITCH_SHOWN = 80; // degrees of pitch the attitude window covers

// Sky over ground with pitch lines; 1024 pixels for 180 degrees.
function drumTexture() {
  const { canvas, g, map } = canvas2d(256, 1024);
  g.fillStyle = '#5b7f95';
  g.fillRect(0, 0, 256, 512);
  g.fillStyle = '#2b2622';
  g.fillRect(0, 512, 256, 512);
  g.fillStyle = '#fff';
  g.fillRect(0, 510, canvas.width, 5);
  const per = 1024 / 180;
  g.font = 'bold 34px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let d = -80; d <= 80; d += 10) {
    if (!d) continue;
    const y = 512 - d * per;
    g.fillRect(78, y - 2, 24, 4);
    g.fillRect(154, y - 2, 24, 4);
    g.fillText(String(Math.abs(d)), 128, y);
  }
  map.repeat.set(1, PITCH_SHOWN / 180);
  return map;
}

export function createSu27Instruments() {
  const group = new THREE.Group();

  // Needles: a thin pointed blade of unit length from its centre, scaled and turned per instrument.
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.075, -0.2, 0, 0.075, -0.2, 0, 0.012, 1, 0, -0.075, -0.2, 0, 0.012, 1, 0, -0.012, 1, 0], 3));
  const list = []; // [name, x, y, z, length]
  const needle = (name, gauge, length = 0.82, z = PANEL + 0.0048) => {
    const [x, y, r] = GAUGES[gauge];
    list.push([name, x, y, z, r * length]);
  };
  needle('alpha', 'aoaG');
  needle('g', 'aoaG');
  needle('gMax', 'aoaG', 0.9, PANEL + 0.0042);
  needle('airspeed', 'airspeed');
  needle('altimeter', 'altimeter');
  needle('altimeterKm', 'altimeter', 0.4, PANEL + 0.0052);
  needle('radalt', 'radalt');
  needle('climb', 'vvi');
  needle('rpmL', 'tach');
  needle('rpmR', 'tach', 0.6, PANEL + 0.0052);
  needle('egtL', 'egtL');
  needle('egtR', 'egtR');
  needle('air', 'air');
  needle('hour', 'clock', 0.5);
  needle('minute', 'clock', 0.8, PANEL + 0.0052);
  needle('bearing', 'hsi', 0.78, PANEL + 0.0062);
  const needles = new THREE.InstancedMesh(blade, new THREE.MeshBasicMaterial({ color: 0xf2f3ee, side: THREE.DoubleSide }), list.length);
  needles.frustumCulled = false;
  list.forEach(([name], i) => needles.setColorAt(i, new THREE.Color(name === 'gMax' ? 0xee7a22 : name === 'bearing' ? 0xffd23a : 0xffffff)));
  group.add(needles);
  const where = new THREE.Object3D();
  function point(angles) {
    list.forEach(([name, x, y, z, length], i) => {
      where.position.set(x, y, z);
      where.rotation.z = -(angles[name] ?? 0) * RAD;
      where.scale.setScalar(length);
      where.updateMatrix();
      needles.setMatrixAt(i, where.matrix);
    });
    needles.instanceMatrix.needsUpdate = true;
  }

  const bars = (parts, material, [x, y], z, parent = group, offset = false) => {
    for (const [w, h, dx, dy] of parts) {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
      bar.position.set((offset ? 0 : x) + dx, (offset ? 0 : y) + dy, z);
      parent.add(bar);
    }
  };

  // The attitude indicator: the drum, the fixed yellow director bars and the rolling aeroplane.
  const [ax, ay, ar] = GAUGES.adi;
  const map = drumTexture();
  const drum = new THREE.Mesh(new THREE.CircleGeometry(ar * 0.86, 40), new THREE.MeshBasicMaterial({ map }));
  drum.position.set(ax, ay, PANEL + 0.002);
  group.add(drum);
  const yellow = new THREE.MeshBasicMaterial({ color: 0xe8b81c });
  bars([[ar * 1.1, 0.0011, 0, 0], [0.0011, ar * 1.1, 0, 0]], yellow, [ax, ay], PANEL + 0.0036);
  const plane = new THREE.Group();
  plane.position.set(ax, ay, PANEL + 0.005);
  const white = new THREE.MeshBasicMaterial({ color: 0xf4f4ef });
  bars([[ar * 0.62, 0.0024, -ar * 0.46, 0], [ar * 0.62, 0.0024, ar * 0.46, 0],
    [0.0024, ar * 0.13, -ar * 0.16, -ar * 0.06], [0.0024, ar * 0.13, ar * 0.16, -ar * 0.06],
    [ar * 0.11, ar * 0.11, 0, 0]], white, [ax, ay], 0, plane, true);
  group.add(plane);

  // The compass card of the HSI turns under a fixed aeroplane and the course arrow turns with it.
  const [hx, hy, hr] = GAUGES.hsi;
  const card = canvas2d(256, 256);
  const c = card.g;
  c.fillStyle = '#0b0c0d';
  c.fillRect(0, 0, 256, 256);
  c.translate(128, 128);
  c.strokeStyle = '#e8ebe6';
  c.fillStyle = '#e8ebe6';
  c.font = 'bold 22px sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (let a = 0; a < 360; a += 5) {
    c.save();
    c.rotate(a * RAD);
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, -126);
    c.lineTo(0, a % 10 ? -119 : -112);
    c.stroke();
    if (a % 30 === 0) c.fillText(a % 90 ? String(a / 10) : 'СВЮЗ'[a / 90], 0, -97);
    c.restore();
  }
  // The course arrow, at the runway's heading (north).
  c.fillStyle = c.strokeStyle = '#e8ebe6';
  c.lineWidth = 7;
  c.beginPath();
  c.moveTo(0, -80); c.lineTo(0, -40);
  c.moveTo(0, 40); c.lineTo(0, 80);
  c.stroke();
  c.beginPath();
  c.moveTo(0, -88); c.lineTo(-11, -68); c.lineTo(11, -68);
  c.fill();
  const dial = new THREE.Mesh(new THREE.CircleGeometry(hr * 0.93, 48), new THREE.MeshBasicMaterial({ map: card.map }));
  dial.position.set(hx, hy, PANEL + 0.002);
  group.add(dial);
  // Fixed over the card: the aeroplane, the localiser and glide slope bars and the lubber triangle.
  bars([[0.0016, hr * 0.62, 0, 0], [hr * 0.5, 0.0016, 0, hr * 0.06], [hr * 0.22, 0.0016, 0, -hr * 0.24]], white, [hx, hy], PANEL + 0.0076);
  const orange = new THREE.MeshBasicMaterial({ color: 0xee7a22 });
  bars([[0.0035, hr * 0.16, 0, hr * 0.9], [0.004, hr * 0.24, -hr * 0.99, 0], [0.004, hr * 0.24, hr * 0.99, 0]], orange, [hx, hy], PANEL + 0.0078);
  const glide = new THREE.MeshBasicMaterial({ color: 0xd8dbd4 });
  const localiser = new THREE.Mesh(new THREE.PlaneGeometry(0.0009, hr * 1.0), glide);
  const slope = new THREE.Mesh(new THREE.PlaneGeometry(hr * 1.0, 0.0009), glide);
  localiser.position.set(hx, hy, PANEL + 0.007);
  slope.position.set(hx, hy, PANEL + 0.007);
  group.add(localiser, slope);

  let gMax = 1, wasGround = true, live = false;

  // engines: { left, right } each { rpm (percent), egt (degrees) }; air: kgf/cm².
  function update(r, engines, airPressure) {
    if (r.onGround && !wasGround) live = false;
    wasGround = r.onGround;
    if (!live) { gMax = 1; live = !r.onGround; }
    gMax = Math.max(gMax, r.g);
    const cue = runwayCue(r);
    const now = new Date();
    const agl = Math.max(0, r.height - 2);
    point({
      alpha: sweep(SCALES.alpha, r.alpha), g: sweep(SCALES.g, r.g), gMax: sweep(SCALES.g, gMax),
      airspeed: sweep(SCALES.airspeed, r.knots * 1.852),
      altimeter: (r.altitude % 1000) * 0.36, altimeterKm: r.altitude / 20000 * 360,
      radalt: sweep(SCALES.radalt, agl), climb: sweep(SCALES.climb, r.climb),
      rpmL: sweep(SCALES.rpm, engines.left.rpm), rpmR: sweep(SCALES.rpm, engines.right.rpm),
      egtL: sweep(SCALES.egt, engines.left.egt), egtR: sweep(SCALES.egt, engines.right.egt),
      air: sweep(SCALES.air, airPressure),
      hour: (now.getHours() % 12) * 30 + now.getMinutes() * 0.5, minute: now.getMinutes() * 6 + now.getSeconds() * 0.1,
      bearing: cue.bearing - r.heading,
    });
    // Nose up slides the drum down. The window shows PITCH_SHOWN degrees.
    map.offset.set(0, 0.5 + r.pitch / 180 - PITCH_SHOWN / 360);
    plane.rotation.z = -r.bank * RAD;
    dial.rotation.z = r.heading * RAD;
    // The bars sit off centre by the runway's direction and the 3 degree path (a simple stand-in).
    const off = Math.max(-1, Math.min(1, cue.turn / 20));
    const path = Math.atan2(agl, Math.max(1, cue.miles * 1852)) / RAD - 3;
    localiser.position.x = hx + off * hr * 0.45;
    slope.position.y = hy - Math.max(-1, Math.min(1, path / 2)) * hr * 0.45;
  }
  point({ alpha: 215, g: 120, gMax: 120, rpmL: 60, rpmR: 60, egtL: 250, egtR: 250, radalt: 0, climb: 270, air: sweep(SCALES.air, 190) });

  return { group, update };
}
