// What moves on the A-10's instruments: every needle (one instanced mesh, one draw call), the
// attitude ball and its standby, the compass card, the standby compass and the angle-of-attack
// lamps beside the HUD. Readings only; the faces are painted by dials.js.
import * as THREE from 'three';
import { PANEL, GAUGES, ENGINE, BOW, ON_SPEED } from '../config/a10-layout.js';
import { runwayCue } from '../ui/runway-cue.js';
import { SCALES, sweep } from './dials.js';
import { canvasFace, words } from './labels.js';

const RAD = Math.PI / 180;
const PITCH_SHOWN = 80; // degrees of pitch the attitude ball's window covers

// Sky over ground with pitch lines; 1024 pixels for 180 degrees.
function ballTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 1024;
  const g = canvas.getContext('2d');
  g.fillStyle = '#8d9499';
  g.fillRect(0, 0, 256, 512);
  g.fillStyle = '#17181a';
  g.fillRect(0, 512, 256, 512);
  g.fillStyle = '#fff';
  g.fillRect(0, 510, 256, 5);
  const per = 1024 / 180;
  for (let d = -80; d <= 80; d += 10) {
    if (!d) continue;
    const y = 512 - d * per;
    g.fillStyle = d > 0 ? '#14171a' : '#e4e7e8';
    g.fillRect(96, y - 2, 64, 4);
    g.font = 'bold 30px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(Math.abs(d)), 68, y);
    g.fillText(String(Math.abs(d)), 188, y);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.repeat.set(1, PITCH_SHOWN / 180);
  return map;
}

