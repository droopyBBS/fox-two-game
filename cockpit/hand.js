// The player's hands are drawn as the pilot's gloves (pilot-arms.js), so the point that
// tracks each controller needs nothing visible of its own.
import * as THREE from 'three';

export const createHandMarker = () => new THREE.Group();
