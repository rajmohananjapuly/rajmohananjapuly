// Camera, travel and interface. The copy lives in index.html, the places in
// world.js and the colours in theme.js.
import './content.js';            // fills the page from content.json before anything reads it
import * as THREE from '../vendor/three.bundle.js';
import { EffectComposer, RenderPass, UnrealBloomPass, OutputPass, FontLoader, GTAOPass } from '../vendor/three.bundle.js';
import { theme } from './theme.js';
import { buildWorld } from './world.js';
import { createMusic } from './music.js';

const $ = (s, el = document) => el.querySelector(s);
const music = createMusic();
let musicChosen = false;                 // once the visitor has used the button, leave their choice alone
function musicLabel() { const b = $('#music-btn'); if (b) { b.textContent = music.on ? 'Music on' : 'Music off'; b.setAttribute('aria-pressed', String(music.on)); } }
const body = document.body;
const canvas = $('#world');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

const articles = [...document.querySelectorAll('#panel .stop')];
const ORDER = ['intro', 'lot', ...articles.map((a) => a.id)];

// ---------- renderer ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  body.classList.remove('is-loading');
  body.classList.add('no-webgl');
  throw err;
}
let pixelRatio = Math.min(devicePixelRatio || 1, 1.5);
renderer.setPixelRatio(pixelRatio);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;          // filtered, soft-edged shadows

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 2600);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
// contact shadows: corners, undersides and the ground beneath things go darker, as they do in real light
const ao = new GTAOPass(scene, camera, 1, 1);
ao.updateGtaoMaterial({ radius: 3.6, distanceExponent: 1.2, thickness: 2, scale: 1.7, samples: 12, screenSpaceRadius: false });
ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
ao.blendIntensity = 1;
// light beams, mist, glows and other see-through things cast no contact shadow
ao._overrideVisibility = function () {
  const cache = this._visibilityCache;
  this.scene.traverse((o) => {
    if (!o.visible) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (o.isPoints || o.isLine || o.isSprite || (m && (m.depthWrite === false || m.transparent))) { o.visible = false; cache.push(o); }
  });
};
ao.enabled = !new URLSearchParams(location.search).has('noao') && !matchMedia('(pointer: coarse)').matches;   // too heavy for phones
let aoN = 0, aoT = 0;
composer.addPass(ao);
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.2, 0.6, 0.95);
composer.addPass(bloom);
composer.addPass(new OutputPass());
let useBloom = !new URLSearchParams(location.search).has('nobloom');

let world;
let portrait = false;
function resize() {
  const w = innerWidth, h = innerHeight;
  portrait = w / h < 1 || w <= 860;
  camera.aspect = w / h;
  camera.fov = w / h < 1 ? 64 : 50;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(w, h);
  if (world && !move) snap(pose(at));
}
addEventListener('resize', resize);

// ---------- camera marks ----------
const UP = new THREE.Vector3(0, 1, 0);
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();

// Where the camera stands for a place, adjusted so the subject is not behind the panel.
function pose(id) {
  const s = world.stations[id];
  const cam = s.cam.clone(), look = s.look.clone();
  const aspect = innerWidth / innerHeight;
  const dir = tmp.subVectors(look, cam);
  const dist = dir.length();
  if (id === 'lot' || id === 'intro') {
    if (aspect < 1.2) {                                   // step back on narrow screens
      const k = Math.min(id === 'lot' ? 1.45 : 1.9, 1.2 / aspect) - 1;
      const y = cam.y;
      cam.addScaledVector(dir, -k);
      if (id === 'intro') { cam.y = y + k * 40; look.y -= dist * 0.12; }  // rise to see over the gate; wordmark above, title below
    }
    return { cam, look };
  }
  if (portrait) {
    cam.addScaledVector(dir, -0.45 * Math.max(0, Math.min(1, 1.5 - aspect)));
    look.y -= dist * 0.2;                                 // the sheet covers the bottom of the frame
  } else {
    const right = tmp2.crossVectors(dir, UP).normalize();
    look.addScaledVector(right, dist * 0.24);             // the panel covers the right of the frame
  }
  return { cam, look };
}

