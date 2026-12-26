// Time of day in the world: sky colours, haze, stars, the sun and the two lights follow one hour (0 to 24).
// The hour is picked on the menu slider and stays put while flying.
import * as THREE from 'three';
import { DAYLIGHT } from '../config/daylight.js';
import { lookAt, sunAt, starShow } from './daylight-curve.js';
import { createSun } from './sun.js';

const SKY_RADIUS = 80000; // the same sphere as the sky in world.js

export const timeOfDay = { hour: DAYLIGHT.startHour }; // what is picked now, for the cockpit's clock

// lights: { hemi, sun } from createLights. sky: the sky sphere from createSky.
export function createDaylight(scene, { hemi, sun }, sky) {
  const heights = [];
  const sky_p = sky.geometry.attributes.position;
  for (let i = 0; i < sky_p.count; i++) heights.push(Math.max(0, sky_p.getY(i) / SKY_RADIUS));
  const skyColor = sky.geometry.attributes.color;

  // Stars: points spread over the upper sky, seen only when the sky is dark.
  const starPosition = [];
  for (let i = 0; i < DAYLIGHT.stars; i++) {
    const up = 0.02 + Math.random() * 0.98, spin = Math.random() * Math.PI * 2, flat = Math.sqrt(1 - up * up);
    starPosition.push(Math.cos(spin) * flat * SKY_RADIUS * 0.98, up * SKY_RADIUS * 0.98, Math.sin(spin) * flat * SKY_RADIUS * 0.98);
  }
  // Each star's colour carries its own see-through (the fourth number), turned down near the sun.
  const starColor = new THREE.Float32BufferAttribute(new Array(DAYLIGHT.stars * 4).fill(1), 4);
  const starWays = Array.from({ length: DAYLIGHT.stars }, (_, i) => starPosition.slice(i * 3, i * 3 + 3).map((v) => v / (SKY_RADIUS * 0.98)));
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPosition, 3));
  starGeometry.setAttribute('color', starColor);
  const starMaterial = new THREE.PointsMaterial({
    color: 0xffffff, size: DAYLIGHT.starSize, sizeAttenuation: false, transparent: true, opacity: 0,
    fog: false, depthWrite: false, vertexColors: true,
  });
  const stars = new THREE.Points(starGeometry, starMaterial);
  stars.renderOrder = -1.9; // after the sky sphere
  stars.frustumCulled = false;
  scene.add(stars);

  const disc = createSun(scene);

  const top = new THREE.Color(), bottom = new THREE.Color(), mixed = new THREE.Color();
  let current = DAYLIGHT.startHour;

  function set(hour) {
    current = ((hour % 24) + 24) % 24;
    timeOfDay.hour = current;
    const look = lookAt(current);
    top.setRGB(...look.top, THREE.SRGBColorSpace);
    bottom.setRGB(...look.horizon, THREE.SRGBColorSpace);
    heights.forEach((h, i) => {
      mixed.copy(bottom).lerp(top, Math.min(1, h * 1.8));
      skyColor.setXYZ(i, mixed.r, mixed.g, mixed.b);
    });
    skyColor.needsUpdate = true;
    scene.fog.color.copy(bottom);
    hemi.color.setRGB(...look.hemiSky, THREE.SRGBColorSpace);
    hemi.groundColor.setRGB(...look.hemiGround, THREE.SRGBColorSpace);
    hemi.intensity = look.hemi;
    sun.color.setRGB(...look.sunColor, THREE.SRGBColorSpace);
    sun.intensity = look.sun;
    sun.position.set(...look.direction);
    starMaterial.opacity = look.stars;
    stars.visible = look.stars > 0.01;
    const sunLook = sunAt(current);
    disc.set(sunLook);
    starWays.forEach((way, i) => starColor.setW(i, starShow(way, sunLook)));
    starColor.needsUpdate = true;
  }

  set(current);
  return { set, hour: () => current };
}
