// Draft block-out of the version 2 valley. Shapes are placeholders that fix
// position, size, outline and stone colour for each stop; the real models
// replace them later. Layout follows master-plan/index.html.
import * as THREE from '../vendor/three.bundle.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#world');
const S = 0.6;                                        // metres per map unit
const W = (sx, sy) => new THREE.Vector3((sx - 500) * S, 0, (sy - 335) * S);
const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- ground ----------
const BANK = [[-260, 262], [-177, 258], [-51, 243], [81, 270], [219, 285], [320, 290]];
function bankX(z) {
  if (z <= BANK[0][0]) return BANK[0][1];
  for (let i = 1; i < BANK.length; i++) if (z <= BANK[i][0]) {
    const [z0, x0] = BANK[i - 1], [z1, x1] = BANK[i];
    return lerp(x0, x1, (z - z0) / (z1 - z0));
  }
  return BANK[BANK.length - 1][1];
}
function ground(x, z) {
  const d = Math.hypot(x, z);
  let y = 1.6 + 0.9 * Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017) + 0.6 * Math.sin(x * 0.05 + z * 0.043);
  y += 40 * sm(76, 24, d);                            // temple hill, flat on top
  const r = Math.hypot(x * 0.9, z);
  if (r > 300) y += (r - 300) * (r - 300) * 0.0016;   // the valley rim
  const b = bankX(z);
  if (x > b - 6) {                                    // river bed
    const into = sm(b - 6, b + 8, x) * (1 - sm(b + 46, b + 62, x));
    y = lerp(y, -5, into);
  }
  return y;
}

// ---------- renderer and scene ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  document.body.classList.add('no-webgl');
  throw err;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
{
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'), grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#6f8fb5'); grad.addColorStop(0.45, '#b9c6d2'); grad.addColorStop(0.62, '#ecd9b8'); grad.addColorStop(1, '#d9c7a4');
  g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  scene.background = t;
}
scene.fog = new THREE.Fog(0xd8cbb0, 380, 1500);
const camera = new THREE.PerspectiveCamera(42, 1, 1, 3000);

scene.add(new THREE.HemisphereLight(0xcdd9ea, 0x5d5a3c, 1.0));
const sun = new THREE.DirectionalLight(0xffd6a0, 2.6);
sun.position.set(-360, 190, 170);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -360, right: 360, top: 360, bottom: -360, near: 50, far: 1000 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.6;
scene.add(sun, sun.target);

const mats = new Map();
function mat(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, ...o }));
  return mats.get(k);
}
function add(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
const box = (p, w, h, d, m, x, y, z) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z);
const cyl = (p, rt, rb, h, m, x, y, z, seg = 24) => add(p, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);

// terrain
{
  const g = new THREE.PlaneGeometry(1500, 1300, 300, 260); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const grass = new THREE.Color(0x6f8a45), grass2 = new THREE.Color(0x55733a), dry = new THREE.Color(0x9a9460), rock = new THREE.Color(0x7d786c), mud = new THREE.Color(0x8a7c5e);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = ground(x, z);
    p.setY(i, y);
    const n = 0.5 + 0.5 * Math.sin(x * 0.09) * Math.cos(z * 0.07);
    c.copy(grass).lerp(grass2, n).lerp(dry, 0.25 * (0.5 + 0.5 * Math.sin(x * 0.013 + z * 0.02)));
    if (y < 0.4) c.lerp(mud, sm(0.4, -1.5, y));
    if (y > 60) c.lerp(rock, sm(60, 130, y));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  m.receiveShadow = true; scene.add(m);
}
// river and far mountains
{
  const w = new THREE.Mesh(new THREE.PlaneGeometry(170, 1300), new THREE.MeshStandardMaterial({ color: 0x5f93a3, roughness: 0.25, metalness: 0.2 }));
  w.rotation.x = -Math.PI / 2; w.position.set(310, -1.3, 0); w.receiveShadow = true; scene.add(w);
  const rockM = mat(0x8b8f96), snowM = mat(0xf4f6f8, { roughness: 0.7 });
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 17; i++) {
    const x = -640 + i * 80 + rnd() * 40, z = -520 - rnd() * 150, h = 190 + rnd() * 150, r = 150 + rnd() * 90;
    const a = add(scene, new THREE.ConeGeometry(r, h, 7), rockM, x, h / 2 - 20, z); a.rotation.y = rnd() * 3; a.castShadow = false;
    const b = add(scene, new THREE.ConeGeometry(r * 0.46, h * 0.46, 7), snowM, x, h - 20 - h * 0.23 + 0.5, z); b.rotation.y = a.rotation.y; b.castShadow = false; b.scale.setScalar(1.03);
  }
}

