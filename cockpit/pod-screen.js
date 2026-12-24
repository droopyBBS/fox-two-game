// The F-16's right screen: the targeting pod page, live. The pod's picture (world/pod-view.js) is
// turned black and white, and the lettering (pod-page.js) laid over it. It needs no wiring: the screen
// learns the renderer the first time it is drawn.
import * as THREE from 'three';
import { TGP } from '../config/tgp.js';
import { tgp } from '../sim/tgp.js';
import { createPodView } from '../world/pod-view.js';
import { drawPodPage } from './pod-page.js';

const fragmentShader = `
  uniform sampler2D video, page;
  uniform float power, picture; // picture: 0 black, 1 the pod's view, 2 blank grey (hidden by the jet)
  uniform float gain, contrast;
  varying vec2 at;
  void main() {
    vec3 under = vec3(0.004);
    if (picture > 1.5) under = vec3(0.17);
    else if (picture > 0.5) {
      float grey = dot(texture2D(video, at).rgb, vec3(0.299, 0.587, 0.114));
      grey = clamp((pow(grey, 0.4545) * gain - 0.5) * contrast + 0.5, 0.0, 1.0);
      under = vec3(pow(grey, 2.2));
    }
    vec4 over = texture2D(page, at);
    gl_FragColor = vec4(mix(under, over.rgb, over.a) * 0.85 * power, 1.0);
    #include <colorspace_fragment>
  }`;

export function createPodScreen() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const g = canvas.getContext('2d');
  const page = new THREE.CanvasTexture(canvas);
  page.colorSpace = THREE.SRGBColorSpace;
  const view = createPodView();
  const material = new THREE.ShaderMaterial({
    uniforms: {
      video: { value: view.texture }, page: { value: page },
      power: { value: 0 }, picture: { value: 0 }, gain: { value: TGP.gain }, contrast: { value: TGP.contrast },
    },
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), material);
  // Near the front of the right screen's surround (front-panel.js): set back at the panel, the lip
  // above would hide the top row of the page from the pilot's eye.
  mesh.position.set(0.188, -0.445, -0.692);

  let renderer = null, scene = null, seen = false, warmed = false;
  let frames = 0, drawnStep = -1, key = '', written = 0;
  mesh.onBeforeRender = (r, s) => {
    if (s.isScene && !renderer) [renderer, scene] = [r, s];
    seen = true;
  };

  // The jet's group (the scene's child this screen is in) and the sliding world, found once.
  let jet = null, world = null;
  function find() {
    for (jet = mesh; jet.parent && jet.parent !== scene; jet = jet.parent);
    world = scene.getObjectByName('world');
    return !!world && !!jet.parent;
  }

  // powered: the screens have power. Call every frame.
  function update(powered) {
    material.uniforms.power.value = powered ? 1 : 0;
    if (!powered) return;
    const s = tgp.status();
    const flash = Math.floor(performance.now() / 250) % 2 === 0;
    material.uniforms.picture.value = !s.on ? 0 : s.masked === 'body' ? 2 : 1;

    // The lettering: again at once when the mode or view changes, else ten times a second.
    const now = performance.now(), state = `${s.on} ${s.view} ${s.id} ${s.masked} ${s.slewing} ${s.warning && flash}`;
    if (state !== key || (s.on && now - written > 100)) {
      drawPodPage(g, s, flash);
      page.needsUpdate = true;
      [key, written] = [state, now];
    }

    // The picture: only in ground mode, only if the screen was on view, every few frames, and only
    // while the flight is running. Once at the start too, so the first A-G press does not stutter.
    frames++;
    if (!renderer || (!jet && !find())) return;
    const due = s.on && s.point && s.masked !== 'body' && seen && frames >= TGP.everyFrames && s.steps !== drawnStep;
    if (!due && warmed) return;
    view.render(renderer, scene, jet, world, s.point ?? { north: TGP.steerpoint.north, east: TGP.steerpoint.east, up: 0 }, s.on ? s.fov : TGP.views[0].fov);
    warmed = true;
    frames = 0;
    drawnStep = s.steps;
    seen = false;
  }

  return { mesh, update };
}
