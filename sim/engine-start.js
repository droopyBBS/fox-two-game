// The cold start: aircraft power, the jet fuel starter (JFS), the engine spooling up and the
// checklist. No graphics code. Figures are estimates from public checklists, not Dash-1 data.
import { FUEL, fuelFlow } from './fuel.js';
import { F16 } from '../config/f16.js';
import { STEPS_F18, APU, readyF18 } from './start-f18.js';
import { STEPS_SU27, resetSu27, operateSu27, stepSu27, readySu27, lightsSu27 } from './start-su27.js';
import { armament } from './arming.js';
import { airRefuel } from './refuel-state.js';
import { rwrPanel } from './rwr-panel.js';

export const START = {
  jfsRpm: 25,        // % RPM the starter can hold the engine at
  jfsRate: 2.2,      // % per second
  lightOffRpm: 20,   // earliest the throttle should go to IDLE
  spoolRate: 2.5,    // % per second once lit
  jfsOffRpm: 55,     // the starter switches itself off
  secOffRpm: 40,
  generatorRpm: 60,  // main generator on line, ENGINE warning out
  idleRpm: 70,
};

export const OFF = 0, BATT = 1, MAIN = 2;

const STEPS_F16 = [
  ['MAIN PWR', 'BATT'],
  ['FLCS PWR TEST', 'hold TEST'],
  ['FLCS PWR TEST', 'release'],
  ['MAIN PWR', 'MAIN PWR'],
  ['EPU GEN + PMG lights', 'tap: check off'],
  ['JFS', 'START 2'],
  ['Throttle', 'IDLE at 20% RPM'],
  ['SEC caution', 'tap: check off'],
  ['ENGINE warning', 'tap: check off'],
  ['JFS RUN light', 'tap: check off'],
  ['Engine gauges', 'tap: check normal'],
];

// The list on the checklist card: the picked jet's (`F16.startList`), put in place by reset().
export const STEPS = [...STEPS_F16];

const POWER = { f16: { radar: 'mfd', readout: 'mfd' }, f18: { radar: 'rddu', readout: 'mpcd', mfd: 'lddu' }, su27: { radar: 'mfd', readout: 'mfd' } };

const towards = (now, target, step) => now + Math.max(-step, Math.min(step, target - now));

