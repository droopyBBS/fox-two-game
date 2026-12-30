// Everything seen and felt during an ejection: the canopy going, the seat and legs that leave
// with you, rocket flame, parachute, smoke, shaking, the dimming of vision and the rumble.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { HANDLE_AT } from '../input/eject-handle.js';
import { createFigure } from './ejection-figure.js';
import { createEjectionEffects } from './ejection-effects.js';
import { takeCockpit, throwHood } from './ejection-taken.js';

// A dark ring closing in on the view, and a flash.
function createVision() {
  const material = new THREE.ShaderMaterial({
    uniforms: { dark: { value: 0 }, flash: { value: 0 } },
    vertexShader: 'varying vec3 at; void main() { at = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float dark; uniform float flash; varying vec3 at;
      void main() {
        float edge = dark * smoothstep(0.03, 0.45, 1.0 + at.z);
        float alpha = max(edge, flash);
        gl_FragColor = vec4(vec3(1.0, 0.75, 0.45) * (flash / max(alpha, 0.001)), alpha);
      }`,
    side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 16), material);
  mesh.renderOrder = 30;
  mesh.visible = false;
  return { mesh, set(dark, flash) {
    material.uniforms.dark.value = dark;
    material.uniforms.flash.value = flash;
    mesh.visible = dark > 0.01 || flash > 0.01;
  } };
}

export function createEjectionView({ jet, cockpit, camera, world }) {
  const figure = createFigure(); // you, your seat and the parachute
  const { rig } = figure; // this is what shakes
  jet.add(rig, figure.chute);

  // The seat's own handle is drawn in cockpit/seat.js; this glow shows when a hand is near it.
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe040, transparent: true, opacity: 0.3, depthWrite: false }));
  glow.position.copy(HANDLE_AT);
  jet.add(glow);

  const vision = createVision();
  camera.add(vision.mesh);
  const effects = createEjectionEffects(world);
  const at = new THREE.Vector3();
  let taken = null;    // set once the handle has been pulled (ejection-taken.js)
  let time = 0, rumbleAt = 0, smokeAt = 0, phase = null;

  function restore() {
    taken.restore();
    taken = null;
    effects.clear();
  }

  // Call every frame, after the cockpit is drawn. inReach: a hand is at the handle.
  function update(r, dt, hands, inReach) {
    const e = r.ejected;
    glow.visible = !e && inReach;
    if (!e) {
      if (taken) restore();
      phase = null;
      rig.visible = figure.chute.visible = false;
      vision.set(0, 0);
      return;
    }
    if (!taken) { figure.fit(); taken = takeCockpit(cockpit); }
    const { pilot, hood, home } = taken;
    time += dt;
    const fired = e.phase !== 'canopy';
    const boost = e.phase === 'rocket';

    throwHood(hood, home, e.t);
    pilot.group.visible = !fired;
    // Your arms stay with you (hand poses are in your frame, not the jet's), and still follow your hands.
    pilot.loose = fired;
    if (fired && pilot.armsGroup.parent !== jet) {
      jet.add(pilot.armsGroup);
      pilot.armsGroup.position.set(0, -COCKPIT.pilotDrop, 0);
    }
    figure.pose(e, time, Math.random());

    const opening = e.phase === 'chute' ? Math.max(0, 1 - e.since / 0.9) : 0;
    const shake = boost ? 0.022 : opening * 0.03;
    const jolt = e.phase === 'chute' && e.since < 0.6 ? -0.09 * Math.sin((e.since / 0.6) * Math.PI) : 0;
    rig.position.set((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake + jolt, (Math.random() - 0.5) * shake);

    const dark = boost ? Math.min(1, e.since / 0.15) : e.phase === 'coast' ? Math.max(0, 1 - e.since / 1.2) : opening * 0.7;
    const flash = boost ? Math.max(0, 0.6 - e.since * 4) : 0; // killed: it fades to black instead (crash-flight.js)
    vision.set(dark, flash);

    // Both controllers, as hard as they go. A tick at a time, since a pulse cannot be long.
    const changed = e.phase !== phase && e.phase !== 'coast';
    const rumble = changed || boost ? 1 : opening > 0.3 ? 0.8 : e.phase === 'coast' ? 0.25 : 0;
    if (rumble && (changed || time >= rumbleAt)) {
      rumbleAt = time + 0.05;
      hands.left?.pulse?.(rumble, 90);
      hands.right?.pulse?.(rumble, 90);
    }
    phase = e.phase;

    // Smoke under the seat while the rocket burns and just after.
    if ((boost || (e.phase === 'coast' && e.since < 0.4)) && time >= smokeAt) {
      smokeAt = time + 0.02;
      at.set(0, -3, 0).applyQuaternion(jet.quaternion).sub(world.position);
      effects.puff(at, { colour: 0xd8d4cc, size: 0.6, grow: 5, life: 2.5, alpha: 0.7, spread: 0.5 });
    }
    if (e.wreck && !effects.burning()) effects.wreck(at.set(e.wreck.east, e.wreck.altitude, -e.wreck.north));
    effects.update(dt);
  }

  return { update };
}
