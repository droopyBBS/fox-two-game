// The grass and soil on the valley floor and the hills: one texture, drawn by code, shared by
// both so there is no seam. It mostly changes brightness; the green comes from the base colour.
import * as THREE from 'three';
import { ENEMY_BASE } from '../config/enemy-base.js';

// The floor's green. The same as the lowest band in mountain-colors.js.
const GRASS = new THREE.Color(0x56704a);
// The floor of the dry country up north. The same as the lowest dry band in mountain-colors.js.
const SAND = new THREE.Color(0x9c8159);

// Metres covered by the texture: underfoot, close up, and much larger so height can be judged.
// The other two must divide FAR exactly, and FAR the size of a hill piece (9 km).
const UNDER = 7.5;
const NEAR = 60;
const FAR = 4500;
// The floor must move in whole steps of this, and the hill pieces be a multiple of it.
export const GROUND_PERIOD = FAR;

const SIZE = 1024;
const STORE = 0.5; // a texel that changes nothing is stored as this, leaving room to brighten

// Texture position of a point so many metres east and north of a period corner.
export function groundUV(east, north, uv, at) {
  uv[at] = east / NEAR;
  uv[at + 1] = north / NEAR;
}

// The same "random" numbers every time.
function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth noise from -1 to 1 with `cells` bumps across the texture, so it tiles without an edge.
function noise(cells, next) {
  const grid = Float32Array.from({ length: cells * cells }, () => next() * 2 - 1);
  const low = new Int32Array(SIZE), high = new Int32Array(SIZE), part = new Float32Array(SIZE);
  for (let i = 0; i < SIZE; i++) {
    const x = (i / SIZE) * cells, t = x - Math.floor(x);
    low[i] = Math.floor(x);
    high[i] = (low[i] + 1) % cells;
    part[i] = t * t * (3 - 2 * t);
  }
  return (x, y) => {
    const a = low[y] * cells, b = high[y] * cells;
    const top = grid[a + low[x]] + (grid[a + high[x]] - grid[a + low[x]]) * part[x];
    const bottom = grid[b + low[x]] + (grid[b + high[x]] - grid[b + low[x]]) * part[x];
    return top + (bottom - top) * part[y];
  };
}

// Small clumps of grass, lit on one side and shaded on the other. They wrap at the edges.
function tufts(light, next) {
  for (let n = 0; n < 14000; n++) {
    const x = Math.floor(next() * SIZE), y = Math.floor(next() * SIZE);
    const radius = 2 + Math.floor(next() * 4), strength = 0.08 + next() * 0.14;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const d = (dx * dx + dy * dy) / (radius * radius);
        if (d > 1) continue;
        const at = ((y + dy + SIZE) % SIZE) * SIZE + ((x + dx + SIZE) % SIZE);
        light[at] *= 1 + strength * (1 - d) * (dy > 0 ? 1 : -1);
      }
    }
  }
}

const smooth = (from, to, v) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