const cur = { cam: new THREE.Vector3(), look: new THREE.Vector3() };
let at = 'intro';
let move = null;            // { from, to, t, dur, curve? }
function snap(p) { cur.cam.copy(p.cam); cur.look.copy(p.look); }

const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const polar = (v) => ({ r: Math.hypot(v.x, v.z), a: Math.atan2(v.x, v.z), y: v.y });

function go(id) {
  if (!world || id === at || id === 'intro' || !ORDER.includes(id)) return;
  const to = pose(id);
  const from = { cam: cur.cam.clone(), look: cur.look.clone() };
  const fromIntro = at === 'intro';
  const a = polar(from.cam), b = polar(to.cam);
  let da = b.a - a.a; da = Math.atan2(Math.sin(da), Math.cos(da));
  const dur = reduced ? 0.01 : fromIntro ? 6 : Math.min(3.8, 2 + Math.abs(da) * 0.75 + Math.abs(b.r - a.r) / 90);
  move = { from, to, t: 0, dur, a, b, da, lift: 2 + Math.abs(da) * 5, curve: fromIntro && id === 'lot' ? world.entry : null };
  setAt(id, true);
}

function setAt(id, travelling) {
  at = id;
  body.dataset.at = id;
  body.classList.toggle('is-travelling', !!travelling);
  articles.forEach((el) => el.classList.remove('is-active'));
  const st = world && world.stations[id];
  if (st && st.color) $('#panel').style.setProperty('--accent', hex(st.color));
  document.querySelectorAll('.dock-btn').forEach((b) => b.setAttribute('aria-current', String(b.dataset.go === id)));
  const i = ORDER.indexOf(id);
  $('#dock-prev').disabled = i <= 1;
  $('#dock-next').disabled = i >= ORDER.length - 1;
  drag.yaw = drag.pitch = 0;
  syncTrailer();
  if (st && st.hour != null) world.sky.setTime(st.hour);        // each stop has its own hour of the day
  if (id !== 'intro') history.replaceState(null, '', '#' + id);
  // show the panel a moment before the camera settles
  clearTimeout(setAt.timer);
  const show = () => { const el = document.getElementById(id); if (el && el.classList.contains('stop') && at === id) { el.classList.add('is-active'); el.scrollTop = 0; } };
  if (travelling && move) setAt.timer = setTimeout(show, move.dur * 620); else show();
}

const next = () => { const i = ORDER.indexOf(at); if (i < ORDER.length - 1) go(ORDER[i + 1]); };
const prev = () => { const i = ORDER.indexOf(at); if (i > 1) go(ORDER[i - 1]); };

// ---------- interface built from the articles ----------
function buildInterface() {
  const dock = $('#dock');
  const arrow = (id, label, d) => `<button class="dock-arrow" id="${id}" type="button" aria-label="${label}"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg></button>`;
  dock.innerHTML = arrow('dock-prev', 'Previous place', 'M10 3 5 8l5 5') +
    articles.map((el, i) => `<button class="dock-btn" type="button" data-go="${el.id}" style="--c:${hex(theme.accents[el.id])}" title="${el.dataset.short}"><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="t">${el.dataset.short}</span></button>`).join('') +
    arrow('dock-next', 'Next place', 'm6 3 5 5-5 5');
  $('#dock-prev').onclick = prev;
  $('#dock-next').onclick = next;

  $('#labels').innerHTML = articles.map((el, i) => `<button class="label" type="button" data-go="${el.id}" style="--c:${hex(theme.accents[el.id])}"><span class="label-chip"><span class="label-num">${String(i + 1).padStart(2, '0')}</span><span class="label-name">${el.dataset.short}</span></span></button>`).join('');
  $('#panel').setAttribute('aria-live', 'polite');

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-go]');
    if (!t) return;
    e.preventDefault();
    if (at === 'intro') return;
    go(t.dataset.go);
  });
  $('#enter').onclick = enter;
  $('#music-btn').onclick = () => { musicChosen = true; music.toggle(); musicLabel(); };
}

