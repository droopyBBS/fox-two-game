// The three rear-view mirrors on the bow frame, and they work. One picture of what is behind is
// drawn each frame from just under the top of the bow, and each mirror looks its own reflected
// line of sight up in it. So the view changes as you move your head, for the price of one extra
// drawing of the scene. Curved like the real ones, so they take in more than a flat glass would.
// Positions here are before the canopy rails are lowered, like CANOPY's.
import { PERFORMANCE } from '../config/performance.js';
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { rounded } from '../cockpit/parts.js';
import { CANOPY, HORNET, MIRRORS } from './cockpit-numbers.js';
import { outlinePoint } from './canopy-glass.js';

const bowOf = () => CANOPY.windscreen[CANOPY.windscreen.length - 1];
const bowPoint = (step) => new THREE.Vector2(...outlinePoint(bowOf(), step).slice(0, 2));

// The line down the middle of a mirror: the bow's own curve, moved in from it, as a function of
// the distance along it from the mirror's middle. across points in, to the middle of the arch.
function spine(step) {
  const points = [];
  for (let k = -200; k <= 200; k++) {
    const i = THREE.MathUtils.clamp(step + k * 0.05, 0.3, 47.7); // ten steps either way
    const along = bowPoint(i + 0.3).sub(bowPoint(i - 0.3)).normalize();
    const across = new THREE.Vector2(along.y, -along.x);
    points.push({ p: bowPoint(i).addScaledVector(across, MIRRORS.inset), across });
  }
  const run = [0];
  for (let k = 1; k < points.length; k++) run.push(run[k - 1] + points[k].p.distanceTo(points[k - 1].p));
  return (distance) => {
    const want = run[200] + distance;
    let k = 1;
    while (k < run.length - 1 && run[k] < want) k++;
    const t = THREE.MathUtils.clamp((want - run[k - 1]) / (run[k] - run[k - 1] || 1), 0, 1);
    return { p: points[k - 1].p.clone().lerp(points[k].p, t), across: points[k].across };
  };
}