// ---------- road ----------
const LOOP = [500, 590, 593, 600, 708, 581, 770, 548, 832, 515, 861, 446, 872, 392, 883, 338, 873, 273, 838, 226, 803, 179, 724, 136, 664, 112,
  604, 88, 541, 80, 478, 84, 415, 88, 339, 100, 286, 134, 233, 168, 170, 229, 158, 288, 146, 347, 157, 436, 214, 486, 271, 536, 407, 580, 500, 590];
const loop = new THREE.CurvePath();
for (let i = 0; i + 7 < LOOP.length; i += 6) {
  const q = (j) => W(LOOP[i + j], LOOP[i + j + 1]);
  loop.add(new THREE.CubicBezierCurve3(q(0), q(2), q(4), q(6)));
}
const loopPts = loop.getSpacedPoints(420);
function ribbon(pts, width, material, lift = 0.4) {
  const pos = [], idx = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const nx = -(b.z - a.z), nz = b.x - a.x, l = Math.hypot(nx, nz) || 1;
    for (const s of [-1, 1]) {
      const x = pts[i].x + (nx / l) * width / 2 * s, z = pts[i].z + (nz / l) * width / 2 * s;
      pos.push(x, Math.max(ground(x, z), ground(pts[i].x, pts[i].z)) + lift, z);
    }
    if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.receiveShadow = true; scene.add(m); return m;
}
const roadM = new THREE.MeshStandardMaterial({ color: 0xd9cfb6, roughness: 0.95, side: THREE.DoubleSide });
ribbon(loopPts, 8, roadM);
const spurPts = []; for (let z = 215; z >= 96; z -= 3) spurPts.push(new THREE.Vector3(0, 0, z));
ribbon(spurPts, 9, roadM, 0.45);
const roadAll = loopPts.concat(spurPts);
function nearRoad(x, z, d) { for (let i = 0; i < roadAll.length; i += 2) { const p = roadAll[i]; if ((p.x - x) ** 2 + (p.z - z) ** 2 < d * d) return true; } return false; }

// lamps along the road
{
  const pts = loop.getSpacedPoints(74), n = pts.length - 1;
  const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.22, 3.2, 6), mat(0x4a4037), n);
  const lamp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffe2a6, emissive: 0xffb84d, emissiveIntensity: 1.6 }), n);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[i + 1], nx = -(b.z - a.z), nz = b.x - a.x, l = Math.hypot(nx, nz), s = i % 2 ? 1 : -1;
    const x = a.x + nx / l * 5.6 * s, z = a.z + nz / l * 5.6 * s, y = ground(x, z);
    o.position.set(x, y + 1.6, z); o.updateMatrix(); post.setMatrixAt(i, o.matrix);
    o.position.y = y + 3.4; o.updateMatrix(); lamp.setMatrixAt(i, o.matrix);
  }
  post.castShadow = true; scene.add(post, lamp);
}

// ---------- shapes shared by the monuments ----------
function pyramid(p, side, h, m, x, y, z) { const c = add(p, new THREE.ConeGeometry(side * 0.7071, h, 4), m, x, y + h / 2, z); c.rotation.y = Math.PI / 4; return c; }
function hipRoof(p, w, d, h, ridge, m, x, y, z) {
  const a = w / 2, b = d / 2, r = ridge / 2;
  const v = [[-a, 0, b], [a, 0, b], [r, h, 0], [-r, h, 0], [a, 0, -b], [-a, 0, -b]];
  const f = [[0, 1, 2], [0, 2, 3], [4, 5, 3], [4, 3, 2], [1, 4, 2], [5, 0, 3]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(f.flat().flatMap((i) => v[i]), 3)); g.computeVertexNormals();
  return add(p, g, m, x, y, z);
}
function spire(p, r, h, m, x, y, z, seg = 16) {            // curved north-Indian tower
  const pts = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(r * (1 - 0.8 * Math.pow(t, 1.7)), h * t)); }
  pts.push(new THREE.Vector2(0, h));
  const s = add(p, new THREE.LatheGeometry(pts, seg), m, x, y, z);
  cyl(p, r * 0.34, r * 0.34, h * 0.045, m, x, y + h * 1.02, z, 20);          // ribbed disc
  add(p, new THREE.ConeGeometry(r * 0.12, h * 0.1, 10), mat(0xd6a83a, { metalness: 0.7, roughness: 0.35 }), x, y + h * 1.09, z);
  return s;
}
function turned(p, h, r, m, x, y, z, variant = 0) {         // lathe-turned pillar
  const k = [[1.25, 0], [1.25, 0.06], [0.9, 0.1], [0.9, 0.26], [1.15, 0.3], [0.7, 0.38], [1.2, 0.5 + variant * 0.03], [0.75, 0.6], [0.95, 0.74], [0.8, 0.86], [1.3, 0.92], [1.3, 1]];
  return add(p, new THREE.LatheGeometry(k.map(([a, b]) => new THREE.Vector2(a * r, b * h)), 18), m, x, y, z);
}
function steps(p, w, d, h, n, m, x, y, z) { for (let i = 0; i < n; i++) box(p, w, h / n * (n - i), d / n, m, x, y + h / n * (n - i) / 2, z + d / n * (i + 0.5)); }

