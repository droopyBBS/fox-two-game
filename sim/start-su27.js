// The Su-27's cold start and what its panel shows. No graphics code. The order follows the Su-27SK
// flight manual (power and systems switches, lamp test, start panel switch to ЗАПУСК, throttle to
// IDLE, a start button for each engine, then OPS and IFF power, fuel pumps, dampers), shortened.
// Two engines, one throttle lever in the game. In the start state `s` itself is the left engine and
// `s.e2` the right one (the F-18 has them the other way round). Figures are estimates.
import { SU27_START } from '../config/su27-systems.js';
import { armament } from './arming.js';
const OFF = 0, BATT = 1, MAIN = 2; // as sim/engine-start.js

export const STEPS_SU27 = [
  ['АККУМ 1+2, ГЕНЕР Л+П', 'ON (4 switches)'],
  ['ПИТАНИЕ (systems power)', 'ON'],
  ['ПРОВЕРКА ЛАМП button', 'press'],
  ['Start panel switch', 'ЗАПУСК'],
  ['Throttles', 'IDLE'],
  ['ЗАПУСК ЛЕВ button', 'press (left engine)'],
  ['ЗАПУСК ПРАВ button', 'press (right engine)'],
  ['ОПС, СРО + two ЯРК knobs', 'ON (HUD, display)'],
  ['НАСОСЫ button', 'press: green lamp'],
  ['ДЕМПФ КУРС + КРЕН', 'ON'],
  ['RPM and EGT gauges', 'touch: check'],
];

const SWITCHES = ['batt1', 'batt2', 'genSwL', 'genSwR', 'sysPower', 'ops', 'iff', 'startMode', 'demp', 'dempRoll', 'mfd', 'hud'];
const AFTER = ['ops', 'iff', 'startMode', 'demp', 'dempRoll']; // left off... on in a running jet, but the start switch

const online = (e, start) => e.lit && e.rpm >= start.generatorRpm;
const generating = (s, start) => (online(s, start) && s.genSwL) || (online(s.e2, start) && s.genSwR);

// Keeps `master` (how far the power is on: the shared code's name) in step.
export function syncSu27(s, start) {
  s.hmcs = !!(s.sysPower && s.hud); // the helmet sight comes on with the sighting system
  s.master = generating(s, start) ? MAIN : s.batt1 || s.batt2 ? BATT : OFF;
}

export function resetSu27(s, cold, start) {
  for (const id of SWITCHES) s[id] = !cold;
  s.startMode = false;
  Object.assign(s, { crankL: false, crankR: false, crankLT: 0, crankRT: 0, lampsOk: !cold, lampT: 0, pumps: !cold, pumpT: 0 });
  s.ftit = s.e2.ftit = cold ? 20 : SU27_START.egtIdle;
  syncSu27(s, start);
}

export function operateSu27(s, id, start) {
  const powered = s.master !== OFF;
  if (SWITCHES.includes(id)) s[id] = !s[id];
  if (id === 'startL' && powered && s.startMode && !s.lit) { s.crankL = true; s.crankLT = 0; }
  if (id === 'startR' && powered && s.startMode && !s.e2.lit) { s.crankR = true; s.crankRT = 0; }
  if (id === 'lampTest' && powered) { s.lampsOk = true; s.lampT = SU27_START.lampSeconds; }
  if (id === 'pumps' && powered) {
    s.pumpT = 0.4;
    if (s.lit || s.e2.lit) s.pumps = true;
  }
  syncSu27(s, start);
}

const towards = (now, target, step) => now + Math.max(-step, Math.min(step, target - now));

// One engine: the starter turns it, and with the lever at IDLE it lights at light-off RPM. On the
// real jet the lever is at IDLE before the button is pressed, so there is no hot start here.
function engine(e, cranking, idle, fuel, start, dt) {
  if (cranking && idle && !e.lit && fuel > 0 && e.rpm >= start.lightOffRpm) e.lit = true;
  if (e.lit) e.rpm = towards(e.rpm, start.idleRpm, start.spoolRate * dt);
  else e.rpm = towards(e.rpm, cranking ? start.jfsRpm : 0, (cranking ? start.jfsRate : 4) * dt);
  const egt = !e.lit ? 20 : e.rpm < SU27_START.cutOut ? SU27_START.egtStart : SU27_START.egtIdle;
  e.ftit = towards(e.ftit, egt, 90 * dt);
}

