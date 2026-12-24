// The checklist card on the left leg: picking it up and turning it over. Metres.
export const CARD = {
  grab: { x: 0.11, y: 0.15, z: 0.08 }, // how near a squeeze must be: across, up the card, and off its face
  ejectClear: 0.15,  // nearer the ejection handle than this, the squeeze is the handle's
  settle: 0.25,      // share of the way back to the leg strap each frame after you let go
  key: 'KeyZ',       // turns it over on the desktop
};
