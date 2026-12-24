// Collects flat pieces into one mesh, so all four hangars cost one draw call per material.
// Texture coordinates are in metres, so ribs and stripes keep one size on every piece.
import * as THREE from 'three';

export function createSurface() {
  const position = [], normal = [], uv = [], color = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();

  // A triangle of { p: [x, y, z], n: [x, y, z], uv: [u, v], c: THREE.Color }.
  // It faces the way its normals point, whichever order the corners come in.
  function triangle(one, two, three) {
    a.fromArray(two.p).sub(n.fromArray(one.p));
    b.fromArray(three.p).sub(n);
    const flip = a.cross(b).dot(n.fromArray(one.n)) < 0;
    for (const v of flip ? [one, three, two] : [one, two, three]) {
      position.push(...v.p);
      normal.push(...v.n);
      uv.push(...v.uv);
      color.push(v.c.r, v.c.g, v.c.b);
    }
  }

  return {
    // A convex outline, corners in order.
    polygon(corners) {
      for (let i = 2; i < corners.length; i++) triangle(corners[0], corners[i - 1], corners[i]);
    },
    mesh(material) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
      return new THREE.Mesh(geometry, material);
    },
  };
}

// An upright rectangle from one end to the other ([x, z] each), facing `facing` ([x, z]).
// Colours may differ at the bottom and the top.
export function upright(surface, from, to, bottom, top, facing, low, high = low) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const along = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
  const corner = ([x, z], y, c) => ({ p: [x, y, z], n: [facing[0], 0, facing[1]], uv: [x * along[0] + z * along[1], y], c });
  surface.polygon([corner(from, bottom, low), corner(to, bottom, low), corner(to, top, high), corner(from, top, high)]);
}

// A level rectangle, facing up (1) or down (-1).
export function level(surface, x0, x1, z0, z1, y, facing, c) {
  const corner = (x, z) => ({ p: [x, y, z], n: [0, facing, 0], uv: [x, z], c });
  surface.polygon([corner(x0, z0), corner(x1, z0), corner(x1, z1), corner(x0, z1)]);
}

// A solid block, all six sides, lit by fixed shades (for materials that ignore the lights).
export function block(surface, x0, x1, y0, y1, z0, z1, c) {
  const shade = (s) => c.clone().multiplyScalar(s);
  upright(surface, [x0, z0], [x0, z1], y0, y1, [-1, 0], shade(0.8));
  upright(surface, [x1, z0], [x1, z1], y0, y1, [1, 0], shade(0.8));
  upright(surface, [x0, z0], [x1, z0], y0, y1, [0, -1], shade(0.65));
  upright(surface, [x0, z1], [x1, z1], y0, y1, [0, 1], shade(0.65));
  level(surface, x0, x1, z0, z1, y1, 1, c);
  level(surface, x0, x1, z0, z1, y0, -1, shade(0.55));
}
