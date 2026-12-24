// The afterburner flame behind the nozzle: a hot orange core, a faint blue outer flame and
// a row of shock diamonds, all flickering. Only the outside view can really see it.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';

const NOZZLE = [0, -0.81, 9.9]; // the back of the engine, before the fuselage is lowered

// A flame running back from z = 0 to z = 1. stops: [distance, radius, colour, opacity].
// Drawn in order (outer flame, core, diamonds) so each stays visible against a bright sky.
function plume(stops, order) {
  const sides = 24;
  const position = [], color = [], index = [];
  const c = new THREE.Color();
  for (const [z, radius, hex, opacity] of stops) {
    c.set(hex);
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      position.push(Math.cos(a) * radius, Math.sin(a) * radius, z);
      color.push(c.r, c.g, c.b, opacity);
    }
  }
  for (let ring = 0; ring < stops.length - 1; ring++) {
    for (let i = 0; i < sides; i++) {
      const a = ring * (sides + 1) + i, b = a + sides + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 4));
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, fog: false,
  }));
  mesh.renderOrder = order;
  return mesh;
}

export function createAfterburner() {
  const group = new THREE.Group();
  group.position.set(NOZZLE[0], NOZZLE[1] - COCKPIT.railDrop, NOZZLE[2]);

  const outer = plume([[0, 0.4, 0x5a78d8, 0.55], [0.15, 0.46, 0x6a58c0, 0.4], [0.5, 0.32, 0x8a4a80, 0.2], [1, 0.05, 0x60304a, 0]], 3);
  const core = plume([[0, 0.3, 0xffb050, 0.9], [0.12, 0.27, 0xff7a18, 0.8], [0.4, 0.18, 0xe0480c, 0.5], [0.75, 0.05, 0x902808, 0]], 4);
  // Bright ring of flame inside the nozzle.
  const mouth = plume([[0, 0.39, 0xff8a28, 0.9], [0.001, 0.01, 0xfff4da, 1]], 4);
  mouth.position.z = -0.1;

  const diamondShape = plume([[-1, 0.01, 0xffd890, 0], [0, 1, 0xfff0c0, 0.95], [1, 0.01, 0xffd890, 0]], 5);
  const diamonds = Array.from({ length: 5 }, () => {
    const d = diamondShape.clone();
    group.add(d);
    return d;
  });
  group.add(outer, core, mouth);

  let time = 0;
  // power: engine setting 0..100; above 50 is afterburner.
  function update(power, dt) {
    const wet = THREE.MathUtils.clamp((power - 50) / 50, 0, 1);
    group.visible = wet > 0.02;
    if (!group.visible) return;
    time += dt;
    const flicker = 1 + 0.05 * Math.sin(time * 71) + 0.04 * Math.sin(time * 43 + 1.7);
    const length = (2 + 4.5 * wet) * flicker;
    outer.scale.set(flicker, flicker, length);
    core.scale.set(1, 1, length * (0.95 + 0.05 * Math.sin(time * 97)));
    diamonds.forEach((d, i) => {
      // Each one further back, smaller and fainter; they appear as the burner opens up.
      const size = (0.2 - i * 0.028) * (0.7 + 0.3 * wet) * flicker;
      d.position.z = 0.45 + i * (0.42 + 0.22 * wet);
      d.scale.set(size, size, size * 1.1);
      d.visible = i < 1 + Math.round(wet * 4);
    });
  }
  update(0, 0);

  return { group, update };
}
