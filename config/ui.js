// Display settings. Angles in degrees, distances in metres.
import { COCKPIT } from './cockpit.js';

export const UI = {
  // The HUD glass. Must match the frame in cockpit/cockpit.js.
  hudGlass: { width: 0.2, height: 0.184, x: 0, y: -0.031 - COCKPIT.eyeDrop, z: -0.7 },
  helmet: {
    distance: 1.6,
    crossSize: 1.4,      // how wide the plus shape looks, degrees
    boxSize: 2.2,        // how wide the box round a radar target looks, degrees
    boxRange: 15000,     // the helmet boxes only show planes this near, metres (the radar screen reaches farther)
    lockAngle: 4,        // how near the crosshair a plane must be for B to lock it, degrees
    crossDistance: 50,
    forwardYaw: 18,      // hidden while looking this close to straight ahead
    forwardUp: 20,
    lookDown: -27,       // hidden when looking down into the cockpit
    margin: 3,           // extra angle before switching, to stop flicker
    fadeSeconds: 0.25,
  },
};
