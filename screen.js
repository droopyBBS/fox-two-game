// The renderer, the camera and the Enter VR button.
import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { PERFORMANCE } from './config/performance.js';
import { meterFrames } from './ui/frame-meter.js';

export function createScreen() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local');
  renderer.xr.setFoveation(0.5);
  renderer.xr.addEventListener('sessionstart', () => askFrameRate(renderer.xr.getSession()));
  meterFrames(renderer);
  document.body.appendChild(renderer.domElement);
  document.body.appendChild(VRButton.createButton(renderer));

  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100000);
  camera.rotation.order = 'YXZ';
  camera.rotation.x = -0.25;
  return { renderer, camera };
}

// A rate the headset can hold is steadier than a higher one it keeps missing.
function askFrameRate(session) {
  const wanted = PERFORMANCE.refreshRate;
  if (!Array.from(session?.supportedFrameRates ?? []).includes(wanted)) return;
  session.updateTargetFrameRate(wanted).catch(() => {}); // refused: it keeps its own
}
