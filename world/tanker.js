// The KC-135R tanker seen from outside, with its flying boom and director lights. The group's
// origin is the boom pivot under the tail; forward is -Z. Five draw calls: the airframe, the boom,
// its sliding tube, the operator's window and the director lamps, plus the lights' glows.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TANKER_MODEL as M } from '../config/tanker-model.js';
import { lookAt } from './daylight-curve.js';
import { timeOfDay } from './daylight.js';
import { buildBody } from './tanker-body.js';
import { buildWings } from './tanker-wings.js';
import { buildEngines } from './tanker-engines.js';
import { buildPod } from './tanker-pod.js';
import { buildBoomFixed, buildBoomInner } from './tanker-boom.js';
import { buildDirector } from './tanker-director.js';
import { paintTanker } from './tanker-paint.js';
import { createTankerLights, floodlit, darkness } from './tanker-lights.js';
import { TANKER_LIGHTS as L } from '../config/tanker-lights.js';

// The paint, with a little light of its own from below (clouds and ground), less when it is dark.
function paintMaterial(map) {
  const material = new THREE.MeshLambertMaterial({ map, vertexColors: true });
  material.emissive.set(0xffffff);
  material.emissiveMap = material.map;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;');
  };
  return material;
}

export function createTanker() {
  const group = new THREE.Group();
  const map = paintTanker();
  const material = paintMaterial(map), boomMaterial = paintMaterial(map);
  const floods = [floodlit(material, L.flood.airframe), floodlit(boomMaterial, L.flood.boom)];
  const lights = createTankerLights();
  const director = buildDirector();
  const pod = buildPod();
  const mesh = (parts, paint = boomMaterial) => new THREE.Mesh(mergeGeometries(parts), paint);

  const airframe = mesh([...buildBody(), ...buildWings(), ...buildEngines(), ...pod.parts, ...director.housings], material);
  let hour = null;
  airframe.onBeforeRender = () => {
    if (hour === timeOfDay.hour) return;
    hour = timeOfDay.hour;
    material.emissiveIntensity = boomMaterial.emissiveIntensity = M.glow * Math.min(1, lookAt(hour).hemi / 2.2);
    for (const flood of floods) flood.value = darkness(hour);
  };

  const glass = new THREE.Mesh(pod.glass, new THREE.MeshBasicMaterial({
    color: 0x9cc4e4, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
  }));

  const boom = new THREE.Group(), slide = mesh(buildBoomInner());
  boom.rotation.order = 'YXZ';
  boom.add(mesh(buildBoomFixed()), slide);
  boom.add(lights.boomMesh);
  group.add(airframe, boom, director.mesh, glass, lights.mesh);

  // elevation: degrees below level, aft. azimuth: degrees, + right. extend: metres out (0 to 6.1).
  function setBoom(elevationDeg, azimuthDeg, extendM) {
    boom.rotation.set(THREE.MathUtils.degToRad(elevationDeg), THREE.MathUtils.degToRad(azimuthDeg), 0);
    slide.position.z = THREE.MathUtils.clamp(extendM, 0, M.boom.maxExtend);
  }
  // vertical, foreAft: -1..1, the correction to make (+ up, + forward). all: every lamp (breakaway).
  const setDirector = (vertical, foreAft, on, all) => director.set(vertical, foreAft, on, all);
  // signals: { close, breakaway } (world/tanker-lights.js). Call every frame it is shown.
  const setLights = (seconds, signals) => lights.update(seconds, timeOfDay.hour, signals);

  const { elevation, azimuth, extend } = M.boom.start;
  setBoom(elevation, azimuth, extend);
  return { group, setBoom, setDirector, setLights };
}
