// The targeting pod's camera: a second, small drawing of the world from under the jet's chin,
// into a picture the right screen shows (cockpit/pod-screen.js).
import * as THREE from 'three';
import { TGP } from '../config/tgp.js';

export function createPodView() {
  const target = new THREE.WebGLRenderTarget(TGP.picture, TGP.picture, { type: THREE.HalfFloatType, samples: 2 });
  const camera = new THREE.PerspectiveCamera(5, 1, TGP.near, 100000);
  const look = new THREE.Vector3();
  const haze = new THREE.Color(TGP.haze), fogWas = new THREE.Color();
  let hot = null, lights = null;

  // jet: the jet's group, turned as the jet is, its origin at the pilot's eye. world: the group that
  // slides past. point: { north, east, up }. fov: degrees.
  function render(renderer, scene, jet, world, point, fov) {
    if (!hot) {
      hot = [];
      scene.traverse((o) => { if (o.userData.hot) hot.push(o); });
      lights = scene.children.filter((o) => o.isHemisphereLight || o.isDirectionalLight);
    }
    camera.position.set(...TGP.eye).applyQuaternion(jet.quaternion);
    look.set(point.east, point.up, -point.north).add(world.position);
    camera.near = Math.min(TGP.near, camera.position.distanceTo(look) * 0.5);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.up.set(0, 1, 0); // level with the horizon, however the jet is banked
    camera.lookAt(look);
    camera.updateMatrixWorld();

    // Its own light and haze (only numbers change, so no shader is rebuilt), and white-hot vehicles.
    const was = lights.map((l) => [l.intensity, l.color.clone()]);
    for (const l of lights) {
      l.intensity = l.isHemisphereLight ? TGP.light.hemi : TGP.light.sun;
      l.color.setHex(0xffffff);
    }
    if (scene.fog) { fogWas.copy(scene.fog.color); scene.fog.color.copy(haze); }
    for (const mesh of hot) mesh.material.emissive.setScalar(TGP.hot);

    // Nothing of your own jet, or drawn over your eyes (blackout, target boxes), is in the picture.
    const hidden = scene.children.filter((o) => o.visible && (o === jet || o.userData.overlay));
    for (const o of hidden) o.visible = false;
    const xr = renderer.xr.enabled, to = renderer.getRenderTarget();
    renderer.xr.enabled = false; // or the headset would move this camera
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(to);
    renderer.xr.enabled = xr;
    for (const o of hidden) o.visible = true;

    lights.forEach((l, i) => { l.intensity = was[i][0]; l.color.copy(was[i][1]); });
    if (scene.fog) scene.fog.color.copy(fogWas);
    for (const mesh of hot) mesh.material.emissive.setScalar(0);
  }

  return { render, texture: target.texture };
}
