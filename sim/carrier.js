// Where the carrier's deck is, the landing strip on it, and where the jet starts. No graphics code.
// "Deck coordinates" are (x forward from the middle of the deck, y to starboard), in metres: the
// ship lies east to west with its bow to the west (config/carrier.js).
import { CARRIER, CATAPULT, LANDING } from '../config/carrier.js';
import { CG, TYRES } from '../config/landing-gear.js';

const { north: SHIP_N, east: SHIP_E, deckHeight, outline } = CARRIER;
const RAD = Math.PI / 180;

// A world place (metres north, east) in deck coordinates, and back.
export const toDeck = (north, east) => ({ x: SHIP_E - east, y: north - SHIP_N });
export const fromDeck = (x, y) => ({ north: SHIP_N + y, east: SHIP_E - x });

function inside(x, y, polygon) {
  let in_ = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i], [xj, yj] = polygon[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) in_ = !in_;
  }
  return in_;
}

// Height of the flight deck above the sea at this place, or minus infinity if there is no deck.
export function deckAt(north, east) {
  const { x, y } = toDeck(north, east);
  return Math.abs(x) <= CARRIER.length / 2 && Math.abs(y) <= CARRIER.width && inside(x, y, outline) ? deckHeight : -Infinity;
}

// The landing strip's own axes: "along" runs from its start towards the bow end, "across" to the
// jet's right as it lands. The same numbers in deck coordinates: u is along, r is across.
const turn = LANDING.angle * RAD;
export const STRIP = { ux: Math.cos(turn), uy: -Math.sin(turn), rx: Math.sin(turn), ry: Math.cos(turn) };
export function toStrip(x, y) {
  const dx = x - LANDING.originX, dy = y - LANDING.originY;
  return { along: dx * STRIP.ux + dy * STRIP.uy, across: dx * STRIP.rx + dy * STRIP.ry };
}
export function fromStrip(along, across) {
  return { x: LANDING.originX + along * STRIP.ux + across * STRIP.rx, y: LANDING.originY + along * STRIP.uy + across * STRIP.ry };
}
// The heading (degrees) of a jet landing along the strip: the ship's heading, turned to port.
export const landingHeading = () => (CARRIER.heading - LANDING.angle + 360) % 360;

// Where the jet's centre of gravity starts: nose wheel on the shuttle, heading for the bow.
export function launchSpot() {
  const { heading } = CARRIER;
  const noseAhead = CG[2] - TYRES.nose[2];            // the nose wheel is this far ahead of the centre of gravity
  const forward = CATAPULT.start - noseAhead;         // metres from the middle of the deck, towards the bow
  return { ...fromDeck(forward, CATAPULT.lane), heading };
}
