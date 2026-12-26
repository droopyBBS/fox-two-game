// What the sky and light look like at an hour. Pure numbers, no graphics: tested in node.
import { DAYLIGHT } from '../config/daylight.js';

const rgb = (hex) => [(hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255];
const mix = (a, b, t) => a + (b - a) * t;
const mixRgb = (a, b, t) => rgb(a).map((v, i) => mix(v, rgb(b)[i], t));

// hour: 0 to 24, wraps. Returns colours as [r, g, b] (0 to 1), strengths, and the light's direction.
export function lookAt(hour) {
  const h = ((hour % 24) + 24) % 24;
  const { keys, sunTilt, lowestSun } = DAYLIGHT;
  let i = 0;
  while (i < keys.length - 2 && h > keys[i + 1][0]) i++;
  const [h0, a] = keys[i], [h1, b] = keys[i + 1];
  const t = Math.min(1, Math.max(0, (h - h0) / (h1 - h0)));
  // The sun comes up in the east at 6, is overhead at 12, sets in the west at 18, and at night
  // the same path carries a low dim light under the horizon, so the shading never jumps.
  const angle = Math.PI * (h - 6) / 12;
  const dir = [Math.cos(angle), Math.max(Math.sin(angle), lowestSun), sunTilt];
  const length = Math.hypot(...dir);
  return {
    top: mixRgb(a.top, b.top, t), horizon: mixRgb(a.horizon, b.horizon, t),
    hemiSky: mixRgb(a.hemiSky, b.hemiSky, t), hemiGround: mixRgb(a.hemiGround, b.hemiGround, t),
    sunColor: mixRgb(a.sunColor, b.sunColor, t),
    hemi: mix(a.hemi, b.hemi, t), sun: mix(a.sun, b.sun, t), stars: mix(a.stars, b.stars, t),
    direction: dir.map((v) => v / length),
  };
}

// The sun in the sky at an hour: the same path as the light, but not held up at lowestSun, so it
// really sets. strength is 0 once it is below the horizon; glow is how strong the halo is.
export function sunAt(hour) {
  const h = ((hour % 24) + 24) % 24;
  const { sunTilt, disc } = DAYLIGHT;
  const angle = Math.PI * (h - 6) / 12;
  const dir = [Math.cos(angle), Math.sin(angle), sunTilt];
  const length = Math.hypot(...dir);
  const elevation = Math.asin(dir[1] / length) * 180 / Math.PI;
  const { keys, gone, full } = disc;
  let i = 0;
  while (i < keys.length - 2 && elevation > keys[i + 1][0]) i++;
  const [e0, disc0, halo0, glow0] = keys[i], [e1, disc1, halo1, glow1] = keys[i + 1];
  const t = Math.min(1, Math.max(0, (elevation - e0) / (e1 - e0)));
  return {
    direction: dir.map((v) => v / length), elevation,
    disc: mixRgb(disc0, disc1, t), halo: mixRgb(halo0, halo1, t), glow: mix(glow0, glow1, t),
    strength: Math.min(1, Math.max(0, (elevation - gone) / (full - gone))),
  };
}

// How much of a star shows (0 to 1): none on the sun or its halo. direction: the star's, length 1.
// sun: what sunAt gave; as the sun goes below the horizon the stars there come back with it.
export function starShow(direction, sun) {
  const [from, to] = DAYLIGHT.disc.starsClear;
  const along = direction.reduce((sum, v, i) => sum + v * sun.direction[i], 0);
  const apart = Math.acos(Math.min(1, Math.max(-1, along))) * 180 / Math.PI;
  const clear = Math.min(1, Math.max(0, (apart - from) / (to - from)));
  return 1 - sun.strength * (1 - clear);
}

export const clockText = (hour) => {
  const total = Math.round(((hour % 24) + 24) % 24 * 60) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};