function enter() {
  if (at !== 'intro') return;
  if (!musicChosen) { music.start(); musicLabel(); }
  const want = location.hash.slice(1);
  go('lot');
  if (want && want !== 'lot' && ORDER.includes(want)) setTimeout(() => go(want), reduced ? 50 : 6200);
}

// ---------- input ----------
const pointer = { x: 0, y: 0, down: false, sx: 0, sy: 0, moved: 0, id: null };
const drag = { yaw: 0, pitch: 0, cy: 0, cp: 0 };
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let hoverId = null;

function pick(e) {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(world.hits, false)[0];
  return hit ? hit.object.userData.id : null;
}
function setHover(id) {
  if (id === at) id = null;
  if (id === hoverId) return;
  hoverId = id;
  canvas.classList.toggle('is-hover', !!id);
  document.querySelectorAll('.label').forEach((l) => l.classList.toggle('is-hover', l.dataset.go === id));
}

canvas.addEventListener('pointerdown', (e) => {
  pointer.down = true; pointer.sx = e.clientX; pointer.sy = e.clientY; pointer.moved = 0; pointer.id = e.pointerId;
  pointer.touch = e.pointerType === 'touch';
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1;
  if (pointer.down) {
    pointer.moved += Math.abs(e.movementX) + Math.abs(e.movementY);
    if (pointer.moved > 6 && at !== 'intro') {
      canvas.classList.add('is-drag');
      drag.yaw = THREE.MathUtils.clamp(drag.yaw + e.movementX * 0.0022, -0.7, 0.7);
      drag.pitch = THREE.MathUtils.clamp(drag.pitch + e.movementY * 0.0018, -0.3, 0.3);
    }
  } else if (world && at !== 'intro' && !move) setHover(pick(e));
});
canvas.addEventListener('pointerup', (e) => {
  if (!pointer.down) return;
  pointer.down = false; canvas.classList.remove('is-drag');
  const dx = e.clientX - pointer.sx, dy = e.clientY - pointer.sy;
  if (at === 'intro') return;
  if (pointer.moved <= 6 || Math.hypot(dx, dy) < 6) { const id = pick(e); if (id && id !== at) go(id); return; }
  // on touch, a mostly vertical flick travels
  if (pointer.touch && Math.abs(dy) > 70 && Math.abs(dy) > Math.abs(dx) * 1.5) { drag.yaw = drag.pitch = 0; dy < 0 ? next() : prev(); }
});
canvas.addEventListener('pointercancel', () => { pointer.down = false; canvas.classList.remove('is-drag'); });

let wheelAcc = 0, wheelLock = 0;
addEventListener('wheel', (e) => {
  const sc = e.target.closest && e.target.closest('.stop');
  if (sc && sc.scrollHeight > sc.clientHeight + 2) {
    const top = sc.scrollTop <= 0, end = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 1;
    if (!(e.deltaY < 0 && top) && !(e.deltaY > 0 && end)) return;      // let the panel scroll first
  }
  if (body.classList.contains('no-webgl')) return;
  const now = performance.now();
  if (move || now < wheelLock) { wheelAcc = 0; return; }
  wheelAcc += e.deltaY;
  if (Math.abs(wheelAcc) > 60) {
    if (at === 'intro') { if (wheelAcc > 0 && !$('#enter').disabled) enter(); }
    else wheelAcc > 0 ? next() : prev();
    wheelAcc = 0; wheelLock = now + 500;
  }
}, { passive: true });

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const onButton = e.target.closest && e.target.closest('button, a');
  if (at === 'intro') { if ((e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowRight') && !onButton && !$('#enter').disabled) enter(); return; }
  if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); next(); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); prev(); }
  else if (e.key === 'Escape' || e.key === 'm' || e.key === 'M') go('lot');
  else if (/^[1-9]$/.test(e.key) && articles[+e.key - 1]) go(articles[+e.key - 1].id);
});

