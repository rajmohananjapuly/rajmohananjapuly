// Creativeland: the valley from the motion logo. A temple hill carries the gold
// wordmark; each division is a pavilion on the ring road around it. Everything
// is built from primitives, so there are no model files to load.
import * as THREE from '../vendor/three.bundle.js';
import { TextGeometry } from '../vendor/three.bundle.js';
import { theme } from './theme.js';

const R = 78;                         // distance of each place from the hill
const GATE_Z = 128;
const DEG = Math.PI / 180;
const PLACES = { production: -104, distribution: -70, marketing: -36, theatre: 36, syndication: 70, backlot: 104 };

let seed = 20261205;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const range = (a, b) => a + rnd() * (b - a);

const std = (color, rough = 0.9, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
function shade(o, cast = true, receive = true) { o.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = receive; } }); return o; }
function box(w, h, d, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }
function cyl(rt, rb, h, mat, seg = 24, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); return m; }

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function buildWorld(scene, renderer, font) {
  const tick = [], hits = [], stations = {};
  const time = { value: 0 };
  tick.push((t) => { time.value = t; });

  const M = {
    stone: std(theme.stone, 0.92),
    stoneDark: std(theme.stoneDark, 0.95),
    gold: std(theme.gold, 0.2, 1),
    goldSoft: std(0xd6a445, 0.45, 0.9),
    wood: std(0x5b3d24, 0.8),
    dark: std(0x1c1a17, 0.6, 0.3),
    path: std(theme.path, 1),
    grassTop: std(0x4a7a30, 1),
    water: std(theme.water, 0.08, 0.3, { transparent: true, opacity: 0.86 }),
    crimson: std(0xa8322c, 0.8),
  };

  // ---------- sky, sun, haze ----------
  const sunDir = new THREE.Vector3(-0.62, 0.5, 0.6).normalize();
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, fog: false, depthWrite: false,
    uniforms: { top: { value: new THREE.Color(theme.skyTop) }, hor: { value: new THREE.Color(theme.skyHorizon) }, sun: { value: new THREE.Color(theme.sun) }, sunDir: { value: sunDir } },
    vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 sun; uniform vec3 sunDir; varying vec3 vP;
      void main(){ float h=clamp(vP.y,0.,1.); vec3 c=mix(hor,top,pow(h,.36));
        float s=max(dot(normalize(vP),sunDir),0.); c+=sun*(pow(s,6.)*.35+pow(s,180.)*1.4);
        c=mix(c,hor*.92,smoothstep(0.,-.25,vP.y)); gl_FragColor=vec4(c,1.); }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), skyMat));
  scene.background = new THREE.Color(theme.skyHorizon);
  scene.fog = new THREE.Fog(theme.haze, 170, 1250);
  {
    // the same sky lights the gold: metal needs something to reflect
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), skyMat));
    const g = new THREE.Mesh(new THREE.CircleGeometry(10, 24), new THREE.MeshBasicMaterial({ color: 0x8a7a48 }));
    g.rotation.x = -Math.PI / 2; g.position.y = -0.4; envScene.add(g);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(envScene, 0.02).texture;
    scene.environmentIntensity = 1.25;
    pm.dispose();
  }
  scene.add(new THREE.HemisphereLight(0xbfd8ff, 0x4a5a2a, 0.75));
  const sun = new THREE.DirectionalLight(theme.sun, 3.6);
  sun.position.copy(sunDir).multiplyScalar(240);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 20, far: 520 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
  scene.add(sun, sun.target);

  // ---------- ground ----------
  {
    const geo = new THREE.CircleGeometry(900, 96, 0, Math.PI * 2);
    const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: theme.grass, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    // soft patches of lighter and darker grass
    const n = 160, im = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14), new THREE.MeshStandardMaterial({ roughness: 1, transparent: true, opacity: 0.5, depthWrite: false }), n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, r = range(20, 320), s = range(8, 30);
      m.compose(new THREE.Vector3(Math.sin(a) * r, 0.02 + i * 0.0002, Math.cos(a) * r), q, new THREE.Vector3(s, s * range(0.5, 1), 1));
      im.setMatrixAt(i, m); im.setColorAt(i, c.setHSL(range(0.22, 0.3), range(0.4, 0.55), range(0.16, 0.3)));
    }
    im.receiveShadow = true; scene.add(im);
  }
  const flat = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; scene.add(m); return m; };
  flat(new THREE.RingGeometry(R - 2.6, R + 2.6, 96, 1, -196 * DEG, 212 * DEG), M.path, 0.06);       // ring road
  { const p = flat(new THREE.PlaneGeometry(7, GATE_Z - 44), M.path, 0.07); p.position.z = (GATE_Z + 44) / 2; }   // the approach
  flat(new THREE.RingGeometry(37.5, 45, 96), M.water, 0.05);                                          // the moat

  // ---------- mountains ----------
  {
    const rock = new THREE.Color(0x6e7480), rock2 = new THREE.Color(0x8d8a86), snow = new THREE.Color(0xf6f8fb), c = new THREE.Color();
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * Math.PI * 2 + range(-0.12, 0.12), r = range(600, 760), h = range(130, 250) * (Math.abs(Math.sin(a)) * 0.5 + 0.6), rad = h * range(1.1, 1.6);
      const geo = new THREE.ConeGeometry(rad, h, 22, 9);
      const p = geo.attributes.position, col = [];
      const ph = rnd() * 10;
      for (let k = 0; k < p.count; k++) {
        const x = p.getX(k), y = p.getY(k), z = p.getZ(k), t = (y + h / 2) / h;
        const ang = Math.atan2(z, x), n = Math.sin(ang * 5 + ph) * 0.12 + Math.sin(ang * 11 + ph * 2 + t * 6) * 0.07;
        const f = 1 + n * (1 - t * 0.5);
        p.setXYZ(k, x * f + (t > 0.98 ? 0 : Math.sin(t * 9 + ph) * rad * 0.03), y, z * f);
        const snowLine = 0.52 + n * 0.8;
        c.copy(rock).lerp(rock2, Math.max(0, n * 4 + 0.5));
        if (t > snowLine) c.lerp(snow, Math.min(1, (t - snowLine) * 6));
        col.push(c.r, c.g, c.b);
      }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
      m.position.set(Math.sin(a) * r, h / 2 - 6, Math.cos(a) * r);
      scene.add(m);
    }
  }

  // ---------- building blocks ----------
  // a temple spire: stepped tiers, a ribbed crown and a gold finial
  function shikhara(h, r, seg = 8, mat = M.stone) {
    const g = new THREE.Group(), pts = [new THREE.Vector2(0, 0), new THREE.Vector2(r, 0)], tiers = Math.max(5, Math.round(h / 1.6));
    for (let i = 0; i < tiers; i++) {
      const t0 = i / tiers, t1 = (i + 1) / tiers;
      const r0 = r * (1 - Math.pow(t0, 1.7) * 0.82), r1 = r * (1 - Math.pow(t1, 1.7) * 0.82);
      pts.push(new THREE.Vector2(r0 * 1.05, h * t0 * 0.86), new THREE.Vector2(r0 * 1.05, h * (t0 + 0.25 / tiers) * 0.86), new THREE.Vector2(r1 * 0.97, h * t1 * 0.86));
    }
    pts.push(new THREE.Vector2(0, h * 0.86));
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, seg), mat); body.rotation.y = Math.PI / seg; g.add(body);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(r * 0.3, 12, 8), mat); crown.scale.y = 0.5; crown.position.y = h * 0.88; g.add(crown);
    const pot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.13, 10, 8), M.gold); pot.position.y = h * 0.95; g.add(pot);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(r * 0.06, h * 0.08, 8), M.gold); tip.position.y = h * 1.0; g.add(tip);
    return shade(g);
  }
  function pillar(h, w = 0.7, mat = M.stone) {
    const g = new THREE.Group();
    g.add(box(w * 1.5, 0.35, w * 1.5, mat, 0, 0.18, 0), cyl(w * 0.5, w * 0.56, h - 0.9, mat, 10, 0, h / 2, 0), box(w * 1.6, 0.4, w * 1.6, mat, 0, h - 0.25, 0), box(w * 1.15, 0.2, w * 1.15, M.goldSoft, 0, h - 0.55, 0));
    return shade(g);
  }
  // gold letters, extruded from the logo's typeface
  function text3d(str, size, depth, spacing = 0, mat = M.gold) {
    const g = new THREE.Group(); let x = 0;
    for (const ch of str) {
      const adv = (font.data.glyphs[ch] || font.data.glyphs.A).ha * size / font.data.resolution;
      if (ch !== ' ') {
        const geo = new TextGeometry(ch, { font, size, depth, curveSegments: 5, bevelEnabled: true, bevelThickness: size * 0.03, bevelSize: size * 0.022, bevelSegments: 3 });
        geo.translate(x, 0, 0);
        g.add(new THREE.Mesh(geo, mat));
      }
      x += adv + spacing;
    }
    const w = x - spacing;
    g.children.forEach((m) => m.geometry.translate(-w / 2, 0, 0));
    g.userData.width = w;
    return shade(g);
  }
  // falling water: streaks scrolling down a sheet
  const fallMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: time },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float t; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ float s=n(vec2(vUv.x*26.,vUv.y*2.5+t*1.6))*.6+n(vec2(vUv.x*60.,vUv.y*5.+t*2.6))*.4;
        float edge=smoothstep(0.,.12,vUv.x)*smoothstep(1.,.88,vUv.x);
        vec3 c=mix(vec3(.62,.82,.9),vec3(1.),smoothstep(.35,.8,s));
        gl_FragColor=vec4(c,(.55+.45*s)*edge*smoothstep(0.,.06,vUv.y)); }`,
  });
  function waterfall(w, h) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), fallMat); }

  // ---------- the temple hill ----------
  {
    const g = new THREE.Group(); scene.add(g);
    const tier = (r, y0, hh) => {
      g.add(cyl(r, r + 1.6, hh, M.stone, 56, 0, y0 + hh / 2, 0));
      const top = new THREE.Mesh(new THREE.CircleGeometry(r - 0.4, 56), M.grassTop); top.rotation.x = -Math.PI / 2; top.position.y = y0 + hh + 0.03; g.add(top);
      g.add(cyl(r + 0.5, r + 0.5, 0.5, M.stoneDark, 56, 0, y0 + hh - 0.1, 0));
    };
    tier(35, 0, 8); tier(25, 8, 8); tier(16, 16, 7);
    // little shrines round the terraces
    for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI * 2; const s = shikhara(5.5, 1.5); s.position.set(Math.sin(a) * 31, 8, Math.cos(a) * 31); g.add(s); }
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; const s = shikhara(6.5, 1.8); s.position.set(Math.sin(a) * 21.5, 16, Math.cos(a) * 21.5); g.add(s); }
    // waterfalls from terrace to terrace, and the pools they land in
    [[-30, 36.7, 0, 8, 5.5], [30, 36.7, 0, 8, 5.5], [-52, 26.7, 8, 8, 4], [52, 26.7, 8, 8, 4], [0, 17.7, 16, 7, 4.5], [150, 36.7, 0, 8, 6], [-150, 36.7, 0, 8, 6]].forEach(([deg, r, y0, hh, w]) => {
      const f = waterfall(w, hh), a = deg * DEG;
      f.position.set(Math.sin(a) * r, y0 + hh / 2, Math.cos(a) * r); f.rotation.y = a; f.rotation.x = -0.09; g.add(f);
      g.add(box(w + 1, 0.6, 1.4, M.stoneDark, Math.sin(a) * (r - 0.9), y0 + hh + 0.1, Math.cos(a) * (r - 0.9)).rotateY(a));
    });
    // the temple
    const T = new THREE.Group(); T.position.y = 23; g.add(T);
    T.add(shade(box(20, 2.4, 20, M.stone, 0, 1.2, 0)), shade(box(16, 1.2, 16, M.stoneDark, 0, 3, 0)));
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, p = pillar(7, 0.9); p.position.set(Math.sin(a) * 6.6, 3.6, Math.cos(a) * 6.6); T.add(p); }
    T.add(shade(box(15.5, 1.2, 15.5, M.stone, 0, 11.2, 0)));
    T.add(shade(box(5, 7, 5, M.stoneDark, 0, 7, 0)));
    const main = shikhara(27, 7.2, 12); main.position.y = 11.8; T.add(main);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, z]) => { const s = shikhara(11, 2.6); s.position.set(x * 8, 2.4, z * 8); T.add(s); });
    // steps up the front
    for (let f = 0; f < 2; f++) for (let i = 0; i < 8; i++) {
      const z = (f ? 26.5 : 37) + (7 - i) * 1.25, y = f * 8 + i + 0.5;
      g.add(shade(box(8, (i + 1), 1.25, M.stone, 0, f * 8 + (i + 1) / 2, z)));
      if (i === 7) [-4.6, 4.6].forEach((x) => g.add(shade(box(1.2, 2, 11, M.stoneDark, x, y - 3, z + 4.4))));
    }
    g.add(shade(box(8.4, 0.5, 8, M.stone, 0, 0.3, 41)));   // bridge over the moat

    // the wordmark: gold letters with an arched top, as in the logo
    const W = new THREE.Group(); W.position.set(0, 0, 47.5); g.add(W);
    const big = text3d('CREATIVELAND', 11, 3.6, 0.35);
    const hw = big.userData.width / 2;
    big.children.forEach((m) => {
      const p = m.geometry.attributes.position;
      for (let k = 0; k < p.count; k++) { const x = p.getX(k) / hw; p.setY(k, p.getY(k) * (1 + 0.3 * (1 - x * x))); }
      p.needsUpdate = true; m.geometry.computeVertexNormals();
    });
    const scaleW = 62 / big.userData.width; big.scale.setScalar(scaleW); big.position.y = 12.2; W.add(big);
    W.add(shade(box(64, 1.3, 6.5, M.stoneDark, 0, 11.5, 1.2)));
    [-29, -17.5, 17.5, 29].forEach((x) => { const p = pillar(11, 1.5, M.stoneDark); p.position.set(x, 0, 1.4); W.add(p); });
    const mid = text3d('STUDIOS', 3.3, 1.2, 1.1); mid.position.set(0, 6.7, 2.4); W.add(mid);
    [-1, 1].forEach((s) => W.add(shade(box(14, 0.5, 0.8, M.gold, s * 20.5, 8.4, 2.8))));
    const low = text3d('ENTERTAINMENT LLP', 1.75, 0.7, 1.75); low.position.set(0, 3.3, 2.6); W.add(low);
    // greenery spilling over the ledge
    const vine = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), std(0x356a22, 1, 0, { flatShading: true }), 34), m = new THREE.Matrix4();
    for (let i = 0; i < 34; i++) { const end = i < 20; const x = end ? (i % 2 ? 1 : -1) * range(24, 32.5) : range(-30, 30); m.compose(new THREE.Vector3(x, end ? range(9.6, 12.4) : 12.2, range(0.5, 4.3)), new THREE.Quaternion(), new THREE.Vector3(range(0.8, 1.7), range(0.5, 1.4), range(0.8, 1.5))); vine.setMatrixAt(i, m); }
    vine.castShadow = true; W.add(vine);
  }

  // ---------- jungle ----------
  const placePts = Object.values(PLACES).map((d) => [Math.sin(d * DEG) * R, Math.cos(d * DEG) * R]);
  const viewPts = Object.values(PLACES).map((d) => [Math.sin(d * DEG) * (R + 24), Math.cos(d * DEG) * (R + 24)]);
  const ponds = [[-24, GATE_Z - 14, 13], [23, GATE_Z - 6, 10], [-30, 158, 12]];
  const clear = (x, z, pad = 0) => {
    const r = Math.hypot(x, z);
    if (r < 49 + pad) return false;
    if (Math.abs(x) < 17 + pad && z > 30) return false;                         // keep the approach and the view of the hill open
    if (Math.abs(x) < 34 + pad && z > 62 && z < 150) return false;
    if (viewPts.some(([px, pz]) => Math.hypot(x - px, z - pz) < 24 + pad)) return false;   // and the ground each camera stands on
    if (Math.abs(r - R) < 5 + pad && z > -26) return false;
    if (placePts.some(([px, pz]) => Math.hypot(x - px, z - pz) < 17 + pad)) return false;
    if (ponds.some(([px, pz, pr]) => Math.hypot(x - px, z - pz) < pr + 2 + pad)) return false;
    return true;
  };
  {
    const N = 520, trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.5, 1, 6), M.wood, N);
    const leaf = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), N * 3);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), e = new THREE.Euler();
    let i = 0, guard = 0;
    while (i < N && guard++ < 20000) {
      const a = rnd() * Math.PI * 2, r = 50 + Math.pow(rnd(), 0.7) * 330, x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (!clear(x, z)) continue;
      const s = range(0.8, 1.7) * (r > 200 ? 1.5 : 1), th = range(3.5, 6.5) * s;
      trunk.setMatrixAt(i, m.compose(new THREE.Vector3(x, th / 2, z), q.identity(), new THREE.Vector3(s, th, s)));
      const hue = range(0.25, 0.34), lum = range(0.13, 0.24);
      for (let k = 0; k < 3; k++) {
        const cs = range(2.2, 3.6) * s * (k ? 0.75 : 1);
        e.set(rnd() * 3, rnd() * 3, rnd() * 3);
        leaf.setMatrixAt(i * 3 + k, m.compose(new THREE.Vector3(x + (k ? range(-2, 2) * s : 0), th + cs * (k ? 0.25 : 0.45), z + (k ? range(-2, 2) * s : 0)), q.setFromEuler(e), new THREE.Vector3(cs * 1.25, cs * 0.8, cs * 1.25)));
        leaf.setColorAt(i * 3 + k, c.setHSL(hue + range(-0.02, 0.02), range(0.5, 0.7), lum + k * 0.03));
      }
      i++;
    }
    trunk.count = i; leaf.count = i * 3;
    trunk.castShadow = leaf.castShadow = true; leaf.receiveShadow = true;
    scene.add(trunk, leaf);
    // older spires standing in the jungle
    [[-118, 40, 20], [-150, -40, 26], [128, 20, 22], [165, -70, 28], [-90, -120, 22], [70, -150, 24], [-200, 90, 30], [215, 80, 30], [20, -210, 34], [-60, 190, 20], [95, 185, 22]].forEach(([x, z, h]) => {
      const s = shikhara(h, h * 0.27); s.position.set(x, 0, z); scene.add(s);
      scene.add(shade(cyl(h * 0.36, h * 0.4, 1.2, M.stoneDark, 8, x, 0.6, z)));
    });
  }

  // ---------- lotus ponds ----------
  {
    const padMat = std(0x2f6b3a, 0.9), petal = new THREE.SphereGeometry(1, 8, 6); petal.scale(0.24, 0.08, 0.6); petal.translate(0, 0, 0.5);
    const spots = [];
    ponds.forEach(([x, z, r]) => {
      const w = new THREE.Mesh(new THREE.CircleGeometry(r, 40), M.water); w.rotation.x = -Math.PI / 2; w.position.set(x, 0.08, z); w.receiveShadow = true; scene.add(w);
      const rim = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.9, 40), M.stone); rim.rotation.x = -Math.PI / 2; rim.position.set(x, 0.1, z); rim.receiveShadow = true; scene.add(rim);
      for (let i = 0; i < r * 1.5; i++) { const a = rnd() * 7, d = Math.sqrt(rnd()) * (r - 1.6); spots.push([x + Math.sin(a) * d, z + Math.cos(a) * d, range(0.7, 1.3)]); }
    });
    for (let i = 0; i < 26; i++) { const a = rnd() * 7; spots.push([Math.sin(a) * range(39, 43.5), Math.cos(a) * range(39, 43.5), range(0.7, 1.1)]); }
    const pads = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14, 0.3, 5.7), padMat, spots.length);
    const flowers = new THREE.InstancedMesh(petal, std(theme.lotus, 0.6, 0, { emissive: 0x7a2a4a, emissiveIntensity: 0.25 }), spots.length * 13);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); let k = 0;
    spots.forEach(([x, z, s], i) => {
      pads.setMatrixAt(i, m.compose(new THREE.Vector3(x + s, 0.12, z), q.setFromEuler(e.set(-Math.PI / 2, 0, rnd() * 6)), new THREE.Vector3(s * 1.5, s * 1.5, 1)));
      for (let p = 0; p < 13; p++) {
        const inner = p >= 8, a = p / (inner ? 5 : 8) * Math.PI * 2 + (inner ? 0.4 : 0);
        e.set(inner ? -1.05 : -0.5, a, 0, 'YXZ');
        flowers.setMatrixAt(k++, m.compose(new THREE.Vector3(x, 0.22, z), q.setFromEuler(e), new THREE.Vector3(s * 1.6, s * 1.6, s * (inner ? 1.1 : 1.6))));
      }
    });
    pads.receiveShadow = true; flowers.castShadow = true;
    scene.add(pads, flowers);
  }

  // ---------- birds and drifting light ----------
  {
    const wing = new THREE.BufferGeometry();
    wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.5, 0, 0, -0.5, 1.6, 0, -0.2, 0, 0, 0.5, -1.6, 0, -0.2, 0, 0, -0.5], 3));
    const birds = [];
    for (let i = 0; i < 14; i++) {
      const b = new THREE.Mesh(wing, new THREE.MeshBasicMaterial({ color: 0x2a2620, side: THREE.DoubleSide }));
      scene.add(b); birds.push({ b, r: range(30, 110), h: range(44, 80), sp: range(0.05, 0.12) * (i % 2 ? 1 : -1), ph: rnd() * 7 });
    }
    tick.push((t) => birds.forEach(({ b, r, h, sp, ph }) => {
      const a = t * sp + ph; b.position.set(Math.sin(a) * r, h + Math.sin(t * 0.3 + ph) * 3, Math.cos(a) * r);
      b.rotation.y = a + (sp > 0 ? Math.PI / 2 : -Math.PI / 2); b.scale.y = 1; b.rotation.z = Math.sin(t * 6 + ph) * 0.5;
    }));
    const n = 420, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) pos.set([range(-110, 110), range(1, 26), range(-60, 150)], i * 3);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const motes = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xfff3c8, size: 0.22, transparent: true, opacity: 0.7, depthWrite: false }));
    scene.add(motes);
    tick.push((t) => { motes.position.y = Math.sin(t * 0.25) * 1.2; motes.rotation.y = t * 0.004; });
  }

  // ---------- helper: a place on the ring road, facing out toward the visitor ----------
  function place(id, hitSize, camera) {
    const a = PLACES[id] * DEG, out = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), tan = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
    const g = new THREE.Group(); g.position.copy(out).multiplyScalar(R); g.rotation.y = a; scene.add(g);
    g.add(shade(cyl(13, 13.6, 0.7, M.stone, 48, 0, 0.35, 0), false));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(13.1, 0.16, 6, 64), M.gold); rim.rotation.x = Math.PI / 2; rim.position.y = 0.72; g.add(rim);
    const b = new THREE.Group(); b.position.y = 0.7; g.add(b);
    const hit = box(hitSize[0], hitSize[1], hitSize[2], new THREE.MeshBasicMaterial({ visible: false }), 0, hitSize[1] / 2, 0);
    hit.userData.id = id; g.add(hit); hits.push(hit);
    const P = g.position;
    stations[id] = {
      id,
      cam: P.clone().addScaledVector(out, camera.dist).addScaledVector(tan, camera.side || 0).setY(camera.h),
      look: P.clone().setY(camera.lookH),
      label: P.clone().setY(Math.min(hitSize[1], 17) + 2.5),
      color: theme.accents[id],
    };
    return b;
  }
  const lamp = (color, k = 2.2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });

  // ---------- 01 production: a pillared hall with a set inside ----------
  {
    const b = place('production', [18, 14, 14], { dist: 27, h: 5.5, lookH: 5.2, side: 4 });
    b.add(shade(box(17, 1, 12, M.stone, 0, 0.5, 0)), shade(box(8, 0.5, 3, M.stone, 0, 0.25, 7)));
    [[-7.4, 5], [7.4, 5], [-7.4, -5], [7.4, -5], [-2.6, -5], [2.6, -5], [-7.4, 0], [7.4, 0]].forEach(([x, z]) => { const p = pillar(6.4, 0.9); p.position.set(x, 1, z); b.add(p); });
    b.add(shade(box(18, 0.9, 13, M.stone, 0, 7.8, 0)), shade(box(15, 0.7, 10, M.stoneDark, 0, 8.6, 0)));
    const s = shikhara(8, 3.4); s.position.y = 8.9; b.add(s);
    [-6.5, 6.5].forEach((x) => { const t = shikhara(4, 1.3); t.position.set(x, 8.9, 3.6); b.add(t); });
    b.add(shade(box(11, 5.6, 0.3, std(0xb9c7c9, 0.95), 0, 3.9, -4.4)));                       // backdrop
    // the camera
    const cam = new THREE.Group(); cam.position.set(2.6, 1, 2.4); cam.rotation.y = 2.6; b.add(cam);
    [0, 2.1, 4.2].forEach((r) => cam.add(cyl(0.06, 0.06, 2.6, M.dark, 6, Math.sin(r) * 0.6, 1.2, Math.cos(r) * 0.6).rotateZ(Math.sin(r) * -0.24).rotateX(Math.cos(r) * 0.24)));
    cam.add(box(1.5, 0.8, 0.6, M.dark, 0, 2.85, 0));
    const lens = cyl(0.26, 0.32, 0.8, M.dark, 14, 0.95, 2.85, 0); lens.rotation.z = Math.PI / 2; cam.add(lens);
    [[-0.25, 3.5], [-0.75, 3.4]].forEach(([x, y]) => { const reel = cyl(0.36, 0.36, 0.14, M.dark, 16, x, y, 0); reel.rotation.x = Math.PI / 2; cam.add(reel); });
    const tally = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), lamp(0xff2a2a, 4)); tally.position.set(-0.5, 3.0, 0.32); cam.add(tally);
    shade(cam);
    // two lamps and a chair
    [[-5.2, 2.6, 0.6], [5.6, 0.4, -0.7]].forEach(([x, z, ry]) => {
      const L = new THREE.Group(); L.position.set(x, 1, z); L.rotation.y = ry; b.add(L);
      L.add(cyl(0.05, 0.05, 4.4, M.dark, 6, 0, 2.2, 0), box(1.1, 1.1, 0.5, M.dark, 0, 4.6, 0));
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), lamp(0xffe2a8, 2.6)); face.position.set(0, 4.6, -0.26); face.rotation.y = Math.PI; L.add(face);
      shade(L);
    });
    b.add(shade(box(1, 0.1, 0.9, M.wood, -2.4, 2.0, 3)), shade(box(1, 0.8, 0.08, M.crimson, -2.4, 2.8, 2.56)));
    [-0.45, 0.45].forEach((x) => [-0.4, 0.4].forEach((z) => b.add(cyl(0.05, 0.05, 1, M.wood, 6, -2.4 + x, 1.5, 3 + z))));
    const key = new THREE.SpotLight(0xffd9a0, 60, 30, 0.7, 0.6, 1.6); key.position.set(0, 7, 3); key.target.position.set(0, 2, -4); b.add(key, key.target);
    tick.push((t) => { tally.visible = (t % 1.6) < 1.1; });
  }

  // ---------- 02 distribution: a globe with routes leaving it ----------
  {
    const c = theme.accents.distribution;
    const b = place('distribution', [16, 19, 16], { dist: 27, h: 7, lookH: 8.5, side: 3 });
    b.add(shade(cyl(5.2, 6, 1.2, M.stone, 8, 0, 0.6, 0)), shade(cyl(3.6, 4.4, 1, M.stoneDark, 8, 0, 1.7, 0)), shade(cyl(0.5, 1.1, 2.6, M.gold, 12, 0, 3.4, 0)));
    for (let i = 0; i < 4; i++) { const a = i * 90 * DEG + 45 * DEG, s = shikhara(4.5, 1.2); s.position.set(Math.sin(a) * 9.5, 0, Math.cos(a) * 9.5); b.add(s); }
    const globe = new THREE.Group(); globe.position.y = 10; globe.rotation.z = 0.41; b.add(globe);
    const RG = 5.4;
    globe.add(shade(new THREE.Mesh(new THREE.SphereGeometry(RG, 48, 32), std(0x1c5a66, 0.35, 0.35))));
    globe.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.SphereGeometry(RG + 0.03, 24, 12), 1), new THREE.LineBasicMaterial({ color: 0xf0c868 })));
    const onSphere = (i, n, r) => { const y = 1 - (i + 0.5) / n * 2, rad = Math.sqrt(1 - y * y), th = i * 2.399963; return new THREE.Vector3(Math.cos(th) * rad * r, y * r, Math.sin(th) * rad * r); };
    const routes = [], N = 420, home = onSphere(150, N, RG);
    for (let i = 0; i < 14; i++) {
      const to = onSphere((37 + i * 29) % N, N, RG);
      const mid = home.clone().add(to).multiplyScalar(0.5).setLength(RG + 1 + home.distanceTo(to) * 0.3);
      const curve = new THREE.QuadraticBezierCurve3(home, mid, to);
      globe.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.035, 5), lamp(c, 1.5)));
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), lamp(0xffffff, 3)); globe.add(dot);
      const end = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), M.gold); end.position.copy(to); globe.add(end);
      routes.push({ curve, dot, off: i * 0.37, speed: 0.16 + (i % 4) * 0.03 });
    }
    const homeDot = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), lamp(theme.gold, 3)); homeDot.position.copy(home); globe.add(homeDot);
    const ring1 = shade(new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.12, 8, 96), M.gold)); ring1.position.y = 10; ring1.rotation.x = Math.PI / 2 - 0.3; b.add(ring1);
    const ring2 = shade(new THREE.Mesh(new THREE.TorusGeometry(8.1, 0.08, 8, 96), M.gold)); ring2.position.y = 10; ring2.rotation.x = Math.PI / 2 + 0.5; b.add(ring2);
    tick.push((t) => {
      globe.rotation.y = t * 0.12; ring1.rotation.z = t * 0.2; ring2.rotation.z = -t * 0.13;
      routes.forEach((r) => r.curve.getPoint((t * r.speed + r.off) % 1, r.dot.position));
    });
  }

  // ---------- 03 marketing: banners hung between gold-capped pillars ----------
  {
    const b = place('marketing', [24, 16, 8], { dist: 30, h: 6.5, lookH: 7.2, side: 3 });
    const art = (label, hue, sd) => canvasTexture(512, 800, (x, w, h) => {
      const grd = x.createLinearGradient(0, 0, w * 0.4, h);
      grd.addColorStop(0, `hsl(${hue} 70% 18%)`); grd.addColorStop(0.55, `hsl(${hue + 22} 80% 44%)`); grd.addColorStop(1, `hsl(${hue + 46} 90% 66%)`);
      x.fillStyle = grd; x.fillRect(0, 0, w, h);
      let s = sd; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      x.globalCompositeOperation = 'overlay';
      for (let i = 0; i < 5; i++) { x.fillStyle = `hsla(${hue + r() * 70},90%,${40 + r() * 40}%,.55)`; x.beginPath(); x.arc(r() * w, h * (0.2 + r() * 0.45), 60 + r() * 200, 0, 7); x.fill(); }
      x.globalCompositeOperation = 'source-over';
      const sh = x.createLinearGradient(0, h * 0.45, 0, h); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.78)');
      x.fillStyle = sh; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#e9b84a'; x.lineWidth = 10; x.strokeRect(14, 14, w - 28, h - 28);
      x.fillStyle = '#fff'; x.textAlign = 'center';
      x.font = '120px Anton, Impact, sans-serif'; x.fillText(label.toUpperCase(), w / 2, h - 130);
      x.font = '600 24px "Instrument Sans", sans-serif'; try { x.letterSpacing = '8px'; } catch { /* */ }
      x.fillStyle = '#f3d28a'; x.fillText('YOUR FILM HERE', w / 2 + 4, h - 70);
    });
    const flags = [];
    [-10.5, -3.5, 3.5, 10.5].forEach((x, i) => {
      const p = pillar(14, 1.3); p.position.set(x, 0, 0); b.add(p);
      const s = shikhara(3.2, 0.95); s.position.set(x, 14, 0); b.add(s);
      const fgeo = new THREE.PlaneGeometry(2.6, 1.3, 8, 1); fgeo.translate(1.3, 0, 0);
      const f = new THREE.Mesh(fgeo, std([0xd8553a, 0xe9b84a, 0xf29bbd, 0x5cc4b4][i], 0.8, 0, { side: THREE.DoubleSide })); f.position.set(x, 18.2, 0); f.castShadow = true; b.add(f); flags.push(f);
      b.add(cyl(0.05, 0.05, 2.6, M.gold, 6, x, 18, 0));
    });
    b.add(shade(box(22.6, 0.5, 0.9, M.stoneDark, 0, 13.4, 0)));
    [['Teaser', 338, 7], ['Trailer', 18, 21], ['Poster', 196, 44]].forEach(([label, hue, sd], i) => {
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 8.1), new THREE.MeshStandardMaterial({ map: art(label, hue, sd), roughness: 0.75, side: THREE.DoubleSide }));
      banner.position.set(-7 + i * 7, 8.6, 0.1); banner.castShadow = true; b.add(banner);
      b.add(cyl(0.09, 0.09, 5.6, M.gold, 8, -7 + i * 7, 4.5, 0.1).rotateZ(Math.PI / 2));
    });
    tick.push((t) => flags.forEach((f, i) => {
      const p = f.geometry.attributes.position;
      for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 2.4 - t * 4 + i) * 0.18 * p.getX(k));
      p.needsUpdate = true;
    }));
  }

  // ---------- 04 preview theatre: an open-air theatre, the logo film on its screen ----------
  let screenMat;
  {
    const b = place('theatre', [24, 13, 22], { dist: 24, h: 9.5, lookH: 4.6, side: 0 });
    const SW = 16, SH = SW * 712 / 1920;
    screenMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    new THREE.TextureLoader().load(theme.logoPoster, (t) => { t.colorSpace = THREE.SRGBColorSpace; if (!screenMat.map) { screenMat.map = t; screenMat.color.set(0xffffff); screenMat.needsUpdate = true; } });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), screenMat); screen.position.set(0, 5.4, -8.6); b.add(screen);
    b.add(shade(box(SW + 3, SH + 3.4, 1.2, M.stone, 0, 5.2, -9.3)), shade(box(SW + 4.4, 0.9, 2, M.stoneDark, 0, 9.9, -9.2)), shade(box(SW + 1, 0.3, 0.4, M.gold, 0, 5.4 + SH / 2 + 0.3, -8.6)), shade(box(SW + 1, 0.3, 0.4, M.gold, 0, 5.4 - SH / 2 - 0.3, -8.6)));
    [-1, 1].forEach((s) => { const t = shikhara(9, 2.3); t.position.set(s * 10.6, 0, -9.2); b.add(t); const u = shikhara(4, 1.2); u.position.set(s * 5, 10.3, -9.2); b.add(u); });
    const top = shikhara(5.5, 1.7); top.position.set(0, 10.3, -9.2); b.add(top);
    // curved stone rows rising away from the screen
    const pts = [new THREE.Vector2(4, 0)];
    for (let i = 0; i < 5; i++) pts.push(new THREE.Vector2(4 + i * 1.9, 0.5 + i * 0.6), new THREE.Vector2(5.9 + i * 1.9, 0.5 + i * 0.6));
    pts.push(new THREE.Vector2(13.5, 0));
    const rows = new THREE.Mesh(new THREE.LatheGeometry(pts, 40, -1.15, 2.3), std(theme.stone, 0.95, 0, { side: THREE.DoubleSide })); rows.position.z = -5.4; b.add(shade(rows));
    const cush = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.22, 0.95), M.crimson, 80), m = new THREE.Matrix4(), q = new THREE.Quaternion(); let k = 0;
    for (let i = 0; i < 5; i++) { const r = 5 + i * 1.9, n = 6 + i * 2; for (let j = 0; j < n; j++) { const a = (j / (n - 1) - 0.5) * 2.0; cush.setMatrixAt(k++, m.compose(new THREE.Vector3(Math.sin(a) * r, 0.62 + i * 0.6, Math.cos(a) * r - 5.4), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a), new THREE.Vector3(1, 1, 1))); } }
    cush.count = k; cush.castShadow = true; b.add(cush);
  }

  // ---------- 05 syndication: a signal spire and a ring of channels ----------
  {
    const c = theme.accents.syndication;
    const b = place('syndication', [20, 30, 16], { dist: 36, h: 7, lookH: 13, side: 4 });
    b.add(shade(cyl(4.6, 5.4, 1.4, M.stone, 8, 0, 0.7, 0)));
    const tower = shikhara(24, 3.6, 8); tower.position.y = 1.4; b.add(tower);
    b.add(cyl(0.07, 0.07, 5, M.gold, 6, 0, 28, 0));
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), lamp(0xfff0c0, 3)); tip.position.y = 30.6; b.add(tip);
    [[2.4, 15, 0.7, 1.4], [-2.2, 18.5, -0.8, 1.1]].forEach(([x, y, ry, r]) => {
      const dish = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), std(theme.gold, 0.3, 1, { side: THREE.DoubleSide }));
      dish.position.set(x, y, 1.6); dish.rotation.set(-Math.PI / 2 - 0.3, 0, 0); dish.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), ry); dish.castShadow = true; b.add(dish);
    });
    const rings = [];
    for (let i = 0; i < 5; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 6, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(theme.gold).multiplyScalar(1.6), transparent: true, depthWrite: false }));
      ring.rotation.x = Math.PI / 2; ring.position.y = 29; b.add(ring); rings.push(ring);
    }
    const tiles = [];
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.3, rad = 10.2, x = Math.sin(a) * rad, z = Math.cos(a) * rad;
      const stele = new THREE.Group(); stele.position.set(x, 0, z); stele.rotation.y = a; b.add(stele);
      stele.add(box(2.6, 4.6, 0.6, M.stone, 0, 2.3, 0), box(2.9, 0.4, 0.8, M.stoneDark, 0, 4.7, 0));
      const cap = shikhara(1.5, 0.6); cap.position.y = 4.9; stele.add(cap);
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const tile = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.25), mat); tile.position.set(0, 3.1, 0.32); stele.add(tile);
      stele.add(box(2.3, 1.45, 0.06, M.gold, 0, 3.1, 0.27));
      shade(stele); tile.castShadow = false;
      tiles.push({ mat, hue: (i * 53) % 360, ph: i * 1.3, rate: 0.25 + (i % 5) * 0.11 });
    }
    const col = new THREE.Color();
    tick.push((t) => {
      rings.forEach((r, i) => { const p = (t * 0.2 + i / rings.length) % 1; r.scale.setScalar(1 + p * 15); r.material.opacity = (1 - p) * 0.9; });
      tiles.forEach((s) => { const step = Math.floor(t * s.rate + s.ph); s.mat.color.copy(col.setHSL(((s.hue + step * 67) % 360) / 360, 0.6, 0.42 + 0.12 * Math.sin(t * 5 * s.rate + s.ph))); });
    });
    void c;
  }

  // ---------- 06 studio services: a courtyard of workshops ----------
  {
    const b = place('backlot', [24, 13, 18], { dist: 29, h: 7, lookH: 4.6, side: -3 });
    const hut = (x, z, w, awning, ry = 0) => {
      const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = ry; b.add(h);
      h.add(box(w, 0.6, w, M.stone, 0, 0.3, 0));
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([px, pz]) => { const p = pillar(4, 0.6); p.position.set(px * (w / 2 - 0.6), 0.6, pz * (w / 2 - 0.6)); h.add(p); });
      h.add(box(w + 0.6, 0.5, w + 0.6, M.stoneDark, 0, 4.85, 0));
      const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.74, 2.6, 4), M.stone); roof.rotation.y = Math.PI / 4; roof.position.y = 6.4; h.add(roof);
      const fin = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), M.gold); fin.position.y = 7.9; h.add(fin);
      const aw = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.2), std(awning, 0.8, 0, { side: THREE.DoubleSide })); aw.position.set(0, 4.2, w / 2 + 0.9); aw.rotation.x = -1.15; h.add(aw);
      h.add(box(w - 1.6, 1, w - 1.6, M.wood, 0, 1.1, 0));
      return shade(h);
    };
    hut(-7, -1.5, 5.6, 0xd8553a, 0.25); hut(0, -4.5, 6.4, 0xe9b84a); hut(7, -1.5, 5.6, 0x5cc4b4, -0.25);
    // a drum, a stack of film cans and a lantern line: music, post, and the rest
    const drum = cyl(0.9, 0.7, 1.3, M.wood, 16, -3.2, 0.65, 5); b.add(shade(drum)); b.add(cyl(0.92, 0.92, 0.08, std(0xe9dcc0), 16, -3.2, 1.34, 5));
    for (let i = 0; i < 4; i++) b.add(shade(cyl(0.85, 0.85, 0.22, i % 2 ? M.goldSoft : M.dark, 20, 3.4 + (i % 2) * 0.1, 0.12 + i * 0.24, 5.2)));
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-9.5, 5.4, 1.6), new THREE.Vector3(-3.5, 4.2, 3.4), new THREE.Vector3(3.5, 4.2, 3.4), new THREE.Vector3(9.5, 5.4, 1.6)]);
    const pts = curve.getPoints(18), lan = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), lamp(0xffd27a, 2), pts.length), m = new THREE.Matrix4();
    pts.forEach((p, i) => lan.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z))); b.add(lan);
    b.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x4a3a28 })));
  }

  // ---------- 07 the gate, by the lotus pond ----------
  {
    const g = new THREE.Group(); g.position.set(0, 0, GATE_Z); scene.add(g);
    [-1, 1].forEach((s) => {
      g.add(shade(box(3, 11, 3, M.stone, s * 7, 5.5, 0)), shade(box(3.8, 0.7, 3.8, M.stoneDark, s * 7, 11.3, 0)), shade(box(3.6, 0.8, 3.6, M.stoneDark, s * 7, 0.4, 0)));
      const t = shikhara(7, 2); t.position.set(s * 7, 11.6, 0); g.add(t);
      g.add(shade(box(30, 3, 1.4, M.stone, s * 23.5, 1.5, 0)), shade(box(30, 0.4, 1.8, M.stoneDark, s * 23.5, 3.2, 0)));
      const end = shikhara(8, 2.2); end.position.set(s * 39, 0, 0); g.add(end);
    });
    g.add(shade(box(18.5, 2.6, 2.4, M.stone, 0, 12.6, 0)), shade(box(20.5, 0.6, 3, M.stoneDark, 0, 14.2, 0)));
    const mid = shikhara(6, 1.8); mid.position.set(0, 14.5, 0); g.add(mid);
    [1, -1].forEach((s) => { const t = text3d('CREATIVELAND', 1.5, 0.35, 0.12); t.position.set(0, 11.9, s * 1.22); if (s < 0) t.rotation.y = Math.PI; g.add(t); });
    const hit = box(20, 18, 6, new THREE.MeshBasicMaterial({ visible: false }), 0, 9, 0); hit.userData.id = 'contact'; g.add(hit); hits.push(hit);
  }

  // ---------- camera marks that are not places on the ring ----------
  stations.intro = { id: 'intro', cam: new THREE.Vector3(0, 7, 114), look: new THREE.Vector3(0, 20, 0) };
  stations.lot = { id: 'lot', cam: new THREE.Vector3(0, 132, 190), look: new THREE.Vector3(0, 4, 30) };
  stations.contact = { id: 'contact', cam: new THREE.Vector3(9, 6.5, 100), look: new THREE.Vector3(0, 8.5, GATE_Z), label: new THREE.Vector3(0, 24, GATE_Z), color: theme.accents.contact };
  // the move from the hero view to the map: pull back and rise over the gate
  const entry = new THREE.CatmullRomCurve3([stations.intro.cam.clone(), new THREE.Vector3(0, 34, 134), new THREE.Vector3(0, 86, 166), stations.lot.cam.clone()], false, 'catmullrom', 0.4);

  function setLogoVideo(video) {
    const t = new THREE.VideoTexture(video); t.colorSpace = THREE.SRGBColorSpace;
    screenMat.map = t; screenMat.color.set(0xffffff); screenMat.needsUpdate = true;
  }

  return { stations, hits, entry, setLogoVideo, update: (t, dt) => tick.forEach((f) => f(t, dt)) };
}