// ---------- the nine stops ----------
const gold = mat(0xd6a83a, { metalness: 0.7, roughness: 0.35 });
const builders = {
  1(g) {                                                    // Konark wheel, near-black stone, about 12 m
    const m = mat(0x4a4642), m2 = mat(0x3a3734); g.scale.setScalar(1.7);
    box(g, 19, 1.2, 9, m, 0, 0.6, 0); box(g, 16, 1, 6, m, 0, 1.7, 0); steps(g, 8, 4, 1.2, 4, m, 0, 0, 4.5);
    const cy = 2.2 + 5.3, wheel = new THREE.Group(); wheel.position.set(0, cy, 0); g.add(wheel);
    add(wheel, new THREE.TorusGeometry(5.3, 0.62, 10, 48), m2);
    add(wheel, new THREE.TorusGeometry(4.5, 0.3, 8, 48), m);
    const hub = cyl(wheel, 1.25, 1.25, 1.8, m2, 0, 0, 0); hub.rotation.x = Math.PI / 2;
    const boss = cyl(wheel, 0.45, 0.6, 1, m, 0, 0, 1.2, 12); boss.rotation.x = Math.PI / 2;
    for (let i = 0; i < 16; i++) {
      const thick = i % 2 === 0, s = box(wheel, thick ? 0.85 : 0.28, 4.4, thick ? 0.6 : 0.3, thick ? m2 : m, 0, 0, 0);
      const a = i / 16 * Math.PI * 2; s.position.set(Math.sin(a) * 2.9, Math.cos(a) * 2.9, 0); s.rotation.z = -a;
      if (thick) { const d = cyl(wheel, 0.75, 0.75, 0.75, m, Math.sin(a) * 2.9, Math.cos(a) * 2.9, 0, 16); d.rotation.x = Math.PI / 2; }
    }
    for (const s of [-1, 1]) { box(g, 2.6, 4.2, 3.4, m, s * 6.9, 4.3, 0); pyramid(g, 2.6, 1.2, m, s * 6.9, 6.4, 0); }
    return { h: 22, size: 36 };
  },
  2(g) {                                                    // Thanjavur tower, about 50 m, the tallest stop
    const m = mat(0xa8683f), m2 = mat(0x98593a);
    box(g, 26, 2, 26, m2, 0, 1, 0); box(g, 17, 9, 17, m, 0, 6.5, 0); box(g, 18, 0.8, 18, m2, 0, 11.4, 0);
    let y = 11.8;
    for (let i = 0; i < 13; i++) { const s = lerp(16, 6.4, i / 12); box(g, s, 2.1, s, i % 2 ? m2 : m, 0, y + 1.05, 0); box(g, s + 0.7, 0.45, s + 0.7, m2, 0, y + 2.3, 0); y += 2.55; }
    box(g, 5.6, 1.6, 5.6, m, 0, y + 0.8, 0); y += 1.6;
    const cap = add(g, new THREE.SphereGeometry(3.9, 20, 14), m2, 0, y + 1.6, 0); cap.scale.y = 0.75;
    add(g, new THREE.ConeGeometry(0.6, 2.6, 10), gold, 0, y + 5.6, 0);
    return { h: 52, size: 60 };
  },
  3(g) {                                                    // Mahabalipuram shore towers, pale grey granite
    const m = mat(0x9aa0a4), m2 = mat(0x858b90);
    box(g, 30, 1.6, 20, m2, 0, 0.8, 0);
    const tower = (x, z, r, tiers, th) => {
      box(g, r * 1.9, th * 1.3, r * 1.9, m, x, 1.6 + th * 0.65, z); let y = 1.6 + th * 1.3;
      for (let i = 0; i < tiers; i++) { const rr = lerp(r * 0.92, r * 0.3, i / (tiers - 1)); cyl(g, rr * 0.86, rr, th, i % 2 ? m2 : m, x, y + th / 2, z, 8); y += th; }
      cyl(g, r * 0.2, r * 0.3, th * 0.6, m2, x, y + th * 0.3, z, 8); add(g, new THREE.ConeGeometry(r * 0.14, th, 8), m2, x, y + th * 1.1, z);
    };
    tower(4, -2, 5.4, 6, 2.6); tower(-7, 1, 3.8, 5, 2);
    for (const s of [-1, 1]) cyl(g, 0.25, 0.25, 7, mat(0x4a4037), -1 + s * 5.5, 5, 8.2, 8);
    box(g, 12, 5, 0.3, mat(0xe9e2d0), -1, 6.2, 8.2);       // blank hoarding for the posters
    return { h: 24, size: 40 };
  },
  4(g) {                                                    // semicircular amphitheatre with a wide screen
    const m = mat(0xc79a4e), m2 = mat(0xb1863f);
    const prof = [new THREE.Vector2(15, 0)];
    for (let i = 0; i < 8; i++) prof.push(new THREE.Vector2(15 + i * 2.6, 0.75 * (i + 1)), new THREE.Vector2(15 + (i + 1) * 2.6, 0.75 * (i + 1)));
    prof.push(new THREE.Vector2(15 + 8 * 2.6, 0));
    add(g, new THREE.LatheGeometry(prof, 64, -Math.PI / 2, Math.PI), mat(0xc79a4e, { side: THREE.DoubleSide, flatShading: true }), 0, 0, 2).castShadow = false;
    cyl(g, 15, 15, 0.3, mat(0xd8c9a4), 0, 0.15, 2, 64);
    box(g, 50, 2, 7, m2, 0, 1, -13);
    for (let i = 0; i < 9; i++) turned(g, 8, 0.55, m, -22 + i * 5.5, 2, -10.4);
    box(g, 52, 1.4, 8, m2, 0, 10.7, -13); hipRoof(g, 52, 8, 3, 46, m, 0, 11.4, -13);
    box(g, 36, 9.5, 0.6, mat(0x1f1c19), 0, 6.9, -12.6);
    const scr = box(g, 34, 8.3, 0.2, new THREE.MeshStandardMaterial({ color: 0xf5f1e6, emissive: 0xfff6dd, emissiveIntensity: 0.55 }), 0, 6.9, -12.2); scr.castShadow = false;
    box(g, 1.6, 1.4, 1.6, m2, 0, 0.7, 12); box(g, 1, 0.7, 1.4, mat(0x2a2a2a), 0, 1.75, 12);
    return { h: 14, size: 66 };
  },
  5(g) {                                                    // Khajuraho, the whole long temple
    const m = mat(0xd9bd8a), m2 = mat(0xc4a672);
    box(g, 58, 3.2, 22, m2, 0, 1.6, 0); box(g, 54, 0.8, 19, m, 0, 3.6, 0);
    const y = 4;
    for (let i = 0; i < 8; i++) box(g, 7 / 8, 4 / 8 * (8 - i), 8, m2, -29 - 7 / 8 * (i + 0.5), 4 / 8 * (8 - i) / 2, 0);   // entrance steps
    box(g, 6, 5, 7, m, -21, y + 2.5, 0); pyramid(g, 7.4, 5, m2, -21, y + 5, 0);
    box(g, 9, 6.5, 10, m, -12.5, y + 3.25, 0); pyramid(g, 10.6, 8, m2, -12.5, y + 6.5, 0);
    box(g, 12, 8, 13, m, -1, y + 4, 0); pyramid(g, 13.6, 11, m2, -1, y + 8, 0);
    box(g, 13, 9, 13, m, 13, y + 4.5, 0);
    spire(g, 7, 24, m, 13, y + 9, 0);
    for (const [dx, dz] of [[-5.6, 0], [5.6, 0], [0, 5.6], [0, -5.6]]) spire(g, 2.6, 11, m2, 13 + dx, y + 9, dz, 10);
    for (const [dx, dz] of [[-24, 8], [-24, -8], [25, 8], [25, -8]]) { box(g, 3.4, 3.4, 3.4, m, dx, y + 1.7, dz); spire(g, 1.8, 5.5, m2, dx, y + 3.4, dz, 8); }
    return { h: 40, size: 78 };
  },
  6(g) {                                                    // Hoysala pillars on a star platform, grey-green soapstone
    const m = mat(0x6c7a71), m2 = mat(0x5a675f), m3 = mat(0x7f8d83, { roughness: 0.55 });
    const star = (R, r, n, h, mm, y) => {
      const sh = new THREE.Shape();
      for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, q = i % 2 ? r : R; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
      const e = add(g, new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }), mm, 0, y + h, 0); e.rotation.x = Math.PI / 2; return e;
    };
    star(19, 14.5, 16, 1.4, m2, 0); star(16.5, 12.6, 16, 1.2, m, 1.4);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; turned(g, 6.4, 0.72, m3, Math.cos(a) * 9.4, 2.6, Math.sin(a) * 9.4, i % 4); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.785; turned(g, 6.4, 0.9, m3, Math.cos(a) * 4, 2.6, Math.sin(a) * 4, i); }
    star(12.4, 10.6, 16, 0.9, m2, 9); cyl(g, 6, 9, 1.6, m, 0, 10.7, 0, 16);
    return { h: 12, size: 46 };
  },
  7(g) {                                                    // Vittala stone chariot and the musical pillars
    const m = mat(0xb9a093), m2 = mat(0xa58c80), b = mat(0x9a8676);
    box(g, 6.4, 0.6, 4.4, m2, 0, 0.3, 9);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = cyl(g, 1.25, 1.25, 0.45, m2, sx * 1.9, 1.5, 9 + sz * 2.1, 20); w.rotation.x = Math.PI / 2; }
    box(g, 5.2, 0.9, 3.6, m, 0, 2.2, 9); box(g, 3.6, 2.6, 2.8, m, 0, 3.95, 9); box(g, 4.4, 0.4, 3.4, m2, 0, 5.45, 9);
    box(g, 2.6, 0.9, 2.2, m, 0, 6.1, 9); pyramid(g, 2.2, 1, m2, 0, 6.55, 9);
    box(g, 30, 1.6, 14, m2, 0, 0.8, -6); steps(g, 8, 3, 1.6, 4, m2, 0, 0, 1);
    for (let i = 0; i < 8; i++) for (const z of [-10.5, -6, -1.5]) for (const k of [-0.35, 0.35]) cyl(g, 0.2, 0.24, 5, m, -12.6 + i * 3.6 + k, 4.1, z, 8);
    box(g, 31, 0.9, 15, m, 0, 7.05, -6); box(g, 26, 0.7, 11, m2, 0, 7.85, -6);
    let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 9; i++) { const r = 4 + rnd() * 5, k = add(g, new THREE.DodecahedronGeometry(r, 1), b, -24 + i * 6 + rnd() * 3, r * 0.45, -22 - rnd() * 8); k.scale.y = 0.7; k.rotation.set(rnd(), rnd() * 3, rnd()); }
    return { h: 10, size: 44 };
  },
  8(g) {                                                    // Koothambalam roof over a brass lamp
    const m = mat(0x9c4a2c), wood = mat(0x5a3b26), base = mat(0x8d8478);
    box(g, 24, 1.4, 16, base, 0, 0.7, 0); steps(g, 7, 3, 1.4, 4, base, 0, 0, 8);
    for (let i = 0; i < 6; i++) for (const z of [-6, 6]) box(g, 0.5, 4.2, 0.5, wood, -10 + i * 4, 3.5, z);
    for (const x of [-10, 10]) for (const z of [-2, 2]) box(g, 0.5, 4.2, 0.5, wood, x, 3.5, z);
    box(g, 23, 0.5, 15, wood, 0, 5.85, 0);
    const r = hipRoof(g, 30, 22, 11, 14, m, 0, 5.6, 0); r.material.side = THREE.DoubleSide;
    for (const s of [-1, 1]) add(g, new THREE.ConeGeometry(0.3, 1.6, 8), gold, s * 5, 17.3, 0);
    cyl(g, 1.1, 1.4, 0.5, gold, 0, 0.25, 15, 16); cyl(g, 0.16, 0.22, 3.6, gold, 0, 2.3, 15, 10); cyl(g, 0.9, 0.4, 0.4, gold, 0, 4.3, 15, 16);
    add(g, new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xff9a2e, emissiveIntensity: 2.4 }), 0, 4.9, 15);
    return { h: 18, size: 46 };
  },
  9(g) {                                                    // Kakatiya gateway, about 11 m, the road runs through it
    const m = mat(0x5b5f63), m2 = mat(0x4b4f53);
    for (const s of [-1, 1]) {
      box(g, 2.2, 0.9, 2.2, m2, s * 5.6, 0.45, 0); box(g, 1.5, 7.6, 1.5, m, s * 5.6, 4.7, 0); box(g, 2.1, 0.7, 2.1, m2, s * 5.6, 8.85, 0);
      const st = box(g, 0.9, 9.2, 1, m, s * 8.5, 4.5, 0); st.rotation.z = s * 0.3;
      box(g, 1.6, 0.8, 1.6, m2, s * 9.9, 0.4, 0);
    }
    box(g, 17, 1.1, 1.8, m, 0, 9.75, 0); box(g, 13, 0.9, 1.5, m2, 0, 10.75, 0); box(g, 6, 0.6, 1.2, m, 0, 11.5, 0);
    for (const s of [-1, 1]) { const e = box(g, 1.6, 0.8, 1.6, m2, s * 8.6, 10.6, 0); e.rotation.z = s * 0.5; }
    box(g, 5, 3.2, 4, mat(0x8d8478), 15, 1.6, 2); hipRoof(g, 6.4, 5.4, 2, 2.4, mat(0x9c4a2c, { side: THREE.DoubleSide }), 15, 3.2, 2);
    return { h: 12, size: 34 };
  },
};

