// Shapes and paint colours shared by the parts of the outside of the jet.
import * as THREE from 'three';

export const PAINT = {
  top: 0x848d95, side: 0x848d95, belly: 0x848d95, // one grey all over
  line: 0x50575e, inside: 0x0c0d0f, nozzle: 0x46433f,
  white: 0xc8ccd0, dark: 0x23282e, yellow: 0xd2a922, red: 0xa8261c, green: 0x1f8a4c,
};

// A surface through rows of points. Every row has the same number of points.
export function skin(rows) {
  const n = rows[0].length;
  const index = [];
  for (let r = 0; r < rows.length - 1; r++) {
    for (let i = 0; i < n - 1; i++) {
      const a = r * n + i, b = a + n;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat(2), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// Round off a list of equal-length number rows by adding rows between them.
export function smooth(list, steps = 4) {
  const out = [];
  for (let i = 0; i < list.length - 1; i++) {
    const [a, b, c, d] = [list[Math.max(0, i - 1)], list[i], list[i + 1], list[Math.min(list.length - 1, i + 2)]];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      out.push(b.map((v, k) => {
        const curve = THREE.MathUtils.lerp(v, c[k], t)
          + (t * (1 - t) / 4) * ((c[k] - a[k]) * (1 - t) - (d[k] - v) * t);
        return curve;
      }));
    }
  }
  out.push(list[list.length - 1]);
  return out;
}

// Part of a body with oval cross-sections: [z, halfWidth, top, bottom].
// Angles run from the top (0) round through the right side.
export function arc(sections, from, to, sides) {
  return skin(sections.map(([z, half, top, bottom]) => Array.from({ length: sides + 1 }, (_, i) => {
    const a = from + (to - from) * (i / sides);
    return [Math.sin(a) * half, (top + bottom) / 2 + Math.cos(a) * (top - bottom) / 2, z];
  })));
}

// A whole body, painted darker on top and lighter underneath.
export function painted(solids, sections) {
  const rows = smooth(sections);
  solids.add(arc(rows, -1.05, 1.05, 14), PAINT.top);
  for (const s of [-1, 1]) solids.add(arc(rows, s * 1.05, s * 2.2, 8), PAINT.side);
  solids.add(arc(rows, 2.2, Math.PI * 2 - 2.2, 12), PAINT.belly);
}

// Wings and fins: a streamlined section, thick near the front and sharp at the back.
// Each station is { at: [x, y], lead, trail, thick }; lead and trail are z positions.
// normal is the direction of the thickness: 'y' for wings, 'x' for fins.
export function foil(stations, normal = 'y') {
  const shape = (t) => 5 * (0.2969 * Math.sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1036 * t ** 4);
  // A point on the surface: s from the first station (0) to the last (1), t from front to back.
  function point(s, t, face, lift = 0) {
    const i = Math.min(stations.length - 2, Math.floor(s * (stations.length - 1)));
    const f = s * (stations.length - 1) - i;
    const a = stations[i], b = stations[i + 1];
    const mix = (u, v) => u + (v - u) * f;
    const p = [mix(a.at[0], b.at[0]), mix(a.at[1], b.at[1]), mix(a.lead + (a.trail - a.lead) * t, b.lead + (b.trail - b.lead) * t)];
    p[normal === 'y' ? 1 : 0] += face * (shape(t) * mix(a.thick, b.thick) + lift);
    return p;
  }
  const chord = [0, 0.015, 0.05, 0.12, 0.22, 0.35, 0.5, 0.65, 0.8, 0.9, 1];
  const side = (face) => skin(stations.map((_, i) => chord.map((t) => point(i / (stations.length - 1), t, face))));
  // A thin stripe lying on the surface from [s, t] to [s, t]; width is also [s, t].
  function stripe(from, to, width, face) {
    return skin(Array.from({ length: 9 }, (_, i) => {
      const s = from[0] + (to[0] - from[0]) * (i / 8), t = from[1] + (to[1] - from[1]) * (i / 8);
      return [point(s, t, face, 0.004), point(s + width[0], t + width[1], face, 0.004)];
    }));
  }
  // Just one patch of a face, from s0 to s1 and t0 to t1: lets a control surface be cut out of the skin.
  function patch(s0, s1, t0, t1, face) {
    const cols = [t0, ...chord.filter((t) => t > t0 + 1e-6 && t < t1 - 1e-6), t1];
    return skin(Array.from({ length: 5 }, (_, i) => {
      const s = s0 + (s1 - s0) * (i / 4);
      return cols.map((t) => point(s, t, face));
    }));
  }
  // A wall through the thickness, from [s, t] to [s, t]: an end rib or the front of a control surface.
  function web(from, to) {
    return skin(Array.from({ length: 5 }, (_, i) => {
      const s = from[0] + (to[0] - from[0]) * (i / 4), t = from[1] + (to[1] - from[1]) * (i / 4);
      return [point(s, t, 1), point(s, t, -1)];
    }));
  }
  return { side, stripe, point, patch, web };
}
