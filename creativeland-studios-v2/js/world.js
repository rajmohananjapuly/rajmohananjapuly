// Creativeland: the valley from the motion logo. A temple hill carries the gold
// wordmark; each division is a pavilion on the ring road around it. Everything
// is built from primitives, so there are no model files to load.
import * as THREE from '../vendor/three.bundle.js';
import { TextGeometry } from '../vendor/three.bundle.js';
import { theme } from './theme.js';
import { createSky } from './sky.js';
import { finish } from './finish.js';

const R = 78;                         // distance of each place from the hill
const GATE_Z = 128;
const DEG = Math.PI / 180;
const PLACES = { production: -104, distribution: -70, marketing: -36, theatre: 36, syndication: 70, backlot: 104, recording: 140 };
// the hour each stop is seen at: 0 is dawn, 1 is deep night
const HOURS = { intro: 0, production: 0.2, distribution: 0.31, marketing: 0.42, theatre: 0.6, syndication: 0.72, backlot: 0.79, recording: 0.88, vision: 1, contact: 1 };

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

  // weathered stone: mottled colour and a little relief, the same on every wall
  const grain = (dark) => canvasTexture(512, 512, (x, w, h) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
    let sd = dark ? 31 : 97; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) { const g = 150 + r() * 105; x.fillStyle = `rgba(${g},${g * 0.96},${g * 0.88},${0.05 + r() * 0.12})`; const s = 6 + r() * 60; x.beginPath(); x.ellipse(r() * w, r() * h, s, s * (0.3 + r() * 0.7), r() * 3, 0, 7); x.fill(); }
    for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(60,45,25,${r() * 0.16})`; x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 16; i++) { x.strokeStyle = `rgba(70,52,28,${0.08 + r() * 0.12})`; x.lineWidth = 1 + r(); x.beginPath(); let px = r() * w, py = r() * h; x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (r() - 0.5) * 70; py += r() * 50; x.lineTo(px, py); } x.stroke(); }
  });
  const stoneMap = grain(false); stoneMap.userData.grain = true; stoneMap.wrapS = stoneMap.wrapT = THREE.RepeatWrapping;
  const stoneOpts = { map: stoneMap, bumpMap: stoneMap, bumpScale: 1.4 };
  const M = {
    stone: std(theme.stone, 0.92, 0, stoneOpts),
    stoneDark: std(theme.stoneDark, 0.95, 0, stoneOpts),
    gold: std(theme.gold, 0.2, 1),
    goldSoft: std(0xd6a445, 0.45, 0.9),
    wood: std(0x5b3d24, 0.8),
    dark: std(0x1c1a17, 0.6, 0.3),
    path: std(theme.path, 1),
    grassTop: std(0x4a7a30, 1),
    water: std(theme.water, 0.05, 0.55, { transparent: true, opacity: 0.88 }),
    crimson: std(0xa8322c, 0.8),
  };
  M.stone.userData.stone = M.stoneDark.userData.stone = true; M.path.userData.paved = true;
  {
    // moving ripples on every pool: a tiling normal map that slides
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    const x = c.getContext('2d'), img = x.createImageData(S, S), k = Math.PI * 2 / S, n = new THREE.Vector3();
    const waves = [[1, 2, 1, 0], [3, -1, 0.7, 1.3], [-2, 5, 0.45, 2.1], [6, 3, 0.3, 0.7], [-7, -4, 0.22, 4], [9, -8, 0.15, 5.2]];
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      let dx = 0, dy = 0;
      for (const [a, b, amp, ph] of waves) { const cs = Math.cos((a * i + b * j) * k + ph) * amp; dx += cs * a; dy += cs * b; }
      n.set(-dx * 0.22, -dy * 0.22, 1).normalize();
      const o = (j * S + i) * 4; img.data[o] = (n.x * 0.5 + 0.5) * 255; img.data[o + 1] = (n.y * 0.5 + 0.5) * 255; img.data[o + 2] = (n.z * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 7);
    M.water.normalMap = t; M.water.normalScale = new THREE.Vector2(0.6, 0.6);
    tick.push((tm) => t.offset.set(tm * 0.012, tm * 0.02));
  }
  // leaves share one material so they can all move in the wind
  const leafTex = canvasTexture(256, 256, (x, w, h) => {
    x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, w, h);
    let sd = 5; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 1400; i++) { const g = 90 + r() * 165; x.fillStyle = `rgba(${g},${g},${g * 0.9},.55)`; x.beginPath(); x.ellipse(r() * w, r() * h, 3 + r() * 7, 2 + r() * 4, r() * 3, 0, 7); x.fill(); }
  });
  leafTex.userData.grain = true; leafTex.wrapS = leafTex.wrapT = THREE.RepeatWrapping; leafTex.repeat.set(3, 2);
  const leafMat = new THREE.MeshStandardMaterial({ roughness: 0.95, map: leafTex, bumpMap: leafTex, bumpScale: 2 });
  // a lumpy ball: the basis of every canopy, bush and boulder
  const lump = (wseg, hseg, amp, sd) => {
    const g = new THREE.SphereGeometry(1, wseg, hseg), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + amp * (Math.sin(x * 3.1 + sd) * Math.cos(y * 2.7 + sd * 2) + 0.6 * Math.sin(z * 4.3 + x * 2 + sd) + 0.4 * Math.sin(y * 7 + z * 5));
      p.setXYZ(i, x * k, y * k, z * k);
    }
    g.computeVertexNormals(); return g;
  };
  const canopyGeo = lump(20, 14, 0.16, 1.7), boulderGeo = lump(18, 12, 0.2, 4.2);
  leafMat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = time;
    sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        transformed.xz += vec2(sin(uT * 1.4 + instanceMatrix[3].x * .13 + instanceMatrix[3].z * .17), cos(uT * 1.1 + instanceMatrix[3].x * .2)) * .05;
      #endif`);
  };
  // soft puffs for mist and spray
  const puffTex = canvasTexture(128, 128, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
  const puffs = [], white = new THREE.Color(0xffffff);
  function puff(x, y, z, s, op, drift = 0) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, opacity: op, depthWrite: false, color: 0xfff6e4 }));
    sp.position.set(x, y, z); sp.scale.set(s, s * 0.6, 1); scene.add(sp); puffs.push({ sp, x, s, op, drift, ph: rnd() * 7 });
  }
  tick.push((t) => puffs.forEach((p) => {
    if (p.drift) { p.sp.position.x = p.x + Math.sin(t * 0.05 + p.ph) * p.drift; p.sp.material.opacity = p.op * (0.75 + 0.25 * Math.sin(t * 0.2 + p.ph)); }
    else { const k = 0.8 + 0.2 * Math.sin(t * 3 + p.ph); p.sp.scale.set(p.s * k, p.s * 0.6 * k, 1); }
  }));
  // strips that hang: vines over ledges
  const hangGeo = new THREE.BoxGeometry(1, 1, 0.12).translate(0, -0.5, 0);

  // ---------- sky, light and the time of day (js/sky.js) ----------
  const sky = createSky(scene, renderer);
  const time = sky.time;
  tick.push((t, dt) => sky.update(t, dt));
  // things that glow: a little by day, strongly after dark
  const lamp = (color, k = 2.2, day = 0.7, night = 1.3) => sky.glow(new THREE.MeshBasicMaterial(), color, k * day, k * night);

  // ---------- ground ----------
  {
    // one big lawn, mottled light and dark
    const geo = new THREE.PlaneGeometry(1900, 1900, 150, 150); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position, col = [], c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const n = Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017 - 0.4) * 0.5 + Math.sin(x * 0.053 + z * 0.047) * 0.3 + Math.sin(x * 0.11 - z * 0.13 + 2) * 0.2;
      c.setHSL(0.275 + n * 0.035, 0.56, 0.2 + n * 0.05); col.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const turf = canvasTexture(256, 256, (x, w, h) => {
      x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, w, h);
      let sd = 9; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 5000; i++) { const g = 140 + r() * 115; x.strokeStyle = `rgba(${g},${g},${g * 0.85},.5)`; x.lineWidth = 1; const px = r() * w, py = r() * h; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 5, py - 2 - r() * 6); x.stroke(); }
    });
    turf.wrapS = turf.wrapT = THREE.RepeatWrapping; turf.repeat.set(170, 170);
    turf.userData.grain = true;
    const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: turf })); 
    ground.receiveShadow = true; scene.add(ground);
  }
  const flat = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; scene.add(m); return m; };
  flat(new THREE.RingGeometry(R - 2.6, R + 2.6, 120, 1, -196 * DEG, 250 * DEG), M.path, 0.06);       // ring road
  { const p = flat(new THREE.PlaneGeometry(7, GATE_Z - 44), M.path, 0.07); p.position.z = (GATE_Z + 44) / 2; }   // the approach
  flat(new THREE.RingGeometry(37.5, 45, 96), M.water, 0.05);                                          // the moat

  // ---------- mountains ----------
  {
    const rock = new THREE.Color(0x6e7480), rock2 = new THREE.Color(0x8d8a86), snow = new THREE.Color(0xf6f8fb), c = new THREE.Color();
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * Math.PI * 2 + range(-0.12, 0.12), r = range(600, 760), h = range(130, 250) * (Math.abs(Math.sin(a)) * 0.5 + 0.6), rad = h * range(1.1, 1.6);
      const geo = new THREE.ConeGeometry(rad, h, 56, 22);
      const p = geo.attributes.position, col = [];
      const ph = rnd() * 10;
      for (let k = 0; k < p.count; k++) {
        const x = p.getX(k), y = p.getY(k), z = p.getZ(k), t = (y + h / 2) / h;
        const ang = Math.atan2(z, x), n = Math.sin(ang * 5 + ph) * 0.17 + Math.sin(ang * 11 + ph * 2 + t * 6) * 0.1 + Math.sin(ang * 23 + t * 14 + ph) * 0.04;
        const f = 1 + n * (1 - t * 0.5);
        const rg = t > 0.98 ? 0 : (Math.sin(ang * 37 + t * 31 + ph) * 0.5 + Math.sin(ang * 61 - t * 47 + ph * 3) * 0.5) * 0.03 * (1.2 - t);
        p.setXYZ(k, x * (f + rg) + (t > 0.98 ? 0 : Math.sin(t * 9 + ph) * rad * 0.03), y + (t > 0.98 ? 0 : Math.sin(ang * 9 + ph) * h * 0.03 * t), z * (f + rg));
        const snowLine = 0.52 + n * 0.8;
        c.copy(rock).lerp(rock2, Math.max(0, n * 4 + 0.5));
        if (t > snowLine) c.lerp(snow, Math.min(1, (t - snowLine) * 6));
        col.push(c.r, c.g, c.b);
      }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, bumpMap: stoneMap, bumpScale: 3 }));
      m.position.set(Math.sin(a) * r, h / 2 - 6, Math.cos(a) * r);
      scene.add(m);
    }
    // wooded foothills in front of them
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + range(-0.15, 0.15), r = range(400, 520), h = range(45, 95), rad = h * range(1.8, 2.6);
      const geo = new THREE.ConeGeometry(rad, h, 36, 10), p = geo.attributes.position, col = [], ph = rnd() * 9;
      for (let k = 0; k < p.count; k++) {
        const x = p.getX(k), y = p.getY(k), z = p.getZ(k), t = (y + h / 2) / h, ang = Math.atan2(z, x);
        const n = Math.sin(ang * 4 + ph) * 0.14 + Math.sin(ang * 9 + t * 5 + ph * 2) * 0.08 + Math.sin(ang * 21 + t * 13) * 0.03, j = t > 0.98 ? 1 : 1 + n;
        p.setXYZ(k, x * j, y * (t > 0.98 ? 0.82 : 1), z * j);
        c.setHSL(0.29 + n * 0.12, 0.45, 0.2 + n * 0.25); col.push(c.r, c.g, c.b);
      }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, bumpMap: leafTex, bumpScale: 4 }));
      m.position.set(Math.sin(a) * r, h / 2 - 5, Math.cos(a) * r); scene.add(m);
    }
  }

  // ---------- building blocks ----------
  // a temple spire: stepped tiers, a ribbed crown and a gold finial
  function shikhara(h, r, seg = 20, mat = M.stone) {
    const g = new THREE.Group(), pts = [new THREE.Vector2(0, 0), new THREE.Vector2(r, 0)], tiers = Math.max(5, Math.round(h / 1.6));
    for (let i = 0; i < tiers; i++) {
      const t0 = i / tiers, t1 = (i + 1) / tiers;
      const r0 = r * (1 - Math.pow(t0, 1.7) * 0.82), r1 = r * (1 - Math.pow(t1, 1.7) * 0.82);
      pts.push(new THREE.Vector2(r0 * 1.05, h * t0 * 0.86), new THREE.Vector2(r0 * 1.05, h * (t0 + 0.25 / tiers) * 0.86), new THREE.Vector2(r1 * 0.97, h * t1 * 0.86));
    }
    pts.push(new THREE.Vector2(0, h * 0.86));
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, seg), mat); body.rotation.y = Math.PI / seg; g.add(body);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(r * 0.3, 20, 12), mat); crown.scale.y = 0.5; crown.position.y = h * 0.88; g.add(crown);
    const pot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.13, 10, 8), M.gold); pot.position.y = h * 0.95; g.add(pot);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(r * 0.06, h * 0.08, 8), M.gold); tip.position.y = h * 1.0; g.add(tip);
    return shade(g);
  }
  function pillar(h, w = 0.7, mat = M.stone) {
    const g = new THREE.Group();
    g.add(box(w * 1.5, 0.35, w * 1.5, mat, 0, 0.18, 0), cyl(w * 0.5, w * 0.56, h - 0.9, mat, 20, 0, h / 2, 0), box(w * 1.6, 0.4, w * 1.6, mat, 0, h - 0.25, 0), box(w * 1.15, 0.2, w * 1.15, M.goldSoft, 0, h - 0.55, 0));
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
    // dressed stone, mossy toward the top of each wall
    const wall = (rep) => {
      const t = canvasTexture(512, 256, (x, w, h) => {
        x.fillStyle = '#d2bd92'; x.fillRect(0, 0, w, h);
        let sd = 77; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        const rows = 4, cols = 8, bh = h / rows, bw = w / cols;
        for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) {
          const ox = (j % 2) * bw / 2;
          x.fillStyle = r() < 0.5 ? `rgba(60,40,10,${r() * 0.14})` : `rgba(255,245,215,${r() * 0.14})`; x.fillRect(i * bw + ox, j * bh, bw, bh);
          x.strokeStyle = 'rgba(70,50,20,.4)'; x.lineWidth = 3; x.strokeRect(i * bw + ox, j * bh, bw, bh);
        }
        const g1 = x.createLinearGradient(0, 0, 0, h * 0.5); g1.addColorStop(0, 'rgba(58,96,38,.55)'); g1.addColorStop(1, 'rgba(58,96,38,0)'); x.fillStyle = g1; x.fillRect(0, 0, w, h * 0.5);
        for (let i = 0; i < 26; i++) { const len = h * (0.2 + r() * 0.6), g2 = x.createLinearGradient(0, 0, 0, len); g2.addColorStop(0, 'rgba(50,90,34,.6)'); g2.addColorStop(1, 'rgba(50,90,34,0)'); x.fillStyle = g2; x.fillRect(r() * w, 0, 6 + r() * 16, len); }
      });
      t.wrapS = THREE.RepeatWrapping; t.repeat.set(rep, 1);
      t.userData.grain = true; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 });
    };
    const tier = (r, y0, hh) => {
      g.add(shade(cyl(r, r + 1.6, hh, wall(Math.round(r / 4.4)), 56, 0, y0 + hh / 2, 0)));
      const top = new THREE.Mesh(new THREE.CircleGeometry(r - 0.4, 56), M.grassTop); top.rotation.x = -Math.PI / 2; top.position.y = y0 + hh + 0.03; top.receiveShadow = true; g.add(top);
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
      puff(Math.sin(a) * (r + 1.2), y0 + 1.2, Math.cos(a) * (r + 1.2), w * 1.7, 0.5);       // spray where it lands
    });
    // bushes on the terraces, vines over their edges
    {
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), v = new THREE.Vector3(), sc = new THREE.Vector3();
      const bush = new THREE.InstancedMesh(canopyGeo, leafMat, 96); let n = 0;
      while (n < 96) {
        const hi = rnd() < 0.4, a = rnd() * Math.PI * 2, r = hi ? range(18, 23.5) : range(27.5, 33.5), x = Math.sin(a) * r, z = Math.cos(a) * r;
        if (Math.abs(x) < 6.5 && z > 0) continue;
        const s = range(0.7, 1.5);
        bush.setMatrixAt(n, m.compose(v.set(x, (hi ? 16 : 8) + s * 0.45, z), q.setFromEuler(e.set(rnd() * 3, rnd() * 3, 0)), sc.set(s * 1.2, s * 0.8, s * 1.2)));
        bush.setColorAt(n++, rnd() < 0.16 ? c.setHSL(range(0.9, 1.0), 0.6, 0.62) : c.setHSL(range(0.25, 0.34), 0.55, range(0.19, 0.3)));
      }
      bush.castShadow = bush.receiveShadow = true; g.add(bush);
      const vines = new THREE.InstancedMesh(hangGeo, std(0xffffff, 1), 90);
      for (let i = 0; i < 90; i++) {
        const [r, top] = [[35, 8], [25, 16], [16, 23]][i % 3], a = rnd() * Math.PI * 2, len = range(1.2, 4.6);
        vines.setMatrixAt(i, m.compose(v.set(Math.sin(a) * (r + 0.58), top + 0.15, Math.cos(a) * (r + 0.58)), q.setFromEuler(e.set(-0.2, a, 0, 'YXZ')), sc.set(range(0.5, 1.4), len, 1)));
        vines.setColorAt(i, c.setHSL(range(0.27, 0.33), 0.6, range(0.1, 0.18)));
      }
      vines.castShadow = true; g.add(vines);
    }
    // the temple
    const T = new THREE.Group(); T.position.y = 23; g.add(T);
    T.add(shade(box(20, 2.4, 20, M.stone, 0, 1.2, 0)), shade(box(16, 1.2, 16, M.stoneDark, 0, 3, 0)));
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, p = pillar(7, 0.9); p.position.set(Math.sin(a) * 6.6, 3.6, Math.cos(a) * 6.6); T.add(p); }
    T.add(shade(box(15.5, 1.2, 15.5, M.stone, 0, 11.2, 0)));
    T.add(shade(box(5, 7, 5, M.stoneDark, 0, 7, 0)));
    const main = shikhara(27, 7.2, 28); main.position.y = 11.8; T.add(main);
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
    const vine = new THREE.InstancedMesh(canopyGeo, std(0x356a22, 1, 0, { map: leafTex }), 20), m = new THREE.Matrix4();
    for (let i = 0; i < 20; i++) { const end = i < 20; const x = end ? (i % 2 ? 1 : -1) * range(24, 32.5) : range(-30, 30); m.compose(new THREE.Vector3(x, end ? range(9.6, 12.4) : 12.2, range(0.5, 4.3)), new THREE.Quaternion(), new THREE.Vector3(range(0.8, 1.7), range(0.5, 1.4), range(0.8, 1.5))); vine.setMatrixAt(i, m); }
    vine.castShadow = true; W.add(vine);
    {
      const hang = new THREE.InstancedMesh(hangGeo, std(0xffffff, 1), 20), q = new THREE.Quaternion(), c = new THREE.Color();
      for (let i = 0; i < 20; i++) {
        const side = i < 20, x = side ? (i % 2 ? 1 : -1) * range(17, 31.5) : range(-15, 15);
        hang.setMatrixAt(i, m.compose(new THREE.Vector3(x, 12.1, 4.53), q, new THREE.Vector3(range(0.5, 1.3), side ? range(1.5, 5) : range(0.5, 1.2), 1)));
        hang.setColorAt(i, c.setHSL(range(0.27, 0.33), 0.6, range(0.09, 0.16)));
      }
      hang.castShadow = true; W.add(hang);
    }
    // strings of lamps round every terrace, and a warm light on the temple after dark
    {
      const spots = [[35.7, 8.5, 48], [25.7, 16.5, 36], [16.7, 23.5, 24]], total = spots.reduce((n, sp) => n + sp[2], 0);
      const lights = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 8, 6), lamp(0xffc86a, 2.4, 0.14, 1.6), total), lm = new THREE.Matrix4(); let n = 0;
      spots.forEach(([r, y, count]) => { for (let i = 0; i < count; i++) { const la = i / count * Math.PI * 2; lights.setMatrixAt(n++, lm.makeTranslation(Math.sin(la) * r, y, Math.cos(la) * r)); } });
      g.add(lights);
      const up1 = sky.lamp(new THREE.PointLight(0xffb060, 2600, 90, 2)); up1.position.set(0, 27, 24); g.add(up1);
    }
    // a slow glint that travels across the letters
    const glint = sky.lamp(new THREE.PointLight(0xffe2b0, 420, 90, 2), 0.2); W.add(glint);
    tick.push((t) => glint.position.set(Math.sin(t * 0.35) * 44, 20, 18));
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
    if (Math.abs(r - R) < 5 + pad && z > -72) return false;
    if (placePts.some(([px, pz]) => Math.hypot(x - px, z - pz) < 17 + pad)) return false;
    if (ponds.some(([px, pz, pr]) => Math.hypot(x - px, z - pz) < pr + 2 + pad)) return false;
    return true;
  };
  {
    const N = 400, trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.52, 1, 10), std(0x5b3d24, 0.9, 0, { bumpMap: stoneMap, bumpScale: 2 }), N);
    const leaf = new THREE.InstancedMesh(canopyGeo, leafMat, N * 4);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), e = new THREE.Euler();
    let i = 0, guard = 0;
    while (i < N && guard++ < 20000) {
      const a = rnd() * Math.PI * 2, r = 50 + Math.pow(rnd(), 0.7) * 330, x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (!clear(x, z, 7)) continue;
      const s = range(0.8, 1.7) * (r > 200 ? 1.5 : 1), th = range(3.5, 6.5) * s;
      trunk.setMatrixAt(i, m.compose(new THREE.Vector3(x, th / 2, z), q.identity(), new THREE.Vector3(s, th, s)));
      const hue = range(0.25, 0.34), lum = range(0.13, 0.24);
      for (let k = 0; k < 4; k++) {
        const cs = range(2.2, 3.6) * s * (k ? 0.72 : 1);
        e.set(rnd() * 3, rnd() * 3, rnd() * 3);
        leaf.setMatrixAt(i * 4 + k, m.compose(new THREE.Vector3(x + (k ? range(-2.2, 2.2) * s : 0), th + cs * (k ? range(0.1, 0.5) : 0.45), z + (k ? range(-2.2, 2.2) * s : 0)), q.setFromEuler(e), new THREE.Vector3(cs * 1.25, cs * 0.85, cs * 1.25)));
        leaf.setColorAt(i * 4 + k, c.setHSL(hue + range(-0.02, 0.02), range(0.45, 0.62), lum + k * 0.025));
      }
      i++;
    }
    trunk.count = i; leaf.count = i * 4;
    trunk.castShadow = leaf.castShadow = true; leaf.receiveShadow = true;
    scene.add(trunk, leaf);
    // palms and tall dark cypresses among them
    {
      // palms planted evenly along the outside of the ring road, then a few wild ones
      const rowP = []; for (let d = -120; d <= 156; d += 8) { const x = Math.sin(d * DEG) * (R + 8.5), z = Math.cos(d * DEG) * (R + 8.5); if (!placePts.some(([px, pz]) => Math.hypot(x - px, z - pz) < 21) && !(Math.abs(x) < 15 && z > 0)) rowP.push([x, z]); }
      const NP = rowP.length + 30, v = new THREE.Vector3(), sc = new THREE.Vector3();
      const pt = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.3, 1, 12), std(0x7a6248, 0.9), NP);
      const fg = new THREE.ConeGeometry(0.6, 4.2, 8, 4); fg.scale(1, 1, 0.22); fg.translate(0, 2.1, 0);
      const fr = new THREE.InstancedMesh(fg, leafMat, NP * 7);
      let n = 0, tries = 0;
      while (n < NP && tries++ < 8000) {
        let x, z; const row = n < rowP.length;
        if (row) [x, z] = rowP[n]; else { const a = rnd() * Math.PI * 2, r = range(100, 215); x = Math.sin(a) * r; z = Math.cos(a) * r; if (!clear(x, z, 7)) continue; }
        const h = row ? 9 : range(7, 11.5); q.setFromEuler(e.set(range(-0.16, 0.16), 0, range(-0.16, 0.16)));
        const top = v.set(0, h, 0).applyQuaternion(q).clone();
        pt.setMatrixAt(n, m.compose(v.set(x + top.x / 2, top.y / 2, z + top.z / 2), q, sc.set(1, h, 1)));
        for (let k = 0; k < 7; k++) {
          const s = range(0.8, 1.25);
          fr.setMatrixAt(n * 7 + k, m.compose(v.set(x + top.x, top.y - 0.1, z + top.z), q.setFromEuler(e.set(0, k / 7 * Math.PI * 2 + rnd(), -range(1.15, 1.95), 'YXZ')), sc.set(s, s, s)));
          fr.setColorAt(n * 7 + k, c.setHSL(range(0.27, 0.32), 0.6, range(0.2, 0.3)));
        }
        n++;
      }
      pt.count = n; fr.count = n * 7; pt.castShadow = fr.castShadow = true; scene.add(pt, fr);
      // cypresses, kept well back from the approach
      const rowC = [];
      const NC = rowC.length + 40, cy = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 24, 8).translate(0, 0.5, 0), leafMat, NC);
      n = 0; tries = 0;
      while (n < NC && tries++ < 8000) {
        let x, z; const row = n < rowC.length;
        if (row) [x, z] = rowC[n]; else { const a = rnd() * Math.PI * 2, r = range(110, 320); x = Math.sin(a) * r; z = Math.cos(a) * r; if (!clear(x, z, 7)) continue; }
        const w = row ? 1.4 : range(1.2, 2);
        cy.setMatrixAt(n, m.compose(v.set(x, 0, z), q.identity(), sc.set(w, row ? 8 : range(7, 12.5), w)));
        cy.setColorAt(n++, c.setHSL(range(0.34, 0.39), 0.45, range(0.13, 0.2)));
      }
      cy.count = n; cy.castShadow = true; scene.add(cy);
    }
    // older spires standing in the jungle
    [[-124, 34, 22], [124, 34, 22], [-160, -52, 27], [160, -52, 27], [-84, -134, 23], [84, -134, 23], [-208, 86, 30], [208, 86, 30], [0, -214, 34], [-78, 188, 21], [78, 188, 21]].forEach(([x, z, h]) => {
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
    const n = 200, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) pos.set([range(-110, 110), range(1, 26), range(-60, 150)], i * 3);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const motes = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xfff3c8, size: 0.22, transparent: true, opacity: 0.7, depthWrite: false, fog: false }));
    sky.onChange((st) => { motes.material.size = 0.22 + st.lamp * 0.1; motes.material.color.setHex(0xfff3c8).lerp(new THREE.Color(0xd8ff7a), st.lamp).multiplyScalar(1 + st.lamp * 1.2); });
    scene.add(motes);
    tick.push((t) => { motes.position.y = Math.sin(t * 0.25) * 1.2; motes.rotation.y = t * 0.004; });
  }


  // ---------- set dressing: grass, flowers, rocks, clouds, mist, light shafts ----------
  const open = (x, z) => {
    const r = Math.hypot(x, z);
    if (r < 47 || Math.abs(r - R) < 3.4) return false;
    if (Math.abs(x) < 4.6 && z > 40 && z < GATE_Z + 4) return false;
    if (Math.abs(z - GATE_Z) < 2.6 && Math.abs(x) < 40) return false;
    if (placePts.some(([px, pz]) => Math.hypot(x - px, z - pz) < 14.5)) return false;
    return !ponds.some(([px, pz, pr]) => Math.hypot(x - px, z - pz) < pr + 1.3);
  };
  {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    const spot = (rMax, pw = 1.2) => { for (;;) { const a = rnd() * Math.PI * 2, r = 47 + Math.pow(rnd(), pw) * rMax, x = Math.sin(a) * r, z = Math.cos(a) * r; if (open(x, z)) return [x, z]; } };
    const NT = 2600, tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(0.13, 1, 4).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 1 }), NT);
    for (let i = 0; i < NT; i++) {
      const [x, z] = spot(150), w = range(0.8, 1.7);
      tuft.setMatrixAt(i, m.compose(v.set(x, 0, z), q.setFromEuler(e.set(range(-0.2, 0.2), rnd() * 6, range(-0.2, 0.2))), sc.set(w, range(0.35, 0.95), w)));
      tuft.setColorAt(i, c.setHSL(range(0.24, 0.31), 0.55, range(0.2, 0.3)));
    }
    scene.add(tuft);
    const NF = 280, bloomC = [theme.lotus, 0xf5c84a, 0xfff4e0, 0xf07a55, 0xb48cf0], flower = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), std(0xffffff, 0.7), NF);
    for (let k = 0; k < NF / 10; k++) {
      const [cx, cz] = spot(110), col = bloomC[k % bloomC.length];
      for (let j = 0; j < 10; j++) {
        const s = range(0.7, 1.4);
        flower.setMatrixAt(k * 10 + j, m.compose(v.set(cx + range(-3.5, 3.5), 0.35 * s, cz + range(-3.5, 3.5)), q.identity(), sc.set(s, s, s)));
        flower.setColorAt(k * 10 + j, c.set(col).offsetHSL(0, 0, range(-0.05, 0.08)));
      }
    }
    scene.add(flower);
    const NR = 52, rock = new THREE.InstancedMesh(boulderGeo, new THREE.MeshStandardMaterial({ roughness: 1, map: stoneMap, bumpMap: stoneMap, bumpScale: 3 }), NR);
    for (let i = 0; i < NR; i++) {
      const [x, z] = spot(200, 1), s = range(0.5, 1.9), sy = range(0.4, 0.9) * s;
      rock.setMatrixAt(i, m.compose(v.set(x, sy * 0.3, z), q.setFromEuler(e.set(rnd() * 3, rnd() * 3, rnd() * 3)), sc.set(s, sy, s * range(0.7, 1.2))));
      rock.setColorAt(i, c.setHSL(range(0.08, 0.13), range(0.1, 0.25), range(0.42, 0.6)));
    }
    rock.castShadow = rock.receiveShadow = true; scene.add(rock);

    // low mist over the moat and in the trees
    const calm = (x, z) => !(Math.abs(x) < 26 && z > 44) && !viewPts.some(([px, pz]) => Math.hypot(x - px, z - pz) < 32);
    for (let i = 0; i < 20; i++) {
      const near = i < 8, a = rnd() * Math.PI * 2, r = near ? range(46, 62) : range(95, 290), x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (calm(x, z)) puff(x, near ? range(2.5, 5) : range(5, 13), z, near ? range(24, 36) : range(46, 84), near ? 0.11 : 0.07, near ? 5 : 10);
    }

    // shafts of sunlight
    const up = new THREE.Vector3(0, 1, 0), L = 170, shaftK = { value: 1 }, rays = [];
    for (let i = 0; i < 5; i++) {
      const mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { t: time, ph: { value: i * 1.7 }, k: shaftK },
        vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'uniform float t; uniform float ph; uniform float k; varying vec2 vUv; void main(){ float a=pow(1.-abs(vUv.x-.5)*2.,2.)*smoothstep(0.,.3,vUv.y)*smoothstep(1.,.45,vUv.y)*.034*k*(.65+.35*sin(t*.4+ph)); gl_FragColor=vec4(vec3(1.,.88,.62)*a,1.); }',
      });
      const ray = new THREE.Group(), geo = new THREE.PlaneGeometry(range(10, 26), L);
      ray.add(new THREE.Mesh(geo, mat), new THREE.Mesh(geo, mat).rotateY(Math.PI / 2));
      rays.push({ ray, base: new THREE.Vector3(range(-80, 80), 0, range(0, 118)) });
      scene.add(ray);
    }
    sky.onChange((st) => {
      shaftK.value = st.shaft;
      rays.forEach(({ ray, base }) => { ray.quaternion.setFromUnitVectors(up, st.dir); ray.position.copy(base).addScaledVector(st.dir, L / 2); });
      puffs.forEach((p) => p.sp.material.color.copy(st.fog).lerp(white, 0.45));
    });

    // braziers along the approach
    const spots = []; for (let z = 58; z <= 118; z += 12) spots.push([-5.4, z], [5.4, z]);
    const post = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 2.6, 0.6), M.stoneDark, spots.length), bowl = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.6, 0.3, 0.45, 10), M.gold, spots.length);
    const flame = new THREE.InstancedMesh(new THREE.ConeGeometry(0.34, 1, 6).translate(0, 0.5, 0), lamp(0xff8a20, 2, 0.6, 1.8), spots.length);
    spots.forEach(([x, z], i) => { post.setMatrixAt(i, m.makeTranslation(x, 1.3, z)); bowl.setMatrixAt(i, m.makeTranslation(x, 2.8, z)); });
    post.castShadow = bowl.castShadow = true; scene.add(post, bowl, flame);
    tick.push((t) => { spots.forEach(([x, z], i) => { const k = 0.8 + 0.25 * Math.sin(t * 5 + i * 2.1) * Math.sin(t * 3.3 + i); flame.setMatrixAt(i, m.compose(v.set(x, 2.95, z), q.identity(), sc.set(k, 0.8 + k * 0.5, k))); }); flame.instanceMatrix.needsUpdate = true; });

    // butterflies over the ponds
    const bw = new THREE.BufferGeometry(); bw.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.5, 0, 0, -0.5, 1.4, 0, -0.3, 0, 0, 0.5, -1.4, 0, -0.3, 0, 0, -0.5], 3));
    const flies = [];
    for (let i = 0; i < 8; i++) {
      const [px, pz, pr] = ponds[i % ponds.length], b = new THREE.Mesh(bw, new THREE.MeshBasicMaterial({ color: bloomC[i % bloomC.length], side: THREE.DoubleSide }));
      b.scale.setScalar(0.24); scene.add(b); flies.push({ b, px: px + range(-pr, pr) * 0.6, pz: pz + range(-pr, pr) * 0.6, r: range(1.5, 5), sp: range(0.4, 0.9) * (i % 2 ? 1 : -1), ph: rnd() * 7 });
    }
    tick.push((t) => flies.forEach(({ b, px, pz, r, sp, ph }) => {
      const a = t * sp + ph; b.position.set(px + Math.sin(a) * r, 1.4 + Math.sin(t * 1.7 + ph) * 0.7, pz + Math.cos(a * 1.3) * r);
      b.rotation.y = a; b.rotation.z = Math.sin(t * 18 + ph) * 0.9;
    }));
  }

  const lanternPost = new THREE.CylinderGeometry(0.12, 0.2, 2.8, 8), lanternBulb = new THREE.SphereGeometry(0.2, 12, 8), lanternMat = lamp(0xffc468, 2.4, 0.16, 1.5);

  // ---------- helper: a place on the ring road, facing out toward the visitor ----------
  function place(id, hitSize, camera) {
    const a = PLACES[id] * DEG, out = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), tan = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
    const g = new THREE.Group(); g.position.copy(out).multiplyScalar(R); g.rotation.y = a; scene.add(g);
    g.add(shade(cyl(13, 13.6, 0.7, M.stone, 48, 0, 0.35, 0), false));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(13.1, 0.16, 6, 64), M.gold); rim.rotation.x = Math.PI / 2; rim.position.y = 0.72; g.add(rim);
    const b = new THREE.Group(); b.position.y = 0.7; g.add(b);
    const hit = box(hitSize[0], hitSize[1], hitSize[2], new THREE.MeshBasicMaterial({ visible: false }), 0, hitSize[1] / 2, 0);
    hit.userData.id = id; g.add(hit); hits.push(hit);
    // lantern posts round the plinth, and the pool of light they throw after dark
    const posts = new THREE.InstancedMesh(lanternPost, M.stoneDark, 8), bulbs = new THREE.InstancedMesh(lanternBulb, lanternMat, 8), lm = new THREE.Matrix4();
    for (let i = 0; i < 8; i++) { const la = (i + 0.5) / 8 * Math.PI * 2, x = Math.sin(la) * 12.2, z = Math.cos(la) * 12.2; posts.setMatrixAt(i, lm.makeTranslation(x, 2.1, z)); bulbs.setMatrixAt(i, lm.makeTranslation(x, 3.75, z)); }
    posts.castShadow = true; g.add(posts, bulbs);
    const pool = sky.lamp(new THREE.PointLight(0xffc27a, 620, 46, 2)); pool.position.set(0, 9, 9); g.add(pool);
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

  // ---------- 01 production: a pillared hall with a set inside ----------
  {
    const b = place('production', [18, 14, 14], { dist: 27, h: 5.5, lookH: 5.2, side: 4 });
    b.add(shade(box(17, 1, 12, M.stone, 0, 0.5, 0)), shade(box(8, 0.5, 3, M.stone, 0, 0.25, 7)));
    [[-7.4, 5], [7.4, 5], [-7.4, -5], [7.4, -5], [-2.6, -5], [2.6, -5], [-7.4, 0], [7.4, 0]].forEach(([x, z]) => { const p = pillar(6.4, 0.9); p.position.set(x, 1, z); b.add(p); });
    b.add(shade(box(18, 0.9, 13, M.stone, 0, 7.8, 0)), shade(box(15, 0.7, 10, M.stoneDark, 0, 8.6, 0)));
    const s = shikhara(8, 3.4); s.position.y = 8.9; b.add(s);
    [-6.5, 6.5].forEach((x) => { const t = shikhara(4, 1.3); t.position.set(x, 8.9, 3.6); b.add(t); });
    b.add(shade(box(11, 5.6, 0.3, std(0xb9c7c9, 0.95), 0, 3.9, -4.4)));                       // backdrop
    // a film camera: body, lens (looking down -z), two reels and a tally light
    const tallies = [];
    const camHead = () => {
      const h = new THREE.Group();
      h.add(box(0.6, 0.75, 1.3, M.dark, 0, 0, 0));
      const lens = cyl(0.3, 0.24, 0.7, M.dark, 14, 0, 0, -0.95); lens.rotation.x = Math.PI / 2; h.add(lens);
      [[0.2, 0.62], [-0.3, 0.56]].forEach(([z, y]) => { const reel = cyl(0.34, 0.34, 0.14, M.dark, 16, 0, y, z); reel.rotation.z = Math.PI / 2; h.add(reel); });
      const tally = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), lamp(0xff2a2a, 4)); tally.position.set(0.32, 0.2, 0.4); h.add(tally); tallies.push(tally);
      return h;
    };
    // track and trolley: the camera glides along the front of the set
    [1.9, 2.7].forEach((z) => b.add(shade(box(9.4, 0.09, 0.09, M.dark, 0, 1.06, z))));
    for (let i = 0; i < 9; i++) b.add(box(0.16, 0.05, 1.15, M.wood, -4.4 + i * 1.1, 1.03, 2.3));
    const dolly = new THREE.Group(); dolly.position.set(0, 1.1, 2.3); b.add(dolly);
    dolly.add(box(2.1, 0.16, 1.2, M.dark, 0, 0.22, 0), box(0.5, 0.5, 0.5, M.wood, -0.6, 0.55, 0.15));
    [[-0.85, -0.4], [0.85, -0.4], [-0.85, 0.4], [0.85, 0.4]].forEach(([x, z]) => { const w = cyl(0.13, 0.13, 0.1, M.gold, 12, x, 0.1, z); w.rotation.x = Math.PI / 2; dolly.add(w); });
    dolly.add(cyl(0.09, 0.14, 1.5, M.dark, 8, 0.35, 1.05, 0));
    const dCam = camHead(); dCam.position.set(0.35, 2.15, 0); dolly.add(dCam); shade(dolly);
    // the jib: a long arm on the forecourt, swinging its camera over the set
    const jib = new THREE.Group(); jib.position.set(-6.2, 0, 8.6); b.add(jib);
    jib.add(cyl(0.5, 0.85, 0.3, M.dark, 12, 0, 0.15, 0), cyl(0.12, 0.17, 2.5, M.dark, 8, 0, 1.5, 0));
    const yaw = new THREE.Group(); yaw.position.y = 2.8; jib.add(yaw);
    const arm = new THREE.Group(); yaw.add(arm);
    arm.add(box(7.6, 0.16, 0.22, M.dark, 2.2, 0, 0), box(7.2, 0.05, 0.05, M.gold, 2.4, 0.3, 0), box(0.8, 0.8, 0.6, M.stoneDark, -1.5, -0.3, 0));
    [-0.4, 3, 5.6].forEach((x) => arm.add(box(0.06, 0.34, 0.06, M.dark, x, 0.15, 0)));
    const jHead = new THREE.Group(); jHead.position.set(5.95, 0, 0); arm.add(jHead);
    jHead.add(box(0.08, 0.6, 0.08, M.dark, 0, -0.3, 0));
    const jCam = camHead(); jCam.scale.setScalar(0.85); jCam.position.y = -0.95; jCam.rotation.y = -Math.PI / 2; jHead.add(jCam); shade(jib);
    // the actors' crowns (the actors themselves walk in with everyone else, below)
    [[-1.3, -2.4], [1.3, -2.6]].forEach(([x, z], i) => {
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 10), M.gold); crown.position.set(x, 3.12, z); b.add(shade(crown));
      if (!i) b.add(box(0.05, 0.36, 0.14, std(0x1f9c8a, 0.6), x, 3.42, z));                       // a peacock feather
    });
    // two lamps and the director's chair
    [[-5.7, 4.2, 0.55], [5.7, 4.2, -0.55]].forEach(([x, z, ry]) => {
      const L = new THREE.Group(); L.position.set(x, 1, z); L.rotation.y = ry; b.add(L);
      L.add(cyl(0.05, 0.05, 4.4, M.dark, 6, 0, 2.2, 0), box(1.1, 1.1, 0.5, M.dark, 0, 4.6, 0));
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), lamp(0xffe2a8, 2.6)); face.position.set(0, 4.6, -0.26); face.rotation.y = Math.PI; L.add(face);
      shade(L);
    });
    b.add(shade(box(1, 0.1, 0.9, M.wood, -3.3, 2.0, 4.7)), shade(box(1, 0.8, 0.08, M.crimson, -3.3, 2.8, 5.14)));
    [-0.45, 0.45].forEach((x) => [-0.4, 0.4].forEach((z) => b.add(cyl(0.05, 0.05, 1, M.wood, 6, -3.3 + x, 1.5, 4.7 + z))));
    const key = new THREE.SpotLight(0xffd9a0, 60, 30, 0.7, 0.6, 1.6); key.position.set(0, 7, 3); key.target.position.set(0, 2, -4); b.add(key, key.target);
    tick.push((t) => {
      tallies.forEach((l) => { l.visible = (t % 1.6) < 1.1; });
      dolly.position.x = Math.sin(t * 0.22) * 3.1;
      yaw.rotation.y = 0.42 + Math.sin(t * 0.17) * 0.3;
      const pitch = 0.36 + Math.sin(t * 0.23) * 0.13; arm.rotation.z = pitch; jHead.rotation.z = -pitch;
    });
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
      const pm = new THREE.MeshStandardMaterial({ map: art(label, hue, sd), roughness: 0.75, side: THREE.DoubleSide });
      // the film's poster replaces the placeholder as soon as it has loaded
      if (theme.posters && theme.posters[i]) new THREE.TextureLoader().load(theme.posters[i], (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; pm.map = t; pm.needsUpdate = true; }, undefined, () => {});
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 8.1), pm);
      banner.position.set(-7 + i * 7, 8.6, 0.1); banner.castShadow = true; b.add(banner);
      b.add(cyl(0.09, 0.09, 5.6, M.gold, 8, -7 + i * 7, 4.5, 0.1).rotateZ(Math.PI / 2));
    });
    tick.push((t) => flags.forEach((f, i) => {
      const p = f.geometry.attributes.position;
      for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 2.4 - t * 1.8 + i) * 0.18 * p.getX(k));
      p.needsUpdate = true;
    }));
  }

  // ---------- 04 preview theatre: an open-air theatre, the logo film on its screen ----------
  let screenMat, posterTex = null, videoTex = null;
  {
    const b = place('theatre', [24, 13, 22], { dist: 24, h: 9.5, lookH: 4.6, side: 0 });
    const SW = 16, SH = SW * 712 / 1920;
    screenMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    new THREE.TextureLoader().load(theme.trailerPoster, (t) => { t.colorSpace = THREE.SRGBColorSpace; posterTex = t; if (!screenMat.map) { screenMat.map = t; screenMat.color.set(0xffffff); screenMat.needsUpdate = true; } });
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
    const tower = shikhara(24, 3.6, 24); tower.position.y = 1.4; b.add(tower);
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
      rings.forEach((r, i) => { const p = (t * 0.09 + i / rings.length) % 1; r.scale.setScalar(1 + p * 15); r.material.opacity = (1 - p) * 0.9; });
      tiles.forEach((s) => { const step = Math.floor(t * s.rate * 0.3 + s.ph); s.mat.color.copy(col.setHSL(((s.hue + step * 67) % 360) / 360, 0.6, 0.42 + 0.12 * Math.sin(t * 1.4 * s.rate + s.ph))); });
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
    // musicians on a round dais: sitar, tabla and bansuri (the players are with the people, below)
    b.add(shade(cyl(2.9, 3.1, 0.3, M.stone, 32, 0, 0.15, 6.6)), cyl(2.5, 2.5, 0.04, M.crimson, 32, 0, 0.32, 6.6));
    const neck = cyl(0.04, 0.06, 1.9, M.wood, 8, -1.32, 1.05, 7.3); neck.rotation.z = 0.75; b.add(shade(neck));
    const gourd = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), M.goldSoft); gourd.position.set(-0.7, 0.62, 7.3); b.add(shade(gourd));
    [[-0.26, 0.2, 0.34], [0.28, 0.27, 0.3]].forEach(([x, r, h]) => { b.add(shade(cyl(r, r * 1.15, h, M.wood, 16, x, 0.32 + h / 2, 7.1)), cyl(r * 0.96, r * 0.96, 0.03, std(0xe9dcc0), 16, x, 0.33 + h, 7.1)); });
    const flute = cyl(0.03, 0.03, 0.85, M.gold, 8, 1.95, 1.34, 7.25); flute.rotation.z = Math.PI / 2; b.add(flute);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-9.5, 5.4, 1.6), new THREE.Vector3(-3.5, 4.2, 3.4), new THREE.Vector3(3.5, 4.2, 3.4), new THREE.Vector3(9.5, 5.4, 1.6)]);
    const pts = curve.getPoints(18), lan = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), lamp(0xffd27a, 2, 0.35, 1.6), pts.length), m = new THREE.Matrix4();
    pts.forEach((p, i) => lan.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z))); b.add(lan);
    b.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x4a3a28 })));
  }

  // ---------- 07 the recording studio: a vaulted hall, a gold record on its roof ----------
  {
    const c = theme.accents.recording;
    const b = place('recording', [20, 15, 14], { dist: 28, h: 6.5, lookH: 6.2, side: 3 });
    b.add(shade(box(17, 0.8, 11, M.stone, 0, 0.4, -1)), shade(box(8, 0.4, 3, M.stone, 0, 0.2, 5.6)));
    b.add(shade(box(16, 5.4, 9, M.stone, 0, 3.5, -1.5)));
    const vault = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 16.6, 32, 1, false, -Math.PI / 2, Math.PI), std(0xd6a445, 0.4, 0.9, { side: THREE.DoubleSide }));
    vault.rotation.z = Math.PI / 2; vault.position.set(0, 6.2, -1.5); b.add(shade(vault));
    b.add(shade(box(16.8, 0.5, 9.6, M.stoneDark, 0, 6.3, -1.5)));
    [-7.4, -2.5, 2.5, 7.4].forEach((x) => { const p = pillar(5.4, 0.8); p.position.set(x, 0.8, 3.4); b.add(p); });
    b.add(shade(box(17, 0.7, 1.4, M.stone, 0, 6.5, 3.4)));
    // the control room behind glass, lit from inside
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(13.4, 3.6), lamp(0xffb46a, 1.6, 0.3, 0.62)); glass.position.set(0, 3.2, 3.02); b.add(glass);
    [-4.5, 0, 4.5].forEach((x) => b.add(box(0.3, 3.8, 0.3, M.dark, x, 3.2, 3.1)));
    b.add(box(13.8, 0.3, 0.3, M.dark, 0, 5.1, 3.1), box(13.8, 0.3, 0.3, M.dark, 0, 1.3, 3.1));
    b.add(shade(box(6, 0.9, 1.4, M.dark, 0, 1.6, 4.2)));                                  // the mixing desk
    const faders = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.12, 0.5), lamp(c, 2.2, 0.5, 1.4), 28), fm = new THREE.Matrix4();
    for (let i = 0; i < 28; i++) faders.setMatrixAt(i, fm.makeTranslation(-2.7 + i * 0.2, 2.12, 4.2 + Math.sin(i * 1.7) * 0.3)); b.add(faders);
    // speakers either side, breathing with the beat
    const cones = [];
    [-1, 1].forEach((sd) => {
      const sp = new THREE.Group(); sp.position.set(sd * 9.6, 0, 5.2); sp.rotation.y = -sd * 0.5; b.add(sp);
      sp.add(box(2.4, 5.2, 1.8, M.dark, 0, 2.6, 0));
      [[1.3, 0.85], [3.4, 0.6], [4.6, 0.26]].forEach(([y, r]) => { const cn = new THREE.Mesh(new THREE.ConeGeometry(r, 0.3, 24, 1, true), std(0x3a3632, 0.5, 0.4, { side: THREE.DoubleSide })); cn.rotation.x = -Math.PI / 2; cn.position.set(0, y, 0.82); sp.add(cn); cones.push(cn); const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 6, 28), M.gold); ring.position.set(0, y, 0.92); sp.add(ring); });
      shade(sp);
    });
    // a microphone on the forecourt
    b.add(cyl(0.05, 0.05, 3.4, M.dark, 8, 0, 1.7, 8), cyl(0.5, 0.6, 0.12, M.dark, 16, 0, 0.06, 8));
    const mic = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.34, 4, 12), M.gold); mic.position.set(0, 3.6, 8); mic.rotation.x = 0.4; b.add(shade(mic));
    // level meters dancing along the roof line
    const bars = [];
    for (let i = 0; i < 15; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1, 0.3).translate(0, 0.5, 0), lamp(i > 11 ? 0xff6a5a : i > 8 ? 0xffd27a : c, 2, 0.6, 1.5)); bar.position.set(-5.6 + i * 0.8, 6.95, 3.6); b.add(bar); bars.push(bar); }
    // the record: black, gold label, turning slowly above the vault
    const grooves = canvasTexture(512, 512, (x, w) => {
      x.fillStyle = '#0e0d0c'; x.fillRect(0, 0, w, w);
      for (let r = 70; r < 250; r += 3) { x.strokeStyle = `rgba(255,255,255,${0.04 + (r % 9 === 1 ? 0.1 : 0)})`; x.lineWidth = 1; x.beginPath(); x.arc(w / 2, w / 2, r, 0, 7); x.stroke(); }
      x.fillStyle = '#e2a83a'; x.beginPath(); x.arc(w / 2, w / 2, 66, 0, 7); x.fill();
      x.fillStyle = '#1a1206'; x.font = '26px Anton, Impact, sans-serif'; x.textAlign = 'center'; x.fillText('ROLLINGSTONE', w / 2, w / 2 - 14); x.font = '600 13px "Instrument Sans", sans-serif'; x.fillText('RECORDING STUDIO', w / 2, w / 2 + 30);
      x.fillStyle = '#0e0d0c'; x.beginPath(); x.arc(w / 2, w / 2, 6, 0, 7); x.fill();
    });
    const disc = new THREE.Group(); disc.position.set(0, 14.6, -1.5); b.add(disc);
    const face = new THREE.MeshStandardMaterial({ map: grooves, roughness: 0.3, metalness: 0.5 });
    const rec = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.22, 64), [M.dark, face, face]); rec.rotation.x = Math.PI / 2; disc.add(shade(rec));
    b.add(shade(cyl(0.2, 0.3, 4, M.gold, 12, 0, 12.4, -1.5)));
    [-1, 1].forEach((sd) => { const t = shikhara(5, 1.5); t.position.set(sd * 6.6, 6.5, -4); b.add(t); });
    // notes drifting up from the roof
    const notes = [];
    for (let i = 0; i < 4; i++) {
      const n = new THREE.Group(), nm = lamp(i % 2 ? c : 0xffd27a, 1.8, 0.6, 1.5);
      n.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8).scale(1.2, 0.85, 1), nm), new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.3, 0.07).translate(0.32, 0.65, 0), nm), new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.07).translate(0.55, 1.2, 0), nm));
      b.add(n); notes.push({ n, x: range(-7, 7), z: range(-3, 4), ph: i / 4, sp: range(0.07, 0.11) });
    }
    tick.push((t) => {
      disc.rotation.z = -t * 0.22;
      const beat = Math.pow(Math.abs(Math.sin(t * 1.4)), 6);
      cones.forEach((cn) => { cn.position.z = 0.82 + beat * 0.12; });
      bars.forEach((bar, i) => { bar.scale.y = 0.3 + 2.6 * Math.abs(Math.sin(t * (0.7 + (i % 5) * 0.2) + i * 1.3) * Math.sin(t * 0.45 + i * 0.5)); });
      notes.forEach((o) => { const u = (t * o.sp + o.ph) % 1; o.n.position.set(o.x + Math.sin(u * 9 + o.ph * 20) * 0.9, 9 + u * 9, o.z); o.n.rotation.z = Math.sin(u * 6) * 0.3; o.n.scale.setScalar(Math.sin(Math.PI * u) * 1.1 + 0.001); });
    });
  }

  // ---------- 08 the gate, by the lotus pond ----------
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
    const glow = sky.lamp(new THREE.PointLight(0xffb868, 1500, 70, 2)); glow.position.set(0, 9, -9); g.add(glow);     // the gate, lit from the path after dark
  }

  // ---------- people exploring the valley ----------
  {
    const skin = [0x8d5a3a, 0xb07a52, 0xc6906a, 0x6e4630], cloth = [0xd8553a, 0xe9b84a, 0x5cc4b4, 0xf29bbd, 0x8fb8f0, 0xf4efe2, 0x7a4fb0, 0x2f8f6a, 0xe2733a], hairC = [0x1a1410, 0x2a1c14, 0x3a2a20, 0x1a1410, 0xd8553a, 0xf4efe2], legC = [0xf4efe2, 0x2a2622, 0x3d4a6a, 0xe9dcc0];
    const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
    const who = [];
    const arc = 106 * DEG, placeA = Object.values(PLACES).map((d) => d * DEG);
    // the ring road, stepping round the outside of each pavilion
    const ringAt = (a, off, out) => { let b = 0; for (const pa of placeA) b = Math.max(b, Math.exp(-(((a - pa) / 0.157) ** 2))); const r = R + off + 15.6 * b; return out.set(Math.sin(a) * r, 0.06, Math.cos(a) * r); };
    for (let i = 0; i < 14; i++) who.push({ kind: 'ring', off: range(-1.7, 1.7), sp: range(1.3, 2.3) / (2 * arc * 88), ph: rnd() * 2 });
    for (let i = 0; i < 5; i++) who.push({ kind: 'path', x: range(0.7, 2.6) * (i % 2 ? 1 : -1), sp: range(1.3, 2.1) / 76, ph: rnd() * 2 });
    // small groups standing at each place, looking in
    Object.entries(PLACES).forEach(([id, d]) => {
      const a = d * DEG, n = id === 'theatre' ? 2 : 3;
      for (let i = 0; i < n; i++) {
        const lx = (i - (n - 1) / 2) * range(1.6, 2.6) + range(-0.4, 0.4), lz = range(9.6, 11.2);
        who.push({ kind: 'idle', x: Math.sin(a) * (R + lz) + Math.cos(a) * lx, z: Math.cos(a) * (R + lz) - Math.sin(a) * lx, y: 0.7, h: a + Math.PI + range(-0.3, 0.3), wave: i === 0 });
      }
      const at = (lx, lz) => ({ x: Math.sin(a) * (R + lz) + Math.cos(a) * lx, z: Math.cos(a) * (R + lz) - Math.sin(a) * lx });
      if (id === 'production') {
        [[3.4, 4.7, 3.0], [-1.9, 4.9, 3.3]].forEach(([lx, lz, turn]) => who.push({ kind: 'idle', ...at(lx, lz), y: 1.7, h: a + turn }));                       // crew
        [[-1.3, -2.4, 1.1, 0xf2b705], [1.3, -2.6, -1.1, 0xc2185b]].forEach(([lx, lz, turn, cloth], k) => who.push({ kind: 'idle', ...at(lx, lz), y: 1.7, h: a + turn, wave: k === 0, cloth, fix: true }));   // actors
      }
      if (id === 'backlot') [[-1.7, 6.9, -0.95], [0, 6.3, -0.75], [1.7, 6.9, -1.95]].forEach(([lx, lz, arms], k) => who.push({ kind: 'idle', sit: true, ...at(lx, lz), y: 0.36, h: a, arms, beat: k === 1, cloth: 0xf4efe2, fix: true }));   // musicians
      if (id === 'theatre') for (let k = 0; k < 9; k++) {             // an audience in the stone rows
        const row = k % 4, r = 5 + row * 1.9, sa = range(-0.85, 0.85), lx = Math.sin(sa) * r, lz = Math.cos(sa) * r - 5.4;
        who.push({ kind: 'idle', sit: true, x: Math.sin(a) * (R + lz) + Math.cos(a) * lx, z: Math.cos(a) * (R + lz) - Math.sin(a) * lx, y: 0.7 + 0.62 + row * 0.6 - 0.66, h: a + Math.PI + sa });
      }
    });
    who.push({ kind: 'idle', x: -3.2, z: GATE_Z - 6, y: 0.07, h: Math.PI + 0.5, wave: true }, { kind: 'idle', x: -1.6, z: GATE_Z - 7.2, y: 0.07, h: Math.PI - 0.2 });

    const N = who.length, mat = () => std(0xffffff, 0.85);
    const mesh = (geo, n) => { const im = new THREE.InstancedMesh(geo, mat(), n); im.castShadow = true; im.frustumCulled = false; scene.add(im); return im; };
    const torso = mesh(new THREE.CapsuleGeometry(0.2, 0.42, 4, 12).scale(1.25, 1, 0.8).translate(0, 1.16, 0), N), head = mesh(new THREE.SphereGeometry(0.2, 14, 10).translate(0, 1.74, 0), N);
    const hair = mesh(new THREE.SphereGeometry(0.218, 14, 7, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(0, 1.76, 0), N);
    const legs = mesh(new THREE.CapsuleGeometry(0.095, 0.62, 3, 8).translate(0, -0.4, 0), N * 2), arms = mesh(new THREE.CapsuleGeometry(0.07, 0.48, 3, 8).translate(0, -0.31, 0), N * 2);
    const c = new THREE.Color();
    who.forEach((w, i) => {
      w.s = w.fix ? 1 : range(0.86, 1.08); w.step = rnd() * 7;
      torso.setColorAt(i, c.set(w.cloth || pick(cloth))); arms.setColorAt(i * 2, c); arms.setColorAt(i * 2 + 1, c);
      head.setColorAt(i, c.set(pick(skin))); hair.setColorAt(i, c.set(pick(hairC)));
      legs.setColorAt(i * 2, c.set(pick(legC))); legs.setColorAt(i * 2 + 1, c);
    });
    const B = new THREE.Matrix4(), Lm = new THREE.Matrix4(), Tm = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), P2 = new THREE.Vector3(), S = new THREE.Vector3();
    const limb = (im, idx, px, py, ang) => { Lm.makeRotationX(ang).setPosition(px, py, 0); im.setMatrixAt(idx, Tm.multiplyMatrices(B, Lm)); };
    const tri = (x) => { const m = ((x % 2) + 2) % 2; return m < 1 ? [m, 1] : [2 - m, -1]; };
    tick.push((t) => {
      who.forEach((w, i) => {
        let h = w.h, swing = 0, armR = 0, legA = 0, y = w.y, aL = null, aR = null;
        if (w.kind === 'ring') {
          const [u, dir] = tri(t * w.sp + w.ph), a = -arc + 2 * arc * u;
          ringAt(a, w.off, P); ringAt(a + 0.004 * dir, w.off, P2);
          h = Math.atan2(P2.x - P.x, P2.z - P.z); swing = Math.sin(t * 6.5 + w.step) * 0.6; y = 0.06;
        } else if (w.kind === 'path') {
          const [u, dir] = tri(t * w.sp + w.ph);
          P.set(w.x * dir, 0.08, 47 + u * 76); h = dir > 0 ? 0 : Math.PI; swing = Math.sin(t * 6.5 + w.step) * 0.6; y = 0.08;
        } else {
          P.set(w.x, 0, w.z);
          if (w.arms) { const k = w.beat ? Math.sin(t * 4.5) * 0.22 : Math.sin(t * 1.3 + w.step) * 0.06; aL = w.arms + k; aR = w.arms - k; }
          if (w.sit) legA = -1.5;
          else { h += Math.sin(t * 0.4 + w.step) * 0.25; swing = Math.sin(t * 1.2 + w.step) * 0.05; if (w.wave && Math.sin(t * 0.35 + w.step) > 0.3) armR = -2.5 + Math.sin(t * 4) * 0.25; }
        }
        P.y = y + Math.abs(swing) * 0.08;
        B.compose(P, q.setFromAxisAngle(Y, h), S.set(w.s, w.s, w.s));
        torso.setMatrixAt(i, B); head.setMatrixAt(i, B); hair.setMatrixAt(i, B);
        limb(legs, i * 2, -0.13, 0.8, legA || swing); limb(legs, i * 2 + 1, 0.13, 0.8, legA || -swing);
        limb(arms, i * 2, -0.33, 1.47, aL ?? -swing * 0.8); limb(arms, i * 2 + 1, 0.33, 1.47, aR ?? (armR || swing * 0.8));
      });
      [torso, head, hair, legs, arms].forEach((im) => { im.instanceMatrix.needsUpdate = true; });
    });
  }

  // ---------- camera marks that are not places on the ring ----------
  stations.intro = { id: 'intro', cam: new THREE.Vector3(0, 7, 114), look: new THREE.Vector3(0, 20, 0) };
  stations.lot = { id: 'lot', cam: new THREE.Vector3(0, 132, 190), look: new THREE.Vector3(0, 4, 30) };
  stations.contact = { id: 'contact', cam: new THREE.Vector3(9, 6.5, 100), look: new THREE.Vector3(0, 8.5, GATE_Z), label: new THREE.Vector3(0, 24, GATE_Z), color: theme.accents.contact };
  // the founder's vision lives at the great temple on top of the hill
  stations.vision = { id: 'vision', cam: new THREE.Vector3(36, 37, 72), look: new THREE.Vector3(0, 41, 0), label: new THREE.Vector3(0, 52, 0), color: theme.accents.vision };
  { const hit = box(18, 40, 18, new THREE.MeshBasicMaterial({ visible: false }), 0, 43, 0); hit.userData.id = 'vision'; scene.add(hit); hits.push(hit); }
  // the move from the hero view to the map: pull back and rise over the gate
  const entry = new THREE.CatmullRomCurve3([stations.intro.cam.clone(), new THREE.Vector3(0, 34, 134), new THREE.Vector3(0, 86, 166), stations.lot.cam.clone()], false, 'catmullrom', 0.4);

  // the film while it plays; the poster when it rests (pass null)
  function setScreenVideo(video) {
    if (video && !videoTex) { videoTex = new THREE.VideoTexture(video); videoTex.colorSpace = THREE.SRGBColorSpace; }
    const t = video ? videoTex : posterTex;
    if (!t || screenMat.map === t) return;
    screenMat.map = t; screenMat.color.set(0xffffff); screenMat.needsUpdate = true;
  }

  hits.forEach((h) => { h.visible = false; });      // click targets: still hit by the pointer, never drawn
  finish(scene);         // real materials: carved stone, worn paving, metal gold (js/finish.js)

  Object.entries(HOURS).forEach(([id, h]) => { if (stations[id]) stations[id].hour = h; });

  return { stations, hits, entry, setScreenVideo, sky, update: (t, dt) => tick.forEach((f) => f(t, dt)) };
}