const STOPS = [
  { n: 1, at: [770, 548], title: 'Film Production', from: 'Konark Sun Temple, Odisha', what: 'The giant stone wheel' },
  { n: 2, at: [872, 392], title: 'Film Distribution', from: 'Brihadisvara, Thanjavur', what: 'The tower with its rounded capstone', out: 10 },
  { n: 3, at: [838, 226], title: 'Film Marketing', from: 'Shore Temple, Mahabalipuram', what: 'Twin towers at the river’s edge', shift: [30, 0] },
  { n: 4, at: [664, 112], title: 'Preview Theatre', from: 'Rani ki Vav, Gujarat', what: 'Semicircular amphitheatre with a wide screen', out: 34 },
  { n: 5, at: [478, 84], title: 'Syndication', from: 'Khajuraho, Madhya Pradesh', what: 'The whole long temple', out: 30 },
  { n: 6, at: [286, 134], title: 'Studio Services', from: 'Hoysala, Belur and Halebidu', what: 'Lathe-turned pillars on a star platform', out: 28 },
  { n: 7, at: [158, 288], title: 'Rollingstone Recording Studio', from: 'Vittala Temple, Hampi', what: 'The stone chariot and musical pillars', out: 26 },
  { n: 8, at: [214, 486], title: 'Founder’s Vision', from: 'Koothambalam, Kerala', what: 'The sweeping tiled roof over one brass lamp', out: 28 },
  { n: 9, at: [500, 632], title: 'Contact', from: 'Kakatiya Kala Thoranam, Warangal', what: 'The gateway', gate: true },
];
const places = [];                                         // everything the camera can visit
for (const s of STOPS) {
  const p = W(...s.at), dir = p.clone().setY(0).normalize();
  if (s.shift) p.add(new THREE.Vector3(s.shift[0], 0, s.shift[1]));
  else if (!s.gate) p.addScaledVector(dir, s.out ?? 20);
  p.y = ground(p.x, p.z);
  const g = new THREE.Group(); g.position.copy(p);
  const face = s.gate ? 0 : Math.atan2(-p.x, -p.z);        // front of the model looks at the hill
  g.rotation.y = s.n === 5 ? Math.atan2(-p.x, -p.z) : face;
  const info = builders[s.n](g);
  box(g, info.size * 0.5, 4, info.size * 0.35, mat(0x6b6558), 0, -2.05, 0).castShadow = false;   // footing into the slope
  scene.add(g);
  places.push({ ...s, pos: p, face, ...info });
}

