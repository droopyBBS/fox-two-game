// The live, touchable things on the Hornet's main panel and angled panels: the five brightness
// knobs (left DDI, right DDI, MPCD, UFC, HUD symbols) that turn with their state and glow green when a
// hand is near, the IFEI's five engine lines, and the lights that change: L and R FIRE, MASTER CAUTION,
// the three gear lights and the L GEN and R GEN lights. update(args) takes what the F-16's
// start-switches.update() takes: { master, test, jfs, mfd, ufc, hud, hmcs, inReach, powered, lights,
// gauges }, with the lights from sim/engine-start.js lightsTwin(), plus an optional `gear` (0..1).
import * as THREE from 'three';
import { F18_LAYOUT } from '../config/f18-layout.js';
import { cylinder, block, createSolids } from '../cockpit/parts.js';
import { FACE, KNOB, BOX, GEAR_LIGHTS as G, COLOR } from './panel-numbers.js';
import { createIfeiLines } from './ifei-lines.js';
import { makeLamp } from './live-lamps.js';

// Where each knob stands: the height of the bezel or plate under it.
const BASE = { lddu: 0.014, rddu: 0.014, mpcd: 0.014, ufc: 0.008, hud: 0.004 };
const RED = '#ff3b30', YELLOW = '#ffc520', GREEN = '#38e060';

function makeKnob(id, spec) {
  const [x, y] = spec.at;
  const wide = id === 'hud' ? 1.15 : 1;
  const group = new THREE.Group();
  group.position.set(x, y, FACE + BASE[id]);
  const solids = createSolids();
  const r = KNOB.radius * wide;
  solids.add(cylinder(r * 0.85, r, KNOB.height, 16), COLOR.knob, [0, 0, KNOB.height / 2], [Math.PI / 2, 0, 0]);
  solids.add(block(r * 0.28, r * 1.0, 0.003), COLOR.mark, [0, r * 0.55, KNOB.height + 0.0015]);
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  group.add(solids.mesh(material));
  return { id, group, material };
}

export function createF18PanelKnobs() {
  const group = new THREE.Group();
  const knobs = F18_LAYOUT.switches.filter((s) => BASE[s.id] !== undefined).map((s) => makeKnob(s.id, s));
  for (const k of knobs) group.add(k.group);
  const ifei = createIfeiLines();
  group.add(ifei.group);

  // Lamps on the main face (standing on their sockets) and on the right angled panel.
  const lamp = (label, colour, w, h, x, y, z, parent = group) => {
    const l = makeLamp(label, colour, w, h);
    l.mesh.position.set(x, y, z + 0.004);
    parent.add(l.mesh);
    return l;
  };
  const mid = ([x0, x1]) => (x0 + x1) / 2;
  const left = mid(BOX.leftColumn), right = mid(BOX.rightColumn);
  const jx = mid(BOX.jettison), jy = (BOX.jettison[2] + BOX.jettison[3]) / 2;
  const lFire = lamp('L FIRE', RED, 0.036, 0.024, left, -0.325, FACE + 0.004);
  const rFire = lamp('R FIRE', RED, 0.036, 0.024, right, -0.325, FACE + 0.004);
  const caution = lamp('MASTER CAUTION', YELLOW, 0.036, 0.02, left, -0.357, FACE + 0.004);
  const gear = [['NOSE', G.nose], ['LEFT', G.left], ['RIGHT', G.right]].map(([name, [dx, dy]]) =>
    lamp(name, GREEN, G.size[0], G.size[1], jx + dx, jy + dy, FACE + 0.004));
  // The L GEN and R GEN lamps are drawn by console-switches.js, at the layout's genLights point.

  function update(args = {}) {
    const { inReach, powered = true, lights = {}, gauges, gear: gearOut } = args;
    // Knob states: the Hornet's own, else the F-16's three display switches.
    const on = lights.knobs ?? { lddu: args.mfd, rddu: false, mpcd: false, ufc: args.ufc, hud: args.hud };
    for (const k of knobs) {
      k.group.rotation.z = -(on[k.id] ? KNOB.on : KNOB.off) * 0.9;
      k.material.emissive.set(inReach === k.id ? KNOB.reach : 0x000000);
    }
    ifei.update(gauges, powered);
    lFire.set(lights.lEng ?? lights.engine);
    rFire.set(lights.rEng ?? lights.engine);
    caution.set(powered && (lights.lGen || lights.rGen));
    for (const l of gear) l.set(powered && gearOut > 0.999);
  }
  return { group, update };
}
