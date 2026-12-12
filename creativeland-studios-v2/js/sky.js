// The sky and the time of day. One number runs from 0 (dawn) to 1 (night);
// each stop in the valley asks for its own hour and everything here follows:
// sun, moon, clouds, light, haze, stars, constellations, comets and lamps.
import * as THREE from '../vendor/three.bundle.js';

const DEG = Math.PI / 180;
const GLOW = 0.55, LIGHT = 0.5;        // how strongly lamps glow, and how much light they throw, after dark
const dirOf = (az, el, out = new THREE.Vector3()) => out.set(Math.sin(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG), Math.cos(az * DEG) * Math.cos(el * DEG));

// el/az: where the sun is drawn. lel/laz: where the key light comes from (the moon at night).
const KEYS = [
  { t: 0.00, el: 5, az: -74, lel: 14, laz: -70, sun: 0xffa868, sI: 2.6, top: 0x33549c, hor: 0xffbd8e, fog: 0xe6bfa4, hs: 0xc6cfff, hg: 0x4a4430, hI: 0.6, vis: 1, night: 0, lamp: 0.3, stars: 0.12, cover: 0.55, exp: 0.9, shaft: 1, env: 1.1 },
  { t: 0.20, el: 24, az: -58, lel: 26, laz: -58, sun: 0xffdcae, sI: 3.5, top: 0x2c72d4, hor: 0xf4e2c2, fog: 0xe8dcc4, hs: 0xcfe0ff, hg: 0x5a5a2a, hI: 0.7, vis: 1, night: 0, lamp: 0, stars: 0, cover: 0.4, exp: 0.9, shaft: 0.9, env: 1.25 },
  { t: 0.42, el: 56, az: -18, lel: 54, laz: -22, sun: 0xfff2dc, sI: 3.8, top: 0x2468d8, hor: 0xd6e6f4, fog: 0xdbe4e6, hs: 0xd6e6ff, hg: 0x5c6030, hI: 0.8, vis: 1, night: 0, lamp: 0, stars: 0, cover: 0.42, exp: 0.88, shaft: 0.35, env: 1.3 },
  { t: 0.60, el: 20, az: 52, lel: 24, laz: 50, sun: 0xffc47c, sI: 3.5, top: 0x3668bc, hor: 0xffd49a, fog: 0xecd0aa, hs: 0xd0d8ff, hg: 0x5a5028, hI: 0.68, vis: 1, night: 0, lamp: 0.1, stars: 0, cover: 0.5, exp: 0.9, shaft: 1, env: 1.2 },
  { t: 0.74, el: 4, az: 68, lel: 12, laz: 66, sun: 0xff7a44, sI: 2.5, top: 0x35408c, hor: 0xff8c58, fog: 0xd49a7e, hs: 0xb8b4f0, hg: 0x4a3828, hI: 0.55, vis: 1, night: 0.1, lamp: 0.7, stars: 0.2, cover: 0.62, exp: 0.92, shaft: 0.8, env: 1.0 },
  { t: 0.87, el: -8, az: 76, lel: 30, laz: 20, sun: 0x8088d8, sI: 0.55, top: 0x121a46, hor: 0x74466c, fog: 0x3c3458, hs: 0x6a70c0, hg: 0x2a2434, hI: 0.42, vis: 0, night: 0.6, lamp: 1, stars: 0.7, cover: 0.45, exp: 0.98, shaft: 0, env: 0.55 },
  { t: 1.00, el: -30, az: 90, lel: 40, laz: -38, sun: 0x9fb6ff, sI: 1.0, top: 0x040818, hor: 0x141e4a, fog: 0x0e1634, hs: 0x4458a8, hg: 0x161a2c, hI: 0.4, vis: 0, night: 1, lamp: 1, stars: 1, cover: 0.28, exp: 1.02, shaft: 0, env: 0.4 },
];
const NUM = ['el', 'az', 'lel', 'laz', 'sI', 'hI', 'vis', 'night', 'lamp', 'stars', 'cover', 'exp', 'shaft', 'env'];
const COL = ['sun', 'top', 'hor', 'fog', 'hs', 'hg'];
KEYS.forEach((k) => COL.forEach((c) => { k[c] = new THREE.Color(k[c]); }));

