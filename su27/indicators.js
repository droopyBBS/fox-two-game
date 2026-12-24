// The Su-27's lamps and flat instruments: the warning lamps (strip and right block), the fuel
// tapes, the brake, air and hydraulic tapes, the leading edge flap gauge, the gear, flap and speed
// brake picture and the two number windows of the HSI. All drawn on one canvas and one mesh, so it
// costs one draw call, and redrawn only when something on it changes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PANEL, FUEL_TAPE, MECH, HYDRAULIC, SLATS, LAMPS, STRIP, GAUGES } from '../config/su27-layout.js';
import { FLAPS } from '../config/flaps.js';
import { FUEL } from '../sim/fuel.js';
import { runwayCue } from '../ui/runway-cue.js';
import { canvas2d } from './canvas.js';

const RED = '#ff4a36', AMBER = '#ffb52e', GREEN = '#48e06a';
// [key, words, colour]: the strip is 5 wide and 2 tall, the right block 2 wide and 5 tall.
export const STRIP_LAMPS = [
  ['canopy', 'ЗАПРИ ФОНАРЬ', RED], ['startL', 'ЗАПУСК ЛЕВ', AMBER], ['startR', 'ЗАПУСК ПРАВ', AMBER], ['genL', 'ГЕНЕР ЛЕВ', RED], ['genR', 'ГЕНЕР ПРАВ', RED],
  ['pull', 'ОПАСНАЯ ВЫСОТА', RED], ['alpha', 'КРИТ. α', RED], ['gearSpeed', 'ШАССИ V', RED], ['lowFuel', 'ОСТ 1500', AMBER], ['pumps', 'НАСОСЫ', GREEN],
];
export const BLOCK_LAMPS = [
  ['hydro', 'ГИДРО', RED], ['sdu', 'СДУ', RED], ['oxygen', 'КИСЛОРОД', AMBER], ['ops', 'ОТКЛ ОПС', AMBER], ['iff', 'ОТКЛ СРО', AMBER],
  ['park', 'СТАРТ. ТОРМ', GREEN], ['brake', 'ТОРМ. ЩИТОК', GREEN], ['lampDamp', 'ДЕМПФЕР', AMBER], ['gearOff', 'АВАР ШАССИ', RED], ['bingo', 'АВАР. ОСТАТОК', RED],
];

