// The lot: every place is built from primitives, so there are no model files
// to load. Each builder returns nothing and pushes its animation into `tick`.
import * as THREE from '../vendor/three.bundle.js';
import { theme } from './theme.js';

const R = 58;                       // distance of each place from the centre
const GATE_Z = 88;
const DEG = Math.PI / 180;
const PLACES = [
  { id: 'production', deg: 75 },
  { id: 'distribution', deg: 117 },
  { id: 'marketing', deg: 159 },
  { id: 'theatre', deg: 201 },
  { id: 'syndication', deg: 243 },
  { id: 'backlot', deg: 285 },
];

const hdr = (hex, k = 2) => new THREE.Color(hex).multiplyScalar(k);
const glow = (hex, k = 2) => new THREE.MeshBasicMaterial({ color: hdr(hex, k) });
const solid = (hex, rough = 0.85, metal = 0.05) =>
  new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal });

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}
function cyl(rt, rb, h, mat, seg = 24, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  return m;
}

// A cone of light: bright at the lamp, gone at the far end.
function beam(length, r0, r1, hex, opacity = 0.35) {
  const geo = new THREE.CylinderGeometry(r0, r1, length, 32, 1, true);
  geo.translate(0, -length / 2, 0);            // lamp at the origin, pointing -Y
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: hdr(hex, 1.4) }, uOpacity: { value: opacity } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float along=pow(vUv.y,1.6); float edge=pow(abs(dot(vN,vV)),1.5); gl_FragColor=vec4(uColor,along*edge*uOpacity); }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
  });
  return new THREE.Mesh(geo, mat);
}

// Text and graphics are drawn to a canvas so they pick up the site fonts.
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function signTexture(lines, { w = 1024, h = 256, color = '#ffd9a8', bg = null, font = 'Fraunces', weight = 500, spacing = 0.12, scale = 1 } = {}) {
  return canvasTexture(w, h, (g) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
    const size = scale * Math.min(h / lines.length * 0.78, w / (Math.max(...lines.map((l) => l.length)) * (0.62 + spacing)));
    g.font = `${weight} ${size}px ${font}, Georgia, serif`;
    try { g.letterSpacing = `${size * spacing}px`; } catch { /* older browsers */ }
    const lh = size * 1.25, y0 = h / 2 - lh * (lines.length - 1) / 2;
    lines.forEach((l, i) => g.fillText(l, w / 2, y0 + i * lh + size * 0.04));
  });
}