export function stepSu27(s, dt, start) {
  const powered = s.master !== OFF;
  for (const [e, crank, time] of [[s, 'crankL', 'crankLT'], [s.e2, 'crankR', 'crankRT']]) {
    s[time] += dt;
    if ((!powered && !e.lit) || !s.startMode) s[crank] = false;
    engine(e, s[crank], s.idle, s.fuel, start, dt);
    if ((e.lit && e.rpm >= SU27_START.cutOut) || s[time] > SU27_START.starterLimit) s[crank] = false;
  }
  s.jfs = s.crankL || s.crankR; // the starter's sound
  s.lampT = Math.max(0, s.lampT - dt);
  s.pumpT = Math.max(0, s.pumpT - dt);
  syncSu27(s, start);
  if (s.master === OFF && !s.lit && !s.e2.lit) {
    s.done.fill(false); // everything off again: start the list over
    s.lampsOk = s.pumps = false;
  }
}

// For each line of STEPS_SU27, whether it has been done. tapped: what the pilot has just touched.
export function readySu27(s, tapped, start) {
  const both = s.lit && s.e2.lit;
  return [
    s.batt1 && s.batt2 && s.genSwL && s.genSwR,
    s.sysPower && s.master !== OFF,
    s.lampsOk,
    s.startMode || both,
    s.idle,
    s.crankL || s.lit,
    s.crankR || s.e2.lit,
    s.ops && s.iff && s.hud && s.mfd && both,
    s.pumps && both,
    s.demp && s.dempRoll && both,
    tapped === 'gauges' && both && s.rpm >= start.idleRpm - 2 && s.e2.rpm >= start.idleRpm - 2,
  ];
}

export function lightsSu27(s, start) {
  const knobs = Object.fromEntries(SWITCHES.map((id) => [id, s[id]]));
  Object.assign(knobs, { masterArm: armament.master() === 'arm', startL: s.crankL, startR: s.crankR, lampTest: s.lampT > 0, pumps: s.pumpT > 0 });
  return { mainGen: s.master === MAIN && generating(s, start), test: s.lampT > 0, pumps: s.pumps, knobs };
}

// What the dials, lamps and tapes show. r: flight readings; lights: lightsSu27's answer.
export function su27Panel(r, s, lights, powered) {
  // Above idle the RPM and temperature follow the engine power (0..50 is up to military, then reheat).
  const dry = Math.min(1, (r.power ?? 0) / 50), wet = Math.max(0, (r.power ?? 0) - 50) / 50;
  const shown = (e) => ({
    rpm: e.lit ? e.rpm + dry * 29 * Math.min(1, e.rpm / 70) + wet * 4 : e.rpm,
    egt: e.lit ? e.ftit + dry * 280 + wet * 20 : e.ftit,
  });
  const engines = { left: shown(s), right: shown(s.e2) };
  const hydraulic = (e) => 280 * Math.min(1, e.rpm / 45);
  const test = !!lights.test;
  const on = (lit) => powered && (test || !!lit);
  const moving = !!r.gearMoving;
  return {
    powered,
    engines,
    air: 190,
    alpha: r.alpha,
    hydraulic: [110, 110, 190, hydraulic(s), hydraulic(s.e2)], // brakes left and right, air, hydraulics 1 and 2
    lamps: {
      canopy: on((r.canopyOpen ?? 0) > 0.01),
      startL: on(s.crankL), startR: on(s.crankR),
      genL: on(!(s.lit && s.rpm >= 60 && s.genSwL)), genR: on(!(s.e2.lit && s.e2.rpm >= 60 && s.genSwR)),
      pull: on(r.pullUp), alpha: on(r.stall), gearSpeed: on(r.gearSpeed),
      lowFuel: on(s.fuel < 3300), pumps: on(lights.pumps), // 3,300 lb is the placard's 1,500 kg
      hydro: on(hydraulic(s) < 200 && hydraulic(s.e2) < 200),
      sdu: on(!(s.demp && s.dempRoll)), lampDamp: on(!s.demp || !s.dempRoll),
      oxygen: on(false), ops: on(!s.ops), iff: on(!s.iff),
      park: on(r.onGround && r.speed < 0.5), brake: on(r.speedBrake),
      gearOff: on(r.gearOff || moving), bingo: on(s.fuel < 1300),
    },
  };
}
