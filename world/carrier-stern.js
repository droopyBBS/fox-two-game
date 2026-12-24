// The lettering across the stern: the ship's name and hull number in big white capitals, a little weathered.
// This is what a jet on the approach sees under the end of the landing area. Looks only.
import * as THREE from 'three';
import { CARRIER } from '../config/carrier.js';
import { rng } from './carrier-island-textures.js';

const { length, outline } = CARRIER;
const LETTERS = { name: 'GERALD R. FORD', number: 'CVN 78' };
const PLATE = { wide: 44, high: 8.4, centreHeight: 12.9 };  // metres: the text block, and how high up the stern it sits

export function createStern() {
  const W = 2048, H = Math.round(W * PLATE.high / PLATE.wide), cv = document.createElement('canvas'), random = rng(61);
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e6e8e2';
  g.font = `bold ${H * 0.46}px Arial, Helvetica, sans-serif`; g.fillText(LETTERS.name, W / 2, H * 0.3);
  g.font = `bold ${H * 0.36}px Arial, Helvetica, sans-serif`; g.fillText(LETTERS.number, W / 2, H * 0.74);
  g.globalCompositeOperation = 'destination-out';                       // chips and rain streaks rub the paint back
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(0,0,0,${0.3 + random() * 0.7})`; g.fillRect(random() * W, random() * H, 1 + random() * 7, 1 + random() * 4); }
  for (let i = 0; i < 70; i++) { const gr = g.createLinearGradient(0, 0, 0, 90); gr.addColorStop(0, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(random() * W, random() * H); g.fillStyle = gr; g.fillRect(0, 0, 3 + random() * 5, 90); g.restore(); }
  const texture = new THREE.CanvasTexture(cv);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(PLATE.wide, PLATE.high), new THREE.MeshLambertMaterial({ map: texture, alphaTest: 0.45, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  mesh.rotation.y = -Math.PI / 2;                                        // faces aft; its right is starboard
  const across = outline.filter((p) => p[0] === -length / 2).map((p) => p[1]);
  mesh.position.set(-length / 2 - 0.05, PLATE.centreHeight, (Math.min(...across) + Math.max(...across)) / 2);
  return mesh;
}