// ---------- the temple hill and the logo structure ----------
{
  const st = mat(0x9c9a94), st2 = mat(0x85837d), g = new THREE.Group(); scene.add(g);
  box(g, 34, 3, 34, st2, 0, 40.5, -2); box(g, 28, 1, 28, st, 0, 42.5, -2);
  box(g, 14, 10, 14, st, 0, 48, -6); spire(g, 8, 30, st, 0, 53, -6, 20);
  for (const [dx, dz] of [[-6.4, 0], [6.4, 0], [0, 6.4], [0, -6.4]]) spire(g, 3, 13, st2, dx, 53, -6 + dz, 10);
  box(g, 11, 6.5, 9, st, 0, 46.2, 6); pyramid(g, 12, 7, st2, 0, 49.4, 6);
  for (const s of [-1, 1]) { box(g, 4, 4, 4, st, s * 12, 45, 8); spire(g, 2.1, 6.5, st2, s * 12, 47, 8, 8); }
  // carved terrace that carries the letters
  box(g, 66, 20, 15, st2, 0, 8, 56); box(g, 68, 0.8, 16.4, st, 0, 18.4, 56);
  for (let i = -5; i <= 5; i++) box(g, 1.2, 14, 0.8, st, i * 6, 10, 63.7);
  const stairM = mat(0xb9b2a0);
  const s1 = box(g, 9, 1.2, 37, stairM, 0, 9.6, 80.5); s1.rotation.x = Math.atan2(17, 33);
  for (const s of [-1, 1]) { const s2 = box(g, 6, 1, 34, stairM, s * 29, 29.5, 34); s2.rotation.x = Math.atan2(22, 26); s2.rotation.y = s * 0.55; }
  // the logo, built as a row of standing stone letters cut from the real wordmark
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = img.width * 2; c.height = img.height * 2;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const w = 54, h = w * img.height / img.width, geo = new THREE.PlaneGeometry(w, h), N = 22, depth = 2.4;
    for (let i = 0; i < N; i++) {
      const front = i === N - 1;
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, color: front ? 0xb4b2ab : 0x7d7b75, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.95 }));
      m.position.set(0, 18.8 + h / 2 + 0.5, 55 + depth * i / (N - 1)); m.castShadow = i % 7 === 0 || front; m.receiveShadow = true; g.add(m);
    }
    box(g, w + 2, 0.5, depth + 1.6, st, 0, 19.05, 56.2);
  };
  img.src = 'media/logo.png';
  places.push({ n: 0, title: 'Temple hill', from: 'Centre landmark, not a stop', what: 'The logo as a stone letter structure on a terrace', pos: new THREE.Vector3(0, 22, 30), face: 0, h: 60, size: 105, hill: true });
}

