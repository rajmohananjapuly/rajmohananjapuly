"use client";
import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

/** A 4D hypercube projected to 3D, rotating in two planes. The "Tesseract" signature of the site. */
function Hypercube({ color = "#f2a93b", accent = "#62c7d9" }: { color?: string; accent?: string }) {
  const group = useRef<THREE.Group>(null);
  const lines = useRef<THREE.LineSegments>(null);
  const { positions, edges } = useMemo(() => {
    const verts: number[][] = [];
    for (let i = 0; i < 16; i++) verts.push([(i & 1 ? 1 : -1), (i & 2 ? 1 : -1), (i & 4 ? 1 : -1), (i & 8 ? 1 : -1)]);
    const e: [number, number][] = [];
    for (let i = 0; i < 16; i++) for (let j = i + 1; j < 16; j++) { let d = 0; for (let k = 0; k < 4; k++) if (verts[i][k] !== verts[j][k]) d++; if (d === 1) e.push([i, j]); }
    return { positions: verts, edges: e };
  }, []);
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(edges.length * 6), 3)); return g; }, [edges.length]);
  const pts = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(16 * 3), 3)); return g; }, []);
  useFrame(({ clock, pointer }) => {
    const t = clock.getElapsedTime();
    const a = t * 0.35, b = t * 0.22;
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    const proj = positions.map(([x, y, z, w]) => {
      // rotate in XW and YZ planes, then perspective-project from 4D to 3D
      const x1 = x * ca - w * sa, w1 = x * sa + w * ca;
      const y1 = y * cb - z * sb, z1 = y * sb + z * cb;
      const k = 2.4 / (3.2 - w1);
      return [x1 * k, y1 * k, z1 * k];
    });
    const arr = geo.attributes.position.array as Float32Array;
    edges.forEach(([i, j], n) => { arr.set(proj[i], n * 6); arr.set(proj[j], n * 6 + 3); });
    geo.attributes.position.needsUpdate = true;
    const parr = pts.attributes.position.array as Float32Array;
    proj.forEach((p, i) => parr.set(p, i * 3)); pts.attributes.position.needsUpdate = true;
    if (group.current) { group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, pointer.x * 0.4 + t * 0.08, 0.05); group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, -pointer.y * 0.3, 0.05); }
  });
  return (
    <group ref={group}>
      <lineSegments ref={lines} geometry={geo}><lineBasicMaterial color={color} transparent opacity={0.55} /></lineSegments>
      <points geometry={pts}><pointsMaterial color={accent} size={0.06} sizeAttenuation transparent opacity={0.9} /></points>
    </group>
  );
}

export default function Tesseract({ className = "" }: { className?: string }) {
  return (
    <div className={className} aria-hidden="true">
      <Canvas dpr={[1, 1.75]} camera={{ position: [0, 0, 6], fov: 40 }} gl={{ antialias: true, alpha: true }} style={{ background: "transparent" }}>
        <Hypercube />
      </Canvas>
    </div>
  );
}
