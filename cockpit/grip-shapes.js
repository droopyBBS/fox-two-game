// Shapes for the hand controls.
import * as THREE from 'three';

// A moulded body through oval cross-sections, listed from bottom to top:
// [height, halfWidth, reachForward, reachBack, shiftZ]. Forward is -Z. Both ends are closed.
export function moulded(rings, sides = 24) {
  const [first, last] = [rings[0], rings[rings.length - 1]];
  const all = [[first[0], 0.0005, 0.0005, 0.0005, first[4]], ...rings, [last[0], 0.0005, 0.0005, 0.0005, last[4]]];
  const points = [];
  const index = [];
  for (const [y, half, front, back, z] of all) {
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const c = Math.cos(a);
      points.push(Math.sin(a) * half, y, z + c * (c > 0 ? back : front));
    }
  }
  const n = sides + 1;
  for (let r = 0; r < all.length - 1; r++) {
    for (let i = 0; i < sides; i++) {
      const a = r * n + i, b = a + n;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// A shape drawn from the side as [z, y] points, given a width with rounded edges.
export function sideProfile(points, width, bevel = 0.008) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  shape.splineThru([...points.slice(1), points[0]].map((p) => new THREE.Vector2(...p)));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel,
    bevelOffset: -bevel, bevelSegments: 4, curveSegments: 8,
  });
  g.rotateY(-Math.PI / 2); // shape x becomes z
  g.translate(width / 2 - bevel, 0, 0);
  return g;
}
