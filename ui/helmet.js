// Helmet display: a few readouts and a small cross marking where you are looking, which follow
// your head when you look away from the HUD.
import * as THREE from 'three';
import { UI } from '../config/ui.js';
import { runwayCue } from './runway-cue.js';
import { inHudPicture } from './hud.js';
import { tgp } from '../sim/tgp.js';
import { airframe } from '../sim/airframe.js';
import { createShchel } from './shchel.js';

const H = UI.helmet;

// Should it show, for a gaze yaw and pitch in degrees? "showing" adds the margin.
// lockedAway: the radar-locked plane is off the HUD, so the display comes on even looking forward.
export function helmetWanted(yaw, pitch, showing, lockedAway = false) {
  const m = showing ? -H.margin : H.margin;
  if (pitch < H.lookDown - m) return false;
  const forward = Math.abs(yaw) < H.forwardYaw + m && pitch < H.forwardUp + m;
  return lockedAway || !forward;
}

// A plus shape in the middle of the view. It sits far out, so it does not look doubled
// against distant things.
function createCross() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const g = canvas.getContext('2d');
  // A dark edge first, so it reads against a bright sky.
  for (const [colour, width] of [['#000a', 12], ['#5dff8a', 6]]) {
    g.strokeStyle = colour;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(32, 6);
    g.lineTo(32, 58);
    g.moveTo(6, 32);
    g.lineTo(58, 32);
    g.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const size = 2 * H.crossDistance * Math.tan(THREE.MathUtils.degToRad(H.crossSize / 2));
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({
    map: texture, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false,
  }));
  mesh.position.set(0, 0, -H.crossDistance);
  mesh.renderOrder = 10;
  mesh.visible = false;
  return mesh;
}

export function createHelmet(camera, seat) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const g = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({
    map: texture, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.175), material);
  mesh.position.set(0, -0.3, -H.distance); // a little below the centre of view
  mesh.renderOrder = 10;
  mesh.visible = false;
  const cross = createCross();
  camera.add(mesh, cross);
  const shchel = createShchel(camera); // the Su-27's helmet sight is only a ring

  const gaze = new THREE.Vector3();
  let wanted = false;
  let last = '';

  const toLock = new THREE.Vector3();
  // locked: which way the locked plane lies in the world, or null. jetQuaternion: the drawn attitude.
  function update(data, dt, locked = null, jetQuaternion = null) {
    // Which way the head points, relative to the cockpit.
    gaze.set(0, 0, -1).applyQuaternion(camera.quaternion).applyQuaternion(seat.quaternion);
    const yaw = THREE.MathUtils.radToDeg(Math.atan2(gaze.x, -gaze.z));
    const pitch = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(gaze.y, -1, 1)));
    if (airframe() === 'su27') { // none of this display: its own ring (camera.visible is its power switch)
      mesh.visible = cross.visible = wanted = false;
      shchel.update(gaze, camera.visible && !data.ejected);
      return;
    }
    shchel.hide();
    // A locked plane that has slid off the HUD brings the display up, so it can still be followed.
    const lockedAway = !!locked && !!jetQuaternion
      && !inHudPicture(toLock.copy(locked).applyQuaternion(jetQuaternion.clone().invert()), wanted);
    wanted = !data.ejected && helmetWanted(yaw, pitch, wanted, lockedAway); // no helmet display on the parachute
    material.opacity = THREE.MathUtils.clamp(material.opacity + (wanted ? dt : -dt) / H.fadeSeconds, 0, 1);
    mesh.visible = material.opacity > 0;
    // In ground mode B swings the pod to the cross, so it stays up even looking through the HUD.
    const aiming = tgp.on() && !data.ejected;
    cross.material.opacity = aiming ? 1 : material.opacity;
    cross.visible = aiming || mesh.visible;
    if (!mesh.visible) return;

    const cue = data.onGround ? null : runwayCue(data);
    const runway = cue ? `RWY ${cue.steer} ${cue.distance}` : '';
    const lines = [
      `${Math.round(data.knots)} KT   ${Math.round(data.feet / 10) * 10} FT`,
      `HDG ${String(Math.round(data.heading) % 360).padStart(3, '0')}   G ${data.g.toFixed(1)}`,
      data.warning ? (data.flash ? data.warning : '') : data.message || (data.speedBrake ? 'SPD BRK' : runway),
    ];
    if (lines.join() === last) return; // redraw only when something changed
    last = lines.join();
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.font = 'bold 40px monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 6;
    g.strokeStyle = '#000a'; // dark edge, readable against a bright sky
    g.fillStyle = '#5dff8a';
    lines.forEach((value, i) => {
      g.strokeText(value, 256, 30 + i * 50);
      g.fillText(value, 256, 30 + i * 50);
    });
    texture.needsUpdate = true;
  }

  return { update, showing: () => mesh.visible };
}
