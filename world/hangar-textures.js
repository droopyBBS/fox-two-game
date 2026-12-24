// The hangar pictures, painted by code: corrugated steel, warning stripes and the epoxy floor.
import * as THREE from 'three';

function paint(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// Pale, to be tinted by the surface's own colour. One picture is 2 m wide (four ribs) and
// 4 m high (one sheet). Soft ribs, so they blur away with distance instead of shimmering.
// depth: how strong the ribs look (1 outside; less inside, so the walls stay white).
export function corrugation(depth = 1) {
  const texture = paint(256, (g, size) => {
    for (let x = 0; x < size; x++) {
      const v = Math.round(255 - depth * 30 * (1 - Math.cos((x / size) * 4 * 2 * Math.PI)));
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(x, 0, 1, size);
    }
    g.fillStyle = `rgba(0,0,0,${0.22 * depth})`; // where two sheets overlap
    g.fillRect(0, 0, size, 3);
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1 / 2, 1 / 4);
  return texture;
}

// Yellow and black, slanted. One picture is 1 m square.
export function stripes() {
  const texture = paint(64, (g, size) => {
    g.fillStyle = '#e8b818';
    g.fillRect(0, 0, size, size);
    g.fillStyle = '#17181a';
    for (const x of [-size, 0, size]) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + size / 2, 0);
      g.lineTo(x + size * 1.5, size);
      g.lineTo(x + size, size);
      g.fill();
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// One whole hangar floor, seen from above: the door is at the left edge, north at the top.
// The pools of lamp light are painted in; lamps = [[across 0..1, down 0..1], ...].
export function epoxy(lamps) {
  return paint(512, (g, size) => {
    const metre = size / 24;
    g.fillStyle = '#3d79a8'; // blue epoxy, seamless
    g.fillRect(0, 0, size, size);
    for (const [x, y] of lamps) { // each lamp: a soft pool and a small sharp glare, for the gloss
      for (const [radius, strength] of [[5, 0.3], [1.1, 0.55]]) {
        const pool = g.createRadialGradient(x * size, y * size, 0, x * size, y * size, radius * metre);
        pool.addColorStop(0, `rgba(235,248,255,${strength})`);
        pool.addColorStop(1, 'rgba(235,248,255,0)');
        g.fillStyle = pool;
        g.fillRect(0, 0, size, size);
      }
    }
    g.strokeStyle = '#c9a52e'; // the safety line round the working space
    g.lineWidth = 0.2 * metre;
    g.strokeRect(2.6 * metre, 2.6 * metre, 19 * metre, 18.8 * metre);
    g.save(); // the stripes across the doorway
    g.beginPath();
    g.rect(0, 2 * metre, 0.9 * metre, 20 * metre);
    g.clip();
    g.fillStyle = '#e8b818';
    g.fillRect(0, 0, metre, size);
    g.strokeStyle = '#17181a';
    g.lineWidth = 0.45 * metre;
    for (let y = 0; y < size; y += 1.4 * metre) {
      g.beginPath();
      g.moveTo(-metre, y - metre);
      g.lineTo(2 * metre, y + 2 * metre);
      g.stroke();
    }
    g.restore();
  });
}