export function createA10Instruments() {
  const group = new THREE.Group();

  // Needles: a thin pointed blade of unit length from its centre, scaled and turned per instrument.
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.07, -0.18, 0, 0.07, -0.18, 0, 0.012, 1, 0, -0.07, -0.18, 0, 0.012, 1, 0, -0.012, 1, 0], 3));
  const list = []; // [name, x, y, z, length]
  const needle = (name, [x, y, r], length = 0.82, z = PANEL + 0.0045) => list.push([name, x, y, z, r * length]);
  needle('airspeed', GAUGES.airspeed);
  needle('climb', GAUGES.climb);
  needle('altimeter', GAUGES.altimeter);
  needle('altimeterK', GAUGES.altimeter, 0.45);
  needle('aoa', GAUGES.aoa);
  needle('course', GAUGES.hsi, 0.7, PANEL + 0.006);
  for (const name of ['hydLeft', 'hydRight']) needle(name, GAUGES[name]);
  needle('fuelL', GAUGES.fuel);
  needle('fuelR', GAUGES.fuel, 0.62);
  ENGINE.names.forEach((row, i) => row.forEach((name, j) => needle(name, [ENGINE.columns[j], ENGINE.rows[i], ENGINE.radius])));
  list.push(['g', BOW.gMeter[0], BOW.gMeter[1], BOW.gMeter[2] + BOW.box[2] / 2 + 0.0025, BOW.dial * 0.82]);
  const needles = new THREE.InstancedMesh(blade, new THREE.MeshBasicMaterial({ color: 0xf2f3f0, side: THREE.DoubleSide }), list.length);
  needles.frustumCulled = false;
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

  // Attitude balls, the big one and the standby, sharing one picture.
  const map = ballTexture();
  const skin = new THREE.MeshBasicMaterial({ map });
  const balls = ['adi', 'standby'].map((name) => {
    const [x, y, r] = GAUGES[name];
    const ball = new THREE.Mesh(new THREE.CircleGeometry(r * 0.93, 32), skin);
    ball.position.set(x, y, PANEL + 0.002);
    group.add(ball);
    // The little aeroplane and, on the big one, the yellow guidance bars.
    const mark = new THREE.MeshBasicMaterial({ color: 0xe8c21c });
    for (const [w, h, dx] of [[0.4, 0.045, -0.42], [0.4, 0.045, 0.42], [0.08, 0.08, 0]]) {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(r * w, r * h), mark);
      bar.position.set(x + r * dx, y, PANEL + 0.0035);
      group.add(bar);
    }
    return ball;
  });

  // The compass card of the HSI turns under a fixed aeroplane.
  const [hx, hy, hr] = GAUGES.hsi;
  const card = canvasFace(hr * 1.86, hr * 1.86, 256, 256);
  const c = card.g;
  c.fillStyle = '#0a0b0c';
  c.fillRect(0, 0, 256, 256);
  c.translate(128, 128);
  for (let a = 0; a < 360; a += 10) {
    c.save();
    c.rotate(a * RAD);
    c.fillStyle = '#e4e7e8';
    c.fillRect(-1.5, -126, 3, a % 30 ? 10 : 18);
    if (a % 30 === 0) words(c, ['N', '3', '6', 'E', '12', '15', 'S', '21', '24', 'W', '30', '33'][a / 30], 0, -90, 24, '#e4e7e8');
    c.restore();
  }
  card.map.needsUpdate = true;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(hr * 0.93, 32), card.material);
  disc.position.set(hx, hy, PANEL + 0.002);
  group.add(disc);
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const [w, h, dy] of [[0.035, 0.34, 0], [0.3, 0.035, 0.04], [0.14, 0.035, -0.12]]) {
    const part = new THREE.Mesh(new THREE.PlaneGeometry(hr * w, hr * h), white);
    part.position.set(hx, hy + hr * dy, PANEL + 0.007);
    group.add(part);
  }

  // Standby compass: a window showing the heading in tens, in the box right of the HUD.
  const compass = canvasFace(0.044, 0.02, 160, 72);
  compass.mesh.position.set(BOW.compass[0], BOW.compass[1], BOW.compass[2] + BOW.box[2] / 2 + 0.001);
  group.add(compass.mesh);
  let shown = null;

  // Angle of attack indexer: slow (top), on speed (middle), fast (bottom). Lit with the gear down.
  const lampColours = [0xff4030, 0x35ff60, 0xffc030];
  const lamps = lampColours.map((colour, i) => {
    const shape = i === 1 ? new THREE.TorusGeometry(0.0055, 0.0016, 6, 16) : new THREE.CircleGeometry(0.0065, 3, i ? Math.PI / 2 : -Math.PI / 2);
    const lamp = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ color: 0x151515 }));
    lamp.position.set(BOW.indexer[0], BOW.indexer[1] + (1 - i) * 0.015, BOW.indexer[2] + 0.0118);
    group.add(lamp);
    return lamp;
  });

  let fuel = 1, powered = false, last = -Infinity;
  const angles = {};

  // r: the readings, with what ui/flight-data.js adds. Every frame for the ball; needles 30 a second.
  function update(r, startup, now = performance.now()) {
    const bank = (r.bank ?? 0) * RAD, pitch = r.pitch ?? 0;
    for (const ball of balls) ball.rotation.z = bank;
    map.offset.y = 0.5 - PITCH_SHOWN / 360 + THREE.MathUtils.clamp(pitch, -70, 70) / 180;
    disc.rotation.z = (r.heading ?? 0) * RAD;
    if (now - last < 33) return;
    last = now;
    const gauges = powered ? startup.gauges() : null;
    const apu = powered && startup.state.jfs;
    angles.airspeed = sweep(SCALES.airspeed, r.knots);
    angles.climb = sweep(SCALES.climb, r.climb * 196.85);
    angles.altimeter = ((r.feet % 1000) / 1000) * 360;
    angles.altimeterK = (r.feet / 10000) * 360;
    angles.aoa = sweep(SCALES.aoa, r.alpha);
    angles.g = sweep(SCALES.g, r.g ?? 1);
    angles.course = runwayCue(r).turn;
    angles.hydLeft = angles.hydRight = gauges && gauges['RPM-%'] > 40 ? 360 : 210;
    angles.fuelL = angles.fuelR = sweep(SCALES.fuel, powered ? fuel : 0);
    for (const side of ['L', 'R']) {
      angles[`itt${side}`] = sweep(SCALES.temp, gauges ? gauges['TEMP-C'] : 0);
      angles[`fan${side}`] = sweep(SCALES.percent, gauges ? Math.max(0, gauges['RPM-%'] - 12) : 0);
      angles[`core${side}`] = sweep(SCALES.percent, gauges ? gauges['RPM-%'] : 0);
      angles[`flow${side}`] = sweep(SCALES.flow, gauges ? gauges['FLOW-PPH'] : 0);
      angles[`oil${side}`] = sweep(SCALES.oil, gauges ? gauges['OIL-PSI'] : 0);
    }
    angles.apuRpm = sweep(SCALES.percent, apu ? 100 : 0);
    angles.apuEgt = sweep(SCALES.egt, apu ? 500 : 0);
    point(angles);

    const heading = String(Math.round((r.heading ?? 0) / 5) * 5 % 360).padStart(3, '0');
    if (heading !== shown) {
      shown = heading;
      compass.g.fillStyle = '#0c0d0e';
      compass.g.fillRect(0, 0, 160, 72);
      words(compass.g, heading, 80, 38, 44, '#e8e4c8');
      compass.g.fillStyle = '#fff';
      compass.g.fillRect(78, 0, 4, 14);
      compass.map.needsUpdate = true;
    }
    const on = powered && r.gear === 1 && !r.onGround;
    const [fast, slow] = ON_SPEED;
    const lit = [r.alpha > slow, r.alpha >= fast && r.alpha <= slow, r.alpha < fast];
    lamps.forEach((lamp, i) => lamp.material.color.set(on && lit[i] ? lampColours[i] : 0x151515));
  }
  point(angles);

  return {
    group,
    update,
    set: (share) => { fuel = share; },
    power: (on) => { powered = on; skin.color.set(on ? 0xffffff : 0x777777); },
  };
}
