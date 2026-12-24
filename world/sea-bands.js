// What a slice across the coast looks like this far east: from the scrub behind the beach, over the
// sand and surf, out to deep water. world/sea.js joins the slices up. Everything repeats every WAVE
// metres, like the coast itself, and only the water's edge matters to the physics. The noise picture
// that breaks up the foam and mottles the colours is here too.
import * as THREE from 'three';
import { COAST_SOUTH, WAVE, beachWidth, rockiness, shoreline, slant } from '../sim/terrain.js';

export const TILE = 375; // metres across the noise picture, a whole number to a chunk of sea.js
export const OPEN = COAST_SOUTH - 1100; // the slices end here, and plain deep water begins

const hex = (value) => new THREE.Color(value);
const SCRUB = hex(0x77794f), SAND = hex(0xcdb88a), PALE = hex(0xded0a8), WET = hex(0x8f7c5a);
const ROCK = hex(0x625a4e), DARK_ROCK = hex(0x3b3a36);
const SANDY = hex(0x5c9a8c), OFF_ROCK = hex(0x285660), REEF = hex(0x1f4a50);
const SHELF = hex(0x2f7f89), MIDDLE = hex(0x246381);
export const DEEP = hex(0x1d5478);

// Smooth random 0 to 1, changing about every 'size' metres, the same every time, repeating with WAVE.
function random(east, size, seed) {
  const count = Math.round(WAVE / size);
  const at = ((((east / WAVE) % 1) + 1) % 1) * count;
  const i = Math.floor(at), t = at - i;
  const value = (k) => {
    let h = Math.imul(k % count, 374761393) + Math.imul(seed, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  return value(i) + (value(i + 1) - value(i)) * t * t * (3 - 2 * t);
}
const clamp = (v) => Math.min(1, Math.max(0, v));
const mix = (a, b, t) => a.clone().lerp(b, clamp(t));

// Out from the shore, things follow the big shape of the coast, not every notch: otherwise the
// colours jerk in and out at the points and show as teeth. Averaged over 600 m each way, from
// values taken once every EVERY metres (working each out afresh made loading slow).
const EVERY = 50;
function smoothed(of) {
  const count = WAVE / EVERY;
  const table = Array.from({ length: count }, (_, i) => of(i * EVERY));
  const at = (i) => table[((i % count) + count) % count];
  const mean = Array.from({ length: count }, (_, i) => {
    let sum = 0;
    for (let d = -11; d <= 11; d++) sum += at(i + d) * (12 - Math.abs(d));
    return sum / 144;
  });
  return (east) => {
    const x = east / EVERY, i = Math.floor(x), j = ((i % count) + count) % count;
    return mean[j] + (mean[(j + 1) % count] - mean[j]) * (x - i);
  };
}
const calmShore = smoothed(shoreline), calmSlant = smoothed(slant), calmRock = smoothed(rockiness);

// The rows a distant slice keeps (numbers into the list 'column' returns).
export const COARSE = [0, 1, 3, 4, 5, 6, 8, 15, 17, 18, 19];

// [metres north, colour, how solid, how much foam, how mottled, metres north of the water's edge]
// from land to sea, never going back north. Mottling above 1 means rock. Foam and mottling are broken up by a noise picture in sea.js.
export function column(east) {
  const shore = shoreline(east), wide = slant(east), rocky = rockiness(east);
  const sand = beachWidth(east), smooth = calmShore(east);
  const broad = calmSlant(east), stormy = calmRock(east); // the same two, for offshore
  const a = random(east, 90, 1), b = random(east, 260, 2), c = random(east, 700, 3), d = random(east, 1900, 4);
  const speck = random(east, 140, 5);
  const stony = clamp((rocky - 0.3) * 2 + Math.max(0, random(east, 1100, 7) - 0.7) * 2 - 0.2 * random(east, 500, 23)); // rock instead of sand

  const rows = [];
  let last = Infinity;
  const row = (north, colour, foam = 0, mottle = 1, solid = 1) => {
    last = Math.min(last, north);
    rows.push([last, colour, solid, clamp(foam), mottle, last - shore]);
  };
  const ground = mix(mix(SAND, PALE, c * 1.4 - 0.2), ROCK, stony);

  // Land: the edge of the grass is ragged, and fades into scrub and then sand.
  // Bare rock reaches in and out: broad slabs here, hardly any there.
  const crag = stony * (4 + 48 * random(east, 75, 10) ** 2 + 20 * random(east, 260, 21));
  const stone = mix(DARK_ROCK, ROCK, random(east, 110, 22)), rough = 1 + 1.3 * stony;
  const top = shore + sand + (4 + crag) * wide;
  row(top + (14 + 45 * a * a + 30 * d) * wide, SCRUB, 0, 1, 0);
  row(top, mix(mix(SCRUB, ground, 0.35 + 0.4 * speck), stone, stony * 0.4), 0, rough);
  row(shore + Math.max(sand * (0.55 + 0.3 * b), (9 + 0.7 * crag) * wide), ground, 0, rough);
  row(shore + Math.max(sand * 0.28, (7 + 8 * a + 0.4 * crag) * wide), mix(ground, mix(WET, stone, stony), 0.15 + 0.25 * a), 0, rough);
  row(shore + (5 + 5 * b) * wide, mix(WET, stone, stony * 0.8), stony * (a - 0.4), rough);
  row(shore, mix(mix(WET, SHELF, 0.2), DARK_ROCK, stony), stony * (b - 0.35), rough);

  // The water. Its first row is at the very same place: a hard edge, the one you crash into.
  const nearShore = mix(mix(SANDY, SHELF, 0.7 * (1 - d)), OFF_ROCK, rocky * 1.2);
  const surf = clamp(0.4 + 0.9 * (b - 0.4) + 0.5 * (a - 0.5) + 0.6 * rocky);
  row(shore, nearShore, 0.35 + 0.6 * surf);
  row(shore - (10 + 26 * a * surf + 30 * rocky * b) * wide, nearShore, surf * 0.8);
  row(shore - (30 + 30 * b + 45 * rocky * a) * wide, nearShore, rocky * a * 0.4);

  const offShore = mix(mix(SANDY, SHELF, 0.7 * (1 - d)), OFF_ROCK, stormy * 1.2);

  // Two lines of breakers off the sand. They come in lengths, each nearer or further out, and in
  // places there are none.
  const broken = (size, seed, from) => clamp((random(east, size, seed) - from) * 3.2);
  const first = (50 + 60 * c + 45 * random(east, 450, 11)) * broad;
  const breaking = broken(260, 8, 0.34) * clamp(0.45 + random(east, 130, 12)) * (1 - 0.7 * stormy);
  const trail = 16 + 50 * breaking * random(east, 300, 13); // spent foam behind the crest
  row(shore - first, offShore);
  row(shore - first - 10 * broad, offShore, breaking);
  row(shore - first - (14 + trail) * broad, offShore, breaking * 0.25);
  const second = first + trail + (65 + 90 * random(east, 500, 14)) * broad;
  const outer = broken(420, 9, 0.48) * clamp(2 * random(east, 150, 15) - 0.3) * (1 - stormy);
  row(shore - second, mix(offShore, SHELF, 0.4));
  row(shore - second - 10 * broad, mix(offShore, SHELF, 0.5), outer * 0.85);
  row(shore - second - 36 * broad, mix(offShore, SHELF, 0.65));

  // The shelf: broad in the bays, narrow off the points, mottled with sand, weed and reef.
  const shelf = 60 + 380 * (1 - stormy) * (0.25 + c) + 160 * random(east, 800, 16);
  const weed = (size, seed) => clamp((random(east, size, seed) - 0.55) * 3 + stormy * 0.5) * 0.65;
  // Off a point the smoothed coast lies inland of the breakers: keep room between the colours, or
  // they meet in a hard straight edge.
  const clear = (north, gap) => Math.min(north, last - gap * broad);
  row(clear(smooth - shelf * (0.6 + 0.3 * random(east, 500, 19)), 50), mix(mix(SHELF, offShore, 0.6 * b), REEF, weed(420, 6)));
  row(clear(smooth - shelf - 40 - 160 * random(east, 650, 20), 70), mix(mix(SHELF, MIDDLE, b), REEF, weed(560, 17) * 0.7));
  row(clear(smooth - shelf - 230 - 260 * random(east, 900, 18), 110), mix(MIDDLE, DEEP, c), 0, 0.3);
  row(smooth - 1000, DEEP, 0, 0);
  row(OPEN, DEEP, 0, 0);
  return rows;
}

// Smooth noise that tiles, with every value from 0 to 1 equally common. It breaks the foam into
// lace and patches and mottles the sand and shallows. Far away it blurs to plain average.
export function grain() {
  const size = 256, values = new Float32Array(size * size);
  for (const [count, weight] of [[4, 1], [8, 0.8], [16, 0.6], [32, 0.45], [64, 0.35]]) {
    const lattice = Array.from({ length: count * count }, (_, i) => {
      let h = Math.imul(i + count * 7919, 374761393);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
    });
    const at = (x, y) => lattice[(y % count) * count + (x % count)];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x * count / size, v = y * count / size, i = Math.floor(u), j = Math.floor(v);
        const a = (u - i) * (u - i) * (3 - 2 * (u - i)), b = (v - j) * (v - j) * (3 - 2 * (v - j));
        const low = at(i, j) * (1 - a) + at(i + 1, j) * a, high = at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a;
        values[y * size + x] += weight * (low * (1 - b) + high * b);
      }
    }
  }
  const data = new Uint8Array(size * size);
  [...values.keys()].sort((a, b) => values[a] - values[b])
    .forEach((pixel, rank) => { data[pixel] = Math.floor(rank * 256 / values.length); });
  const texture = new THREE.DataTexture(data, size, size, THREE.RedFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

// Adds the foam and mottling to the coast's material. The picture is read at three sizes, all
// whole numbers to a CHUNK, so nothing moves when the coast is refilled.
export function addSurf(shader, picture) {
  shader.uniforms.grain = { value: picture };
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
      attribute vec3 surf;
      varying vec3 vSurf;
      varying vec2 vGround;`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vSurf = surf;
      vGround = position.xz / ${TILE.toFixed(1)};`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      uniform sampler2D grain;
      varying vec3 vSurf;
      varying vec2 vGround;`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      // 'fine' lies along the shore, the way surf does, whichever way the coast runs. 'speck' and
      // 'broad' stay put on the ground.
      float fine = texture2D(grain, vec2(vGround.x, vSurf.z * ${(2.3 / TILE).toFixed(6)})).r;
      float speck = texture2D(grain, vGround * 4.0 + 0.37).r;
      float broad = texture2D(grain, vGround * 0.25 + 0.71).r;
      float mottle = min(vSurf.y, 1.0), rock = max(vSurf.y - 1.0, 0.0);
      diffuseColor.rgb *= 1.0 + mottle * (0.12 * (fine - 0.5) + 0.18 * (broad - 0.5) + 0.08 * (speck - 0.5));
      // Rock: broken into light and shadow, with tufts of scrub in it.
      diffuseColor.rgb *= 1.0 + rock * 0.7 * (speck - 0.5);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.15, 0.07),
        min(rock, 1.0) * smoothstep(0.55, 0.8, speck * 0.6 + broad * 0.4) * step(0.01, vSurf.z));
      // A ragged edge where the sand or rock gives way to grass.
      diffuseColor.a = smoothstep(-0.2, 0.2, diffuseColor.a * 1.4 - 0.2 - speck);
      float lace = smoothstep(0.32, 0.68, fine * 0.5 + speck * 0.3 + broad * 0.2);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.84, 0.83), clamp(vSurf.x * (0.1 + 1.8 * lace), 0.0, 1.0));`);
}
