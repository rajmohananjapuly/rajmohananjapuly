// The finish pass: real materials. Stone is solid carved stone with a soft
// polish, paths are worn smooth enough to catch the sky, leaves and cloth are
// matte, gold is metal. Glass is only used where a building would have glass.
import * as THREE from '../vendor/three.bundle.js';

export function finish(scene) {
  const seen = new Set();
  scene.traverse((o) => {
    if (!o.isMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
      if (!m || !m.isMeshStandardMaterial || seen.has(m)) return;
      seen.add(m);
      if (m.metalness > 0.6) { m.roughness = Math.min(m.roughness, 0.3); m.envMapIntensity = 1.3; return; }   // gold
      if (m.userData.stone) { m.roughness = 0.62; m.bumpScale = 2.6; m.envMapIntensity = 0.7; return; }          // carved stone
      if (m.userData.paved) { m.roughness = 0.38; m.envMapIntensity = 0.9; return; }                              // worn paving, a little wet
      m.envMapIntensity = 0.6;                                                                                     // everything else stays matte
    });
  });
}
