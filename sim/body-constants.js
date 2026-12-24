// The jet's mass and the inertia constants worked out from it. They are read every step
// (`K.M`, `K.c1` ...) because picking another jet (sim/airframe.js) changes them. No graphics code.
import { F16 } from '../config/f16.js';

export const K = {};

export function refreshBody() {
  const { ix, iy, iz, ixz } = F16.inertia;
  const gamma = ix * iz - ixz * ixz;
  K.M = F16.mass;
  K.c1 = ((iy - iz) * iz - ixz * ixz) / gamma;
  K.c2 = ((ix - iy + iz) * ixz) / gamma;
  K.c3 = iz / gamma;
  K.c4 = ixz / gamma;
  K.c5 = (iz - ix) / iy;
  K.c6 = ixz / iy;
  K.c7 = 1 / iy;
  K.c8 = (ix * (ix - iy) + ixz * ixz) / gamma;
  K.c9 = ix / gamma;
}
refreshBody();