export function createStartup() {
  const s = {};
  const twin = () => F16.startList === 'f18';
  const su = () => F16.startList === 'su27'; // sim/start-su27.js
  const two = () => twin() || su();
  const online = (e) => e.lit && e.rpm >= START.generatorRpm;
  // The F-18's generators: the battery switch, and either engine up to speed. Keeps `master` (the
  // F-16's name for how far the power is on) in step, so the shared drawing and sounds read it.
  function sync() {
    s.master = !s.battery ? OFF : online(s) || online(s.e2) ? MAIN : BATT;
    s.mfd = s.lddu; s.hmcs = s.hud;
    return s.master;
  }

  // cold: everything off. Otherwise the engine is running and the checklist is done.
  function reset(cold) {
    rwrPanel.reset(); // POWER on, MODE open, on every restart
    STEPS.splice(0, STEPS.length, ...(twin() ? STEPS_F18 : su() ? STEPS_SU27 : STEPS_F16));
    Object.assign(s, {
      master: cold ? OFF : MAIN, test: false, jfs: false, idle: !cold, lit: !cold, hot: false,
      rpm: cold ? 0 : START.idleRpm, ftit: cold ? 20 : 520,
      mfd: !cold, ufc: !cold, hud: !cold, hmcs: !cold, // display power
      fuel: FUEL.capacity, flow: 0,        // pounds, and pounds per hour
      done: STEPS.map(() => !cold),
    });
    // The F-18: battery, APU, engine crank, and a second (left) engine. s itself is the right one.
    Object.assign(s, { battery: !cold, apu: false, apuT: 0, crank: 0, fcs: !cold, lddu: !cold, rddu: !cold, mpcd: !cold });
    s.e2 = { rpm: cold ? 0 : START.idleRpm, lit: !cold, hot: false, ftit: cold ? 20 : 520 };
    s.master = twin() ? sync() : s.master;
    if (su()) resetSu27(s, cold, START);
  }
  reset(false);

  const powered = () => s.master !== OFF;
  // The Su-27's `master` is only at MAIN with a generator on line, from either engine (start-su27.js).
  const generator = () => s.master === MAIN && (su() || (twin() ? online(s) || online(s.e2) : s.lit && s.rpm >= START.generatorRpm));

  // The switches. MAIN PWR steps round OFF, BATT, MAIN PWR.
  function operate(id) {
    armament.operate(id); // MASTER ARM and LASER ARM keep their own state (sim/arming.js)
    airRefuel.operate(id); // so does AIR REFUEL (sim/refuel-state.js)
    rwrPanel.operate(id); // and the threat warning buttons (sim/rwr-panel.js)
    if (twin()) { operateTwin(id); return; }
    if (su()) { operateSu27(s, id, START); return; }
    if (id === 'master') s.master = (s.master + 1) % 3;
    if (id === 'mfd' || id === 'ufc' || id === 'hud' || id === 'hmcs') s[id] = !s[id];
    if (id === 'jfs') s.jfs = !s.jfs && s.master === MAIN && s.rpm < START.jfsOffRpm;
  }
  // The F-18's switches. A touch moves each one on.
  function operateTwin(id) {
    if (id === 'battery') s.battery = !s.battery;
    else if (id === 'apu') s.apu = !s.apu && s.battery;
    else if (id === 'engCrank') s.crank = s.crank ? 0 : s.lit && !s.e2.lit ? 2 : 1; // OFF, then the side still to start (R first)
    else if (id === 'fcsReset') s.fcs = s.fcs || powered();
    else if (['lddu', 'rddu', 'mpcd', 'ufc', 'hud'].includes(id)) s[id] = !s[id];
    sync();
  }
  const holdTest = (held) => { s.test = held && powered(); };
  const setIdle = (idle) => { s.idle = idle; if (!idle) { s.lit = s.hot = s.e2.lit = false; } };

  // Ticks off the next step when it has been done. tapped: what the pilot has just touched.
  function check(tapped) {
    const lit = s.lit;
    const ready = twin() ? readyF18(s, tapped, START) : su() ? readySu27(s, tapped, START) : [
      s.master === BATT,
      s.test,
      !s.test,
      s.master === MAIN,
      tapped === 'epu' && s.master === MAIN,
      s.jfs || lit,
      lit,
      tapped === 'sec' && lit && s.rpm >= START.secOffRpm,
      tapped === 'engine' && lit && s.rpm >= START.generatorRpm,
      tapped === 'jfs' && lit && !s.jfs && s.rpm >= START.jfsOffRpm,
      tapped === 'gauges' && lit && s.rpm >= START.idleRpm - 2 && s.ftit < 650,
    ];
    const next = s.done.indexOf(false);
    if (next >= 0 && ready[next]) s.done[next] = true;
  }

  // One engine's spool: starting is whether a starter is turning it. Light-off needs the throttle at IDLE
  // and enough RPM. Going to IDLE early runs hot.
  function spool(e, starting, dt) {
    if (s.idle && !e.lit && s.fuel > 0) {
      if (e.rpm >= START.lightOffRpm) e.lit = true;
      else if (e.rpm > 3 && e === s) e.hot = true;
    }
    if (e.lit) e.rpm = towards(e.rpm, START.idleRpm, START.spoolRate * dt);
    else e.rpm = towards(e.rpm, starting ? START.jfsRpm : 0, (starting ? START.jfsRate : 4) * dt);
  }
  const heat = (e, dt) => {
    const temperature = !e.lit ? 20 : e.rpm < START.jfsOffRpm ? (e.hot ? 930 : 650) : 520;
    e.ftit = towards(e.ftit, temperature, 90 * dt);
    if (e.hot && e.rpm >= START.jfsOffRpm) e.hot = false;
  };

  function step(dt, tapped) {
    if (twin()) {
      s.apuT = towards(s.apuT, s.apu && s.battery ? 1 : 0, dt / APU.seconds);
      if (!s.battery) s.apu = false;
      const ready = s.apu && s.apuT >= 1;
      spool(s, ready && s.crank === 1, dt);
      spool(s.e2, ready && s.crank === 2, dt);
      s.jfs = s.rpm < START.jfsOffRpm && s.crank === 1 && ready; // the starter sound
      if ((s.crank === 1 && s.rpm >= START.jfsOffRpm) || (s.crank === 2 && s.e2.rpm >= START.jfsOffRpm)) s.crank = 0;
      heat(s, dt);
      heat(s.e2, dt);
      sync();
      if (!powered() && !s.lit && !s.e2.lit) s.done.fill(false);
      check(tapped);
      return;
    }
    if (su()) { stepSu27(s, dt, START); check(tapped); return; }
    if (s.master !== MAIN) s.jfs = false;
    if (!powered()) {
      s.test = false;
      if (!s.lit) s.done.fill(false); // power off again: start the list over
    }
    spool(s, s.jfs, dt);
    if (s.rpm >= START.jfsOffRpm) s.jfs = false;
    heat(s, dt);
    check(tapped);
  }

  // Call every frame with the engine's power (0..100). An empty tank stops the engine.
  function burn(dt, power) {
    s.flow = ((s.lit ? 1 : 0) + (two() && s.e2.lit ? 1 : 0)) * fuelFlow(power) * F16.fuelPerEngine;
    s.fuel = Math.max(0, airRefuel.fill(s.fuel, FUEL.capacity) - (s.flow * dt) / 3600); // fill: from a tanker
    if (s.fuel === 0) {
      s.lit = s.hot = s.e2.lit = false;
      s.flow = 0;
    }
  }

  return {
    state: s,
    burn,
    fuel: () => s.fuel / FUEL.capacity, // share left, 0..1
    reset,
    operate,
    holdTest,
    setIdle,
    step,
    powered,
    running: () => s.lit || (two() && s.e2.lit), // any engine
    complete: () => s.done.every(Boolean),
    // Whether a display ('mfd', 'ufc', 'hud' or 'hmcs': the helmet) is lit: switched on, with the generator up.
    // 'radar' and 'readout' are the live picture and text strip: on the F-16's centre screen (mfd), on the
    // F-18's right DDU and MPCD.
    avionics: (name) => (name === 'radar' ? F16.radar : name === 'hud' ? F16.hud : true) && generator() && s[POWER[F16.startList ?? 'f16']?.[name] ?? name],
    // Share of normal thrust the engine can give, and how far its sound has wound up.
    thrust: () => (two() ? (share(s) + share(s.e2)) / 2 : share(s)),
    spool: () => Math.min(1, (two() ? Math.max(s.rpm, s.e2.rpm) : s.rpm) / START.idleRpm),
    lights: () => (twin() ? lightsTwin() : su() ? lightsSu27(s, START) : {
      flcs: s.test,
      mainGen: generator(),
      epuGen: s.master === BATT,
      epuPmg: s.master === BATT,
      jfsRun: s.jfs && s.rpm > 3,
      sec: powered() && !(s.lit && s.rpm >= START.secOffRpm),
      engine: powered() && s.rpm < START.generatorRpm,
    }),
    // What the five gauges read (the F-18's: the engine further along).
    gauges: () => (twin() ? gaugesTwin() : su() ? {} : {
      'OIL-PSI': Math.round(s.rpm * 0.43),
      'FLOW-PPH': s.lit ? Math.round(s.flow / 100) * 100 : 0,
      'RPM-%': Math.round(s.rpm),
      'TEMP-C': Math.round(s.ftit / 10) * 10,
      'NOZ-%': s.lit ? Math.round((s.rpm / START.idleRpm) * 94) : 0,
    }),
  };

  function share(e) {
    return e.lit ? Math.min(1, Math.max(0, (e.rpm - 20) / (START.idleRpm - 20))) : 0;
  }

  function lightsTwin() {
    const gen = (e) => powered() && !online(e);
    return {
      mainGen: generator(), apuReady: s.apu && s.apuT >= 1, lGen: gen(s.e2), rGen: gen(s),
      lEng: powered() && s.e2.rpm < START.generatorRpm, rEng: powered() && s.rpm < START.generatorRpm,
      // Where the F-18's switches are, for drawing them: crank 0 OFF, 1 R, 2 L.
      knobs: { battery: s.battery, apu: s.apu, crank: s.crank, fcs: s.fcs, lddu: s.lddu, rddu: s.rddu, mpcd: s.mpcd, ufc: s.ufc, hud: s.hud },
      sec: false, engine: powered() && s.rpm < START.generatorRpm && s.e2.rpm < START.generatorRpm,
    };
  }

  function gaugesTwin() {
    const e = s.rpm >= s.e2.rpm ? s : s.e2;
    const flow = (s.lit || s.e2.lit) ? s.flow / ((s.lit ? 1 : 0) + (s.e2.lit ? 1 : 0)) : 0;
    return {
      'OIL-PSI': Math.round(e.rpm * 0.43),
      'FLOW-PPH': Math.round(flow / 100) * 100,
      'RPM-%': Math.round(e.rpm),
      'TEMP-C': Math.round(e.ftit / 10) * 10,
      'NOZ-%': e.lit ? Math.round((e.rpm / START.idleRpm) * 94) : 0,
    };
  }
}
