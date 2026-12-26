// The start-up switches, their warning lights and the live engine gauges.
import * as THREE from 'three';
import { SWITCHES, INDICATORS } from '../config/switches.js';
import { COCKPIT } from '../config/cockpit.js';
import { consoleSpot } from '../config/f16-consoles.js';
import { COLORS as C, createSolids, cylinder, rounded } from './parts.js';
import { engineGauge } from './faces.js';
import { airRefuel } from '../sim/refuel-state.js';

const top = -0.529 - COCKPIT.seatDrop;

function canvasMaterial(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return { g: canvas.getContext('2d'), map, material: new THREE.MeshBasicMaterial({ map }) };
}

// A labelled light: dark until lit.
function lamp(label, color, w, h, at, flat) {
  const draw = (lit) => {
    const c = canvasMaterial(128, 56);
    c.g.fillStyle = lit ? color : '#16181a';
    c.g.fillRect(0, 0, 128, 56);
    c.g.fillStyle = lit ? '#000' : '#6d7178';
    c.g.font = `bold ${label.length > 6 ? 24 : 30}px sans-serif`;
    c.g.textAlign = 'center';
    c.g.textBaseline = 'middle';
    c.g.fillText(label, 64, 29);
    return c.material;
  };
  const off = draw(false), on = draw(true);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), off);
  mesh.position.set(...at);
  if (flat) mesh.rotation.x = -Math.PI / 2;
  return { mesh, set: (lit) => { mesh.material = lit ? on : off; } };
}