// Returns the texture, and what to multiply a texel by so that the average changes nothing.
function paint() {
  const next = random(7);
  // Bumps across the texture: 12 m, 5 m, 2 m, 60 cm, 20 cm and 12 cm wide when close up.
  const [a, b, c, d, e, f] = [5, 12, 32, 96, 256, 512].map((cells) => noise(cells, next));
  const dry = noise(9, next), soil = noise(23, next), ragged = noise(80, next);
  const light = new Float32Array(SIZE * SIZE).fill(1);
  tufts(light, next);

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext('2d');
  const image = context.createImageData(SIZE, SIZE);
  // Linear brightness to the bytes of an sRGB picture.
  const encode = Uint8ClampedArray.from({ length: 4096 }, (_, i) => {
    const v = i / 4095;
    return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
  });
  const decode = Float32Array.from({ length: 256 }, (_, i) => new THREE.Color().setRGB(i / 255, 0, 0, THREE.SRGBColorSpace).r);
  const sum = [0, 0, 0], tint = [0, 0, 0];
  const earth = [1.35, 1.0, 0.9];

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const at = y * SIZE + x;
      const shade = light[at] * (1 + 0.19 * a(x, y) + 0.17 * b(x, y) + 0.16 * c(x, y)
        + 0.14 * d(x, y) + 0.11 * e(x, y) + 0.1 * f(x, y));
      // Drier, yellower patches, and here and there bare soil.
      const straw = smooth(0.05, 0.6, dry(x, y) + 0.3 * c(x, y));
      const bare = smooth(0.42, 0.62, soil(x, y) + 0.35 * ragged(x, y));
      tint[0] = 1 + 0.14 * straw;
      tint[1] = 1 + 0.06 * straw;
      tint[2] = 1 - 0.08 * straw;
      for (let k = 0; k < 3; k++) {
        const value = shade * (tint[k] + (earth[k] - tint[k]) * bare) * STORE;
        const byte = encode[Math.round(Math.min(1, Math.max(0, value)) * 4095)];
        image.data[at * 4 + k] = byte;
        sum[k] += decode[byte];
      }
      image.data[at * 4 + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  const gain = new THREE.Vector3(...sum.map((total) => (SIZE * SIZE) / total));
  return { map, gain };
}

let painted = null;

// The material for the floor, or with `hills` for the land that has its own vertex colours.
export function createGroundMaterial({ hills = false, ...settings } = {}) {
  painted ??= paint();
  const { map, gain } = painted;
  const material = new THREE.MeshLambertMaterial({
    ...settings, map, vertexColors: hills, color: hills ? 0xffffff : GRASS,
  });
  // The floor's place on the map (east, north of its middle), for where it turns brown (world.js).
  const mapAt = { value: new THREE.Vector2() };
  material.userData.mapAt = mapAt.value;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.mapAt = mapAt;
    shader.uniforms.sand = { value: SAND };
    shader.uniforms.gain = { value: gain };
    shader.uniforms.grass = { value: GRASS };
    // The texture three times. The large one is turned a quarter so it does not line up with the
    // others. The smaller ones fade with distance, where their repeats would show as a pattern.
    let detail = `
      vec3 detail = texture2D(map, vMapUv).rgb * gain;
      detail = mix(detail, vec3(1.0), 0.75 * smoothstep(120.0, 900.0, length(vViewPosition)));
      vec3 broad = texture2D(map, vMapUv.yx * ${(NEAR / FAR).toFixed(8)} + vec2(0.37, 0.61)).rgb * gain;
      detail *= mix(vec3(1.0), broad, 0.75);
      vec3 under = texture2D(map, vMapUv * ${(NEAR / UNDER).toFixed(8)}).rgb * gain;
      detail *= mix(under, vec3(1.0), 0.4 + 0.6 * smoothstep(10.0, 70.0, length(vViewPosition)));`;
    if (hills) {
      shader.vertexShader = 'attribute float dry;\nvarying float vDry;\nvarying float vHeight;\n' + shader.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHeight = position.y;\nvDry = dry;');
      // Higher up it is rock, which takes the light and dark but not the colours. Snow stays clean.
      detail += `
      detail = mix(detail, vec3(dot(detail, vec3(0.333))), smoothstep(150.0, 500.0, vHeight));
      detail = mix(detail, vec3(1.0), 0.85 * smoothstep(0.35, 0.7, dot(vColor.rgb, vec3(0.333))));`;
      // At the very foot the colour is exactly the floor's, so the valley edge does not show.
      shader.fragmentShader = 'varying float vDry;\nvarying float vHeight;\nuniform vec3 grass;\nuniform vec3 sand;\n' + shader.fragmentShader
        .replace('#include <color_fragment>',
          'diffuseColor.rgb *= mix(mix(grass, sand, vDry), vColor.rgb, smoothstep(0.0, 60.0, vHeight));');
    } else {
      // The floor turns brown going north: the same sum as dryness() in sim/terrain-base.js.
      shader.vertexShader = 'uniform vec2 mapAt;\nvarying vec2 vMap;\n' + shader.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMap = mapAt + position.xy;');
      shader.fragmentShader = 'varying vec2 vMap;\nuniform vec3 sand;\n' + shader.fragmentShader;
      detail += `
      float edge = vMap.y + 1800.0 * sin(vMap.x / 3100.0) + 900.0 * sin(vMap.x / 1300.0 + 2.0);
      diffuseColor.rgb = mix(diffuseColor.rgb, sand, smoothstep(${ENEMY_BASE.dry.from.toFixed(1)}, ${ENEMY_BASE.dry.full.toFixed(1)}, edge));`;
    }
    shader.fragmentShader = 'uniform vec3 gain;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', `${detail}\n      diffuseColor.rgb *= detail;`);
  };
  material.customProgramCacheKey = () => (hills ? 'hill ground' : 'floor ground');
  return material;
}
