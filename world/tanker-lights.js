// The tanker's lights: position lights, red beacons, and the night floodlights. There are no real
// lights (each would cost on every pixel in the game): the glows are sprites (two draw calls) and
// the floodlighting is worked out in the tanker's own paint shader.
import * as THREE from 'three';
import { TANKER_LIGHTS as L } from '../config/tanker-lights.js';
import { createBillboards } from './billboards.js';
import { lookAt } from './daylight-curve.js';

const SPOTS = 4; // floodlights per material; the same for all, so they can share a shader

// 0 in full daylight .. 1 at night.
export const darkness = (hour) => THREE.MathUtils.clamp((2.2 - lookAt(hour).hemi) / (2.2 - 0.55), 0, 1);

// Adds floodlights to a paint material whose emissive is already multiplied by the vertex colour.
// Returns the number to set: 0 off .. 1 full.
export function floodlit(material, spots) {
  const all = Array.from({ length: SPOTS }, (_, i) => spots[i] ?? { from: [0, 0, 0, 1], power: 0 });
  const uniforms = {
    floodOn: { value: 0 },
    floodColor: { value: new THREE.Color(L.flood.hex) },
    floodFrom: { value: all.map((s) => new THREE.Vector4(...s.from)) },
    floodPower: { value: all.map((s) => s.power) },
  };
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader) => {
    before(shader);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `varying vec3 vFloodAt;\nvarying vec3 vFloodNormal;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vFloodAt = position;\n vFloodNormal = normal;');
    shader.fragmentShader = `uniform float floodOn;\nuniform vec3 floodColor;\nuniform vec4 floodFrom[${SPOTS}];\nuniform float floodPower[${SPOTS}];\nvarying vec3 vFloodAt;\nvarying vec3 vFloodNormal;\n${shader.fragmentShader}`
      .replace('#include <lights_fragment_begin>', `if (floodOn > 0.0) {
        float lit = 0.0;
        for (int i = 0; i < ${SPOTS}; i++) {
          vec3 to = floodFrom[i].xyz - vFloodAt;
          float far = length(to);
          float fade = clamp(1.0 - far / floodFrom[i].w, 0.0, 1.0);
          lit += floodPower[i] * sqrt(fade) * max(0.25 + 0.75 * dot(normalize(vFloodNormal), to / far), 0.0);
        }
        totalEmissiveRadiance += diffuseColor.rgb * floodColor * (lit * floodOn);
      }
      #include <lights_fragment_begin>`);
  };
  return uniforms.floodOn;
}

export function createTankerLights() {
  const glows = createBillboards({ most: L.position.length + L.lamps.length + 2, additive: true, lumpy: false, minAngle: L.minAngle });
  const nozzle = createBillboards({ most: 1, additive: true, lumpy: false }); // goes in the boom's group
  const color = new THREE.Color();
  const add = (into, at, hex, size, opacity) => {
    color.setHex(hex).convertLinearToSRGB(); // the sprite shader writes screen colours
    into.add(at[0], at[1], at[2], size, color.r, color.g, color.b, opacity);
  };
  const flashing = (seconds, every, lit) => seconds % every < lit;

  // seconds: a running clock. close: your jet is near with its door open. breakaway: the signal is on.
  function update(seconds, hour, { close = false, breakaway = false } = {}) {
    const dark = darkness(hour), lamp = L.lampDay + (1 - L.lampDay) * dark, B = L.beacons;
    glows.begin();
    for (const p of L.position) add(glows, p.at, p.hex, p.size, lamp);
    if (flashing(seconds, B.every, B.lit)) add(glows, B.upper, B.hex, B.size, lamp);
    if (breakaway) {
      if (flashing(seconds, B.fastEvery, B.fastLit)) add(glows, B.lower, B.hex, B.fastSize, 1);
    } else if (!close && flashing(seconds + B.every / 2, B.every, B.lit)) add(glows, B.lower, B.hex, B.size, lamp);
    nozzle.begin();
    if (dark > 0.02) {
      for (const at of L.lamps) add(glows, at, L.flood.hex, L.lamp.size, L.lamp.glow * dark);
      add(nozzle, L.boomLamp.at, L.flood.hex, L.boomLamp.size, dark);
    }
    glows.end();
    nozzle.end();
  }

  return { mesh: glows.mesh, boomMesh: nozzle.mesh, update };
}