// ---------- the motion logo ----------
function loadLogo() {
  const probe = document.createElement('video');
  probe.muted = true; probe.playsInline = true; probe.preload = 'auto';
  probe.addEventListener('loadeddata', () => {
    // the opening ident, once per visit
    // storage can be missing or throw (private mode, sandboxed frames)
    let seen = false;
    try { seen = !!sessionStorage.getItem('ident'); sessionStorage.setItem('ident', '1'); } catch (e) {}
    if (seen || reduced) return;
    const wrap = $('#ident'), v = $('#ident-video');
    const done = () => { wrap.classList.add('is-out'); setTimeout(() => { wrap.hidden = true; v.pause(); }, 1000); };
    v.src = theme.logoVideo; wrap.hidden = false;
    v.addEventListener('ended', done); v.addEventListener('error', done);
    $('#ident-skip').onclick = done;
    $('#ident-sound').onclick = (e) => { v.muted = !v.muted; e.currentTarget.textContent = v.muted ? 'Sound on' : 'Sound off'; };
    v.play().catch(done);
  }, { once: true });
  probe.addEventListener('error', () => {}, { once: true });   // no file yet: the placeholders stay
  probe.src = theme.logoVideo;
}

// ---------- the trailer in the preview theatre ----------
const trailer = document.createElement('video');
trailer.muted = true; trailer.loop = true; trailer.playsInline = true; trailer.preload = 'metadata';
let trailerReady = false;
function trailerLabel() { const b = $('#trailer-sound'); if (b) b.textContent = trailer.muted ? 'Play with sound' : 'Mute'; music.duck(!trailer.muted); }
function loadTrailer() {
  trailer.addEventListener('loadeddata', () => { trailerReady = true; syncTrailer(); }, { once: true });
  trailer.addEventListener('playing', () => { if (at === 'theatre') world.setScreenVideo(trailer); });
  trailer.addEventListener('error', () => {}, { once: true });      // no file: the poster stays on the screen
  trailer.src = theme.trailerVideo;
  const b = $('#trailer-sound');
  if (b) b.onclick = () => { trailer.muted = !trailer.muted; if (!trailer.muted) trailer.currentTime = 0; trailer.play().catch(() => { trailer.muted = true; trailerLabel(); }); trailerLabel(); };
}
// it runs while you are at the theatre and rests everywhere else
function syncTrailer() {
  if (at === 'theatre') { if (trailer.paused) { if (!trailerReady) trailer.load(); trailer.play().catch(() => {}); } }
  else { trailer.muted = true; trailerLabel(); if (!trailer.paused) trailer.pause(); if (world) world.setScreenVideo(null); }
}

// ---------- frame ----------
let last = performance.now(), t = 0;
const labelEls = [];
const proj = new THREE.Vector3();
let frames = 0, slow = 0;