// stick figures, in degrees around each constellation's own centre
const FIGURES = [
  { name: 'Orion', az: 217, el: 34, s: 1.25, pts: [[-4, 6], [4, 5.5], [-1.6, 0], [0, 0.4], [1.6, 0.8], [-3.2, -6], [4.2, -5.5], [0.3, 8.5]], lines: [[0, 7], [1, 7], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]] },
  // Vrishabha (Rishabh), the bull: the V of its face, the red eye, two long horns
  { name: 'Vrishabha', az: 193, el: 33, s: 1.15, pts: [[0, -3], [-1.6, -1.2], [-3.2, 0.8], [1.8, -1.4], [3.4, 0.4], [-7.5, 8], [7, 9.5], [1.5, -8], [-3, -9]], lines: [[0, 1], [1, 2], [0, 3], [3, 4], [2, 5], [4, 6], [0, 7], [0, 8]] },
  { name: 'Scorpius', az: 164, el: 24, s: 1.1, pts: [[-7, 7], [-8, 4], [-7, 1], [-3, 3], [0, 0], [2, -4], [3, -8], [6, -10], [9, -9], [10, -6]], lines: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]] },
  { name: 'Cygnus', az: 250, el: 40, s: 1.2, pts: [[0, 8], [0, 2], [0, -8], [-6, 3], [6, 1]], lines: [[0, 1], [1, 2], [3, 1], [1, 4]] },
  { name: 'Saptarishi', az: -22, el: 30, s: 1.3, pts: [[-12, 3], [-7, 4.5], [-3, 3.5], [0, 2], [1, -2], [6, -2.5], [7, 2]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  { name: 'Cassiopeia', az: 16, el: 36, s: 1.2, pts: [[-8, 2], [-4, -2], [0, 1], [4, -2.5], [8, 1.5]], lines: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { name: 'Leo', az: 60, el: 34, s: 1.2, pts: [[-9, -2], [-4, -3], [3, -3], [8, 0], [5, 4], [1, 5], [-1, 2], [-4, 1]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 2], [1, 7], [7, 6]] },
];

export function createSky(scene, renderer) {
  const time = { value: 0 };
  const u = {
    top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunCol: { value: new THREE.Color() },
    sunDir: { value: new THREE.Vector3() }, moonDir: { value: dirOf(-38, 40) },
    sunVis: { value: 1 }, night: { value: 0 }, cover: { value: 0.5 }, t: time,
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, fog: false, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 sunCol; uniform vec3 sunDir; uniform vec3 moonDir;
      uniform float sunVis; uniform float night; uniform float cover; uniform float t; varying vec3 vP;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*n(p); p=p*2.03+vec2(17.,9.); a*=.5; } return s; }
      void main(){
        vec3 d=normalize(vP); float y=clamp(d.y,0.,1.);
        vec3 c=mix(hor,top,pow(y,.42));
        float s=max(dot(d,sunDir),0.);
        c+=sunCol*(pow(s,5.)*.3+pow(s,40.)*.55)*sunVis;
        c+=sunCol*smoothstep(.9993,.9998,s)*7.*sunVis;
        float m=max(dot(d,moonDir),0.);
        c+=vec3(.78,.84,1.)*(smoothstep(.9990,.9993,m)*2.4+pow(m,300.)*.5+pow(m,24.)*.07)*night;
        if(d.y>.01){
          vec2 q=d.xz/(d.y+.12)*1.1+vec2(t*.006,t*.003);
          float f=fbm(q), f2=fbm(q*2.7+f);
          float dn=smoothstep(1.-cover-.02,1.-cover+.32,f*.75+f2*.35);
          float lit=clamp(.5+.7*(f2-.45)+.55*pow(s,3.)*sunVis,0.,1.3);
          vec3 cl=mix(mix(top,hor,.6)*.5,mix(vec3(1.),sunCol,.6),lit)*(1.-.86*night);
          cl+=sunCol*pow(s,8.)*.7*sunVis;
          cl+=vec3(.5,.56,.8)*pow(m,6.)*.5*night;
          c=mix(c,cl,dn*smoothstep(.01,.22,d.y)*.93);
        }
        c=mix(c,hor*.9,smoothstep(0.,-.25,d.y));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(1200, 48, 24), skyMat));
  scene.background = new THREE.Color();
  scene.fog = new THREE.Fog(0xffffff, 240, 1500);

  // the same sky lights the gold: metal needs something to reflect
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), skyMat));
  const envGround = new THREE.Mesh(new THREE.CircleGeometry(10, 24), new THREE.MeshBasicMaterial());
  envGround.rotation.x = -Math.PI / 2; envGround.position.y = -0.4; envScene.add(envGround);
  const pm = new THREE.PMREMGenerator(renderer);
  let envRT = null, envDirty = true;
  function bakeEnv() { const rt = pm.fromScene(envScene, 0.02); scene.environment = rt.texture; if (envRT) envRT.dispose(); envRT = rt; envDirty = false; }

  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.7);
  const sun = new THREE.DirectionalLight(0xffffff, 3.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 2.5;
  Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 20, far: 520 });
  sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.25;
  scene.add(hemi, sun, sun.target);

  // ---------- stars, constellations, comets ----------
  const night = new THREE.Group(); scene.add(night);
  const RS = 1100;
  let seed = 4711; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const starMat = (size) => new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  const fades = [];                              // [material, strength]
  {
    const pos = [], col = [], c = new THREE.Color(), v = new THREE.Vector3(), band = dirOf(120, 35).normalize();
    for (let i = 0; i < 3400; i++) {
      v.set(rnd() * 2 - 1, rnd() * 1.02 - 0.02, rnd() * 2 - 1); if (v.lengthSq() > 1 || v.lengthSq() < 0.01) { i--; continue; }
      v.normalize();
      if (i > 1700) { v.addScaledVector(band, -v.dot(band) * 0.86).normalize(); if (v.y < 0.03) { v.y = -v.y + 0.03; } }   // a milky way band
      const b = Math.pow(rnd(), 3.2) * 0.9 + 0.1;
      c.setHSL(rnd() < 0.2 ? 0.08 : 0.6, 0.5, 0.75).multiplyScalar(b);
      pos.push(v.x * RS, v.y * RS, v.z * RS); col.push(c.r, c.g, c.b);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = starMat(1.7); night.add(new THREE.Points(g, m)); fades.push([m, 1]);
  }
  {
    const pos = [], col = [], seg = [], a = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    FIGURES.forEach((f) => {
      dirOf(f.az, f.el, a); right.crossVectors(Y, a).normalize(); up.crossVectors(a, right).normalize();
      const P = f.pts.map(([x, y]) => a.clone().addScaledVector(right, Math.tan(x * f.s * DEG)).addScaledVector(up, Math.tan(y * f.s * DEG)).normalize().multiplyScalar(RS - 4));
      P.forEach((p) => { pos.push(p.x, p.y, p.z); col.push(1, 0.95, 0.85); });
      f.lines.forEach(([i, j]) => seg.push(P[i].x, P[i].y, P[i].z, P[j].x, P[j].y, P[j].z));
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = starMat(4.2); night.add(new THREE.Points(g, m)); fades.push([m, 1]);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
    const lm = new THREE.LineBasicMaterial({ color: 0xbfd2ff, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    night.add(new THREE.LineSegments(lg, lm)); fades.push([lm, 0.38]);
  }
  // a streak of light: bright head at one end, tail fading behind it
  const streak = (wide) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, wide: { value: wide } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float k; uniform float wide; varying vec2 vUv;
      void main(){ float x=vUv.x, y=abs(vUv.y-.5)*2.;
        float tail=pow(x,1.6)*smoothstep(1.,0.,y/(mix(1.,.16,x)+wide*(1.-x)));
        float head=smoothstep(.12,0.,length(vec2((x-.94)*4.,y)));
        vec3 c=mix(vec3(.55,.7,1.),vec3(1.,.96,.88),x)*(tail*.55+head*2.2);
        gl_FragColor=vec4(c*k,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  // one great comet hanging over the temple
  const comet = new THREE.Mesh(new THREE.PlaneGeometry(250, 46), streak(0.55));
  night.add(comet);
  const placeComet = (t) => { dirOf(200 + Math.sin(t * 0.021) * 13, 22 + Math.sin(t * 0.013 + 1) * 3, comet.position).multiplyScalar(RS - 30); comet.lookAt(0, 0, 0); comet.rotateZ(-0.6 + Math.sin(t * 0.021) * 0.12); };
  placeComet(0);
  // and shooting stars now and then
  const shots = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(120, 5), streak(0.1)); m.visible = false; night.add(m);
    shots.push({ m, next: 2 + i * 3.1, t0: -1, from: new THREE.Vector3(), to: new THREE.Vector3() });
  }

  // ---------- lamps: things that glow more as the light goes ----------
  const glows = [], lights = [], listeners = [];
  const state = { T: -1, target: 0, night: 0, lamp: 0, shaft: 1, stars: 0, dir: new THREE.Vector3(), fog: new THREE.Color() };
  const cur = {}; COL.forEach((c) => { cur[c] = new THREE.Color(); });

  function apply(T) {
    let i = 0; while (i < KEYS.length - 2 && T > KEYS[i + 1].t) i++;
    const a = KEYS[i], b = KEYS[i + 1], f = Math.min(1, Math.max(0, (T - a.t) / (b.t - a.t))), s = f * f * (3 - 2 * f);
    NUM.forEach((k) => { cur[k] = a[k] + (b[k] - a[k]) * s; });
    COL.forEach((k) => cur[k].copy(a[k]).lerp(b[k], s));
    u.top.value.copy(cur.top); u.hor.value.copy(cur.hor); u.sunCol.value.copy(cur.sun);
    dirOf(cur.az, cur.el, u.sunDir.value); u.sunVis.value = cur.vis; u.night.value = cur.night; u.cover.value = cur.cover;
    scene.fog.color.copy(cur.fog); scene.background.copy(cur.hor); envGround.material.color.copy(cur.fog).multiplyScalar(0.55);
    hemi.color.copy(cur.hs); hemi.groundColor.copy(cur.hg); hemi.intensity = cur.hI * 0.5;
    dirOf(cur.laz, cur.lel, state.dir); sun.position.copy(state.dir).multiplyScalar(240).add(sun.target.position); sun.color.copy(cur.sun); sun.intensity = cur.sI * (1.75 - cur.night * 0.5);
    renderer.toneMappingExposure = cur.exp * 0.9; scene.environmentIntensity = cur.env * 0.55;
    fades.forEach(([m, k]) => { m.opacity = cur.stars * k; });
    comet.material.uniforms.k.value = Math.max(0, cur.stars - 0.35) * 1.3;
    night.visible = cur.stars > 0.01;
    glows.forEach((g) => g.mat.color.copy(g.c).multiplyScalar(g.day + (g.night * GLOW - g.day) * cur.lamp));
    lights.forEach((l) => { l.light.intensity = l.base * LIGHT * (l.day + (1 - l.day) * cur.lamp); });
    Object.assign(state, { T, night: cur.night, lamp: cur.lamp, shaft: cur.shaft, stars: cur.stars }); state.fog.copy(cur.fog);
    listeners.forEach((fn) => fn(state));
    envDirty = true;
  }

  // the shadow map covers only what the camera is looking at, so its detail is spent where it shows
  let span = 150;
  function focus(look, dist) {
    const want = Math.min(170, Math.max(46, dist * 1.25));
    if (Math.abs(want - span) > 4) { span = want; Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span }); sun.shadow.camera.updateProjectionMatrix(); }
    const step = span / 64;                               // move in steps so shadow edges do not crawl
    sun.target.position.set(Math.round(look.x / step) * step, 0, Math.round(look.z / step) * step);
    sun.position.copy(state.dir).multiplyScalar(240).add(sun.target.position);
  }

  function update(t, dt) {
    time.value = t;
    if (state.T < 0) { apply(state.target); bakeEnv(); }
    else if (Math.abs(state.target - state.T) > 0.0015) apply(state.T + (state.target - state.T) * (1 - Math.exp(-dt * 1.5)));
    else if (envDirty) bakeEnv();                                  // reflections catch up once the hour settles
    if (state.stars > 0.3) placeComet(t);
    if (state.stars > 0.3) shots.forEach((s) => {
      if (s.t0 < 0 && t > s.next) {
        dirOf(rnd() * 360, 22 + rnd() * 40, s.from); dirOf(0, 0, s.to).copy(s.from).add(new THREE.Vector3(rnd() - 0.5, -0.25 - rnd() * 0.2, rnd() - 0.5).multiplyScalar(0.42)).normalize();
        s.t0 = t; s.m.visible = true;
      }
      if (s.t0 >= 0) {
        const p = (t - s.t0) / 7;
        if (p >= 1) { s.t0 = -1; s.m.visible = false; s.next = t + 6 + rnd() * 12; return; }
        s.m.position.copy(s.from).lerp(s.to, p).normalize().multiplyScalar(RS - 60);
        s.m.up.copy(s.to).sub(s.from).cross(s.m.position).normalize(); s.m.lookAt(0, 0, 0);
        s.m.material.uniforms.k.value = Math.sin(Math.PI * p) * state.stars * 1.2;
      }
    });
  }

  return {
    time, state, update,
    setTime(T, now) { state.target = T; if (now) state.T = -1; },
    // a glowing material: colour times `day` in daylight, times `night` after dark
    focus,
    glow(mat, color, day, nightK) { glows.push({ mat, c: new THREE.Color(color), day, night: nightK }); return mat; },
    // a light that only comes up after dark (day = the share of it that stays on in daylight)
    lamp(light, day = 0) { lights.push({ light, base: light.intensity, day }); return light; },
    onChange(fn) { listeners.push(fn); },
  };
}
