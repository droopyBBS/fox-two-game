// The optical landing aid ("the meatball") beside the landing strip: an amber light that sits
// level with a row of green lights when the jet is on the glide path, above them when high, below
// them when low (and red when very low). It is drawn for the jet's own position, and magnified with
// distance, as the real lens is bright enough to be seen from miles away. Looks only: the glide
// path it shows is LANDING.glide to the hook's aim wire, which is where the physics catches the hook.
import * as THREE from 'three';
import { CARRIER, LANDING } from '../config/carrier.js';
import { fromDeck, fromStrip, toStrip, STRIP, toDeck } from '../sim/carrier.js';
import { hookTip } from '../sim/hook.js';
import { N, E, ALT } from '../sim/flight.js';

const RAD = Math.PI / 180;
const STEP = 0.45;       // metres the ball moves in the lens for each 0.35 degrees off the glide path
const FAR = 7000;        // beyond this it is not drawn
const MAGNIFY = { from: 250, most: 12 }; // the lights grow in step with distance beyond 250 m, to at most 12 times

function glow(color) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const g = canvas.getContext('2d');
  const fade = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  fade.addColorStop(0, '#ffffff');
  fade.addColorStop(0.25, color);
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export function createMeatball(world) {
  // Where the lens stands: port of the strip, a platform at deck height.
  const spot = fromStrip(LANDING.lens.along, -LANDING.lens.aside);
  const place = fromDeck(spot.x, spot.y);
  const group = new THREE.Group();
  group.position.set(place.east, CARRIER.deckHeight, -place.north);
  // The strip's across direction, in the world, turns the lens to face the approach.
  group.rotation.y = Math.atan2(STRIP.ry, -STRIP.rx);

  const housing = new THREE.Mesh(new THREE.BoxGeometry(3, 4.4, 0.9), new THREE.MeshLambertMaterial({ color: 0x2a2d30 }));
  housing.position.y = 2.7;
  const platform = new THREE.Mesh(new THREE.BoxGeometry(5.5, 6, 4.5), new THREE.MeshLambertMaterial({ color: 0x585c60 })); // a sponson hung off the deck edge
  platform.position.y = 0.6 - 3;
  group.add(housing, platform);

  // The lights, scaled up with distance about the middle of the lens face.
  const lights = new THREE.Group();
  lights.position.set(0, 2.7, 0.7);
  const green = new THREE.MeshBasicMaterial({ color: 0x5dff7a, fog: false });
  for (const side of [-1, 1]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.22), green);
    bar.position.x = side * 1.45;
    lights.add(bar);
  }
  const amber = new THREE.SpriteMaterial({ map: glow('#ffb020'), blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const red = new THREE.SpriteMaterial({ map: glow('#ff2a1a'), blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const ball = new THREE.Sprite(amber);
  ball.scale.setScalar(1.3);
  lights.add(ball);
  group.add(lights);
  world.add(group);

  const aimAlong = LANDING.wires[LANDING.aim];
  // The glide path error in degrees (positive: high) for a jet in this state.
  function error(s) {
    const tip = hookTip(s);
    const d = toDeck(tip.north, tip.east);
    const strip = toStrip(d.x, d.y);
    const run = Math.max(8, aimAlong - strip.along);
    return Math.atan2(tip.alt - CARRIER.deckHeight, run) / RAD - LANDING.glide;
  }

  return {
    group,
    error,
    // Call every frame with the jet's state.
    update(s) {
      const d = Math.hypot(s[N] - place.north, s[E] - place.east);
      group.visible = d < FAR;
      if (!group.visible) return;
      const f = Math.min(MAGNIFY.most, Math.max(1, d / MAGNIFY.from));
      lights.scale.setScalar(f);
      const e = error(s);
      ball.position.y = Math.max(-4.5, Math.min(4.5, e / 0.35)) * STEP;
      ball.material = e < -1 ? red : amber;
    },
  };
}