// ---------- lotus ponds ----------
for (const [sx, sy, rx, ry] of [[400, 470, 46, 22], [610, 480, 40, 20], [360, 250, 30, 16], [640, 240, 34, 17], [250, 560, 44, 20], [700, 330, 22, 12], [300, 350, 20, 11]]) {
  const p = W(sx, sy), y = ground(p.x, p.z) + 0.5;
  const rim = add(scene, new THREE.CylinderGeometry(1, 1, 0.5, 40), mat(0xb9b2a0), p.x, y - 0.1, p.z); rim.scale.set(rx * S + 1.2, 1, ry * S + 1.2); rim.castShadow = false;
  const w = add(scene, new THREE.CylinderGeometry(1, 1, 0.5, 40), new THREE.MeshStandardMaterial({ color: 0x4f8a8f, roughness: 0.2, metalness: 0.2 }), p.x, y, p.z); w.scale.set(rx * S, 1, ry * S); w.castShadow = false;
  for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.25 + (i % 4) * 0.17; add(scene, new THREE.SphereGeometry(0.5, 8, 6), mat(0xe58aa6), p.x + Math.cos(a) * rx * S * q, y + 0.35, p.z + Math.sin(a) * ry * S * q).castShadow = false; }
}
const PONDS = [[400, 470, 46], [610, 480, 40], [360, 250, 30], [640, 240, 34], [250, 560, 44], [700, 330, 22], [300, 350, 20]].map(([a, b, r]) => ({ p: W(a, b), r: r * S + 4 }));