function frame() {
  requestAnimationFrame(frame);
  const now = performance.now(), raw = (now - last) / 1000, dt = Math.min(raw, 0.05); last = now;
  if (document.hidden) return;
  t += dt;

  if (move) {
    move.t += dt / move.dur;
    const u = Math.min(1, move.t), e = ease(u);
    if (move.curve) {
      move.curve.getPoint(e, cur.cam);
      cur.look.lerpVectors(move.from.look, move.to.look, ease(Math.min(1, u * 1.5)));
    } else {
      const r = move.a.r + (move.b.r - move.a.r) * e, a = move.a.a + move.da * e;
      cur.cam.set(Math.sin(a) * r, move.a.y + (move.b.y - move.a.y) * e + Math.sin(Math.PI * e) * move.lift, Math.cos(a) * r);
      cur.look.lerpVectors(move.from.look, move.to.look, e);
    }
    if (u >= 1) { snap(move.to); move = null; body.classList.remove('is-travelling'); }
  }

  // look: drag, plus a little parallax from the pointer, plus a slow breath
  drag.cy += (drag.yaw - drag.cy) * Math.min(1, dt * 6);
  drag.cp += (drag.pitch - drag.cp) * Math.min(1, dt * 6);
  const sway = reduced ? 0 : 1;
  camera.position.copy(cur.cam);
  camera.position.x += Math.sin(t * 0.23) * 0.5 * sway;
  camera.position.y += Math.sin(t * 0.31) * 0.25 * sway;
  if (at === 'intro' && !move) camera.position.z -= Math.min(t * 0.2, 6) * sway;       // a slow push toward the hill
  camera.lookAt(cur.look);
  camera.rotateY(-drag.cy - pointer.x * 0.035 * sway);
  camera.rotateX(-drag.cp - pointer.y * 0.02 * sway);

  world.sky.focus(cur.look, cur.cam.distanceTo(cur.look));       // keep the sharp part of the shadow where we are looking
  world.update(t, dt);

  if (at === 'lot') {
    // place each label over its building, then nudge apart any that would overlap
    for (const l of labelEls) {
      proj.copy(l.pos).project(camera);
      l.x = Math.max(74, Math.min(innerWidth - 74, (proj.x * 0.5 + 0.5) * innerWidth)); l.y = (-proj.y * 0.5 + 0.5) * innerHeight; l.z = proj.z;
    }
    const byY = [...labelEls].sort((p, q) => p.y - q.y);
    byY.forEach((l, k) => { for (let j = 0; j < k; j++) { const o = byY[j]; if (Math.abs(l.x - o.x) < 190 && l.y - o.y < 46) l.y = o.y + 46; } });
    for (const l of labelEls) {
      l.el.style.visibility = l.z < 1 && l.y > 90 && l.y < innerHeight - 110 ? '' : 'hidden';
      l.el.style.transform = `translate(-50%,-100%) translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px)`;
    }
  }

  bloom.strength = 0.14 + world.sky.state.lamp * 0.2;            // lamps bloom after dark
  if (useBloom) composer.render(dt); else renderer.render(scene, camera);

  // contact shadows cost a second pass over the scene: drop them at once if the first frames are slow
  if (ao.enabled && t > 0.5 && aoN < 20) { aoN++; aoT += raw; if (aoN === 20 && aoT / 20 > 0.045) ao.enabled = false; }
  // if the machine is struggling, give up resolution first, then contact shadows, then bloom
  if (frames < 240 && t > 2) {
    frames++; if (dt > 0.04) slow++;
    if (frames === 120 && slow > 70 && (pixelRatio > 1 || ao.enabled)) { if (pixelRatio > 1) { pixelRatio = 1; renderer.setPixelRatio(1); resize(); } else ao.enabled = false; frames = 0; slow = 0; }
    else if (frames === 240 && slow > 140) { useBloom = false; renderer.shadowMap.autoUpdate = false; }
  }
}

// ---------- start ----------
async function start() {
  await Promise.race([
    Promise.all([document.fonts.load('40px Anton'), document.fonts.load('600 20px "Instrument Sans"')]),
    new Promise((r) => setTimeout(r, 2500)),
  ]);
  const font = new FontLoader().parse(await (await fetch('fonts/anton.typeface.json')).json());
  world = buildWorld(scene, renderer, font);
  buildInterface();
  document.querySelectorAll('.label').forEach((el) => labelEls.push({ el, pos: world.stations[el.dataset.go].label }));
  resize();
  snap(pose('intro'));
  setAt('intro');
  loadLogo();
  loadTrailer();
  renderer.compile(scene, camera);
  frame();
  body.classList.remove('is-loading');
  const btn = $('#enter');
  btn.disabled = false;
  $('.enter-label', btn).textContent = 'Enter Creativeland';
  window.__lot = { go, enter, world, camera };   // handy from the console
}
start().catch((err) => { console.error(err); body.classList.remove('is-loading'); body.classList.add('no-webgl'); });
