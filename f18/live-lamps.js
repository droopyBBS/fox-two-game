// A lamp you can light and put out: a low block with a legend on its front, dark until lit.
// Used for the fire, caution, gear and generator lights of the Hornet panels (panel-knobs.js).
import * as THREE from 'three';

const cache = new Map();
function face(label, colour, lit, w, h) {
  const key = `${label}|${colour}|${lit}|${w}`;
  if (cache.has(key)) return cache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = Math.max(24, Math.round((96 * h) / w));
  const g = canvas.getContext('2d');
  g.fillStyle = lit ? colour : '#15181a';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = lit ? '#101010' : '#5d6368';
  g.font = `bold ${label.length > 5 ? 17 : 22}px sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const words = label.split(' ');
  words.forEach((word, i) => g.fillText(word, canvas.width / 2, canvas.height * ((i + 1) / (words.length + 1))));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map });
  cache.set(key, material);
  return material;
}

// Returns { mesh, set(lit) }. Stands on a surface: the mesh's centre is half `depth` above it.
export function makeLamp(label, colour, w, h, depth = 0.008) {
  const side = new THREE.MeshLambertMaterial({ color: 0x0d0e10 });
  const off = face(label, colour, false, w, h), on = face(label, colour, true, w, h);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), [side, side, side, side, off, side]);
  let state = false;
  return { mesh, set(lit) { lit = !!lit; if (lit === state) return; state = lit; mesh.material[4] = lit ? on : off; } };
}