// The outline of one mirror: a long strip with rounded ends that bends with the bow. grow: how much
// bigger than the glass it is, all round.
function outline(line, grow) {
  const length = MIRRORS.size[0] + 2 * grow, width = MIRRORS.size[1] + 2 * grow;
  const r = MIRRORS.corner + grow, x = length / 2 - r, y = width / 2 - r;
  const flat = [];
  const corner = (cx, cy, from) => {
    for (let k = 0; k <= 6; k++) {
      const a = from + (k / 6) * Math.PI / 2;
      flat.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  };
  const side = (v, from, to) => { for (let k = 1; k < 20; k++) flat.push([from + (to - from) * (k / 20), v]); };
  corner(x, y, 0);
  side(width / 2, x, -x);
  corner(-x, y, Math.PI / 2);
  corner(-x, -y, Math.PI);
  side(-width / 2, -x, x);
  corner(x, -y, Math.PI * 1.5);
  const points = flat.map(([s, v]) => {
    const at = line(s);
    return at.p.addScaledVector(at.across, v);
  });
  // Bending can turn the outline round: its face must look at the pilot.
  if (THREE.ShapeUtils.isClockWise(points)) points.reverse();
  return new THREE.Shape(points);
}

// Where each mirror is, which way it faces, and its own along and across.
function spots() {
  const eye = new THREE.Vector3(0, COCKPIT.railDrop - COCKPIT.eyeDrop, 0);
  return MIRRORS.places.map(({ step, aim }) => {
    const line = spine(step), middle = line(0);
    const at = new THREE.Vector3(middle.p.x, middle.p.y, bowOf()[0] + MIRRORS.back);
    // Faces half way between your eye and where it should look, so you see that way in it.
    const normal = eye.clone().sub(at).normalize().add(new THREE.Vector3(...aim).normalize()).normalize();
    const across = new THREE.Vector3(middle.across.x, middle.across.y, 0).projectOnPlane(normal).normalize();
    const along = across.clone().cross(normal);
    return { line, at, normal, along, across };
  });
}

// The black cases, each on a short mount from the bow, with a dull silver face (seen on jets that
// are only looked at).
export function buildF18MirrorHousings(solids) {
  for (const { line, at, across } of spots()) {
    const depth = 0.012, edge = 0.002;
    const box = new THREE.ExtrudeGeometry(outline(line, MIRRORS.rim - edge),
      { depth, bevelThickness: edge, bevelSize: edge, bevelSegments: 2 });
    solids.add(box, HORNET.black, [0, 0, at.z - depth - edge - 0.0005]);
    solids.add(new THREE.ShapeGeometry(outline(line, 0)), HORNET.metal, [0, 0, at.z]);
    const foot = at.clone().addScaledVector(across, -MIRRORS.inset / 2);
    solids.add(rounded(MIRRORS.inset, 0.045, 0.018, 0.005), HORNET.black,
      [foot.x, foot.y, at.z - 0.018], [0, 0, Math.atan2(across.y, across.x)]);
  }
}

const vertexShader = `
  attribute vec3 bent;
  varying vec3 at, eye, facing;
  void main() {
    at = position;
    eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; // each headset eye has its own
    facing = bent;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const fragmentShader = `
  uniform sampler2D view;
  uniform vec2 reach;   // the picture's half width and height, one unit ahead
  varying vec3 at, eye, facing;
  void main() {
    vec3 ray = reflect(normalize(at - eye), normalize(facing));
    // The picture looks rearwards, so its right is your left.
    vec2 spot = 0.5 + 0.5 * vec2(-ray.x, ray.y) / (max(ray.z, 0.05) * reach);
    gl_FragColor = vec4(texture2D(view, clamp(spot, 0.001, 0.999)).rgb * 0.86, 1.0);           // glass takes a little of the light
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// One curved glass face: its normals lean outwards towards the edges. The lean grows evenly over
// the face, so the outline's own points are enough to carry it.
function faceGeometry({ line, at, normal, along, across }) {
  const g = new THREE.ShapeGeometry(outline(line, 0));
  const p = g.attributes.position, bent = new Float32Array(p.count * 3);
  const n = new THREE.Vector3(), from = new THREE.Vector3();
  const [kAlong, kAcross] = MIRRORS.curve;
  for (let i = 0; i < p.count; i++) {
    p.setZ(i, at.z + 0.0008); // just in front of the silver face
    from.fromBufferAttribute(p, i).sub(at);
    n.copy(normal).addScaledVector(along, from.dot(along) * kAlong).addScaledVector(across, from.dot(across) * kAcross);
    n.normalize().toArray(bent, i * 3);
  }
  g.setAttribute('bent', new THREE.BufferAttribute(bent, 3));
  g.computeBoundingSphere();
  return g;
}

// The live faces. They need nothing from outside: the first time one is drawn it asks the scene to
// draw the rear picture before each later frame, and only while a mirror was on screen.
export function createF18Mirrors() {
  const group = new THREE.Group();
  group.position.y = -COCKPIT.railDrop;
  if (!MIRRORS.on) return group;

  const [width, height] = MIRRORS.picture;
  const target = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 2 });
  const half = Math.tan(THREE.MathUtils.degToRad(MIRRORS.fieldOfView) / 2);
  const rear = new THREE.PerspectiveCamera(
    THREE.MathUtils.radToDeg(2 * Math.atan(half * height / width)), width / height, 0.1, 100000);
  const places = spots();
  const stand = places[0].at.clone();
  stand.z += 0.02;
  const material = new THREE.ShaderMaterial({
    uniforms: { view: { value: target.texture }, reach: { value: new THREE.Vector2(half, half * height / width) } },
    vertexShader, fragmentShader,
  });

  let seen = false, hooked = false, drawing = false, player = null, waited = Infinity;
  const here = new THREE.Vector3(), there = new THREE.Vector3(), turned = new THREE.Quaternion();
  const backwards = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);

  function draw(renderer, scene, camera) {
    if (drawing || !seen) return; // drawing: the rear picture's own drawing comes through here too
    seen = false;
    if (++waited < PERFORMANCE.mirrorEvery) return;
    // Looked at from far off (outside view, ejected) they are too small to be worth it.
    group.localToWorld(here.copy(stand));
    if (here.distanceTo(there.setFromMatrixPosition(camera.matrixWorld)) > 2) return;
    waited = 0;
    rear.position.copy(here);
    rear.quaternion.copy(group.getWorldQuaternion(turned)).multiply(backwards);
    rear.updateMatrixWorld();

    player ??= scene.getObjectByProperty('isPerspectiveCamera', true); // carries the helmet display
    const shown = player?.visible, xr = renderer.xr.enabled, was = renderer.getRenderTarget();
    drawing = true;
    group.visible = false;
    if (player) player.visible = false;
    renderer.xr.enabled = false; // or the headset would move this camera
    renderer.setRenderTarget(target);
    renderer.render(scene, rear);
    renderer.setRenderTarget(was);
    renderer.xr.enabled = xr;
    if (player) player.visible = shown;
    group.visible = true;
    drawing = false;
  }

  for (const place of places) {
    const mesh = new THREE.Mesh(faceGeometry(place), material);
    mesh.onBeforeRender = (renderer, scene) => {
      seen = true;
      if (hooked) return;
      hooked = true;
      scene.onBeforeRender = draw;
    };
    group.add(mesh);
  }
  return group;
}