// ---------- trees ----------
{
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const spots = [];
  for (let i = 0; i < 9000 && spots.length < 1500; i++) {
    const x = (rnd() - 0.5) * 1150, z = (rnd() - 0.5) * 1000, d = Math.hypot(x, z);
    if (x > bankX(z) - 10 && x < bankX(z) + 66) continue;
    if (d < 34 || (Math.abs(x) < 42 && z > 30 && z < 100)) continue;
    if (nearRoad(x, z, 11)) continue;
    if (places.some((p) => !p.hill && (p.pos.x - x) ** 2 + (p.pos.z - z) ** 2 < (p.size * 0.62) ** 2)) continue;
    if (PONDS.some((q) => (q.p.x - x) ** 2 + (q.p.z - z) ** 2 < q.r * q.r)) continue;
    if (d < 300 && rnd() < 0.45) continue;                // keep the valley floor open
    spots.push([x, z, 7 + rnd() * 9, rnd()]);
  }
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.4, 1, 6), mat(0x5a4632), spots.length);
  const leaf = new THREE.InstancedMesh(new THREE.ConeGeometry(0.34, 1, 7), new THREE.MeshStandardMaterial({ roughness: 1 }), spots.length);
  const o = new THREE.Object3D(), c = new THREE.Color();
  spots.forEach(([x, z, h, v], i) => {
    const y = ground(x, z);
    o.position.set(x, y + h * 0.15, z); o.scale.set(h * 0.12, h * 0.3, h * 0.12); o.updateMatrix(); trunk.setMatrixAt(i, o.matrix);
    o.position.y = y + h * 0.6; o.scale.set(h, h * 0.9, h); o.updateMatrix(); leaf.setMatrixAt(i, o.matrix);
    leaf.setColorAt(i, c.setHSL(0.27 + v * 0.07, 0.38, 0.2 + v * 0.1));
  });
  trunk.castShadow = leaf.castShadow = true; leaf.receiveShadow = true; scene.add(trunk, leaf);
}

// ---------- numbered markers ----------
const markers = [];
for (const p of places) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.beginPath(); x.arc(64, 64, 54, 0, 7); x.fillStyle = '#10180d'; x.fill(); x.lineWidth = 8; x.strokeStyle = '#f0b445'; x.stroke();
  x.fillStyle = '#fbf4e2'; x.font = '700 64px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(p.hill ? '★' : String(p.n), 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, fog: false }));
  sp.position.set(p.pos.x, (p.hill ? 96 : p.pos.y + p.h + 5), p.hill ? -6 : p.pos.z); sp.renderOrder = 10; sp.userData.place = p;
  scene.add(sp); markers.push(sp);
}

