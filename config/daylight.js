// Time of day. The slider in the menu picks an hour (0 to 24); these are the looks it blends between.
// Colours are hex. hemi is the sky and ground light, sun is the sun by day and a dim moon by night.
// stars is how bright the stars are (0 to 1). Noon is the look the game had before there was a slider.
const DAY = { top: 0x3f78c4, horizon: 0xb8d4ea, hemiSky: 0xffffff, hemiGround: 0x445533, hemi: 2.2, sunColor: 0xffffff, sun: 1.2, stars: 0 };
const DAWN = { top: 0x2b3d73, horizon: 0xe8935a, hemiSky: 0x9aa0c4, hemiGround: 0x3a3340, hemi: 1.1, sunColor: 0xffa060, sun: 0.7, stars: 0.3 };
const NIGHT = { top: 0x03050c, horizon: 0x0a0f1e, hemiSky: 0x3a4a7c, hemiGround: 0x151a26, hemi: 0.55, sunColor: 0x9aaad8, sun: 0.3, stars: 1 };

export const DAYLIGHT = {
  startHour: 12,
  // [hour, look]: between two the values are mixed. Hour 24 must match hour 0.
  keys: [[0, NIGHT], [5, NIGHT], [6.5, DAWN], [8.5, DAY], [15.5, DAY], [17.5, DAWN], [19, NIGHT], [24, NIGHT]],
  stars: 700,           // how many
  starSize: 2,          // pixels
  nudge: 0.5,           // hours moved by one press of the arrow keys on the menu
  sunTilt: 0.3,         // how far the sun leans to the north-south side
  lowestSun: 0.15,      // the light never comes in lower than this (height of its direction, 0 to 1)
  // The sun you see in the sky (world/sun.js). Angles are in degrees.
  disc: {
    distance: 78000,    // metres away: just inside the sky sphere
    size: 1.6,          // how wide the disc looks (the real sun is 0.5, too small to see well in the headset)
    haloSize: 30,       // how wide the whole halo is
    gone: -1.5,         // at this height above the horizon and lower it is not drawn
    full: 0,            // from this height up it is at full strength
    starsClear: [9, 15], // degrees from the sun's middle: no stars inside the first, all of them past the second
    // [height above the horizon, disc colour, halo colour, halo strength]: between two the values are mixed.
    keys: [[0, 0xff8a3c, 0xff6a28, 0.9], [8, 0xffd08a, 0xffb060, 0.8], [25, 0xfff6de, 0xffeac4, 0.7]],
  },
};