export function buildWorld(scene) {
  const tick = [];                  // (t, dt) => void
  const hits = [];                  // invisible boxes for clicking
  const screens = [];               // materials that show the logo film
  const stations = {};

  // ---------- sky ----------
  scene.background = new THREE.Color(theme.ink);
  scene.fog = new THREE.FogExp2(theme.ink, 0.0042);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(600, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, fog: false, depthWrite: false,
      uniforms: { top: { value: new THREE.Color(theme.ink) }, hor: { value: new THREE.Color(theme.horizon) }, warm: { value: new THREE.Color(theme.gold) } },
      vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 warm; varying vec3 vP;
        void main(){ float h=clamp(vP.y,0.,1.); vec3 c=mix(hor,top,pow(h,.42));
          c+=warm*.10*pow(1.-h,10.)*smoothstep(-.2,1.,-vP.z);   // city glow behind the lot
          gl_FragColor=vec4(c,1.); }`,
    })
  );
  scene.add(sky);

  {
    const n = 1400, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = Math.random() * Math.PI * 2, v = Math.acos(Math.random() * 0.95 + 0.05), r = 520;
      pos.set([r * Math.sin(v) * Math.cos(u), r * Math.cos(v), r * Math.sin(v) * Math.sin(u)], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfe6ff, size: 1.5, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8 })));
  }

  // ---------- light ----------
  scene.add(new THREE.HemisphereLight(0x9fb2e6, 0x141824, 1.5));
  const moon = new THREE.DirectionalLight(0x9fb4ff, 1.1);
  moon.position.set(-60, 90, 40);
  scene.add(moon);

  // ---------- ground, roads, city ----------
  const ground = new THREE.Mesh(new THREE.CircleGeometry(420, 96), new THREE.MeshStandardMaterial({ color: theme.ground, roughness: 0.82, metalness: 0.1 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const plaza = new THREE.Mesh(new THREE.RingGeometry(13, 13.35, 96), glow(theme.gold, 1.2));
  plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.03;
  scene.add(plaza);
  const ringRoad = new THREE.Mesh(new THREE.RingGeometry(R - 19.2, R - 19, 128), glow(theme.gold, 0.5));
  ringRoad.rotation.x = -Math.PI / 2; ringRoad.position.y = 0.03;
  scene.add(ringRoad);

  // road studs: one instanced mesh for every light along every road
  {
    const pts = [];
    const spoke = (deg, r0, r1) => { for (let r = r0; r <= r1; r += 3.2) pts.push([Math.sin(deg * DEG) * r, Math.cos(deg * DEG) * r]); };
    PLACES.forEach((p) => spoke(p.deg, 16, R - 21));
    for (let z = 16; z < GATE_Z - 4; z += 3.2) { pts.push([-3.4, z]); pts.push([3.4, z]); }
    for (let z = GATE_Z + 6; z < 170; z += 4) { pts.push([-3.4, z]); pts.push([3.4, z]); }
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 8, 6), glow(theme.gold, 2.2), pts.length);
    const m = new THREE.Matrix4();
    pts.forEach(([x, z], i) => im.setMatrixAt(i, m.makeTranslation(x, 0.1, z)));
    scene.add(im);
  }

  // a distant city, so the lot sits somewhere
  {
    const n = 150, im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0x0b111e, fog: false }), n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    const win = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = 230 + Math.random() * 120;
      const w = 10 + Math.random() * 16, h = 14 + Math.random() * Math.random() * 90;
      p.set(Math.sin(a) * r, h / 2, Math.cos(a) * r); s.set(w, h, w);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a);
      im.setMatrixAt(i, m.compose(p, q, s));
      for (let k = 0; k < h / 5; k++) {
        const side = (Math.random() - 0.5) * w * 0.8, y = 2 + Math.random() * (h - 4), rr = r - w / 2 - 0.3;
        win.push(Math.sin(a) * rr + Math.cos(a) * side, y, Math.cos(a) * rr - Math.sin(a) * side);
      }
    }
    scene.add(im);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(win, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: hdr(0xffcf8f, 1.3), size: 1.6, sizeAttenuation: false, fog: false })));
  }

  // dust drifting through the light
  {
    const n = 500, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) pos.set([(Math.random() - 0.5) * 190, Math.random() * 30 + 0.5, (Math.random() - 0.5) * 190 + 20], i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffe2b8, size: 0.14, transparent: true, opacity: 0.5, depthWrite: false }));
    scene.add(dust);
    tick.push((t) => { dust.rotation.y = t * 0.006; dust.position.y = Math.sin(t * 0.2) * 0.6; });
  }

  const M = {
    wall: solid(theme.wall),
    wallLight: solid(theme.wallLight, 0.7),
    dark: solid(0x07090f, 0.9),
    metal: solid(0x2a3040, 0.4, 0.8),
    gold: glow(theme.gold, 2.2),
  };

  // ---------- the beacon: the motion logo, at the centre of everything ----------
  const beaconFallback = canvasTexture(512, 1024, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#1a1208'); grd.addColorStop(0.5, '#3a2610'); grd.addColorStop(1, '#0c0905');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffb866'; g.lineWidth = 6; g.strokeRect(28, 28, w - 56, h - 56);
    g.fillStyle = '#ffd9a8'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '300 italic 300px Fraunces, Georgia, serif';
    g.fillText('C', w / 2, h * 0.36);
    g.font = '600 46px "Instrument Sans", sans-serif';
    try { g.letterSpacing = '14px'; } catch { /* */ }
    g.fillText('CREATIVELAND', w / 2 + 7, h * 0.62);
    g.font = '500 30px "Instrument Sans", sans-serif';
    g.fillStyle = '#ffb866';
    g.fillText('STUDIOS', w / 2 + 7, h * 0.69);
  });
  {
    const g = new THREE.Group();
    g.add(cyl(9, 10.5, 1.2, M.wallLight, 48, 0, 0.6, 0));
    g.add(cyl(6.5, 7, 1.2, M.wall, 48, 0, 1.8, 0));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.07, 8, 96), M.gold);
    ring.rotation.x = Math.PI / 2; ring.position.y = 2.45; g.add(ring);

    const spin = new THREE.Group(); spin.position.y = 2.4; g.add(spin);
    const W = 8.4, H = 20, rIn = W / (2 * Math.sqrt(3));   // three screens in a triangle
    const mat = new THREE.MeshBasicMaterial({ map: beaconFallback, color: hdr(0xffffff, 1.25) });
    screens.push({ mat, fit: [W, H] });
    for (let i = 0; i < 3; i++) {
      const a = i * 120 * DEG;
      const face = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.3, H), mat);
      face.position.set(Math.sin(a) * (rIn + 0.02), H / 2, Math.cos(a) * (rIn + 0.02));
      face.rotation.y = a; spin.add(face);
      const edge = box(0.28, H + 0.6, 0.28, M.metal);
      const ea = a + 60 * DEG, rc = W / Math.sqrt(3);
      edge.position.set(Math.sin(ea) * rc, H / 2, Math.cos(ea) * rc); spin.add(edge);
    }
    const cap = cyl(0.1, 5.2, 1.4, M.metal, 3, 0, H + 0.9, 0); cap.rotation.y = 60 * DEG; spin.add(cap);
    const sky1 = beam(150, 0.4, 9, theme.gold, 0.22); sky1.rotation.x = Math.PI; sky1.position.y = H + 3; g.add(sky1);
    const lamp = new THREE.PointLight(theme.gold, 420, 80, 1.8); lamp.position.y = 14; g.add(lamp);
    scene.add(g);
    tick.push((t) => { spin.rotation.y = t * 0.12; });
  }

  // ---------- helper: a place on the ring, facing the centre ----------
  function place(id, deg, hitSize, camera) {
    const a = deg * DEG;
    const g = new THREE.Group();
    g.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
    g.rotation.y = a + Math.PI;
    scene.add(g);
    const pad = new THREE.Mesh(new THREE.CircleGeometry(17, 64), new THREE.MeshStandardMaterial({ color: 0x161c2a, roughness: 0.8, metalness: 0.1 }));
    pad.rotation.x = -Math.PI / 2; pad.position.y = 0.02; g.add(pad);
    const rim = new THREE.Mesh(new THREE.RingGeometry(17, 17.18, 96), glow(theme.accents[id], 1.3));
    rim.rotation.x = -Math.PI / 2; rim.position.y = 0.04; g.add(rim);

    const hit = box(hitSize[0], hitSize[1], hitSize[2], new THREE.MeshBasicMaterial({ visible: false }), 0, hitSize[1] / 2, 0);
    hit.userData.id = id; g.add(hit); hits.push(hit);

    const inward = new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a));
    const P = g.position;
    stations[id] = {
      id,
      cam: P.clone().addScaledVector(inward, camera.dist).setY(camera.h),
      look: P.clone().addScaledVector(inward, camera.lookIn || 0).setY(camera.lookH),
      label: P.clone().setY(hitSize[1] + 3),
      color: theme.accents[id],
    };
    return g;
  }

  // ---------- 01 production: a sound stage with its door open ----------
  {
    const c = theme.accents.production;
    const g = place('production', 75, [26, 13, 18], { dist: 31, h: 5.2, lookH: 5.4 });
    const W = 26, H = 12, D = 18;
    g.add(box(W, H, 0.5, M.wall, 0, H / 2, -D / 2));
    g.add(box(0.5, H, D, M.wall, -W / 2, H / 2, 0));
    g.add(box(0.5, H, D, M.wall, W / 2, H / 2, 0));
    g.add(box(W + 1, 0.6, D + 1, M.wallLight, 0, H + 0.3, 0));
    const roofNum = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: signTexture(['1'], { w: 256, h: 256, color: '#ffd9a8', weight: 400 }), transparent: true, color: hdr(0xffffff, 1.2) }));
    roofNum.rotation.x = -Math.PI / 2; roofNum.rotation.z = Math.PI / 2; roofNum.position.set(0, H + 0.62, 0); g.add(roofNum);
    [[W + 1, 0.1, 0, D / 2 + 0.5], [W + 1, 0.1, 0, -D / 2 - 0.5], [0.1, D + 1, W / 2 + 0.5, 0], [0.1, D + 1, -W / 2 - 0.5, 0]].forEach(([w, d, x, z]) => g.add(box(w, 0.1, d, glow(c, 1.3), x, H + 0.62, z)));
    g.add(box(4, H, 0.5, M.wall, -W / 2 + 2, H / 2, D / 2));
    g.add(box(4, H, 0.5, M.wall, W / 2 - 2, H / 2, D / 2));
    g.add(box(W, 2.4, 0.5, M.wall, 0, H - 1.2, D / 2));
    const num = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: signTexture(['1'], { w: 256, h: 256, color: '#ffd9a8', weight: 400 }), transparent: true, color: hdr(0xffffff, 1.5) }));
    num.position.set(-W / 2 + 2, 7.5, D / 2 + 0.27); g.add(num);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.3), new THREE.MeshBasicMaterial({ map: signTexture(['STAGE ONE'], { h: 148, font: '"Instrument Sans"', weight: 600, spacing: 0.3 }), transparent: true, color: hdr(0xffffff, 1.6) }));
    sign.position.set(0, H - 1.2, D / 2 + 0.27); g.add(sign);

    // the cyclorama: a lit curve of white at the back of the stage
    const cyc = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 8, 32, 1, true, Math.PI * 0.78, Math.PI * 0.44), new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x3a3026, emissiveIntensity: 0.15 }));
    cyc.position.set(0, 4, 2.2); g.add(cyc);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(7.5, 40), new THREE.MeshStandardMaterial({ color: 0xd8d2c6, roughness: 0.8 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.06, -1.5); g.add(floor);

    // lighting truss with four lamps
    g.add(box(20, 0.25, 0.25, M.metal, 0, 10.2, 2));
    g.add(box(20, 0.25, 0.25, M.metal, 0, 10.8, 2));
    const beams = [];
    for (let i = 0; i < 4; i++) {
      const x = -7.5 + i * 5;
      const head = cyl(0.45, 0.6, 1, M.dark, 16, x, 9.6, 2); g.add(head);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), glow(c, 3)); lens.rotation.x = Math.PI / 2; lens.position.set(x, 9.08, 2); g.add(lens);
      const b = beam(10, 0.4, 3.2, c, 0.16); b.position.set(x, 9.1, 2); b.rotation.x = -0.32; b.rotation.z = (x / 7.5) * 0.3; g.add(b);
      beams.push(b);
    }
    const key = new THREE.SpotLight(c, 380, 40, 0.8, 0.7, 1.6);
    key.position.set(0, 10, 4); key.target.position.set(0, 0, -3); g.add(key, key.target);

    // camera on a dolly, on track
    const cam = new THREE.Group(); cam.position.set(3.4, 0, 4.6); cam.rotation.y = 0.5; g.add(cam);
    cam.add(box(2.4, 0.3, 1.4, M.metal, 0, 0.45, 0));
    cam.add(cyl(0.12, 0.12, 2.2, M.metal, 8, 0, 1.6, 0));
    cam.add(box(1.5, 0.75, 0.6, M.dark, 0, 2.95, 0));
    const lensB = cyl(0.26, 0.3, 0.7, M.dark, 16, 0, 2.95, -0.6); lensB.rotation.x = Math.PI / 2; cam.add(lensB);
    cam.add(cyl(0.34, 0.34, 0.12, M.dark, 16, -0.3, 3.55, 0.1).rotateX(Math.PI / 2).rotateZ(Math.PI / 2));
    const tally = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), glow(0xff3030, 4)); tally.position.set(0.6, 3.25, 0.31); cam.add(tally);
    [-0.75, 0.75].forEach((z) => g.add(box(9, 0.08, 0.1, M.metal, 3.4, 0.1, 4.6 + z).rotateY(0)));
    // a director's chair and a slate, for scale
    g.add(box(0.9, 0.08, 0.8, M.dark, -5, 1.0, 5)); g.add(box(0.9, 0.7, 0.06, M.dark, -5, 1.75, 5.4));
    [-0.4, 0.4].forEach((x) => [-0.35, 0.35].forEach((z) => g.add(cyl(0.04, 0.04, 1, M.metal, 6, -5 + x, 0.5, 5 + z))));

    tick.push((t) => {
      beams.forEach((b, i) => { b.material.uniforms.uOpacity.value = 0.15 + 0.04 * Math.sin(t * 0.9 + i * 1.7); });
      tally.visible = (t % 1.6) < 1.1;
    });
  }

  // ---------- 02 distribution: a globe with routes leaving it ----------
  {
    const c = theme.accents.distribution;
    const g = place('distribution', 117, [20, 20, 20], { dist: 30, h: 7.5, lookH: 9.5 });
    g.add(cyl(5, 6, 1, M.wallLight, 48, 0, 0.5, 0));
    g.add(cyl(0.5, 0.9, 2.2, M.metal, 16, 0, 2.1, 0));
    const globe = new THREE.Group(); globe.position.y = 10; globe.rotation.z = 0.41; g.add(globe);
    const RG = 6.6;
    globe.add(new THREE.Mesh(new THREE.SphereGeometry(RG, 48, 32), new THREE.MeshStandardMaterial({ color: 0x0a1626, roughness: 0.5, metalness: 0.4, emissive: 0x06203a, emissiveIntensity: 0.5 })));
    const grid = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.SphereGeometry(RG + 0.02, 24, 12), 1), new THREE.LineBasicMaterial({ color: hdr(c, 0.55), transparent: true, opacity: 0.5 }));
    globe.add(grid);
    // cities scattered over the surface
    const onSphere = (i, n, r) => { const y = 1 - (i + 0.5) / n * 2, rad = Math.sqrt(1 - y * y), th = i * 2.399963; return new THREE.Vector3(Math.cos(th) * rad * r, y * r, Math.sin(th) * rad * r); };
    const cityPos = [], N = 420;
    for (let i = 0; i < N; i++) if ((Math.sin(i * 12.9898) * 43758.5453) % 1 > 0.25 || i % 3 === 0) cityPos.push(...onSphere(i, N, RG + 0.06).toArray());
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cityPos, 3));
    globe.add(new THREE.Points(cg, new THREE.PointsMaterial({ color: hdr(c, 1.6), size: 0.1 })));
    // routes: arcs that lift off the surface, with a pulse of light running along each
    const routes = [];
    const home = onSphere(96, N, RG);
    for (let i = 0; i < 12; i++) {
      const to = onSphere((37 + i * 31) % N, N, RG);
      const mid = home.clone().add(to).multiplyScalar(0.5).setLength(RG + 1.2 + home.distanceTo(to) * 0.32);
      const curve = new THREE.QuadraticBezierCurve3(home, mid, to);
      globe.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(40)), new THREE.LineBasicMaterial({ color: hdr(c, 1.1), transparent: true, opacity: 0.75 })));
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), glow(0xffffff, 3)); globe.add(dot);
      const end = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), glow(c, 3)); end.position.copy(to); globe.add(end);
      routes.push({ curve, dot, off: i * 0.37, speed: 0.16 + (i % 4) * 0.03 });
    }
    const homeDot = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), glow(theme.gold, 4)); homeDot.position.copy(home); globe.add(homeDot);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(9.4, 0.035, 8, 128), glow(c, 1.6)); halo.position.y = 10; halo.rotation.x = Math.PI / 2 - 0.3; g.add(halo);
    const halo2 = new THREE.Mesh(new THREE.TorusGeometry(10.6, 0.02, 8, 128), glow(c, 0.9)); halo2.position.y = 10; halo2.rotation.x = Math.PI / 2 + 0.5; g.add(halo2);
    const l = new THREE.PointLight(c, 320, 45, 1.8); l.position.set(0, 12, 12); g.add(l);
    tick.push((t) => {
      globe.rotation.y = t * 0.1;
      halo.rotation.z = t * 0.2; halo2.rotation.z = -t * 0.13;
      routes.forEach((r) => r.curve.getPoint((t * r.speed + r.off) % 1, r.dot.position));
    });
  }

  // ---------- 03 marketing: a boulevard of billboards and searchlights ----------
  {
    const c = theme.accents.marketing;
    const g = place('marketing', 159, [28, 17, 12], { dist: 33, h: 6, lookH: 8.2 });
    const art = (label, hue, seed) => canvasTexture(512, 768, (x, w, h) => {
      const grd = x.createLinearGradient(0, 0, w * 0.4, h);
      grd.addColorStop(0, `hsl(${hue} 80% 14%)`); grd.addColorStop(0.55, `hsl(${hue + 24} 85% 42%)`); grd.addColorStop(1, `hsl(${hue + 50} 95% 68%)`);
      x.fillStyle = grd; x.fillRect(0, 0, w, h);
      let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      x.globalCompositeOperation = 'overlay';
      for (let i = 0; i < 5; i++) { x.fillStyle = `hsla(${hue + rnd() * 80},90%,${40 + rnd() * 40}%,.55)`; x.beginPath(); x.arc(rnd() * w, h * (0.25 + rnd() * 0.5), 60 + rnd() * 200, 0, 7); x.fill(); }
      x.globalCompositeOperation = 'source-over';
      const sh = x.createLinearGradient(0, h * 0.5, 0, h); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.75)');
      x.fillStyle = sh; x.fillRect(0, 0, w, h);
      x.fillStyle = '#fff'; x.textAlign = 'center';
      x.font = '300 italic 96px Fraunces, Georgia, serif'; x.fillText(label, w / 2, h - 120);
      x.font = '600 22px "Instrument Sans", sans-serif'; try { x.letterSpacing = '8px'; } catch { /* */ }
      x.fillText('YOUR FILM HERE', w / 2 + 4, h - 64);
    });
    const boards = [['Teaser', 330, 7, -9.5, 0.28, 0.5], ['Trailer', 12, 21, 0, 0, 2.2], ['Poster', 210, 44, 9.5, -0.28, 0.5]];
    const bulbs = [];
    boards.forEach(([label, hue, seed, x, ry, lift]) => {
      const b = new THREE.Group(); b.position.set(x, 0, Math.abs(x) * 0.25); b.rotation.y = ry; g.add(b);
      const w = 7, h = 10.5, y = 3.2 + lift + h / 2;
      b.add(box(w + 0.7, h + 0.7, 0.4, M.dark, 0, y, -0.25));
      b.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: art(label, hue, seed), color: hdr(0xffffff, 1.15) })).translateY(y));
      [-2.2, 2.2].forEach((px) => b.add(cyl(0.16, 0.2, y - h / 2, M.metal, 8, px, (y - h / 2) / 2, -0.3)));
      // marquee bulbs round the frame
      const pts = [];
      for (let i = 0; i <= 12; i++) { pts.push([-w / 2 - 0.18 + (w + 0.36) * i / 12, y + h / 2 + 0.18], [-w / 2 - 0.18 + (w + 0.36) * i / 12, y - h / 2 - 0.18]); }
      for (let i = 1; i < 18; i++) { pts.push([-w / 2 - 0.18, y - h / 2 - 0.18 + (h + 0.36) * i / 18], [w / 2 + 0.18, y - h / 2 - 0.18 + (h + 0.36) * i / 18]); }
      const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), glow(0xffe1b0, 2.6), pts.length);
      const m = new THREE.Matrix4(); pts.forEach(([px, py], i) => im.setMatrixAt(i, m.makeTranslation(px, py, 0.05)));
      b.add(im); bulbs.push(im.material);
    });
    // searchlights
    const lights = [];
    [-14, 14].forEach((x, i) => {
      const base = new THREE.Group(); base.position.set(x, 0, 6); g.add(base);
      base.add(cyl(0.9, 1.1, 0.8, M.metal, 16, 0, 0.4, 0));
      const head = new THREE.Group(); head.position.y = 1.4; base.add(head);
      head.add(cyl(0.9, 0.7, 1.2, M.dark, 20));
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.85, 20), glow(0xffffff, 3)); lens.rotation.x = -Math.PI / 2; lens.position.y = 0.61; head.add(lens);
      const b = beam(120, 0.8, 7, 0xdfe8ff, 0.28); b.rotation.x = Math.PI; b.position.y = 0.6; head.add(b);
      lights.push({ head, ph: i * 2.1 });
    });
    const l = new THREE.PointLight(c, 380, 50, 1.8); l.position.set(0, 9, 12); g.add(l);
    tick.push((t) => {
      lights.forEach(({ head, ph }, i) => { head.rotation.z = Math.sin(t * 0.35 + ph) * 0.55; head.rotation.x = -0.25 + Math.cos(t * 0.27 + ph) * 0.3 * (i ? 1 : -1); });
      bulbs.forEach((m, i) => m.color.setScalar(2 + Math.sin(t * 3 + i * 2) * 0.7).multiply(new THREE.Color(0xffe1b0)));
    });
  }

  // ---------- 04 preview theatre: a screening room with one wall removed ----------
  let leader;
  {
    const c = theme.accents.theatre;
    const g = place('theatre', 201, [26, 12, 22], { dist: 10.5, h: 7.2, lookH: 5.2, lookIn: -10 });
    const W = 24, D = 22, H = 11;
    const velvet = solid(0x3a0d14, 0.95);
    g.add(box(W, H, 0.5, velvet, 0, H / 2, -D / 2));
    g.add(box(0.5, H, D, velvet, -W / 2, H / 2, 0));
    g.add(box(0.5, H, D, velvet, W / 2, H / 2, 0));
    g.add(box(W + 1, 0.5, D + 1, M.wall, 0, H + 0.25, 0));
    // the screen, with a countdown leader until the logo film is supplied
    const lc = document.createElement('canvas'); lc.width = 768; lc.height = 320;
    const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace;
    leader = { g: lc.getContext('2d'), tex: lt, w: 768, h: 320, on: true };
    const SW = 18, SH = 7.5;
    const smat = new THREE.MeshBasicMaterial({ map: lt, color: hdr(0xffffff, 0.8) });
    screens.push({ mat: smat, fit: [SW, SH], onSwap: () => { leader.on = false; } });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), smat); screen.position.set(0, 5.6, -D / 2 + 0.4); g.add(screen);
    g.add(box(SW + 0.8, 0.3, 0.3, M.dark, 0, 5.6 + SH / 2 + 0.2, -D / 2 + 0.4));
    [-1, 1].forEach((s) => {
      const curtain = new THREE.Mesh(new THREE.PlaneGeometry(2.6, SH + 1.4, 12, 1), solid(0x7a1420, 0.9));
      const p = curtain.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9) * 0.14);
      curtain.geometry.computeVertexNormals(); curtain.position.set(s * (SW / 2 + 1.1), 5.4, -D / 2 + 0.6); g.add(curtain);
    });
    // raked seating
    const rows = 5, per = 10, seat = new THREE.InstancedMesh(new THREE.BoxGeometry(1.25, 1.5, 1.1), solid(0x8c1c28, 0.8), rows * per);
    const m = new THREE.Matrix4(); let k = 0;
    for (let r = 0; r < rows; r++) {
      const z = -3.5 + r * 2.6, y = 0.3 + r * 0.55;
      g.add(box(W - 2, y, 2.6, M.dark, 0, y / 2, z));
      for (let i = 0; i < per; i++) { const x = (i - (per - 1) / 2) * 1.75 + (i >= per / 2 ? 1 : -1); seat.setMatrixAt(k++, m.makeTranslation(x, y + 0.75, z)); }
    }
    g.add(seat);
    // projector booth and its beam
    g.add(box(6, 2.6, 2.6, M.wall, 0, 9.4, D / 2 - 1.3));
    const port = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16), glow(0xffffff, 4)); port.position.set(0, 9.2, D / 2 - 2.62); port.rotation.y = Math.PI; g.add(port);
    const pb = beam(19, 0.25, 4.6, 0xcfe0ff, 0.2); pb.position.copy(port.position);
    pb.lookAt(0, 5.6, -D / 2); pb.rotateX(-Math.PI / 2); pb.scale.set(1.9, 1, 0.82); g.add(pb);
    // aisle lights and sconces
    for (let i = 0; i < 6; i++) [-1, 1].forEach((s) => {
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), glow(c, 2.5)).translateX(s * 0.55).translateY(0.2 + i * 0.3).translateZ(-5 + i * 1.6));
      if (i % 2 === 0) g.add(box(0.12, 1.3, 0.4, glow(theme.gold, 0.9), s * (W / 2 - 0.33), 6.2, -7 + i * 3));
    });
    const wash = new THREE.PointLight(0xbfd4ff, 200, 30, 1.6); wash.position.set(0, 6, -6); g.add(wash);
    const l2 = new THREE.PointLight(c, 160, 30, 1.8); l2.position.set(0, 8, 6); g.add(l2);
    tick.push((t) => { pb.material.uniforms.uOpacity.value = 0.17 + Math.sin(t * 23) * 0.02 + Math.sin(t * 2.3) * 0.03; wash.intensity = 200 + Math.sin(t * 2.3) * 35; });
  }
  // film leader: a sweeping hand and a number, then the wordmark
  let lastLeader = -1;
  tick.push((t) => {
    if (!leader.on) return;
    const frame = Math.floor(t * 12); if (frame === lastLeader) return; lastLeader = frame;
    const { g, w, h, tex } = leader, cycle = t % 9, cx = w / 2, cy = h / 2;
    g.fillStyle = '#d9d2c2'; g.fillRect(0, 0, w, h);
    if (cycle < 6) {
      const frac = cycle % 1, n = 6 - Math.floor(cycle);
      g.fillStyle = '#b8b0a0'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, w, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); g.fill();
      g.strokeStyle = '#151515'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, cy); g.lineTo(w, cy); g.moveTo(cx, 0); g.lineTo(cx, h); g.stroke();
      [120, 140].forEach((r) => { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); });
      g.fillStyle = '#151515'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '500 190px Fraunces, Georgia, serif'; g.fillText(String(n), cx, cy + 10);
    } else {
      g.fillStyle = '#0b0906'; g.fillRect(0, 0, w, h);
      g.globalAlpha = Math.min(1, (cycle - 6) * 1.5, (9 - cycle) * 2);
      g.fillStyle = '#ffd9a8'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '400 84px Fraunces, Georgia, serif'; g.fillText('Creativeland', cx, cy - 22);
      g.font = '600 24px "Instrument Sans", sans-serif'; try { g.letterSpacing = '12px'; } catch { /* */ }
      g.fillStyle = '#ffb866'; g.fillText('STUDIOS ENTERTAINMENT', cx + 6, cy + 54);
      try { g.letterSpacing = '0px'; } catch { /* */ }
      g.globalAlpha = 1;
    }
    tex.needsUpdate = true;
  });

  // ---------- 05 syndication: a broadcast tower and a wall of channels ----------
  {
    const c = theme.accents.syndication;
    const g = place('syndication', 243, [24, 30, 16], { dist: 44, h: 7, lookH: 14.5 });
    g.add(box(6, 0.8, 6, M.wallLight, 0, 0.4, 0));
    const TH = 27;
    const lattice = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 2.9, TH, 4, 9, true), new THREE.MeshBasicMaterial({ color: hdr(0xb9c2d8, 0.5), wireframe: true }));
    lattice.position.y = TH / 2 + 0.8; lattice.rotation.y = Math.PI / 4; g.add(lattice);
    g.add(cyl(0.08, 0.08, 5, M.metal, 6, 0, TH + 3.3, 0));
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), glow(0xff3b3b, 4)); beacon.position.y = TH + 5.9; g.add(beacon);
    // dishes
    [[1.6, 19, 0.6, 1.5], [-1.4, 22.5, -0.7, 1.1], [1.0, 24.6, -2.2, 0.8]].forEach(([x, y, ry, r]) => {
      const dish = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), new THREE.MeshStandardMaterial({ color: 0xcfd6e6, roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide }));
      dish.position.set(x, y, 0.4); dish.rotation.set(-Math.PI / 2 - 0.25, 0, 0); dish.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), ry); g.add(dish);
    });
    // signal: rings that leave the mast and fade
    const rings = [];
    for (let i = 0; i < 5; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 6, 96), new THREE.MeshBasicMaterial({ color: hdr(c, 2), transparent: true, depthWrite: false }));
      ring.rotation.x = Math.PI / 2; ring.position.y = TH + 3; g.add(ring); rings.push(ring);
    }
    // the wall of channels
    const tiles = [];
    const cols = 9, rowsN = 3;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rowsN; j++) {
      const a = (i - (cols - 1) / 2) * 0.2, rad = 13;
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const tile = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.3), mat);
      tile.position.set(Math.sin(a) * rad, 1.6 + j * 1.55, -Math.cos(a) * rad + 9.5); tile.rotation.y = -a; g.add(tile);
      g.add(box(2.45, 1.45, 0.1, M.dark, tile.position.x, tile.position.y, tile.position.z - 0.08).rotateY(-a));
      tiles.push({ mat, hue: (i * 37 + j * 91) % 360, ph: i * 1.3 + j * 2.1, rate: 0.25 + ((i * 7 + j * 3) % 5) * 0.11 });
    }
    const l = new THREE.PointLight(c, 340, 50, 1.8); l.position.set(0, 8, 12); g.add(l);
    const col = new THREE.Color();
    tick.push((t) => {
      rings.forEach((r, i) => { const p = (t * 0.22 + i / rings.length) % 1; r.scale.setScalar(1 + p * 16); r.material.opacity = (1 - p) * 0.8; });
      beacon.visible = (t % 2) < 1.2;
      tiles.forEach((s) => {
        const step = Math.floor(t * s.rate + s.ph);       // each channel cuts to a new shot now and then
        const hue = (s.hue + step * 67) % 360, lum = 0.32 + 0.14 * Math.sin(t * 5 * s.rate + s.ph);
        s.mat.color.copy(col.setHSL(hue / 360, 0.55, lum)).multiplyScalar(1.5);
      });
    });
  }

  // ---------- 06 the backlot: water tower and a row of bungalows ----------
  {
    const c = theme.accents.backlot;
    const g = place('backlot', 285, [28, 22, 14], { dist: 34, h: 6, lookH: 8.5 });
    // water tower
    const wt = new THREE.Group(); wt.position.set(-6.5, 0, -1); g.add(wt);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, z]) => {
      const leg = cyl(0.14, 0.14, 13.2, M.metal, 6, x * 2.3, 6.5, z * 2.3); leg.rotation.z = -x * 0.07; leg.rotation.x = z * 0.07; wt.add(leg);
    });
    [4, 8.5].forEach((y) => { const br = new THREE.Mesh(new THREE.TorusGeometry(3.0 - y * 0.05, 0.06, 6, 4), M.metal); br.rotation.x = Math.PI / 2; br.rotation.z = Math.PI / 4; br.position.y = y; wt.add(br); });
    const tankTex = signTexture([...theme.wordmark], { w: 1024, h: 512, color: '#1b130a', bg: '#e9dcc3', weight: 600, spacing: 0.06, scale: 0.62 });
    tankTex.wrapS = THREE.RepeatWrapping; tankTex.repeat.set(2, 1);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 5.4, 40), new THREE.MeshStandardMaterial({ map: tankTex, roughness: 0.7, emissiveMap: tankTex, emissive: 0xffffff, emissiveIntensity: 0.06 }));
    tank.position.y = 15.6; wt.add(tank);
    wt.add(new THREE.Mesh(new THREE.ConeGeometry(3.7, 2.2, 40), solid(0x3a2b1c, 0.6, 0.3)).translateY(19.4));
    const belly = new THREE.Mesh(new THREE.SphereGeometry(3.4, 40, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), solid(0xcbbfa6, 0.7));
    belly.position.y = 12.9; belly.scale.set(1, 0.35, 1); wt.add(belly);
    const up = new THREE.SpotLight(0xfff0d6, 150, 40, 0.5, 0.7, 1.5); up.position.set(-6.5, 1, 9); up.target.position.set(-6.5, 16, -1); g.add(up, up.target);
    // bungalows: edit suites, music rooms, offices
    const winMats = [];
    [[4, 0, 6.5, 4.2], [11, 1.5, 5.5, 5.4], [5.5, -6, 8, 3.4], [-13.5, 2, 5, 3.8]].forEach(([x, z, w, h], i) => {
      const b = new THREE.Group(); b.position.set(x, 0, z); g.add(b);
      b.add(box(w, h, 5, M.wallLight, 0, h / 2, 0));
      b.add(box(w + 0.6, 0.25, 5.6, M.wall, 0, h + 0.12, 0));
      const n = Math.max(2, Math.floor(w / 1.8));
      for (let k = 0; k < n; k++) {
        const mat = glow(k % 3 === 1 ? c : 0xffd9a0, 0.85);
        b.add(box(0.9, 1.3, 0.06, mat, (k - (n - 1) / 2) * 1.6, h * 0.55, 2.52)); winMats.push({ mat, ph: i * 3 + k });
      }
      b.add(box(1, 2, 0.08, M.dark, w / 2 - 1, 1, 2.53));
    });
    // a string of festoon lights between the tower and the bungalows
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-4.2, 9, 0), new THREE.Vector3(1, 6.2, 2), new THREE.Vector3(6, 5.4, 3), new THREE.Vector3(11, 6.4, 3.4)]);
    const pts = curve.getPoints(22), fest = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 8, 6), glow(0xffe1b0, 2.6), pts.length), m = new THREE.Matrix4();
    pts.forEach((p, i) => fest.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z))); g.add(fest);
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x2a3040 })));
    const l = new THREE.PointLight(c, 260, 40, 1.8); l.position.set(6, 6, 10); g.add(l);
  }

  // ---------- the gate ----------
  {
    const g = new THREE.Group(); g.position.set(0, 0, GATE_Z); scene.add(g);
    const stone = solid(0x1c2232, 0.8);
    [-1, 1].forEach((s) => {
      g.add(box(4, 15, 4, stone, s * 9.5, 7.5, 0));
      g.add(box(4.8, 0.6, 4.8, M.wallLight, s * 9.5, 15.3, 0));
      g.add(box(0.14, 11, 0.14, M.gold, s * 7.42, 6.5, 2.02)); g.add(box(0.14, 11, 0.14, M.gold, s * 7.42, 6.5, -2.02));
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), glow(theme.gold, 3)); lantern.position.set(s * 9.5, 16.3, 0); g.add(lantern);
      // the wall running away on both sides
      g.add(box(110, 5, 1.2, stone, s * 66.5, 2.5, 0));
      g.add(box(110, 0.12, 0.12, glow(theme.gold, 0.9), s * 66.5, 5.1, 0.62));
      const up = beam(16, 0.2, 2.4, theme.gold, 0.3); up.rotation.x = Math.PI; up.position.set(s * 9.5, 16.6, 0); g.add(up);
    });
    // the arch and the sign, readable from outside and inside
    const arch = new THREE.Mesh(new THREE.TorusGeometry(9.5, 0.9, 12, 48, Math.PI), stone); arch.position.y = 13.4; arch.scale.set(1, 0.55, 1.6); g.add(arch);
    g.add(box(19, 3.4, 1.4, stone, 0, 13.2, 0));
    const signTex = signTexture(theme.wordmark, { w: 1024, h: 220, color: '#ffe3bd', weight: 500, spacing: 0.16 });
    const signMat = new THREE.MeshBasicMaterial({ map: signTex, transparent: true, color: hdr(0xffffff, 2.1) });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(14.6, 3.1), signMat); front.position.set(0, 13.2, 0.72); g.add(front);
    const back = front.clone(); back.position.z = -0.72; back.rotation.y = Math.PI; g.add(back);
    g.add(box(15.4, 0.08, 0.08, M.gold, 0, 11.4, 0.74)); g.add(box(15.4, 0.08, 0.08, M.gold, 0, 11.4, -0.74));
    const l1 = new THREE.PointLight(theme.gold, 420, 60, 1.7); l1.position.set(0, 11, 16); g.add(l1);
    const l2 = new THREE.PointLight(theme.gold, 360, 50, 1.7); l2.position.set(0, 11, -16); g.add(l2);
    const hit = box(26, 18, 6, new THREE.MeshBasicMaterial({ visible: false }), 0, 9, 0); hit.userData.id = 'contact'; g.add(hit); hits.push(hit);
  }

  // ---------- camera marks that are not places on the ring ----------
  stations.intro = { id: 'intro', cam: new THREE.Vector3(0, 4.6, 134), look: new THREE.Vector3(0, 10.5, GATE_Z), offset: 20 };
  stations.lot = { id: 'lot', cam: new THREE.Vector3(0, 44, 102), look: new THREE.Vector3(0, 15, -10) };
  stations.contact = { id: 'contact', cam: new THREE.Vector3(0, 6.5, 50), look: new THREE.Vector3(0, 10, GATE_Z), label: new THREE.Vector3(0, 21, GATE_Z), color: theme.accents.contact };
  // the move from the gate to the lot map: in through the arch, then crane up and back
  const entry = new THREE.CatmullRomCurve3([
    stations.intro.cam.clone(), new THREE.Vector3(0, 5.6, 96), new THREE.Vector3(0, 9, 66),
    new THREE.Vector3(0, 28, 62), new THREE.Vector3(0, 40, 82), stations.lot.cam.clone(),
  ], false, 'catmullrom', 0.4);

  // ---------- the logo film, once it exists ----------
  function setLogoVideo(video) {
    const va = (video.videoWidth || 16) / (video.videoHeight || 9);
    screens.forEach(({ mat, fit, onSwap }) => {
      const t = new THREE.VideoTexture(video); t.colorSpace = THREE.SRGBColorSpace;
      const sa = fit[0] / fit[1];                        // show the whole logo, letterboxed
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      if (va > sa) { t.repeat.set(1, va / sa); t.offset.set(0, (1 - va / sa) / 2); }
      else { t.repeat.set(sa / va, 1); t.offset.set((1 - sa / va) / 2, 0); }
      mat.map = t; mat.needsUpdate = true;
      if (onSwap) onSwap();
    });
  }

  return { stations, hits, entry, setLogoVideo, update: (t, dt) => tick.forEach((f) => f(t, dt)) };
}
