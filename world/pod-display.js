// The targeting pod's picture on one screen, for the jets whose pod page is not the F-16's: the video
// (world/pod-view.js) turned black and white, and that jet's own lettering laid over it. The F-16's is
// cockpit/pod-screen.js, which works the same way.
import * as THREE from 'three';
import { TGP } from '../config/tgp.js';
import { tgp } from '../sim/tgp.js';
import { createPodView } from './pod-view.js';

const fragmentShader = `
  uniform sampler2D video, page;
  uniform float picture; // 0 black, 1 the pod's view, 2 blank grey (hidden by the jet)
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
    gl_FragColor = vec4(mix(under, over.rgb, over.a) * 0.9, 1.0);
    #include <colorspace_fragment>
  }`;

// position, size: of the screen's glass. draw(g, status, flash, extra): the lettering, on 512 x 512.
export function createPodDisplay({ position, size, draw }) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const g = canvas.getContext('2d');
  const page = new THREE.CanvasTexture(canvas);
  page.colorSpace = THREE.SRGBColorSpace;
  page.anisotropy = 4;
  const view = createPodView();
  const material = new THREE.ShaderMaterial({
    uniforms: {
      video: { value: view.texture }, page: { value: page },
      picture: { value: 0 }, gain: { value: TGP.gain }, contrast: { value: TGP.contrast },
    },
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material);
  mesh.position.set(...position);
  mesh.visible = false;

  let renderer = null, scene = null, jet = null, world = null, seen = false;
  let frames = 0, drawnStep = -1, key = '', written = 0;
  mesh.onBeforeRender = (r, s) => {
    if (s.isScene && !renderer) [renderer, scene] = [r, s];
    seen = true;
  };
  // The jet's group (the scene's child this screen is in) and the sliding world, found once.
  function find() {
    for (jet = mesh; jet.parent && jet.parent !== scene; jet = jet.parent);
    world = scene.getObjectByName('world');
    return !!world && !!jet.parent;
  }

  // shown: the screen has power and this page is on it. Call every frame.
  function update(shown, extra) {
    mesh.visible = shown;
    if (!shown) { key = ''; return; }
    const s = tgp.status();
    const now = performance.now(), flash = Math.floor(now / 250) % 2 === 0;
    material.uniforms.picture.value = !s.on ? 0 : s.masked === 'body' ? 2 : 1;

    const state = `${s.on} ${s.view} ${s.id} ${s.masked} ${s.slewing} ${s.warning && flash}`;
    if (state !== key || now - written > 100) {
      draw(g, s, flash, extra);
      page.needsUpdate = true;
      [key, written] = [state, now];
    }

    frames++;
    if (!renderer || (!jet && !find())) return;
    if (!(s.on && s.point && s.masked !== 'body' && seen && frames >= TGP.everyFrames && s.steps !== drawnStep)) return;
    // The F-18's mirrors draw from scene.onBeforeRender: not now, or they would show the pod's light.
    const hook = scene.onBeforeRender;
    scene.onBeforeRender = () => {};
    view.render(renderer, scene, jet, world, s.point, s.fov);
    scene.onBeforeRender = hook;
    frames = 0;
    drawnStep = s.steps;
    seen = false;
  }

  return { mesh, update };
}