export function createStartSwitches() {
  const group = new THREE.Group();

  // A switch on the angled panel stands in its own tilted holder, at its foot.
  const lean = Math.atan2(COCKPIT.ramp.low.z - COCKPIT.ramp.high.z, COCKPIT.ramp.high.y - COCKPIT.ramp.low.y);
  const holder = (spec) => {
    const [x, y, z] = spec.at;
    const h = new THREE.Group();
    if (spec.ramp) {
      h.position.set(x, y - 0.019 * Math.sin(lean), z - 0.019 * Math.cos(lean));
      h.rotation.x = Math.PI / 2 - lean;
    } else h.position.set(x, top, z);
    group.add(h);
    return h;
  };

  const levers = SWITCHES.filter((spec) => !spec.wheel && !spec.wall && !spec.button && (!spec.panel || spec.ramp)).map((spec) => {
    const h = holder(spec);
    const base = createSolids();
    base.add(cylinder(0.009, 0.01, 0.005, 14), C.metal, [0, 0.002, 0]);
    h.add(base.mesh());
    const arm = createSolids();
    arm.add(cylinder(0.004, 0.0048, 0.028, 10), C.metal, [0, 0.014, 0]);
    arm.add(rounded(0.011, 0.01, 0.011, 0.003), 0xc9ccd0, [0, 0.029, 0]);
    const pivot = new THREE.Group();
    pivot.position.y = 0.002;
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    pivot.add(arm.mesh(material));
    h.add(pivot);
    return { id: spec.id, pivot, material };
  });

  // The HUD's thumb wheel on the up-front control: its white mark rolls up when on.
  const spec = SWITCHES.find((s) => s.wheel);
  const wheel = new THREE.Group();
  wheel.position.set(spec.at[0], spec.at[1], spec.at[2] - 0.01);
  const disc = createSolids();
  disc.add(cylinder(0.019, 0.019, 0.013, 20), 0xb9ad8c, [0, 0, 0], [0, 0, Math.PI / 2]);
  disc.add(rounded(0.014, 0.005, 0.005, 0.001), 0xffffff, [0, 0, 0.019]);
  const wheelMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
  wheel.add(disc.mesh(wheelMaterial));
  group.add(wheel);

  const G = '#38e060', A = '#ffb020', R = '#ff3b30';
  // The console lights sit where their touch points are (config/switches.js).
  const spot = (id, dx = 0) => {
    const [x, , z] = INDICATORS.find((i) => i.id === id).at;
    return [x + dx, top + 0.002, z];
  };
  const lamps = {
    flcs: ['A', 'B', 'C', 'D'].map((n, i) => lamp(n, G, 0.016, 0.012, spot('flcsLights', (i - 1.5) * 0.018), true)),
    jfsRun: [lamp('JFS RUN', G, 0.044, 0.016, spot('jfsRun'), true)],
    mainGen: [lamp('MAIN GEN', G, 0.05, 0.017, spot('mainGen'), true)],
    epuGen: [lamp('EPU GEN', A, 0.03, 0.015, spot('epu', -0.016), true)],
    epuPmg: [lamp('EPU PMG', A, 0.03, 0.015, spot('epu', 0.016), true)],
    engine: [lamp('ENGINE', R, 0.055, 0.022, INDICATORS.find((i) => i.id === 'engine').at, false)],
    sec: [lamp('SEC', A, 0.039, 0.0133, consoleSpot('sec', 0.0048), false)], // on the caution panel
  };
  lamps.sec[0].mesh.rotation.x = -lean; // flat on the leaning panel
  // Name plates that light while that display is switched on.
  for (const spec of SWITCHES) {
    const { id, at, wheel: isWheel } = spec;
    if (!['mfd', 'ufc', 'hud', 'hmcs'].includes(id)) continue;
    if (spec.ramp) {
      const plate = lamp('HMCS', G, 0.034, 0.014, [0.034, 0.003, 0], true);
      holder(spec).add(plate.mesh);
      lamps[id] = [plate];
      continue;
    }
    lamps[id] = [isWheel
      ? lamp('HUD', G, 0.032, 0.014, [at[0], at[1] - 0.028, at[2] + 0.004], false)
      : lamp(id.toUpperCase(), G, 0.034, 0.015, [at[0], top + 0.002, at[2] + 0.03], true)];
  }
  for (const list of Object.values(lamps)) for (const l of list) if (!l.mesh.parent) group.add(l.mesh);

  const gauges = ['OIL-PSI', 'FLOW-PPH', 'RPM-%', 'TEMP-C', 'NOZ-%'].map((name, i) => {
    const c = canvasMaterial(128, 72);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.048, 0.027), c.material);
    mesh.position.set(0.292, -0.393 - i * 0.033, -0.7105);
    group.add(mesh);
    return { name, mesh, shown: null, c };
  });

  // view: { master, test, jfs, mfd, ufc, hud, hmcs, lights, gauges, powered, inReach }
  function update(view) {
    const pose = { master: (view.master - 1) * 0.55, jfs: view.jfs ? -0.5 : 0.4, flcsTest: view.test ? -0.5 : 0.35,
      mfd: view.mfd ? -0.5 : 0.4, ufc: view.ufc ? -0.5 : 0.4, hmcs: view.hmcs ? -0.5 : 0.4,
      airRefuel: airRefuel.open() ? -0.5 : 0.4 };
    wheel.rotation.x = view.hud ? -0.6 : 0.5;
    wheelMaterial.emissive.set(view.inReach === 'hud' ? 0x2f8f3a : 0x000000);
    for (const { id, pivot, material } of levers) {
      pivot.rotation.x = pose[id];
      material.emissive.set(view.inReach === id ? 0x2f8f3a : 0x000000);
    }
    for (const [name, list] of Object.entries(lamps)) for (const l of list) l.set(!!(view.lights[name] ?? (view[name] && view.powered)));
    for (const gauge of gauges) {
      gauge.mesh.visible = view.powered;
      const value = String(view.gauges[gauge.name]);
      if (value === gauge.shown) continue;
      gauge.shown = value;
      engineGauge(gauge.name, value)(gauge.c.g, 128, 72);
      gauge.c.map.needsUpdate = true;
    }
  }

  return { group, update };
}