// ---------- camera: orbit, zoom and travel ----------
const view = { t: new THREE.Vector3(0, 12, 10), r: 560, th: 0, ph: 0.98 };
let fly = null;
const ORDER = [null, ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => places.find((p) => p.n === n)), places.find((p) => p.hill)];
function viewOf(p) {
  if (!p) return { t: new THREE.Vector3(0, 12, 10), r: 560, th: 0, ph: 0.98 };
  if (p.hill) return { t: new THREE.Vector3(0, 34, 30), r: 190, th: 0.22, ph: 1.3 };
  if (p.gate) return { t: p.pos.clone().setY(p.pos.y + 7), r: 62, th: 0.32, ph: 1.4 };
  return { t: p.pos.clone().setY(p.pos.y + p.h * 0.42), r: p.size * 1.9 + p.h * 0.7, th: p.face + (p.n % 2 ? 0.42 : -0.42), ph: p.n === 4 ? 1.12 : 1.34 };
}
let current = 0;
function go(i, instant) {
  current = (i + ORDER.length) % ORDER.length;
  const to = viewOf(ORDER[current]), from = { t: view.t.clone(), r: view.r, th: view.th, ph: view.ph };
  let d = (to.th - from.th) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; to.th = from.th + d;
  if (instant) { view.t.copy(to.t); view.r = to.r; view.th = to.th; view.ph = to.ph; fly = null; } else fly = { from, to, t0: performance.now(), dur: 2200 };
  showCard(ORDER[current]);
}
function place() {
  if (fly) {
    const k = Math.min(1, (performance.now() - fly.t0) / fly.dur), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    view.t.lerpVectors(fly.from.t, fly.to.t, e); view.th = lerp(fly.from.th, fly.to.th, e); view.ph = lerp(fly.from.ph, fly.to.ph, e);
    view.r = lerp(fly.from.r, fly.to.r, e) + Math.sin(e * Math.PI) * Math.min(160, fly.from.t.distanceTo(fly.to.t) * 0.35);
    if (k >= 1) fly = null;
  }
  const sp = Math.sin(view.ph);
  camera.position.set(view.t.x + view.r * sp * Math.sin(view.th), view.t.y + view.r * Math.cos(view.ph), view.t.z + view.r * sp * Math.cos(view.th));
  camera.position.y = Math.max(camera.position.y, ground(camera.position.x, camera.position.z) + 2.5);
  camera.lookAt(view.t);
}
const ptr = new Map(); let moved = 0, pinch = 0;
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; canvas.classList.add('is-drag'); });
canvas.addEventListener('pointermove', (e) => {
  if (!ptr.has(e.pointerId)) { hover(e); return; }
  const [px, py] = ptr.get(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptr.size === 2) {
    const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch) zoom(pinch / d); pinch = d; return;
  }
  const dx = e.clientX - px, dy = e.clientY - py; moved += Math.abs(dx) + Math.abs(dy);
  if (moved > 4) fly = null;
  view.th -= dx * 0.005; view.ph = Math.min(1.5, Math.max(0.2, view.ph - dy * 0.004));
});
const up = (e) => {
  ptr.delete(e.pointerId); pinch = 0; canvas.classList.remove('is-drag');
  if (moved < 5 && e.type === 'pointerup') { const m = pick(e); if (m) go(ORDER.indexOf(m.userData.place)); }
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
function zoom(f) { fly = null; view.r = Math.min(900, Math.max(18, view.r * f)); }
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(e) { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.intersectObjects(markers)[0]?.object; }
function hover(e) { canvas.classList.toggle('is-hover', !!pick(e)); }
addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(current + 1); if (e.key === 'ArrowLeft') go(current - 1); if (e.key === 'Escape') go(0); });

// ---------- interface ----------
const nav = $('#stops');
ORDER.forEach((p, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = !p ? 'Whole valley' : p.hill ? 'Temple hill' : String(p.n); b.title = p ? p.title : 'Whole valley';
  b.addEventListener('click', () => go(i)); nav.append(b);
});
$('#prev').addEventListener('click', () => go(current - 1));
$('#next').addEventListener('click', () => go(current + 1));
function showCard(p) {
  [...nav.children].forEach((b, i) => b.setAttribute('aria-current', String(i === current)));
  const card = $('#card');
  if (!p) { card.hidden = true; return; }
  card.hidden = false;
  $('#card-n').textContent = p.hill ? 'Centre' : 'Stop ' + p.n;
  $('#card-title').textContent = p.title;
  $('#card-from').textContent = p.from;
  $('#card-what').textContent = p.what;
  const im = $('#card-img'); im.src = 'draft/ref/' + p.n + '.jpg'; im.alt = 'Reference still: ' + p.what;
}

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 58 : 42; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
go(0, true);
renderer.setAnimationLoop(() => {
  place();
  for (const m of markers) m.scale.setScalar(Math.max(2.5, camera.position.distanceTo(m.position) * 0.034));
  renderer.render(scene, camera);
});
document.body.classList.remove('is-loading');
window.__draft = { go, view, places };
