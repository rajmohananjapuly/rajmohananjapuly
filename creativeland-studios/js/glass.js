// The glass world: every stone, leaf and figure is recast as tinted glass.
// Faces are see-through, edges catch the light (a fresnel rim), and the sky is
// mirrored in everything. Gold stays metal; posters and screens stay as they are.
import * as THREE from '../vendor/three.bundle.js';

const RIM = { value: 0.9 };

// see-through faces, bright solid edges
function fresnel(mat, power, rim) {
  mat.onBeforeCompile = ((prev) => (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uRim = RIM;
    sh.fragmentShader = 'uniform float uRim;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      float gFr = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), ${power.toFixed(1)});
      float gSpec = clamp(dot(reflectedLight.directSpecular, vec3(0.333)), 0.0, 1.0);
      diffuseColor.a = clamp(mix(diffuseColor.a, 1.0, max(gFr, gSpec)), 0.0, 1.0);
      outgoingLight += diffuseColor.rgb * gFr * uRim * ${rim.toFixed(2)};
      #include <opaque_fragment>`);
  })(mat.onBeforeCompile && mat.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile ? mat.onBeforeCompile : null);
  mat.customProgramCacheKey = () => 'glass' + power + rim;
}

const hsl = {};
// pale stone turns to cool ice-blue crystal; colours keep their hue but deepen
function tint(color) {
  color.getHSL(hsl);
  if (hsl.l > 0.3 && (hsl.s < 0.38 || (hsl.h > 0.05 && hsl.h < 0.19 && hsl.s < 0.72))) color.setHSL(0.54 + (hsl.h - 0.1) * 0.3, 0.55, 0.2 + hsl.l * 0.16);
  else color.setHSL(hsl.h, Math.min(1, hsl.s * 1.2 + 0.1), Math.min(0.42, Math.max(0.1, hsl.l * 0.85)));
}

export function glassify(scene) {
  const done = new Map();
  const convert = (m, mesh) => {
    if (!m.isMeshStandardMaterial || m.userData.keep) return m;
    if (done.has(m)) return done.get(m);
    const grain = !m.map || m.map.userData.grain;
    let out = m;
    if (m.metalness > 0.6) {                       // gold: polished, set in the glass
      m.roughness = Math.min(m.roughness, 0.28); m.envMapIntensity = 1.5;
    } else if (!grain) {                           // posters, signs, records: leave the picture, gloss the face
      m.roughness = Math.min(m.roughness, 0.35);
    } else {
      const floor = m.userData.floor, solid = floor || m.vertexColors;   // the ground and the far hills stay solid: dark mirror, cut crystal
      out = new THREE.MeshPhysicalMaterial({
        color: m.color.clone(), vertexColors: m.vertexColors, side: m.side,
        roughness: floor ? 0.1 : 0.06, metalness: solid ? 0.35 : 0,
        clearcoat: floor ? 0 : 1, clearcoatRoughness: 0.04, ior: 1.5, reflectivity: 0.7,
        envMapIntensity: floor ? 0.7 : solid ? 1.3 : 1.0,
        normalMap: m.normalMap, normalScale: m.normalScale,
      });
      if (m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) out.onBeforeCompile = m.onBeforeCompile;   // keep the wind in the leaves
      if (floor) out.color.setRGB(0.1, 0.2, 0.3);
      else if (solid) out.color.setRGB(0.3, 0.55, 0.8);
      else {
        tint(out.color);
        out.transparent = true; out.opacity = m.transparent ? Math.min(m.opacity, 0.5) : (mesh.isInstancedMesh ? 0.5 : 0.34);
        fresnel(out, 2.0, 1.1);
      }
    }
    done.set(m, out); return out;
  };
  scene.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    o.material = Array.isArray(o.material) ? o.material.map((m) => convert(m, o)) : convert(o.material, o);
  });
  return { rim: RIM };
}