export function createSu27Indicators() {
  const sheet = canvas2d(1024, 768);
  const g = sheet.g;
  const material = new THREE.MeshBasicMaterial({ map: sheet.map });
  const planes = [];
  let px = 0, py = 0, row = 0;

  // A face w by h metres at [x, y, z], drawn by the returned function into its own patch.
  function face(x, y, z, w, h, density = 3600) {
    const pw = Math.round(w * density), ph = Math.round(h * density);
    if (px + pw > 1024) { px = 0; py += row + 2; row = 0; }
    const at = { x: px, y: py, w: pw, h: ph };
    px += pw + 2;
    row = Math.max(row, ph);
    const geometry = new THREE.PlaneGeometry(w, h);
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (at.x + uv.getX(i) * pw) / 1024, 1 - (at.y + (1 - uv.getY(i)) * ph) / 768);
    geometry.translate(x, y, z);
    planes.push(geometry);
    let was = null;
    return (key, draw) => {
      if (key === was) return;
      was = key;
      g.save();
      g.translate(at.x, at.y);
      g.fillStyle = '#0b0c0d';
      g.fillRect(0, 0, at.w, at.h);
      draw(g, at.w, at.h);
      g.restore();
      sheet.map.needsUpdate = true;
    };
  }
  const words = (value, x, y, size, colour, wide) => {
    g.fillStyle = colour;
    g.font = `bold ${size}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(value, x, y, wide);
  };
  const lamp = (x, y, w, h) => face(x, y, PANEL + 0.0135, w, h);
  const paintLamp = (set, [, label, colour], lit) => set(lit, (_, w, h) => {
    g.fillStyle = lit ? colour : '#22211c';
    g.fillRect(1, 1, w - 2, h - 2);
    words(label, w / 2, h / 2 + 1, h * 0.46, lit ? '#101010' : '#77725c', w - 6);
  });

  const strip = STRIP_LAMPS.map((spec, i) => [spec, lamp(STRIP.at[0] + (i % 5 - 2) * 0.037, STRIP.at[1] - 0.0045 - Math.floor(i / 5) * 0.0105, 0.035, 0.0095)]);
  const block = BLOCK_LAMPS.map((spec, i) => [spec, face(
    LAMPS.at[0] + (i % LAMPS.columns - 0.5) * LAMPS.pitch[0], LAMPS.at[1] + (2 - Math.floor(i / LAMPS.columns)) * LAMPS.pitch[1], PANEL + 0.0014, ...LAMPS.size)]);
  const flat = (spec) => face(spec.at[0], spec.at[1], PANEL + 0.0014, ...spec.size);
  const slats = flat(SLATS), mech = flat(MECH), hydraulic = flat(HYDRAULIC);
  // The fuel tapes leave room for the printed words above and below.
  const fuel = face(FUEL_TAPE.at[0], FUEL_TAPE.at[1], PANEL + 0.0014, FUEL_TAPE.size[0], FUEL_TAPE.size[1] - 0.024);
  const [hx, hy, hr] = GAUGES.hsi;
  const distance = face(hx - hr * 0.72, hy + hr * 0.93, PANEL + 0.009, 0.022, 0.011);
  const course = face(hx + hr * 0.72, hy + hr * 0.93, PANEL + 0.009, 0.022, 0.011);
  const mesh = new THREE.Mesh(mergeGeometries(planes), material); // after every face is made

  // A vertical tape: a scale up the left and a white bar up to `share`.
  function tape(x, y, w, h, share, numbers) {
    g.strokeStyle = g.fillStyle = '#e8ebe6';
    g.lineWidth = 2;
    for (let i = 0; i <= 10; i++) g.fillRect(x + w * 0.5, y + h - (h * i) / 10, w * (i % 5 ? 0.14 : 0.24), 2);
    g.fillRect(x + w * 0.8, y + h - h * share, w * 0.16, h * share);
    numbers.forEach((n, i) => words(String(n), x + w * 0.27, y + h - (h * i) / (numbers.length - 1), Math.min(16, w * 0.34), '#e8ebe6', w * 0.5));
  }

  // state: { powered, lamps: { key: lit }, hydraulic: [brakeL, brakeR, air, hyd1, hyd2], alpha }.
  function update(r, fuelShare, state) {
    const lit = state.lamps;
    for (const [spec, set] of strip) paintLamp(set, spec, !!lit[spec[0]]);
    for (const [spec, set] of block) paintLamp(set, spec, !!lit[spec[0]]);

    const kg = state.powered ? Math.round(fuelShare * FUEL.capacity * 0.4536 / 50) * 50 : 0;
    fuel(kg, (_, w, h) => {
      tape(2, 12, w * 0.5, h - 24, Math.min(1, kg / 9000), [0, 3, 6, 9]);
      tape(w * 0.5, 12, w * 0.48, h - 24, Math.min(1, kg / 1500), [0, '', 1.5]);
    });

    const values = state.hydraulic.map((v) => Math.round(v / 5) * 5);
    hydraulic(values.join(), (_, w, h) => {
      const each = w / values.length;
      values.forEach((v, i) => tape(i * each, 8, each - 3, h - 16, Math.min(1, v / 320), [0, 1, 2, 3]));
    });

    const slat = Math.round(Math.max(0, Math.min(1, (state.alpha - 5) / 18)) * 30);
    slats(slat, (_, w, h) => tape(2, 8, w - 4, h - 16, slat / 30, [0, 15, 30]));

    const gear = r.gearOff ? 0 : r.gear;
    const flaps = gear > 0.5 && r.knots < FLAPS.fullBelow;
    const key = [state.powered, gear > 0.999, gear > 0.001, flaps, r.speedBrake, !!r.gearOff].join();
    mech(key, (_, w, h) => {
      g.strokeStyle = '#e8ebe6';
      g.lineWidth = 3;
      g.beginPath(); // the aeroplane, seen from ahead
      g.moveTo(w * 0.08, h * 0.45); g.lineTo(w * 0.36, h * 0.42); g.lineTo(w * 0.45, h * 0.22); g.lineTo(w * 0.55, h * 0.22);
      g.lineTo(w * 0.64, h * 0.42); g.lineTo(w * 0.92, h * 0.45);
      g.stroke();
      const dot = (x, y, on, colour) => {
        g.fillStyle = on && state.powered ? colour : '#2a2c26';
        g.beginPath(); g.arc(w * x, h * y, h * 0.065, 0, Math.PI * 2); g.fill();
      };
      for (const [x, y] of [[0.5, 0.82], [0.32, 0.68], [0.68, 0.68]]) dot(x, y, gear > 0.999, GREEN);
      dot(0.5, 0.52, (gear > 0.001 && gear < 0.999) || r.gearOff, RED);
      for (const x of [0.22, 0.78]) dot(x, 0.58, flaps, GREEN);
      dot(0.5, 0.1, r.speedBrake, GREEN);
    });

    const cue = runwayCue(r);
    const km = state.powered ? Math.min(999, Math.round(cue.miles * 1.852)) : '';
    distance(`d${km}`, (_, w, h) => words(String(km), w / 2, h / 2 + 1, h * 0.8, '#e8ebe6', w - 4));
    course(state.powered ? 'c' : 'c0', (_, w, h) => words(state.powered ? '000' : '', w / 2, h / 2 + 1, h * 0.8, '#e8ebe6', w - 4));
  }

  return { mesh, update };
}
