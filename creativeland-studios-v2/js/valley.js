// The version 2 valley with the converted 3D models in place of the draft
// block-out shapes. Hand-built parts (tiers, screen, platforms, lamp, gatehouse, terrace) are dressed in a stone block photo. Layout follows master-plan/index.html.
import * as THREE from '../vendor/three.models.js';
import { createAmbience } from './sound.js';
import { createMusic } from './music.js';
import { GLTFLoader, MeshoptDecoder, SkeletonUtils, EffectComposer, RenderPass, ShaderPass, UnrealBloomPass, OutputPass, Reflector } from '../vendor/three.models.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#world');
const S = 0.6;                                        // metres per map unit
const W = (sx, sy) => new THREE.Vector3((sx - 500) * S, 0, (sy - 335) * S);
const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// smooth repeatable noise, used for hills, mountains, foliage and rocks
const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), a), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), a), b);
}
function fbm(x, y, oct = 4) { let t = 0, amp = 0.5, f = 1; for (let i = 0; i < oct; i++) { t += amp * vnoise(x * f, y * f); f *= 2.03; amp *= 0.5; } return t; }

// ---------- ground ----------
// The layout is a temple town on a river bend: the temple hill stands at the head of the valley, the
// river swings round the east side, and each monument sits where its real model would (the shore temple
// on the ghats, the theatre against a bank, the tower on a rise, the long temple by a stepped tank).
const HX = -42, HZ = -117;                            // the temple hill
// the river's middle line, a slow bend from the hills in the north to the gorge in the south-east
// Past the head of the valley the river bends away north-east, so where it leaves (through a gorge in the
// foothills) it is out of sight from the valley's views (until 12 December it ran straight out to the north,
// and its gorge's wall stood in the corner of the whole-valley view and at the edge of the hill view).
const RIVER = [[-700, 560], [-420, 330], [-225, 321], [-165, 279], [-93, 264], [-21, 276], [45, 255], [99, 240], [165, 246], [219, 285], [255, 345], [420, 420]];
const riverC = (() => {
  const c = new THREE.CatmullRomCurve3(RIVER.map(([z, x]) => new THREE.Vector3(x, 0, z))), t = c.getSpacedPoints(400).map((v) => [v.z, v.x]);
  return (z) => { if (z <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (z <= t[i][0]) return lerp(t[i - 1][1], t[i][1], (z - t[i - 1][0]) / (t[i][0] - t[i - 1][0] || 1)); return t[t.length - 1][1]; };
})();
function bankX(z) { return riverC(z) - 22; }         // the west bank, where the water begins
const RIVER_Y = -1.3;                                  // the river's face

// ---------- the pilgrim path ----------
// Laid out before the ground, because the ground is shaped round it: a worn path runs level.
// One pilgrim path, in metres: in through the gateway, past the wheel and the palm grove, up the river
// to the ghats and the tower, round the theatre, across the foot of the temple hill, out past the
// pavilion and the boulders, and home by the long temple and its tank.
const ROUTE = [[-18, 205], [45, 212], [112, 198], [150, 168], [170, 118], [165, 60], [165, 10], [130, -30], [98, -40], [60, -12], [10, 2], [-42, -12], [-100, -2],
  [-128, 20], [-168, 22], [-205, 40], [-180, 96], [-170, 140], [-120, 150], [-60, 150], [-40, 190]];
const loop = new THREE.CatmullRomCurve3(ROUTE.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
// The road wanders a little off the drawn line, as a worn path does.
function wander(pts, amp = 3.2) {
  return pts.map((q, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], nx = -(b.z - a.z), nz = b.x - a.x, l = Math.hypot(nx, nz) || 1;
    const k = (fbm(q.x * 0.012 + 5, q.z * 0.012 + 9, 3) - 0.5) * 2 * amp;
    return new THREE.Vector3(q.x + nx / l * k, q.y, q.z + nz / l * k);
  });
}
const loopPts = wander(loop.getSpacedPoints(420));
loopPts[loopPts.length - 1].copy(loopPts[0]);
const spurPts = []; for (let z = 292; z >= 206; z -= 3) spurPts.push(new THREE.Vector3(-18, 0, z));   // the way in, through the gateway
const roadAll = loopPts.concat(spurPts);
function nearRoad(x, z, d) { for (let i = 0; i < roadAll.length; i += 2) { const p = roadAll[i]; if ((p.x - x) ** 2 + (p.z - z) ** 2 < d * d) return true; } return false; }
// the path's points in a coarse grid, so "how far is the path" is quick to ask for every point of ground
const RG = 16, roadGrid = new Map();
for (const q of roadAll) { const k = (Math.floor(q.x / RG) + 200) * 1000 + Math.floor(q.z / RG) + 200; if (!roadGrid.has(k)) roadGrid.set(k, []); roadGrid.get(k).push(q); }
function roadDist(x, z) {                             // metres to the path's middle line, up to 16
  const i = Math.floor(x / RG) + 200, j = Math.floor(z / RG) + 200; let d = RG * RG;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = roadGrid.get((i + a) * 1000 + j + b); if (l) for (const q of l) d = Math.min(d, (q.x - x) ** 2 + (q.z - z) ** 2); }
  return Math.sqrt(d);
}

// Where each stop stands, in metres. Each turns its front to the path beside it, except the gateway,
// which the way in runs through, and the theatre, whose seats climb the bank toward the hill. foot is the
// outline of its base, in its own metres (front toward +z): rectangles ['r', x0, x1, z0, z1] and circles ['c', x, z, r].
const STOPS = [
  { n: 1, at: [62, 168], title: 'Film Production' , foot: [['r', -10.8, 10.8, -9, 9]] },   // after Konark Sun Temple, Odisha
  { n: 2, at: [128, 22], title: 'Film Distribution' , foot: [['r', -16.3, 16.3, -18.3, 18.3]] },   // after Brihadisvara, Thanjavur
  { n: 3, at: [200, 62], title: 'Film Marketing' , foot: [['r', -15, 15, -11.3, 11.3], ['r', 13.2, 26.8, 5.4, 6.6]] },   // after Shore Temple, Mahabalipuram
  { n: 4, at: [58, -62], title: 'Preview Theatre', seatsTo: [HX, HZ] , foot: [['c', 0, 2, 35.8], ['r', -27.5, 27.5, -22.6, 2]], reach: 8 },   // after Rani ki Vav, Gujarat
  { n: 5, at: [-122, 96], title: 'Syndication' , foot: [['r', -36, 36, -13.6, 13.6]] },   // after Khajuraho, Madhya Pradesh
  { n: 6, at: [-160, -38], title: 'Studio Services' , foot: [['c', 0, 0, 21]] },   // after Hoysala, Belur and Halebidu
  { n: 7, at: [-212, 96], title: 'Rollingstone Recording Studio' , foot: [['r', -15, 15, -13, 1], ['r', -4, 4, 1, 4], ['r', -4.5, 4.5, 6.7, 13.3]] },   // after Vittala Temple, Hampi (its boulder ridge behind the hall, and the pad under it, taken away 12 December)
  { n: 8, at: [182, 212], title: 'Founder’s Vision' , foot: [['r', -14.5, 14.5, -7.2, 8], ['c', 0, 15, 1.4]] },   // after Koothambalam, Kerala
  { n: 9, at: [-18, 236], title: 'Contact', gate: true , foot: [['r', -8.6, 8.6, -1.6, 1.6], ['r', 12.5, 17.5, 0, 4]] },   // after Kakatiya Kala Thoranam, Warangal
];
const LOOP_PTS = loop.getSpacedPoints(600);
function nearestOnRoad(x, z) { let b = LOOP_PTS[0], d = Infinity; for (const q of LOOP_PTS) { const e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < d) { d = e; b = q; } } return b; }
// gentle rises: the tower's knoll, and the bank the theatre seating is cut into
const RISES = [[128, 22, 58, 5], [30, -77, 40, 7], [-250, 118, 55, 9]];
// the stepped tank beside the long temple: centre, half-length (x), half-width (z)
const TANK = { x: -58, z: 104, hx: 17, hz: 13 };
// A hamlet in the open meadow east of the wheel: a block of rice fields, some flooded and some green, and
// south of them three thatched huts round a trodden yard with a well, haystacks, a banana grove and a
// marigold bed. In the west meadow a great old tree with a stone platform round its trunk, where the
// village sits in the evening, and beside it a threshing floor with haystacks and a cart.
// The two flooded fields one behind the other in the middle lie between the stop 2 shot and its tower, so the
// tower stands again in their water (until 12 December the far one was green and the tower had no reflection).
const FIELD = { x: 124, z: 100, hx: 26, hz: 16, nx: 4, nz: 2, wet: [1, 0, 1, 0, 0, 0, 1, 0] };
const HAMLET = { x: 124, z: 146, r: 20 };
const BIGTREE = { x: -118, z: 50, r: 7 };
const THRESH = { x: -97, z: 41, r: 9 };
const BED = { x: 103, z: 129, hx: 5, hz: 2.2 };
function fieldPlot(x, z) {                            // which rice field a point is in, and where in it (0 to 1 across)
  const u = (x - FIELD.x + FIELD.hx) / (2 * FIELD.hx) * FIELD.nx, v = (z - FIELD.z + FIELD.hz) / (2 * FIELD.hz) * FIELD.nz;
  if (u < 0 || v < 0 || u >= FIELD.nx || v >= FIELD.nz) return null;
  const i = Math.floor(u), j = Math.floor(v); return { i, j, u: u - i, v: v - j, wet: FIELD.wet[j * FIELD.nx + i] };
}
function inHamlet(x, z, m = 0) {                      // within m metres of the fields, the yard, the great tree's platform or the threshing floor
  const e = Math.max(0, 3 + m);
  if (Math.abs(x - FIELD.x) < FIELD.hx + e && Math.abs(z - FIELD.z) < FIELD.hz + e) return true;
  return [HAMLET, BIGTREE, THRESH].some((q) => Math.hypot(x - q.x, z - q.z) < q.r + 2 + m);
}
// Lotus ponds: each sits in a basin cut into the meadow, with level ground round its stone edge.
// [map x, map y, half-length, half-width, turn]
// [map x, map y, half-length, half-width, turn, reflects]
const POND_DEF = [
  [753.5, 664.4, 30, 18, 2.02, true],               // in front of the koothambalam, between its set-up and the hall, so the hall and its lamp stand in the water
                                                     // (made larger on 11 December: 36 by 22 m, its middle moved 3 m toward the hall so the near edge stays where it was)
  [516.7, 601.7, 25, 15.5, 0.3, false],              // in the open meadow between the gateway and the wheel (30 by 19 m; was 22 by 14)
];
const PONDS = POND_DEF.map(([a, b, rx, ry, t, mirror]) => { const p = W(a, b); return { p, rx: rx * S, ry: ry * S, t, r: Math.max(rx, ry) * S + 5, mirror }; });
// tree tops by 50 m square, where the birds sit (filled as the trees are planted; sound.js asks for one near the camera)
const PERCH = new Map();
const perchAdd = (x, y, z) => { const k = Math.floor(x / 50) + ',' + Math.floor(z / 50); let l = PERCH.get(k); if (!l) PERCH.set(k, l = []); l.push([x, y, z]); };
function pondE(q, x, z) {                             // 1 on the water's edge, less inside, more outside
  const dx = x - q.p.x, dz = z - q.p.z, c = Math.cos(q.t), s = Math.sin(q.t);
  return ((dx * c + dz * s) / q.rx) ** 2 + ((-dx * s + dz * c) / q.ry) ** 2;
}
// Every monument stands on its own level pad. Round it the earth is banked up against the stone, a little
// unevenly, and then eases back into the meadow, so no straight edge shows where the model meets the ground.
function padOf(s) {
  const c = Math.cos(s.face), sn = Math.sin(s.face), cx = s.at[0], cz = s.at[1];
  let R = 0; for (const f of s.foot) R = Math.max(R, f[0] === 'c' ? Math.hypot(f[1], f[2]) + f[3] : Math.max(Math.hypot(f[1], f[3]), Math.hypot(f[2], f[3]), Math.hypot(f[1], f[4]), Math.hypot(f[2], f[4])));
  const sdf = (x, z) => {                             // metres outside the base's outline (less than 0 inside)
    const dx = x - cx, dz = z - cz, lx = dx * c - dz * sn, lz = dx * sn + dz * c; let d = Infinity;
    for (const f of s.foot) {
      if (f[0] === 'c') { d = Math.min(d, Math.hypot(lx - f[1], lz - f[2]) - f[3]); continue; }
      const qx = Math.abs(lx - (f[1] + f[2]) / 2) - (f[2] - f[1]) / 2 + 1, qz = Math.abs(lz - (f[3] + f[4]) / 2) - (f[4] - f[3]) / 2 + 1;
      d = Math.min(d, Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - 1);
    }
    return d;
  };
  let P = ground0(cx, cz); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P += ground0(cx + Math.cos(a) * R * 0.6, cz + Math.sin(a) * R * 0.6); }
  return { x: cx, z: cz, R, sdf, P: P / 9, reach: s.reach ?? 20, k: s.n * 7.3, local: (x, z) => [(x - cx) * c - (z - cz) * sn, (x - cx) * sn + (z - cz) * c] };
}
// ---------- the processional way up the temple hill ----------
// Meadow to terrace to temple, in the hill's own metres (x across, z toward the meadow, y up from the
// hill's base). Each run is a straight line of flights and landings between parapet walls, with risers of
// about 30 cm and treads of 35 to 40 cm: the main flight from the meadow to the terrace in three flights
// of 19; from the terrace's back corners two arms of three flights each to a high landing; and from there
// thirteen steps onto the temple platform. The arms climb a little less steeply than the hill, so they are
// cut into it near the top and built up near the foot; the ground is reshaped to meet every run.
function makeWay() {
  const run = (o, d, w, y0, segs, fill) => {
    const pieces = []; let s = 0, y = y0;
    for (const g of segs) {
      if (typeof g === 'number') { pieces.push({ s0: s, s1: s + g, y0: y, flat: true }); s += g; }
      else { const [n, h, t] = g; pieces.push({ s0: s, s1: s + n * t, y0: y, n, h, t }); s += n * t; y += n * h; }
    }
    const S = s, at = (u) => pieces.find((q) => u <= q.s1 + 1e-6) ?? pieces[pieces.length - 1];
    const inner = (u) => { u = Math.min(Math.max(u, 0), S); const q = at(u); return q.flat ? q.y0 : q.y0 + (u - q.s0) / q.t * q.h; };   // the line along the foot of every riser
    return { o, d, n: [-d[1], d[0]], w, pieces, S, top: y, inner, fill };
  };
  const h1 = (18.8 - 1.6) / 57, h2 = (39 - 18.8) / 67, t2 = (26.9 - 3.2) / 67, r2 = Math.SQRT1_2;
  return {
    gy: ground0(HX, HZ + 96) - 1.6,                                                                            // the hill group's base
    runs: [
      run([0, 96], [0, -1], 9, 1.6, [[19, h1, 0.4], 4.5, [19, h1, 0.4], 4.5, [19, h1, 0.4]], false),          // the meadow to the terrace
      ...[-1, 1].map((k) => run([31.5 * k, 50.5], [-r2 * k, -r2], 5.6, 18.8, [[23, h2, t2], 1.6, [22, h2, t2], 1.6, [22, h2, t2]], true)),   // the terrace's back corners to the high landing
      run([0, 26], [0, -1], 10, 39, [[13, 4 / 13, 5.4 / 13]], false),                                     // the high landing to the temple platform
    ],
    landing: { y: 39, pts: [[-15, 26], [15, 26], [15, 29], [10, 34], [-10, 34], [-15, 29]] },              // its front corners cut square to the arms
  };
}
let WAY = null;
function wayGround(x, z, y) {
  const lx = x - HX, lz = z - HZ;
  if (Math.abs(lx) > 52 || lz < 13 || lz > 104) return y;
  WAY ??= makeWay();
  for (const r of WAY.runs) {
    const u = (lx - r.o[0]) * r.d[0] + (lz - r.o[1]) * r.d[1], v = (lx - r.o[0]) * r.n[0] + (lz - r.o[1]) * r.n[1];
    if (u < -0.5) continue;
    const d = Math.hypot(Math.max(u - r.S - 0.3, 0), Math.max(Math.abs(v) - r.w / 2 - 0.7, 0));
    if (d > 6) continue;
    const t = WAY.gy + r.inner(u) - 0.45, k = sm(6, 0, d);              // just under the steps, easing back into the hill over 6 m
    if (r.fill || t < y) y = lerp(y, t, k);
  }
  const d = Math.hypot(Math.max(Math.abs(lx) - 15.7, 0), Math.max(25.3 - lz, lz - 34.7, 0));
  if (d < 6) y = lerp(y, WAY.gy + WAY.landing.y - 0.45, sm(6, 0, d));
  return y;
}
const PADS = [];
function groundA(x, z) {                              // the ground as shaped; once it is a mesh, things stand on the mesh (ground)
  let y = ground0(x, z);
  for (const q of PADS) {
    if ((x - q.x) ** 2 + (z - q.z) ** 2 > (q.R + q.reach) ** 2) continue;
    const d = q.sdf(x, z); if (d > q.reach) continue;
    const n = vnoise(x * 0.3 + q.k, z * 0.3 - q.k), road = sm(4, 9, roadDist(x, z));
    const bank = -0.05 + (0.25 + 0.7 * n) * sm(-0.2, 1.1, d) * sm(6 + 3 * n, 1.4, d) * road;
    y = lerp(y, q.P + bank, d < 4 ? 1 : sm(q.reach, 4, d));
  }
  for (const q of PONDS) {
    const e = pondE(q, x, z); if (e > 2.4) continue;
    q.level ??= ground0(q.p.x, q.p.z) + 0.3;
    y = lerp(y, q.level, sm(2.4, 1.35, e));
    y = lerp(y, q.level - 1.6, sm(1.0, 0.7, e));
  }
  const ex = Math.max(Math.abs(x - TANK.x) - TANK.hx, Math.abs(z - TANK.z) - TANK.hz);   // distance outside the tank's edge
  if (ex < 9) {
    TANK.level ??= ground0(TANK.x, TANK.z) + 0.25;
    y = lerp(y, TANK.level, sm(9, 3, ex));
    if (ex < 0.5) y = TANK.level - 6;
  }
  const fe = Math.max(Math.abs(x - FIELD.x) - FIELD.hx, Math.abs(z - FIELD.z) - FIELD.hz);   // the rice fields lie level, cut into the meadow
  if (fe < 9) { FIELD.level ??= ground0(FIELD.x, FIELD.z) - 0.3; y = lerp(y, FIELD.level, sm(9, 0.5, fe)); }
  const dh = Math.hypot(x - HAMLET.x, z - HAMLET.z);                                // and the yard is trodden nearly flat
  if (dh < HAMLET.r + 10) { HAMLET.level ??= ground0(HAMLET.x, HAMLET.z); y = lerp(y, HAMLET.level, 0.85 * sm(HAMLET.r + 10, HAMLET.r - 6, dh)); }
  return wayGround(x, z, y);
}
let ground = groundA;
// The meadow is not a lawn: long low swells, and on them hummocks and hollows a few metres across.
// The hummocks smooth out along the path, which feet have worn level, and round the foot of the temple hill.
function bumps(x, z, d) {
  let y = 3.2 * (fbm(x * 0.0085 + 41, z * 0.0085 + 13, 3) - 0.5);
  const small = 0.9 * (vnoise(x * 0.055 + 7, z * 0.055 + 3) - 0.5) + 0.45 * (vnoise(x * 0.11 + 19, z * 0.11 + 5) - 0.5) + 0.5 * Math.max(0, vnoise(x * 0.035 + 2, z * 0.035 + 8) - 0.62);
  return (y + small * sm(4, 12, roadDist(x, z))) * sm(78, 118, d);
}
// The temple hill: a granite dome, as the hills round Hampi are. Round its sides and back the outline
// is lobed and the slope breaks into uneven ledges where sheets of rock have peeled away; in front,
// where the terrace and the stairs are, it keeps its old smooth shape so they still fit it. Two lower
// crags behind it make it the top of a rocky ridge rather than a mound standing alone in the meadow.
function hillH(x, z) {
  const lx = x - HX, lz = z - HZ, d = Math.hypot(lx, lz);
  if (d > 150) return 0;
  const a = Math.atan2(lx, lz), side = sm(0.72, 1.05, Math.abs(a));             // 0 in front, 1 round the sides and back
  const lobe = 1 + side * (0.1 * Math.sin(3 * a + 0.7) + 0.06 * Math.sin(5 * a + 2.1) + 0.14 * (vnoise(lx * 0.03 + 4, lz * 0.03 + 9) - 0.5));
  const de = d / lobe;
  let h = 40 * sm(76, 24, de);
  const ledge = side * sm(27, 34, de) * sm(80, 62, de) * sm(0.3, 0.6, vnoise(lx * 0.05 + 2, lz * 0.05 + 6));
  const k = h / 7, f = k - Math.floor(k);
  h += ledge * 7 * 0.8 * (sm(0.2, 0.8, f) - f);                                  // flat shelves with short steep steps between
  h += 24 * sm(46, 9, Math.hypot(lx + 54, lz + 40) * (1 + 0.3 * (vnoise(lx * 0.04 + 1, lz * 0.04 + 3) - 0.5)));   // the crag behind, to the west
  h += 15 * sm(36, 8, Math.hypot(lx - 48, lz + 54) * (1 + 0.3 * (vnoise(lx * 0.04 + 7, lz * 0.04 + 5) - 0.5)));   // and a lower one to the east
  return h;
}
// How bare the granite is at a point on the hill (0 to 1): in broad sheets, mostly where the ground is steep.
function graniteAt(x, z, slope = 0.25) {
  return sm(0.5, 0.68, fbm(x * 0.035 + 13, z * 0.035 + 2, 3) * 0.7 + slope * 1.1);
}
function ground0(x, z) {
  const d = Math.hypot(x - HX, z - HZ);
  let y = 1.6 + 0.9 * Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017) + 0.6 * Math.sin(x * 0.05 + z * 0.043);
  y += hillH(x, z);                                   // temple hill, flat on top
  y += bumps(x, z, d);
  for (const [rx, rz, rr, rh] of RISES) y += rh * sm(rr, rr * 0.25, Math.hypot(x - rx, z - rz));
  const r = Math.hypot(x * 0.9, z), b = bankX(z);
  if (r > 300) {                                      // the valley rim: broken foothills, not a smooth bowl
    // They rise ever more steeply, then level off into a broken upland about 300 m up, so the far corners of
    // the ground do not climb into walls 500 to 750 m high that end in a sheer cut (until 12 December they did,
    // seen at the right of the hill view and the top right of the whole-valley view).
    const rise = (r - 300) * (r - 300) * 0.0016 * (0.55 + 0.9 * fbm(x * 0.0045 + 9, z * 0.0045 + 4, 3));
    let rim = rise < 200 ? rise : 200 + 100 * Math.tanh((rise - 200) / 100);
    rim += sm(300, 400, r) * 26 * (fbm(x * 0.016, z * 0.016) - 0.47);
    let rg = 0, ra = 1, rf = 0.011;                   // ridges and gullies, so the slopes are not one smooth sheet
    for (let k = 0; k < 4; k++) { rg += ra * (1 - Math.abs(vnoise(x * rf + 31, z * rf + 17) * 2 - 1)) ** 2; ra *= 0.5; rf *= 2.1; }
    rim += sm(310, 430, r) * 34 * (rg - 0.55);
    // Where the river runs between them they climb from its banks at about 66 degrees, so its way out is a
    // steep gorge rather than a slot between sheer walls, its walls carved by the same ridges and gullies as the
    // slopes above (24 m up and down, so the sunlit wall is not one smooth slab). A gentler gorge was tried: it
    // had to be so wide that it lowered the green foothills at the edge of the hill view, and laid bare the rocky
    // foot of a snow peak behind them. (Until 12 December this held only past the head of the valley; where it
    // began the foothills dropped 120 m in one step, whose shadowed foot showed as black notches in the
    // whole-valley and hill views, and above it the river ran between sheer banks up to 75 m high.)
    const gd = Math.max(b - 6 - x, x - b - 62, 0), t = rim - (6 + 2.2 * gd + sm(0, 25, gd) * 24 * (rg - 0.55));
    y += rim - (t > 0 ? t + 8 * Math.log1p(Math.exp(-t / 8)) : 8 * Math.log1p(Math.exp(t / 8)));   // the lesser of the two, rounded off
  }
  if (x > b - 6) {                                    // river bed
    const into = sm(b - 6, b + 8, x) * (1 - sm(b + 46, b + 62, x));
    y = lerp(y, -5, into);
  }
  return y;
}

for (const s of STOPS) {
  const to = s.seatsTo ? { x: s.seatsTo[0], z: s.seatsTo[1] } : nearestOnRoad(s.at[0], s.at[1]);
  s.face = s.gate ? 0 : Math.atan2(to.x - s.at[0], to.z - s.at[1]);   // front of the model looks at the path (the theatre's seats at the hill)
  PADS.push(s.pad = padOf(s));
}

// ---------- renderer and scene ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  window.showPlain?.('no3d');                        // no 3D on this device: show the plain page instead
  throw err;
}
// Phones and tablets get a lighter valley: fewer plants, a smaller shadow map and a lower pixel
// density, so it stays smooth. ?lite=1 or ?lite=0 in the address forces it either way.
const liteQ = new URLSearchParams(location.search).get('lite');
const LITE = liteQ ? liteQ === '1' : matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
// The picture is drawn within a budget of pixels, so a big or very sharp screen is not four times the work
// (a 2880 by 1800 laptop screen was 5.2 million pixels a frame, each through the whole film finish).
const BUDGET = LITE ? 1.7e6 : 3.2e6;
const baseRatio = () => Math.max(1, Math.min(devicePixelRatio, LITE ? 1.5 : 2, Math.sqrt(BUDGET / (innerWidth * innerHeight))));
let SCALE = 1;                                          // lowered by the governor (see the frame loop) when frames come slowly
renderer.setPixelRatio(baseRatio());
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;         // soft-edged in this version of three.js (the 'soft' kind is gone)
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.3;

const scene = new THREE.Scene();
// One evening for the whole valley: a low warm sun, a real sky, and the sky's own
// light reflected onto every model so shaded stone never goes black.
const SUN = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 12), THREE.MathUtils.degToRad(-64));
// ---------- the evening air ----------
// The air itself catches the low sun: the far haze glows gold toward the sun and turns a cool grey away
// from it, and a thin mist lies along the valley floor, thickest in the hollows and over the river,
// drifting slowly in banks and lit gold where the sun shines through it. It replaces three.js's shared
// haze step, so every surface, the water and its reflections all stand in the same air.
const AIR = { y0: 0, h: 8, a: 0.0032 };               // the mist: floor level, metres for it to thin to a third, density at the floor
{
  const v3 = (v) => `vec3(${v.x.toFixed(4)}, ${v.y.toFixed(4)}, ${v.z.toFixed(4)})`, f = (x) => x.toFixed(5);
  THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth;\nvarying vec3 vAirW;\n#endif';
  THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogDepth = - mvPosition.z;\nvAirW = (mvPosition.xyz - viewMatrix[3].xyz) * mat3(viewMatrix);\n#endif';   // back to world space
  THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
uniform vec3 fogColor; varying float vFogDepth; varying vec3 vAirW;
#ifdef FOG_EXP2
uniform float fogDensity;
#else
uniform float fogNear; uniform float fogFar;
#endif
float airHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float airNoise(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u);
  return mix(mix(airHash(i), airHash(i + vec2(1.0, 0.0)), u.x), mix(airHash(i + vec2(0.0, 1.0)), airHash(i + vec2(1.0, 1.0)), u.x), u.y); }
vec3 airMix(vec3 col, float haze) {
  vec3 d = vAirW - cameraPosition; float t = length(d); vec3 rd = d / max(t, 0.001);
  float c = max(dot(rd, ${v3(SUN)}), 0.0), away = max(-dot(rd, ${v3(SUN)}), 0.0);
  vec3 air = fogColor * (0.9 + 0.3 * pow(c, 5.0) + 0.45 * pow(c, 24.0)) * mix(vec3(1.0), vec3(0.86, 0.92, 1.08), away);
  // the mist along this line of sight: its density falls away with height above the valley floor
  float cy = max(cameraPosition.y, ${f(AIR.y0 - 2)});                    // (a reflection's camera stands below the water)
  float e0 = exp(-(cy - ${f(AIR.y0)}) / ${f(AIR.h)}), e1 = exp(-(vAirW.y - ${f(AIR.y0)}) / ${f(AIR.h)}), dy = vAirW.y - cy;
  float od = ${f(AIR.a)} * t * (abs(dy) < 0.05 ? e0 : (e0 - e1) * ${f(AIR.h)} / dy);
  if (od > 0.002) {
    float ph = fract(fogNear) * 6.2831853;            // the drift's slow clock rides in the fraction of the haze's start distance (see the frame loop)
    vec2 q = mix(cameraPosition.xz, vAirW.xz, 0.7);
    float n = airNoise(q / 110.0 + vec2(cos(ph), sin(ph)) * 0.6) * 0.65 + airNoise(q / 37.0 - vec2(sin(ph), cos(ph)) * 1.3) * 0.35;
    od *= mix(0.25, 1.5, smoothstep(0.25, 0.75, n));    // banks and clear lanes (1.9 at the thickest until 24 December)
  }
  vec3 mc = mix(vec3(dot(air, vec3(0.2126, 0.7152, 0.0722))), air, 0.8) * 1.12 * (1.0 + 0.6 * pow(c, 8.0));   // paler than the haze, and bright against the sun
  float mk = 1.0 - exp(-od); mk *= 1.0 - 0.42 * mk;   // the mist never whites a far slope out: at its thickest 0.58 of it shows (24 December).
  // Until then a far hillside went almost white behind the dark trees of a nearer one, and read as a ragged tear across the picture (Rollingstone).
  col = mix(col, mc, mk);
  return mix(col, air, haze);
}
#endif`;
  THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
#ifdef FOG_EXP2
float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
#else
float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
#endif
gl_FragColor.rgb = airMix(gl_FragColor.rgb, fogFactor);
#endif`;
}
const SKY_CLOCK = { value: 0 };                           // seconds, for the clouds that pass (set every frame)
{
  // Visible sky: a photographed evening sky (CC0, Poly Haven "evening road 01", clouds only), turned so
  // its sun sits where our sun is, fading into the warm haze at the horizon so the hills melt into it.
  // Its light (the photograph shrunk and blurred, wrapping round its seam, its top and bottom rows carried on)
  // is worked out here as the photograph arrives, in half floats, so it changes smoothly. Until 12 December it
  // came as a picture file, in steps of 1/256 squeezed into blocks: looking up into the sky, the glow round the
  // sun showed in rings and squares.
  const base = { value: new THREE.DataTexture(new Uint16Array([0x3c00, 0x3c00, 0x3c00, 0x3c00]), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType) };
  base.value.needsUpdate = true;
  const skyLight = (img, W = 512, H = 137, r = 11) => {      // three boxes of 2r+1 each way: about a Gaussian blur of r (8 degrees)
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const cx = cv.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(img, 0, 0, W, H);
    const px = cx.getImageData(0, 0, W, H).data, N = W * H, w = 2 * r + 1;
    let a = new Float32Array(N * 3), b = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) a[i * 3 + c] = px[i * 4 + c] / 255;
    const wrap = new Int32Array(W + 2 * r + 2), clampY = new Int32Array(H + 2 * r + 2);   // index k sits at k + r + 1
    for (let k = -r - 1; k <= W + r; k++) wrap[k + r + 1] = ((k % W) + W) % W;          // round the seam
    for (let k = -r - 1; k <= H + r; k++) clampY[k + r + 1] = Math.min(H - 1, Math.max(0, k));   // the top and bottom rows carried on
    for (let pass = 0; pass < 6; pass++) {
      const across = pass < 3, n = across ? W : H, ix = across ? wrap : clampY, step = across ? 1 : W;
      for (let L = 0; L < (across ? H : W); L++) for (let c = 0, o = across ? L * W : L; c < 3; c++) {
        let acc = 0; for (let k = -r; k <= r; k++) acc += a[(o + ix[k + r + 1] * step) * 3 + c];
        for (let k = 0; k < n; k++) { b[(o + k * step) * 3 + c] = acc / w; acc += a[(o + ix[k + 2 * r + 2] * step) * 3 + c] - a[(o + ix[k + 1] * step) * 3 + c]; }
      }
      [a, b] = [b, a];
    }
    const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), d = new Uint16Array(N * 4);
    for (let i = 0; i < N; i++) { for (let c = 0; c < 3; c++) d[i * 4 + c] = THREE.DataUtils.toHalfFloat(lin(a[i * 3 + c])); d[i * 4 + 3] = 0x3c00; }
    const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
    t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    return t;
  };
  const skyT = new THREE.TextureLoader().load('tex/sky.webp', (t) => { base.value = skyLight(t.image); });
  skyT.colorSpace = THREE.SRGBColorSpace; skyT.flipY = false; skyT.wrapS = THREE.RepeatWrapping; skyT.generateMipmaps = false; skyT.minFilter = THREE.LinearFilter;
  // The clouds pass. The photograph is split in two: its light (the same picture blurred, so the glow round
  // the sun and the gold of the horizon stay where they are) and its clouds (the picture divided by its light).
  // The clouds turn slowly about the zenith, once round in 50 minutes, so they pass across the sky and each
  // takes the light of the sky it moves into, while the photograph's top stays overhead. Moved by nothing but
  // the clock, so a still frame stays still. (Until 12 December they were laid on a layer 2.5 km up and carried
  // along it by a wind, two copies taking turns: within minutes the wind dragged the photograph's top, stretched
  // thin round its pole, down to 25 degrees above the horizon as a grey smear ringed with steps, and for half a
  // minute in every five and a half, while one copy gave way to the other, the whole sky went soft and grey.)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2600, 64, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sky: { value: skyT }, base, sun: { value: SUN }, off: { value: 0.607 - Math.atan2(SUN.x, SUN.z) / (Math.PI * 2) },
      hz: { value: new THREE.Color(0xe6ecee) }, glow: { value: new THREE.Color(0xffdcae) }, time: SKY_CLOCK },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.0)).xyww; }',
    fragmentShader: `varying vec3 d; uniform sampler2D sky, base; uniform vec3 sun, hz, glow; uniform float off, time;
      vec2 at(vec3 n) { float el = asin(clamp(n.y, -1.0, 1.0));                          // the image runs from the zenith to 6 degrees below the horizon
        return vec2(atan(n.x, n.z) / 6.2831853 + off, clamp((1.5707963 - el) / 1.6755161, 0.0, 0.999)); }
      // The photograph, smoothed where it is smooth: it is stored in steps of 1/256, and graded up the steps show
      // in open sky as rings. Four samples 8 to 20 texels off, turned at random from pixel to pixel, are averaged
      // wherever each opposite pair of them averages out to the middle within a few steps: a steady slope of light
      // passes, a cloud's edge does not and keeps its sharpness. (Until 12 December each sample was held to the
      // middle itself, and on the slopes of light round the sun the test failed and left the rings in place.)
      vec3 photo(vec2 uv) {
        vec3 c = texture2D(sky, uv).rgb;
        float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), a = 6.2831853 * g;
        vec2 o = vec2(cos(a), sin(a)) * (8.0 + 12.0 * fract(g * 7.31)), px = vec2(1.0 / 4096.0, 1.0 / 1092.0);
        vec3 s1 = texture2D(sky, uv + o * px).rgb, s2 = texture2D(sky, uv - o * px).rgb, s3 = texture2D(sky, uv + vec2(-o.y, o.x) * px).rgb, s4 = texture2D(sky, uv - vec2(-o.y, o.x) * px).rgb;
        vec3 d = max(abs(0.5 * (s1 + s2) - c), abs(0.5 * (s3 + s4) - c));
        float flat1 = step(max(d.r, max(d.g, d.b)), 0.03 * dot(c, vec3(0.3333)) + 0.002);
        return mix(c, (s1 + s2 + s3 + s4) * 0.25, flat1); }
      vec3 clouds(vec3 n) { vec2 uv = at(n); uv.x += fract(time * 0.12 / 360.0);           // the clouds seen along n, turned 0.12 degrees a second
        return photo(uv) / max(texture2D(base, uv).rgb, vec3(0.004)); }
      void main(){ vec3 n = normalize(d);
        // the evening's colours: the clouds given more body, gold low down and toward the sun, a dusk blue above;
        // the faces of the clouds that catch the sun warm (peach away from it, gold toward it), their undersides slate
        vec3 kk = pow(max(clouds(n), 0.0), vec3(1.3)), c = texture2D(base, at(n)).rgb * kk * 2.2;
        float e = smoothstep(0.04, 0.42, max(n.y, 0.0)), s0 = max(dot(n, sun), 0.0);
        c *= mix(vec3(1.16, 1.02, 0.9), vec3(0.84, 0.97, 1.16) * 0.95, e * (1.0 - 0.6 * pow(s0, 3.0)));   // 18 December: the logo film's sky, pale and blue, not amber
        float lum = dot(kk, vec3(0.3333)), lit = smoothstep(1.0, 1.35, lum), under = smoothstep(1.0, 0.75, lum);
        c *= mix(vec3(1.0), mix(vec3(1.08, 1.0, 0.98), vec3(1.16, 1.03, 0.88), s0), lit * (1.0 - e * 0.3));
        c *= mix(vec3(1.0), vec3(0.86, 0.84, 0.98), under);
        c = max(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.18 - 0.12 * e), 0.0);
        float h = max(n.y, 0.0), s = max(dot(n, sun), 0.0);
        vec3 haze = hz * (0.9 + 0.4 * pow(s, 4.0));
        c = mix(haze, c, smoothstep(0.0, 0.13, h + 0.015));
        c += glow * (0.35 * pow(s, 24.0) + 1.2 * pow(s, 300.0));
        gl_FragColor = vec4(c, 0.0);   // alpha 0 marks open sky for the sun shafts (24 December); nothing else reads it
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  // The sky is drawn round whichever camera looks at it, as if endlessly far off: behind everything, and after
  // everything, so only the part that shows is drawn. (Until 12 December it stood round the middle of the valley:
  // from the whole-valley view on a phone, a kilometre out, its far side lay beyond the camera's reach and a black
  // hole opened over the mountains, and seen from away from the middle its sun glow sat off the true sun.)
  sky.frustumCulled = false; sky.renderOrder = 2;
  sky.onBeforeRender = (r, s, cam) => sky.matrixWorld.copyPosition(cam.matrixWorld);
  scene.add(sky);
  // Reflected sky light comes from a plain painted dome (blue above, warm at the horizon,
  // a glow toward the sun, earth below) so its brightness is under control.
  const dome = new THREE.SphereGeometry(100, 32, 16), dp = dome.attributes.position, dcol = new Float32Array(dp.count * 3);
  const zen = new THREE.Color(0x7f9fd0), hor = new THREE.Color(0xeeeae0), glow = new THREE.Color(0xffdcae), earth = new THREE.Color(0x414a2e), c = new THREE.Color(), v = new THREE.Vector3();
  for (let i = 0; i < dp.count; i++) {
    v.fromBufferAttribute(dp, i).normalize();
    if (v.y < 0) c.copy(hor).lerp(earth, sm(0, -0.25, v.y));
    else c.copy(hor).lerp(zen, sm(0, 0.6, v.y));
    c.lerp(glow, 0.8 * sm(0.75, 1, v.dot(SUN)));
    dcol.set([c.r, c.g, c.b], i * 3);
  }
  dome.setAttribute('color', new THREE.BufferAttribute(dcol, 3));
  const env = new THREE.Scene(); let lit = null;
  env.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const bake = () => { const pm = new THREE.PMREMGenerator(renderer); lit?.dispose(); lit = pm.fromScene(env, 0.02); scene.environment = lit.texture; pm.dispose(); };
  bake(); scene.environmentIntensity = 0.9;
  // A phone's graphics card can drop the page's drawing context, when memory runs short or the page comes back from
  // the background. Three puts everything back from the page's own copies, but this light was painted on the card
  // and exists nowhere else, so it is painted again. (Until 13 December it was not: after such a drop the monuments
  // lost their sky light, and the valley came back about a fifth darker and duller for the rest of the visit.)
  canvas.addEventListener('webglcontextrestored', () => setTimeout(bake));
}
scene.fog = new THREE.Fog(0xd3dde0, 380, 1750);              // the logo film's pale, airy haze
const camera = new THREE.PerspectiveCamera(42, 1, 1, 3000);

scene.add(new THREE.HemisphereLight(0xe8e2d6, 0x7a7048, 0.95));
const sun = new THREE.DirectionalLight(0xffd6a0, 3.2);   // white gold, as in the logo film (amber until 18 December)
sun.position.copy(SUN).multiplyScalar(520);
sun.castShadow = true;
sun.shadow.mapSize.set(LITE ? 2048 : 4096, LITE ? 2048 : 4096);
Object.assign(sun.shadow.camera, { left: -380, right: 380, top: 380, bottom: -380, near: 50, far: 1200 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.6;
scene.add(sun, sun.target);

const mats = new Map();
function mat(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, ...o }));
  return mats.get(k);
}
// Lay a texture at one real size on every face of a hand-built shape (TILE metres per repeat),
// choosing the flat projection that faces each surface.
const TILE = 5;
function blockUV(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));   // one projection per triangle
    for (let j = i; j < i + 3; j++) {
      const x = p.getX(j), y = p.getY(j), z = p.getZ(j);
      if (ay >= ax && ay >= az) { uv[j * 2] = x / TILE; uv[j * 2 + 1] = z / TILE; }
      else if (ax >= az) { uv[j * 2] = z / TILE; uv[j * 2 + 1] = y / TILE; }
      else { uv[j * 2] = x / TILE; uv[j * 2 + 1] = y / TILE; }
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
function add(parent, geo, material, x = 0, y = 0, z = 0) {
  if (material.userData.blocks) { const smooth = geo.type === 'LatheGeometry' && !material.flatShading; const nrm = smooth ? geo.toNonIndexed().attributes.normal : null; geo = blockUV(geo); if (nrm) geo.setAttribute('normal', nrm); }
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
const box = (p, w, h, d, m, x, y, z) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z);
const cyl = (p, rt, rb, h, m, x, y, z, seg = 24) => add(p, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);

// photo textures (generated once, stored in tex/)
const TL = new THREE.TextureLoader();
function tex(name, rx = 1, ry = 1) {
  const t = TL.load('tex/' + name + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
// The film's posters (600 x 935), in a dark bronze frame, lit a little from within so they read at dusk.
const POSTERS = ['media/poster-1.jpg', 'media/poster-2.jpg', 'media/poster-3.jpg'];
const THEATRE_POSTER = { w: 3.2, x: 14, z: -6, turn: 0.35 };
const posterMats = new Map(), frameMat = new THREE.MeshStandardMaterial({ color: 0x2b241c, metalness: 0.6, roughness: 0.45 });
function poster(g, file, w, x, y, z, ry) {
  if (!posterMats.has(file)) { const t = TL.load(file); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    posterMats.set(file, new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.32, roughness: 0.6 })); }
  const h = w * 935 / 600, f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = ry; g.add(f);
  box(f, w + 0.3, h + 0.3, 0.08, frameMat, 0, 0, -0.02).castShadow = false;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), posterMats.get(file)); m.position.z = 0.03; m.receiveShadow = true; f.add(m);
  return f;
}
// The theatre's screen (set when the theatre is built) and the trailer that plays on it at stop 4.
const SCREEN = { mat: null, card: null, video: null, tex: null, sound: false };
// dressed stone for everything built by hand: the block-wall photo, tinted per monument
const stones = new Map();
function stone(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!stones.has(k)) { const m = seated(new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0, envMapIntensity: 0.9, map: stone.map ??= tex('blocks'), ...o })); m.userData.blocks = true; stones.set(k, m); }
  return stones.get(k);
}
// small ripples for all water, drawn once and slid slowly by the breeze
const ripple = (() => {
  const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
  const cx = cv.getContext('2d'), id = cx.createImageData(n, n);
  const waves = []; for (let i = 0; i < 22; i++) { const kx = Math.round((hash(i, 40) - 0.5) * 22), ky = Math.round((hash(i, 41) - 0.5) * 22) || 3; waves.push([kx, ky, hash(i, 42) * 6.283, 1 / (1 + Math.hypot(kx, ky))]); }
  const hgt = (x, y) => { let t = 0; for (const [kx, ky, ph, am] of waves) t += am * Math.sin((kx * x + ky * y) * 6.283 / n + ph); return t; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = hgt(x + 1, y) - hgt(x - 1, y), dy = hgt(x, y + 1) - hgt(x, y - 1);
    id.data.set([128 + dx * 300, 128 + dy * 300, 255, 255], (y * n + x) * 4);
  }
  cx.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
})();
const waterM = (color, rx, ry, env = 1.6) => { const nm = ripple.clone(); nm.repeat.set(rx, ry); nm.needsUpdate = true; waterM.all.push(nm);
  return new THREE.MeshStandardMaterial({ color, roughness: 0.08, metalness: 0.5, envMapIntensity: env, normalMap: nm, normalScale: new THREE.Vector2(0.22, 0.22) }); };
waterM.all = [];
// Water that lives: ripples in two sizes crossing each other, and the low sun glittering on them, a
// sharp sparkle wherever a ripple turns the sun's reflection straight at the camera and a soft path of
// light beneath it. A mirror (only on the two small waters the camera comes close to) puts the valley
// itself in the water, broken by the same ripples, in place of the sky's light.
const mirrors = [];
// o.body gives the water its own colour, the aqua of clear water seen from above: deep in the middle,
// paler where it shoals toward the edge. kind 'oval' (a pond: at = centre x, z, cos and sin of its turn;
// r = its half-length and half-width), 'box' (the tank: at = centre, r = half-sizes) or 'river'.
const SHOAL = {
  oval: 'vec2 d = vWW.xz - uShA.xy; float e = pow((d.x * uShA.z + d.y * uShA.w) / uShR.x, 2.0) + pow((d.y * uShA.z - d.x * uShA.w) / uShR.y, 2.0); return smoothstep(0.3, 1.0, e);',
  box: 'vec2 d = abs(vWW.xz - uShA.xy) / uShR; return smoothstep(0.5, 1.0, max(d.x, d.y));',
  river: 'return smoothstep(16.0, 28.0, abs(vWW.x - rivC(vWW.z) - 5.5));',
};
const AQUA = { deep: 0x0d5560, shallow: 0x4a9e9c, glow: 0.075 }, RIVER_AQUA = { deep: 0x0a3d48, shallow: 0x1f6c74, glow: 0.06, kind: 'river' };
const AQUA_DEEP = { deep: 0x083b44, shallow: 0x226a6b, glow: 0.05 };   // a water without a mirror shows more of its own colour, so it is given less of it
function waterFx(m, o = {}) {
  const inner = m.onBeforeCompile, glint = o.glint ?? 1, B = o.body;
  m.onBeforeCompile = (sh, r) => {
    inner.call(m, sh, r);
    sh.uniforms.uT = wind; sh.uniforms.uSun = { value: SUN };
    if (B) Object.assign(sh.uniforms, { uDeep: { value: new THREE.Color(B.deep) }, uShal: { value: new THREE.Color(B.shallow) }, uShA: { value: B.at ?? new THREE.Vector4() }, uShR: { value: B.r ?? new THREE.Vector2(1, 1) } });
    if (o.mirror) { sh.uniforms.tMirror = { value: o.mirror.tex }; sh.uniforms.mirrorM = { value: o.mirror.tm }; sh.uniforms.uMirror = o.mirror.on; }
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWW;' + (o.mirror ? '\nuniform mat4 mirrorM; varying vec4 vMir;' : ''))
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWW = (modelMatrix * vec4(transformed, 1.0)).xyz;' + (o.mirror ? '\n vMir = mirrorM * vec4(transformed, 1.0);' : ''));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWW; uniform float uT; uniform vec3 uSun;${o.mirror ? '\n      uniform sampler2D tMirror; uniform float uMirror; varying vec4 vMir;' : ''}
      float wh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float wn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(wh(i), wh(i + vec2(1.0, 0.0)), f.x), mix(wh(i + vec2(0.0, 1.0)), wh(i + vec2(1.0, 1.0)), f.x), f.y); }${B ? `
      uniform vec3 uDeep, uShal; uniform vec4 uShA; uniform vec2 uShR; vec3 bodyC;` : ''}`)
      .replace('#include <color_fragment>', B ? `#include <color_fragment>
      bodyC = mix(uDeep, uShal, shoal()) * (0.86 + 0.28 * wn(vWW.xz * 0.19)); diffuseColor.rgb = bodyC;` : '#include <color_fragment>')
      .replace('void main() {', B ? `float shoal() { ${SHOAL[B.kind]} }\nvoid main() {` : 'void main() {')
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;',
        'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz + texture2D( normalMap, vNormalMapUv * 2.37 + vec2(0.31, 0.77) + uT * vec2(-0.017, 0.011) ).xyz - 1.0;'))
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>' + (o.mirror ? `
      { vec3 nm = inverseTransformDirection(normal, viewMatrix);
        vec4 mc = vMir; mc.xy += nm.xz * ${(o.mirror.bend ?? 0.05).toFixed(3)} * mc.w;
        vec3 mr = texture2DProj(tMirror, mc).rgb * 1.8; mr /= 1.0 + max(mr.r, max(mr.g, mr.b)) * 0.35;   // the bright sky eased, so it never burns out
        // with the mirror off (the camera too far off to draw it), low in the water lie the dark trees and hills, as
        // in the waters without one (until 12 December it held the open sky: from stop 4 the rice fields were white sheets)
        vec3 rr = reflect(normalize(vWW - cameraPosition), normalize(nm));
        radiance = mix(radiance * mix(mix(0.2, 1.0, smoothstep(0.1, 0.55, rr.y)), 1.0, uMirror), mr, uMirror${o.mirror.fade ? ' * (' + o.mirror.fade + ')' : ''}); }` : `
      { vec3 rr = reflect(normalize(vWW - cameraPosition), normalize(inverseTransformDirection(normal, viewMatrix)));
        radiance *= mix(0.2, 1.0, smoothstep(0.1, 0.55, rr.y));${B ? `
        radiance *= vec3(0.62, 1.0, 1.06);` : ''} }   // without a mirror: low in the water lie the dark trees and hills, not the bright sky (and the sky in it takes the water's aqua)
`))
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 nW = normalize(inverseTransformDirection(normal, viewMatrix));
        vec3 rW = reflect(normalize(vWW - cameraPosition), nW);
        float s = max(dot(rW, uSun), 0.0);
        float tw = wn(vWW.xz * 2.1 + uT * vec2(0.7, -0.4)) * wn(vWW.xz * 5.3 - uT * vec2(0.3, 0.9));
        float g = pow(s, 900.0) * 22.0 * smoothstep(0.34, 0.6, tw) + pow(s, 90.0) * 0.12;
        // away from the sun the ripples still catch the bright sky low over the hills: small sparks that come and go
        float tk = wn(vWW.xz * 3.7 + uT * vec2(1.3, 0.4)) * wn(vWW.xz * 9.1 - uT * vec2(0.6, 1.7));
        float gust = smoothstep(0.45, 0.8, wn(vWW.xz * 0.06 + uT * vec2(0.05, 0.03)));   // the breeze roughens the water in passing patches
        float fr = pow(1.0 - clamp(dot(nW, normalize(cameraPosition - vWW)), 0.0, 1.0), 3.0);
        g += smoothstep(0.6, 0.75, tk) * gust * fr * smoothstep(-0.02, 0.06, rW.y) * 0.5;
        reflectedLight.directSpecular *= 0.1;   // the sun's one smooth highlight would bloom into a white blob: it is broken into the glitter above instead
        totalEmissiveRadiance += vec3(1.0, 0.76, 0.5) * g * ${glint.toFixed(2)};${B ? `
        totalEmissiveRadiance += bodyC * ${(B.glow ?? 0.12).toFixed(3)} * (1.0 - fr);   // light scattered back up out of the clear water
       ` : ''} }${o.rice ? `
      // o.rice: from where the young rice standing in the water is no longer drawn, the water takes its green
      // instead, more of it the lower the eye (seen low across, the rows hide the water between them). Until
      // 12 December the far flooded fields were bare water: white sheets from stop 4, slate blue from above.
      { float cv = smoothstep(${o.rice[0].toFixed(1)}, ${o.rice[1].toFixed(1)}, length(vWW - cameraPosition)) * mix(0.4, 0.85, pow(1.0 - abs(normalize(cameraPosition - vWW).y), 3.0));
        vec3 al = vec3(0.05, 0.13, 0.01) / max(material.diffuseColor, vec3(0.004));
        reflectedLight.directDiffuse *= mix(vec3(1.0), al, cv); reflectedLight.indirectDiffuse *= mix(vec3(1.0), al, cv);
        reflectedLight.directSpecular *= 1.0 - cv; reflectedLight.indirectSpecular *= 1.0 - cv; totalEmissiveRadiance *= 1.0 - cv; }` : ''}`);
  };
  const key = m.customProgramCacheKey;
  m.customProgramCacheKey = () => key.call(m) + 'water' + (o.key ?? '') + (o.mirror ? 'm' : '') + glint + (B ? B.kind + B.glow : '');   // the source differs per water, so must the key
  return m;
}
// A flat water that reflects the valley: the reflection is drawn from below the surface, at half size,
// only while the camera is near enough to see it (further off the water takes the sky's light instead).
// The grass is too fine to show in a reflection: it is kept on a layer of its own that the mirrors skip.
const NO_MIRROR = 3;
camera.layers.enable(NO_MIRROR);
// more.lite: on phones (LITE) a water has no mirror unless it gives one here, a narrower picture to reflect
// into (the rice fields before stop 2 do: holding the tower is what they are in its shot for)
function mirrorWater(geo, material, at, key, near = 260, bend, more = {}) {
  const { lite, ...fx } = more;
  if (LITE && !lite) { waterFx(material, { key, ...fx }); return new THREE.Mesh(geo, material); }
  const w = LITE ? lite : 960, h = Math.round(w * innerHeight / innerWidth);
  const rf = new Reflector(geo, { textureWidth: w, textureHeight: h, clipBias: 0.003, multisample: 0 });
  rf.getReflectionCamera(camera).layers.disable(NO_MIRROR);
  const tm = rf.material.uniforms.textureMatrix.value, on = { value: 0 }, draw = rf.onBeforeRender;
  rf.material.dispose(); rf.material = waterFx(material, { key, ...fx, mirror: { tex: rf.getRenderTarget().texture, tm, on, bend, fade: fx.fade } });
  let last = -1;
  rf.onBeforeRender = (r, sc, cam, ...a) => {                  // once a frame, for the main camera only
    if (cam !== camera || r.info.render.frame === last) return;
    last = r.info.render.frame; on.value = cam.position.distanceTo(at) < near ? 1 : 0;
    if (on.value) draw.call(rf, r, sc, cam, ...a);
  };
  mirrors.push(rf); return rf;
}

// Ground surfaces: photographed CC0 sets (Poly Haven) with colour and surface relief, blended by where
// they belong: meadow grass, sun-dried grass, river pebbles, and bare rock on the high slopes. Each is
// laid at two sizes and mixed, so no repeat shows from far away.
function pbr(name, rx = 1, ry = rx) {
  const c = tex(name + '_c', rx, ry), n = TL.load('tex/' + name + '_n.webp');
  n.wrapS = n.wrapT = THREE.RepeatWrapping; n.repeat.set(rx, ry); n.anisotropy = 8;
  return { c, n };
}
const GROUND = { meadow: pbr('g_meadow'), dry: pbr('g_dry'), pebble: pbr('g_pebble'), rock: pbr('g_rock') };
function splatMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, envMapIntensity: 0.8 });
  m.onBeforeCompile = (sh) => {
    for (const k of ['meadow', 'dry', 'pebble', 'rock']) { sh.uniforms['c_' + k] = { value: GROUND[k].c }; sh.uniforms['n_' + k] = { value: GROUND[k].n }; }
    sh.vertexShader = 'attribute vec4 splat; varying vec4 vSplat; varying vec3 vW, vWN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSplat = splat; vW = (modelMatrix * vec4(position, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    // The four grounds are laid on from above; where the ground steepens (the foothills round the valley) they
    // are laid on from the side as well, weighted by how squarely the slope faces each way, so the grain stays
    // sharp instead of being dragged down the slope in streaks (until 12 December it was from above only).
    sh.fragmentShader = 'uniform sampler2D c_meadow, c_dry, c_pebble, c_rock, n_meadow, n_dry, n_pebble, n_rock; varying vec4 vSplat; varying vec3 vW, vWN;\n' +
      `vec4 two(sampler2D t, vec2 p, float a, float b, float mx){ return mix(texture2D(t, p / a), texture2D(t, p / b + vec2(0.37, 0.71)), mx); }
      vec3 albAt(vec2 p, vec4 w, float mx) { return two(c_meadow, p, 3.2, 13.7, mx).rgb * w.x + two(c_dry, p, 3.6, 15.1, mx).rgb * w.y
                 + two(c_pebble, p, 2.4, 9.3, mx).rgb * w.z + two(c_rock, p, 9.0, 37.0, mx).rgb * w.w; }
      vec3 nrmAt(vec2 p, vec4 w, float mx) { return (two(n_meadow, p, 3.2, 13.7, mx).xyz * w.x + two(n_dry, p, 3.6, 15.1, mx).xyz * w.y
                 + two(n_pebble, p, 2.4, 9.3, mx).xyz * w.z + two(n_rock, p, 9.0, 37.0, mx).xyz * w.w) * 2.0 - 1.0; }\n` + sh.fragmentShader
      .replace('#include <map_fragment>', `
        vec2 gp = vW.xz;
        float mx = clamp(0.5 + 0.9 * (texture2D(c_dry, gp / 211.0).g - 0.45), 0.15, 0.85);   // which of the two sizes shows, varying slowly
        vec4 w = vSplat / max(vSplat.x + vSplat.y + vSplat.z + vSplat.w, 1e-3);
        vec3 tw = pow(abs(normalize(vWN)), vec3(4.0)); tw = max(tw / (tw.x + tw.y + tw.z) - 0.03, 0.0); tw /= tw.x + tw.y + tw.z;   // level ground: from above only
        vec3 alb = albAt(gp, w, mx) * tw.y;
        if (tw.x > 0.0) alb += albAt(vW.zy, w, mx) * tw.x;
        if (tw.z > 0.0) alb += albAt(vW.xy, w, mx) * tw.z;
        vec3 mean = vec3(0.3201, 0.2364, 0.1064) * w.x + vec3(0.4253, 0.3055, 0.2014) * w.y + vec3(0.2322, 0.1962, 0.1554) * w.z + vec3(0.1724, 0.1231, 0.0518) * w.w;
        diffuseColor.rgb *= mix(vec3(1.0), alb / mean, 1.0) * vec3(0.40, 0.45, 0.27);`)
      .replace('#include <normal_fragment_maps>', `
        vec3 tn = nrmAt(gp, w, mx), pert = vec3(tn.x, 0.0, -tn.y) * tw.y;
        if (tw.x > 0.0) { tn = nrmAt(vW.zy, w, mx); pert += vec3(0.0, tn.y, tn.x) * tw.x; }
        if (tw.z > 0.0) { tn = nrmAt(vW.xy, w, mx); pert += vec3(tn.x, tn.y, 0.0) * tw.z; }
        normal = normalize(normal + (viewMatrix * vec4(pert * 0.9, 0.0)).xyz);`);
  };
  m.customProgramCacheKey = () => 'splat';
  return m;
}
// The ground mesh has its points 2.5 m apart over the valley floor, where the camera comes close, and 4 m
// apart out on the hills (a little coarser on phones). Once it is built, everything stands on the mesh
// itself, not on the formula it was made from, so nothing floats where the two differ between points.
const gridAxis = (lo, a, b, hi, fine, coarse) => {
  const v = [], run = (s0, e, st) => { const n = Math.ceil((e - s0) / st - 1e-6); for (let i = 0; i < n; i++) v.push(s0 + (e - s0) * i / n); };
  run(lo, a, coarse); run(a, b, fine); run(b, hi, coarse); v.push(hi); return v;
};
const GX = gridAxis(-750, -300, 260, 750, LITE ? 3.5 : 2.5, LITE ? 5 : 4), GZ = gridAxis(-650, -240, 320, 650, LITE ? 3.5 : 2.5, LITE ? 5 : 4), GH = new Float32Array(GX.length * GZ.length);
function gridCell(a, v) {
  if (v <= a[0]) return [0, 0];
  let lo = 0, hi = a.length - 2; if (v >= a[hi + 1]) return [hi, 1];
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (a[mid] <= v) lo = mid; else hi = mid - 1; }
  return [lo, (v - a[lo]) / (a[lo + 1] - a[lo])];
}
function groundMesh(x, z) {                           // the height of the drawn ground, triangle by triangle
  const [i, u] = gridCell(GX, x), [j, v] = gridCell(GZ, z), w = GX.length, h = (a, b) => GH[(j + b) * w + i + a];
  return u + v <= 1 ? h(0, 0) + (h(1, 0) - h(0, 0)) * u + (h(0, 1) - h(0, 0)) * v : h(1, 1) + (h(0, 1) - h(1, 1)) * (1 - u) + (h(1, 0) - h(1, 1)) * (1 - v);
}
let GROUND_MESH = null;                               // the valley floor, once built (trees darken its colours under them)
// The ground's height as a small texture over the valley floor, so stone can darken where it meets the earth.
const HMAP = { tex: { value: null }, at: { value: new THREE.Vector4(-300, -240, 1 / 560, 1 / 560) } };
function seated(m) {                                  // stone that stands in the earth: damp and moss-stained at the foot
  if (m.userData.seated) return m;
  m.userData.seated = true;
  const inner = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    inner.call(m, sh, r);
    sh.uniforms.uHM = HMAP.tex; sh.uniforms.uHMat = HMAP.at; sh.uniforms.uRimSun = { value: SUN };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSW;').replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
      { vec4 sw = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          sw = instanceMatrix * sw;
        #endif
        vSW = (modelMatrix * sw).xyz; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vSW; uniform sampler2D uHM; uniform vec4 uHMat; uniform vec3 uRimSun;
      float hn(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float sn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hn(i), hn(i + vec2(1.0, 0.0)), f.x), mix(hn(i + vec2(0.0, 1.0)), hn(i + vec2(1.0, 1.0)), f.x), f.y); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 hu = (vSW.xz - uHMat.xy) * uHMat.zw;
        if (hu.x > 0.0 && hu.x < 1.0 && hu.y > 0.0 && hu.y < 1.0) {
          float above = vSW.y - texture2D(uHM, hu).r;                       // metres above the earth under this point
          vec2 q = vSW.xz + vec2(vSW.y * 0.6);
          float n = 0.6 * sn(q * 0.8) + 0.4 * sn(q * 3.3 + 17.0);
          float up = abs(inverseTransformDirection(normal, viewMatrix).y);
          float damp = (1.0 - smoothstep(0.05, 0.55 + 1.25 * n, above)) * mix(1.0, 0.5, up);   // rising damp, its top edge uneven
          vec3 stain = mix(vec3(0.66, 0.64, 0.56), vec3(0.5, 0.56, 0.38), smoothstep(0.5, 0.8, n));   // darker, and green where moss has taken
          diffuseColor.rgb *= mix(vec3(1.0), stain, damp);
          diffuseColor.rgb *= 1.0 - 0.38 * (1.0 - smoothstep(0.0, 0.4, above));   // where the stone meets the earth, little light gets in
        } }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 vW = normalize(cameraPosition - vSW), nW = inverseTransformDirection(normal, viewMatrix);   // looking toward the low sun, the stone's edges catch it: a warm rim
        float rim = pow(1.0 - clamp(dot(nW, vW), 0.0, 1.0), 3.0) * smoothstep(-0.15, 0.6, dot(-vW, uRimSun)) * smoothstep(-0.25, 0.3, dot(nW, uRimSun));
        reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0, 0.7, 0.42) * rim * 1.1; }`);
  };
  m.customProgramCacheKey = () => 'seated';
  return m;
}
{
  const nx = GX.length, nz = GZ.length, pos = new Float32Array(nx * nz * 3), idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const y = groundA(GX[i], GZ[j]); GH[k] = y; pos.set([GX[i], y, GZ[j]], k * 3); }
  for (let j = 0, t = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + nx, c = b + 1, d = a + 1;
    idx.set([a, b, d, b, c, d], t); t += 6;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  ground = groundMesh;
  {
    const N = 256, hd = new Uint16Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) hd[j * N + i] = THREE.DataUtils.toHalfFloat(groundMesh(-300 + 560 * (i + 0.5) / N, -240 + 560 * (j + 0.5) / N));
    const t = new THREE.DataTexture(hd, N, N, THREE.RedFormat, THREE.HalfFloatType);
    t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; HMAP.tex.value = t;
  }
  const p = g.attributes.position, col = new Float32Array(p.count * 3), spl = new Float32Array(p.count * 4), c = new THREE.Color();
  const grass = new THREE.Color(0x5f8436), grass2 = new THREE.Color(0x3f5c28), dry = new THREE.Color(0x98985a), rock = new THREE.Color(0x6c675e), mud = new THREE.Color(0x857659), earth = new THREE.Color(0x9a8462), wood = new THREE.Color(0x3b4a2c), sand = new THREE.Color(0x9c8c6a);
  // granite: a warm pale grey once the ground's tint is on it, and darker where lichen has taken
  const granite = new THREE.Color().setRGB(0.42, 0.33, 0.3), granite2 = new THREE.Color().setRGB(0.3, 0.25, 0.22);
  const damp = new THREE.Color(0x46632b), straw = new THREE.Color(0xb59d5c), lush = new THREE.Color(0x3d6826), trod = new THREE.Color(0x8a6a46);
  const rice = new THREE.Color(0x5e8f2c), paddyMud = new THREE.Color(0x3a3324), tilled = new THREE.Color(0x5a4430), yard = new THREE.Color(0xa8784a);
  const bloom = [0xc8741e, 0xc9a838, 0xc4bfa6, 0xb06a80].map((h) => new THREE.Color(h));   // the wildflowers' colours, faintly, so a drift still reads from far off
  g.computeVertexNormals();
  const nrm = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i), slope = 1 - nrm.getY(i);
    // meadow in uneven patches: damp green, sun-dried gold, with fine mottling between
    const pa = fbm(x * 0.007 + 3, z * 0.007 + 1, 4), pb = fbm(x * 0.035 + 8, z * 0.035 + 2, 3);
    let wm = 1, wd = 0.15 + 1.3 * sm(0.42, 0.72, pa) + 0.4 * sm(0.5, 0.75, pb), wp = 0, wr = 0;
    const bk = bankX(z);
    if (x > bk - 16) { const k = sm(bk - 16, bk - 5, x); wp += 3 * k; wm *= 1 - k; wd *= 1 - k; }   // pebbles and sand along the river
    if (y < 0.4) { const k = sm(0.4, -1.5, y); wp += 2 * k; wm *= 1 - k; }
    const rr = Math.hypot(x * 0.9, z);
    c.copy(grass).lerp(grass2, sm(0.38, 0.68, pb)).lerp(dry, 0.7 * sm(0.44, 0.7, pa)).lerp(straw, 0.4 * sm(0.58, 0.78, pa) * sm(0.4, 0.65, pb));   // sun-dried drifts, straw-gold at their hearts
    // the meadow in fields of colour a few dozen metres across: deep green where it stays moist, straw-gold where it has dried
    const pm = fbm(x * 0.018 + 41, z * 0.018 + 13, 3);
    c.lerp(lush, 0.6 * sm(0.47, 0.32, pm)).lerp(straw, 0.5 * sm(0.56, 0.72, pm)); wd += 1.4 * sm(0.56, 0.72, pm);
    const ff = fbm(x * 0.05 + 31, z * 0.05 + 17, 3);
    if (ff > 0.6) c.lerp(bloom[Math.floor(4 * ((vnoise(x * 0.011 + 5, z * 0.011 + 9) * 3.7) % 1))], 0.24 * sm(0.6, 0.76, ff));
    if (x > bk - 16) c.lerp(sand, sm(bk - 16, bk - 4, x));
    if (y < 0.4) c.lerp(mud, sm(0.4, -1.5, y));
    if (rr > 290) {                                   // foothills: dark forest floor, then bare rock higher up and on steep ground
      const k = fbm(x * 0.03, z * 0.03);
      c.lerp(wood, 0.75 * sm(290, 360, rr));
      c.lerp(rock, sm(120 + 60 * k, 210 + 60 * k, y));
      c.lerp(dry, 0.35 * sm(0.55, 0.75, k) * (1 - sm(120, 170, y)));
      wr += 3 * sm(110 + 60 * k, 190 + 60 * k, y) + 3 * sm(0.25, 0.5, slope) * sm(290, 330, rr);
    }
    wr += 2.5 * sm(0.3, 0.55, slope) * (rr <= 290 ? 1 : 0);
    const onHill = sm(2.5, 10, hillH(x, z));
    if (onHill > 0) {                                 // the temple hill: bare granite on its shoulders and ledges, dry grass and dark scrub in the hollows
      const hx = x - HX, hz = z - HZ, n = fbm(x * 0.04 + 3, z * 0.04 + 8, 3), lichen = vnoise(x * 0.12 + 5, z * 0.12 + 1);
      const behind = sm(24, 16, Math.abs(hx)) * sm(29, 35, hz) * sm(53, 47, hz);   // the face behind the letters stays dark green, so they stand out against it
      const rk = onHill * graniteAt(x, z, slope) * (1 - behind);
      c.lerp(dry, 0.5 * onHill * sm(0.4, 0.6, n)).lerp(wood, onHill * 0.5 * sm(0.52, 0.32, n)).lerp(wood, 0.8 * behind);
      c.lerp(lichen < 0.45 ? granite2 : granite, rk);
      wr += 5 * rk; wm *= 1 - rk; wd *= 1 - 0.7 * rk;
    }
    // ground with a history: bare earth and trampled grass along the path, worn unevenly; and dark,
    // damp green round every pond, the tank and the river bank, where the ground never dries
    const rd = roadDist(x, z);
    if (rd < 11) {
      const n = fbm(x * 0.15 + 2, z * 0.15 + 9, 3), e = Math.min(1, sm(8 + 4 * n, 3.8, rd) * (0.55 + 0.8 * n));
      c.lerp(trod, 0.9 * e).multiplyScalar(1 - 0.12 * e); wd += 1.6 * e; wp += 1.2 * e * sm(7, 4, rd); wm *= 1 - 0.8 * e;
    }
    let wet = 0;
    for (const q of PONDS) if ((x - q.p.x) ** 2 + (z - q.p.z) ** 2 < (q.r + 16) ** 2) wet = Math.max(wet, sm(2.7, 1.15, pondE(q, x, z)));
    wet = Math.max(wet, sm(16, 4, Math.max(Math.abs(x - TANK.x) - TANK.hx, Math.abs(z - TANK.z) - TANK.hz)), sm(bk - 36, bk - 20, x) * (1 - sm(bk - 15, bk - 9, x)));
    if (wet > 0) { const k = wet * (0.6 + 0.4 * vnoise(x * 0.1 + 4, z * 0.1 + 2)); c.lerp(damp, 0.8 * k); wd *= 1 - k; wm += k; }
    // the hamlet: bright green rice, or dark mud under the flooded fields; trodden earth in the yards; the tilled marigold bed
    const fe = Math.max(Math.abs(x - FIELD.x) - FIELD.hx, Math.abs(z - FIELD.z) - FIELD.hz);
    if (fe < 3) { const fp = fieldPlot(x, z), k = sm(3, 0, fe), green = fp && !fp.wet;
      c.lerp(green ? rice : paddyMud, k); wm = lerp(wm, green ? 1.4 : 0.3, k); wd *= 1 - k; wp += (green ? 0 : 0.8) * k; }
    for (const q of [HAMLET, BIGTREE, THRESH]) {
      const dq = Math.hypot(x - q.x, z - q.z), R = q === BIGTREE ? 13 : q.r; if (dq > R) continue;
      const n = fbm(x * 0.12 + 5, z * 0.12 + 1, 3), e = Math.min(1, sm(R, R * 0.4, dq) * (0.55 + 0.7 * n));
      c.lerp(yard, 0.95 * e); wd += 1.8 * e; wp += 0.7 * e; wm *= 1 - 0.9 * e;
    }
    if (Math.abs(x - BED.x) < BED.hx + 0.6 && Math.abs(z - BED.z) < BED.hz + 0.6) { c.lerp(tilled, 0.9); wd += 1; wm *= 0.1; }
    let dp = 99; for (const q of PADS) if ((x - q.x) ** 2 + (z - q.z) ** 2 < (q.R + 14) ** 2) dp = Math.min(dp, q.sdf(x, z));
    if (dp < 14) {                                    // trodden earth and grit round every monument, darkest against the stone
      const n = fbm(x * 0.09 + 3, z * 0.09 + 7, 3), e = Math.min(1, sm(6 + 9 * n, 0.3, dp) * (0.45 + 0.9 * n));
      c.lerp(earth, 0.95 * e); wd += 1.8 * e; wp += 2.2 * e * sm(6, 0, dp); wm *= 1 - 0.95 * e;
      c.multiplyScalar(1 - 0.35 * sm(2.4, -0.3, dp));
    }
    col.set([c.r * 1.22, c.g * 1.22, c.b * 1.22], i * 3); spl.set([wm, wd * 0.6, wp, wr], i * 4);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('splat', new THREE.BufferAttribute(spl, 4));
  const m = new THREE.Mesh(g, splatMaterial());
  m.receiveShadow = true; scene.add(m); GROUND_MESH = m;
}
// river and far mountains
{
  // a slow, dark river that mirrors its banks. A true mirror would draw the whole valley twice, so the
  // reflection is worked out instead: each mirrored ray is followed to the bank it heads for, and how
  // high it lands there says what it sees, upside down and broken by the ripples: the pale shore at
  // the water's edge, then the dark line of trees, then the sunlit hillside, and above that the sky.
  // (The sky is given to the water directly: a surface that only borrows the scene's sky reflects it
  // at full strength.)
  // w: for a stretch that also holds a true mirror, how much of the mirror shows (the worked-out reflection fills the rest)
  const riverM = (w) => { const rm = waterM(0x1a2a24, 14, 100, 0.7); Object.assign(rm, { envMap: scene.environment, roughness: 0.14, metalness: 0.0 }); rm.normalScale.set(0.16, 0.16);
  rm.onBeforeCompile = (sh) => {
    sh.uniforms.uRiv = { value: RIVX };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRW;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vRW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vRW; uniform float uRiv[64];
    float rivC(float z) { float f = clamp((z + 700.0) / 1120.0, 0.0, 1.0) * 63.0; int i = int(floor(f)); return mix(uRiv[i], uRiv[min(i + 1, 63)], fract(f)); }
    float rn(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(fract(sin(i * 91.7) * 43758.5), fract(sin((i + 1.0) * 91.7) * 43758.5), f); }`)
      .replace(w ? '#include <lights_fragment_end>' : '#include <lights_fragment_maps>', `${w ? '' : '#include <lights_fragment_maps>'}
    { vec3 rv = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);   // the mirrored ray, ripples and all
      float hz = length(rv.xz) + 1e-4, tanE = max(rv.y, 0.0) / hz, c = rivC(vRW.z);
      float d = rv.x > 0.0 ? c + 34.0 - vRW.x : vRW.x - c + 23.0;                    // across to the bank it heads for
      d = max(d, 0.0) / max(abs(rv.x) / hz, 0.25);                                     // further when it crosses at a slant
      float h = d * tanE, zh = vRW.z + rv.z / hz * d;                                  // how high it lands on that bank, and where
      float top = 7.0 + 9.0 * rn(zh * 0.09) * rn(zh * 0.031 + 5.0);                    // the uneven tops of the trees along it
      vec3 bank = mix(vec3(0.34, 0.24, 0.12), vec3(0.03, 0.035, 0.016), smoothstep(0.5, 1.6, h));          // shore, then trees
      vec3 hill = vec3(0.36, 0.24, 0.09) * (0.45 + 0.75 * rn(zh * 0.05 + h * 0.08));                      // sunlit slope, patched with trees
      bank = mix(bank, hill, smoothstep(top - 1.5, top + 2.0, h));
      radiance = mix(radiance, mix(bank, radiance, smoothstep(0.32, 0.62, tanE)), ${w ? `1.0 - uMirror * (${w})` : '1.0'}); }${w ? '\n#include <lights_fragment_end>' : ''}`);
  };
  const prev = rm.onBeforeCompile;
  rm.onBeforeCompile = (sh, r) => { prev(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 vd = cameraPosition - vRW; float dd = length(vd);   // from far and high the river holds the pale evening sky, a cool ribbon through the warm land
      outgoingLight += vec3(0.038, 0.05, 0.068) * smoothstep(0.12, 0.45, vd.y / dd) * smoothstep(150.0, 350.0, dd); }
    #include <opaque_fragment>`); };
  return rm; };
  const RIVX = Array.from({ length: 64 }, (_, i) => riverC(-700 + i * 1120 / 63));   // the river's middle line, for the shader
  const rm = riverM();
  waterFx(rm, { glint: 1.2, key: 'river', body: RIVER_AQUA });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(420, 1300), rm);
  w.rotation.x = -Math.PI / 2; w.position.set(380, -1.3, 0); w.receiveShadow = true; scene.add(w);
  // Beside the shore temple the river is a true mirror, so the temple, the ghats and the sky stand in the
  // water in front of the camera. It fades out up and down the river into the worked-out reflection.
  if (!LITE) {
    const fade = 'smoothstep(0.0, 45.0, min(vWW.z + 40.0, 200.0 - vWW.z))';
    const mw = mirrorWater(new THREE.PlaneGeometry(110, 240), riverM(fade), new THREE.Vector3(255, -1.3, 80), 'river-mirror', 190, 0.04, { glint: 1.2, fade, body: RIVER_AQUA });
    mw.rotation.x = -Math.PI / 2; mw.position.set(265, -1.27, 80); mw.receiveShadow = true; scene.add(mw);
  }
  // far mountains: two long ranges curving round the head of the valley. The near one is forested
  // rock; behind it the high range lifts a few great summits, each a pyramid of ridges and gullies, with
  // snow lying on their upper slopes but sliding off the steep faces, so bare rock streaks through it.
  // The low sun warms the snow on the faces it reaches; the faces turned from it take the blue of the
  // open sky. High up the air is thinner, so the summits stand clear of the evening haze.
  const mr = pbr('g_rock', 90, 14), mm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.5, map: mr.c, normalMap: mr.n, normalScale: new THREE.Vector2(1.4, 1.4) });
  mm.onBeforeCompile = (sh) => {
    // The rock is laid on from three sides at once (east-west, north-south and from above), each weighted by
    // how squarely the slope faces it, so the grain stays sharp on the steep faces instead of being dragged
    // down them in streaks (until 12 December it was laid on from above only).
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float snow; varying float vSnow; varying float vMY; varying vec3 vWP, vWN;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vSnow = snow; vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vMY = vWP.y; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    varying float vSnow; varying float vMY; varying vec3 vWP, vWN;
    vec3 triW() { vec3 b = pow(abs(normalize(vWN)), vec3(4.0)); return b / (b.x + b.y + b.z); }
    vec2 triX() { return vec2(vWP.z * sign(vWN.x), vWP.y) / 40.0; }                 // mirrored on the far sides, so the relief keeps its hand
    vec2 triZ() { return vec2(-vWP.x * sign(vWN.z), vWP.y) / 40.0; }
    vec4 tri(sampler2D t, vec3 b) { return texture2D(t, triX()) * b.x + texture2D(t, vWP.xz / 40.0) * b.y + texture2D(t, triZ()) * b.z; }`)
      .replace('#include <map_fragment>', `vec3 triB = triW(); vec4 sampledDiffuseColor = tri(map, triB);
    float farK = 0.0;
    #ifdef USE_FOG
    farK = smoothstep(700.0, 1300.0, vFogDepth);   // past a kilometre the rock's grain cannot be seen, only smeared down the steep faces
    #endif
    diffuseColor.rgb *= mix(vec3(1.0), sampledDiffuseColor.rgb / vec3(0.1724, 0.1231, 0.0518), (0.8 - 0.75 * vSnow) * (1.0 - 0.55 * farK)) * mix(vec3(0.39, 0.38, 0.37), vec3(0.7), vSnow);`)
      .replace('#include <normal_fragment_maps>', `{                                                      // the rock's relief from the same three sides
      vec3 N = normalize(vWN), sx = sign(N);
      vec3 nX = texture2D(normalMap, triX()).xyz * 2.0 - 1.0, nY = texture2D(normalMap, vWP.xz / 40.0).xyz * 2.0 - 1.0, nZ = texture2D(normalMap, triZ()).xyz * 2.0 - 1.0;
      nX.xy *= normalScale; nY.xy *= normalScale; nZ.xy *= normalScale;
      nX = vec3(nX.xy * vec2(sx.x, 1.0) + N.zy, abs(nX.z) * N.x); nY = vec3(nY.xy + N.xz, abs(nY.z) * N.y); nZ = vec3(nZ.xy * vec2(-sx.z, 1.0) + N.xy, abs(nZ.z) * N.z);
      vec3 wn = normalize(nX.zyx * triB.x + nY.xzy * triB.y + nZ.xyz * triB.z);
      normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);
    }
    normal = normalize(mix(normal, nonPerturbedNormal, max(vSnow * 0.85, farK * 0.6)));`)   // snow smooths over the rock's grain
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(0.3, 0.42, 0.85), vSnow);   // snow in shadow is lit only by the blue open sky
    reflectedLight.directDiffuse *= mix(1.0, 1.4, vSnow);                              // and glows where the low sun reaches it`)
      .replace('#include <fog_fragment>', `#ifdef USE_FOG
    float fogFactor = smoothstep(fogNear, fogFar, vFogDepth) * mix(1.0, 0.42, smoothstep(140.0, 560.0, vMY));
    gl_FragColor.rgb = airMix(gl_FragColor.rgb, fogFactor);
    #endif`);
  };
  const rk1 = new THREE.Color(0x56575a), rk2 = new THREE.Color(0x77726a), green = new THREE.Color(0x3c4630), hz = new THREE.Color(0xc9ad8a), c = new THREE.Color();
  const dark = new THREE.Color(0x3a3633), scree = new THREE.Color(0x58524b), snowC = new THREE.Color(0xf3efe8);
  const ridged = (x, z, seed, f0 = 0.0036, oct = 6) => {
    let r = 0, a = 1, f = f0;
    for (let k = 0; k < oct; k++) { const n = vnoise((x + seed) * f, (z - seed) * f * 1.6); r += a * (1 - Math.abs(n * 2 - 1)) ** 2; a *= 0.5; f *= 2.07; }
    return r / 1.6;
  };
  // the great summits, placed for the views up the valley: [x, z from the range's middle line, height share, base radius, turn]
  const SUMMITS = [[-1250, 40, 0.74, 420, 0.2], [-760, -30, 0.86, 460, -0.15], [-330, 25, 0.94, 440, 0.1], [130, -10, 1.0, 480, -0.05], [500, 30, 0.8, 420, 0.22], [850, -20, 0.9, 460, -0.2], [1260, 10, 0.76, 420, 0.12]];
  const range = (zc, depth, H, seed, haze, peaks) => {
    const g = new THREE.PlaneGeometry(3600, depth, 600, Math.round(depth / 6)); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3), sn = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), zl = z / (depth / 2), r = ridged(x, z, seed);
      const prof = Math.max(0, 1 - Math.abs(zl)) ** 0.7;
      let y = peaks ? H * 0.4 * prof * (0.35 + 0.65 * r) : H * prof * (0.3 + 0.7 * r);
      if (peaks) for (const [px, pz, ph, pw, pa] of peaks) {        // a summit: a steepening four-sided pyramid, cut into ridges and gullies,
        const dx = x - px, dz = (z - pz) * 1.25, u = dx * Math.cos(pa) - dz * Math.sin(pa), v = dx * Math.sin(pa) + dz * Math.cos(pa);
        const d = 0.35 * Math.hypot(u, v) / pw + 0.65 * (Math.abs(u) + Math.abs(v)) / (pw * 1.2);   // its faces turned south-west (to the sun) and south-east (away)
        if (d < 1) y = Math.max(y, H * ph * (1 - d) ** 1.35 * (0.8 + 0.28 * ridged(x, z, seed + 9, 0.009, 4)) + y * 0.35 * (1 - d));
      }
      p.setXYZ(i, x, y - 45, zc + z + 0.00016 * x * x);
    }
    g.computeVertexNormals();
    const nr = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = fbm(x * 0.02 + seed, z * 0.02, 3);
      let s = 0;
      if (peaks) {
        c.copy(dark).lerp(scree, k * 0.7).lerp(green, sm(160, 40, y) * 0.6).lerp(hz, haze);
        const lie = sm(0.1, 0.42, nr.getY(i) + 0.3 * (fbm(x * 0.05, z * 0.05 + seed, 3) - 0.5));   // snow keeps off only the sheerest faces
        s = Math.max(sm(205, 300, y + 120 * (k - 0.5)) * lie, sm(370, 460, y + 60 * (k - 0.5)) * 0.95);   // and caps every summit
        c.lerp(snowC, s);
      } else {
        c.copy(green).lerp(rk1, sm(H * 0.18, H * 0.42, y + 40 * k)).lerp(rk2, k * 0.6).lerp(hz, haze);
      }
      sn[i] = s; col.set([c.r * 1.3, c.g * 1.3, c.b * 1.3], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('snow', new THREE.BufferAttribute(sn, 1));
    scene.add(new THREE.Mesh(g, mm));
  };
  range(-700, 520, 230, 31, 0.2, null);
  range(-1040, 640, 640, 77, 0.12, SUMMITS);
}

// ---------- road ----------
// One pilgrim path, in metres: in through the gateway, past the wheel and the palm grove, up the river
// to the ghats and the tower, round the theatre, across the foot of the temple hill, out past the
// pavilion and the boulders, and home by the long temple and its tank.
function ribbon(pts, width, material, lift = 0.4) {
  const pos = [], idx = [], uv = [], uv1 = []; let run = 0;
  for (let i = 0; i < pts.length; i++) {
    if (i) run += pts[i].distanceTo(pts[i - 1]);
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const nx = -(b.z - a.z), nz = b.x - a.x, l = Math.hypot(nx, nz) || 1;
    for (const s of [-1, 1]) {
      const x = pts[i].x + (nx / l) * width / 2 * s, z = pts[i].z + (nz / l) * width / 2 * s;
      pos.push(x, Math.max(ground(x, z), ground(pts[i].x, pts[i].z)) + lift, z); uv.push(s > 0 ? 1.6 : 0, run / width * 1.6); uv1.push(s > 0 ? 1 : 0, run / 60);
    }
    if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.renderOrder = 1; scene.add(m); return m;
}
// Edges that fray into the grass instead of a clean drawn line: a soft, broken mask across the width.
const edge = (() => {
  const w = 64, h = 512, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d'), id = cx.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = Math.abs(x / (w - 1) - 0.5) * 2;                    // 0 in the middle, 1 at the edge
    const e = 0.62 + 0.22 * fbm(y * 0.05 + (x < w / 2 ? 0 : 40), 3.1, 4) + 0.06 * vnoise(y * 0.6, x * 0.3);
    const a = 255 * (1 - sm(e - 0.18, e + 0.06, u));
    id.data.set([a, a, a, 255], (y * w + x) * 4);
  }
  cx.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapT = THREE.RepeatWrapping; t.channel = 1; return t;
})();
const roadM = new THREE.MeshStandardMaterial({ color: 0xa8a592, roughness: 0.97, side: THREE.DoubleSide, map: tex('path'), alphaMap: edge, transparent: true, depthWrite: false });
ribbon(loopPts, 10.5, roadM);
ribbon(spurPts, 11, roadM, 0.45);

// An oil flame, for every lamp in the valley: bright enough that only flames pass the glow's threshold.
const flameM = new THREE.MeshStandardMaterial({ color: 0xffd08a, emissive: 0xff8a2a, emissiveIntensity: 13 });

// ---------- shapes shared by the monuments ----------
function hipRoof(p, w, d, h, ridge, m, x, y, z) {
  const a = w / 2, b = d / 2, r = ridge / 2;
  const v = [[-a, 0, b], [a, 0, b], [r, h, 0], [-r, h, 0], [a, 0, -b], [-a, 0, -b]];
  const f = [[0, 1, 2], [0, 2, 3], [4, 5, 3], [4, 3, 2], [1, 4, 2], [5, 0, 3]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(f.flat().flatMap((i) => v[i]), 3)); g.computeVertexNormals();
  return add(p, g, m, x, y, z);
}
function turned(p, h, r, m, x, y, z, variant = 0) {         // lathe-turned pillar
  const k = [[1.25, 0], [1.25, 0.06], [0.9, 0.1], [0.9, 0.26], [1.15, 0.3], [0.7, 0.38], [1.2, 0.5 + variant * 0.03], [0.75, 0.6], [0.95, 0.74], [0.8, 0.86], [1.3, 0.92], [1.3, 1]];
  return add(p, new THREE.LatheGeometry(k.map(([a, b]) => new THREE.Vector2(a * r, b * h)), 18), m, x, y, z);
}
function steps(p, w, d, h, n, m, x, y, z) { for (let i = 0; i < n; i++) box(p, w, h / n * (n - i), d / n, m, x, y + h / n * (n - i) / 2, z + d / n * (i + 0.5)); }

// The processional way, built from its plan (makeWay) in the hill group's metres. Every tread is its own
// slab of the terrace's grey granite with a rounded nose, worn pale down the middle where feet go, dark
// and mossy at the back against the next riser and along the walls. Parapet walls with a coping run up
// both sides, down into the ground; the main flight's walls end at the foot in a carved scroll.
const HILL_LAMPS = [];
function buildWay(g, capM, wallM) {
  const W = WAY, treadM = stone(0xb6b2aa, { vertexColors: true });
  const groundL = (x, z) => ground(HX + x, HZ + z) - W.gy;
  const at = (r, s, v) => [r.o[0] + r.d[0] * s + r.n[0] * v, r.o[1] + r.d[1] * s + r.n[1] * v];
  const lamp = (x, z, y, k) => HILL_LAMPS.push([HX + x, HZ + z, y === undefined ? undefined : W.gy + y, k]);   // k: its size, if not a lantern's own
  // a wall standing on a line (o, d) from sA to sB, centred vc across it: its top follows tops, its foot goes into the ground
  const wall = (o, d, sA, sB, vc, tops, thick = 0.7) => {
    const n = [-d[1], d[0]], P = (s, v) => [o[0] + d[0] * s + n[0] * v, o[1] + d[1] * s + n[1] * v];
    const top = (s) => { for (let i = 1; i < tops.length; i++) if (s <= tops[i][0] + 1e-6) return lerp(tops[i - 1][1], tops[i][1], (s - tops[i - 1][0]) / (tops[i][0] - tops[i - 1][0] || 1)); return tops[tops.length - 1][1]; };
    const sh = new THREE.Shape(), cap = new THREE.Shape(), m = Math.max(2, Math.ceil(sB - sA));
    for (let i = 0; i <= m; i++) {
      const s = sA + (sB - sA) * i / m, y = Math.min(groundL(...P(s, vc - thick / 2)), groundL(...P(s, vc + thick / 2)), top(s) - 1.2) - 1;
      i ? sh.lineTo(s, y) : sh.moveTo(s, y);
    }
    const pts = [[sA, top(sA)], ...tops.filter(([s]) => s > sA + 1e-3 && s < sB - 1e-3), [sB, top(sB)]];
    for (let i = pts.length - 1; i >= 0; i--) sh.lineTo(pts[i][0], pts[i][1]);
    pts.forEach(([s, y], i) => (i ? cap.lineTo(s, y) : cap.moveTo(s, y)));
    for (let i = pts.length - 1; i >= 0; i--) cap.lineTo(pts[i][0], pts[i][1] - 0.22);
    const place = (shape, depth, v0, mtl) => {
      const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
      geo.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(d[0], 0, d[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(n[0], 0, n[1])).setPosition(o[0] + n[0] * v0, 0, o[1] + n[1] * v0));
      add(g, geo, mtl);
    };
    place(sh, thick, vc - thick / 2, wallM); place(cap, thick + 0.16, vc - thick / 2 - 0.08, capM);
  };
  W.runs.forEach((r, ri) => {
    const pos = [], nor = [], uv = [], col = [], idx = [], c = new THREE.Color(), NV = 10;
    // one patch across the run's width, from edge A to edge B (each [s, y]), in rows; colour(a, f, i) with a from A to B, f across
    const patch = (A, B, nrm, rows, colour, uvOf) => {
      const base = pos.length / 3, nx = r.d[0] * nrm[0], ny = nrm[1], nz = r.d[1] * nrm[0];
      for (let j = 0; j <= rows; j++) for (let i = 0; i <= NV; i++) {
        const a = j / rows, f = i / NV, v = (f - 0.5) * r.w, s = lerp(A[0], B[0], a), y = lerp(A[1], B[1], a), [x, z] = at(r, s, v);
        pos.push(x, y, z); nor.push(nx, ny, nz); colour(a, f, c); col.push(c.r, c.g, c.b); uv.push(...uvOf(v, s, y));
      }
      for (let j = 0; j < rows; j++) for (let i = 0; i < NV; i++) { const q = base + j * (NV + 1) + i; idx.push(q, q + 1, q + NV + 1, q + 1, q + NV + 2, q + NV + 1); }
    };
    const edgeDirt = (f) => sm(0.5 / r.w * 2, 0, Math.min(f, 1 - f) * 2);            // 1 against a wall, 0 half a metre out
    let k = ri * 1000;
    for (const p of r.pieces) {
      if (p.flat) {
        const rows = Math.max(2, Math.round((p.s1 - p.s0) / 0.8));
        patch([p.s0, p.y0], [p.s1, p.y0], [0, 1], rows, (a, f, cc) => {
          const [x, z] = at(r, lerp(p.s0, p.s1, a), (f - 0.5) * r.w), m = sm(0.55, 0.8, vnoise(x * 0.6, z * 0.6)) * 0.6 + edgeDirt(f) * 0.7;
          cc.setRGB(0.97, 0.97, 0.95).lerp(new THREE.Color(0.55, 0.63, 0.46), Math.min(1, m));
        }, (v, s) => [v / 2.5 + 3.1 * ri, s / 2.5]);
        continue;
      }
      for (let i = 0; i < p.n; i++, k++) {
        const sb = p.s0 + i * p.t, yb = p.y0 + i * p.h, yt = yb + p.h, ch = 0.035, tone = 0.88 + 0.2 * hash(k, 3), ou = hash(k, 5) * 5, ov = hash(k, 7) * 5;
        const first = i === 0 && p === r.pieces[0];
        patch([sb, first ? yb - 0.6 : yb - 0.02], [sb, yt - ch], [-1, 0], 1, (a, f, cc) => cc.setRGB(0.8, 0.8, 0.77).lerp(new THREE.Color(0.5, 0.56, 0.42), (1 - a) * 0.6 + edgeDirt(f) * 0.4).multiplyScalar(tone), (v, s, y) => [v / 2.5 + ou, (y - yb) / 2.5 + ov]);
        patch([sb, yt - ch], [sb + ch, yt], [-Math.SQRT1_2, Math.SQRT1_2], 1, (a, f, cc) => cc.setRGB(1.04, 1.03, 1.0).multiplyScalar(tone), (v) => [v / 2.5 + ou, ov]);
        patch([sb + ch, yt], [sb + p.t, yt], [0, 1], 2, (a, f, cc) => {
          const worn = (1 - Math.abs(f - 0.5) * 2) * (1 - a) * 0.12;                // feet polish the middle of the front edge
          cc.setRGB(1 + worn, 1 + worn, 0.98 + worn).lerp(new THREE.Color(0.52, 0.6, 0.43), sm(0.35, 1, a) * 0.75 + edgeDirt(f) * 0.5).multiplyScalar(tone);
        }, (v, s) => [v / 2.5 + ou, (s - sb) / 2.5 + ov]);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, treadM); m.castShadow = m.receiveShadow = true; g.add(m);
    // the parapets: about a metre above the steps, the coping a little proud of the wall
    let tops = [[-0.25, r.inner(0) + 1.2], ...r.pieces.map((p) => [p.s1, r.inner(p.s1) + 1.2])];
    // the main flight's walls sweep down to the terrace over their last 2.5 m: standing a metre proud at the top (until
    // 13 December), from the hill's own shot they cut across the foot of the letters of STUDIOS
    if (ri === 0) { const S = r.S, a = S - 2.5; tops = [...tops.filter(([q]) => q < a - 0.01), [a, r.inner(a) + 1.2], [S, r.inner(S) + 0.05]]; }
    for (const sg of [-1, 1]) wall(r.o, r.d, -0.25, r.S, sg * (r.w / 2 + 0.35), tops);
    if (ri === 0) {                                                                         // the main flight: carved scrolls at the foot, lamps at the foot and on each landing
      for (const sg of [-1, 1]) {
        const v = sg * (r.w / 2 + 0.35), [x, z] = at(r, -0.3, v), y = r.inner(0);
        for (const [rad, ds, dy] of [[0.62, 0, 0.55], [0.36, -0.5, 0.36]]) add(g, new THREE.CylinderGeometry(rad, rad, 0.82, 20).rotateZ(Math.PI / 2), capM, x, y + dy, z - ds * r.d[1] * -1);
        lamp(...at(r, -1.8, sg * 6.4));
        // (until 13 December a pair stood at the head of the flight too: from the hill's own shot they stood in front of
        // the letters and hid the S and O of STUDIOS; anything standing on the terrace in front of them would)
        // the landings' lanterns a little smaller, as the path's are: full size, the tips of the upper pair touched the foot of STUDIOS on a phone
        for (const p of r.pieces) if (p.flat) lamp(...at(r, p.s1 - 0.95, sg * 3.45), p.y0, 0.85);
      }
    }
  });
  // the high landing: a slab of the same granite, walled on its front, sides and back
  const L = W.landing, shp = new THREE.Shape(L.pts.map(([x, z]) => new THREE.Vector2(x, z)));
  const lg = new THREE.ExtrudeGeometry(shp, { depth: 3, bevelEnabled: false }); lg.rotateX(Math.PI / 2);
  add(g, lg, stone(0xa9a59d), 0, L.y, 0);
  const flat = (o, d, len, vc) => wall(o, d, -0.35, len + 0.35, vc, [[-0.35, L.y + 1.2], [len + 0.35, L.y + 1.2]]);
  flat([-10, 34], [1, 0], 20, -0.35);                                              // front, looking down on the terrace
  for (const sg of [-1, 1]) {
    flat([15 * sg, 29], [0, -1], 3, -sg * 0.35);                                   // sides
    flat([5.7 * sg, 26], [sg, 0], 9.3, sg * 0.35);                                // back, either side of the last flight
    lamp(6.6 * sg, 27.6, L.y); lamp(4.5 * sg, 32.4, L.y);
  }
  box(g, 10, 1.2, 1.5, capM, 0, 42.4, 19.9);                                       // the last flight's top step reaches the platform
}

// ---------- the nine stops ----------
const gold = mat(0x8c6a32, { metalness: 0.6, roughness: 0.55 });   // old brass, darkened by years of oil and smoke
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
// Put a converted model into a stop: fit it to a width (w) or height (h) in metres,
// stand it on y, centred on x and z. sy and sz stretch height and depth.
const CREAM = new THREE.Color(1.14, 1.06, 0.9);          // the logo film's stone is a pale cream gold: every monument leans to it (18 December)
function model(g, n, o) {
  // Preview hosts that cannot serve .glb get the same file as base64 text (data-models="txt" on <html>).
  const asText = document.documentElement.dataset.models === 'txt';
  const get = asText
    ? (done) => fetch(`models/${n}.txt`).then((r) => r.text()).then((t) => loader.parse(Uint8Array.from(atob(t), (ch) => ch.charCodeAt(0)).buffer, '', done))
    : (done) => loader.load(`models/${n}.glb`, done);
  get((gl) => {
    const m = gl.scene, bb = new THREE.Box3().setFromObject(m), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
    const k = o.w ? o.w / sz.x : o.h / sz.y, holder = new THREE.Group();
    m.position.set(-c.x, -bb.min.y, -c.z);
    holder.add(m); holder.scale.set(k, k * (o.sy ?? 1), k * (o.sz ?? 1));
    holder.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0); holder.rotation.y = o.ry ?? 0;
    const tint = o.tint ? new THREE.Color(o.tint) : null, seen = new Set();
    m.traverse((q) => { if (q.isMesh) { q.castShadow = q.receiveShadow = true; q.material.side = THREE.FrontSide; q.material.metalness = 0; q.material.metalnessMap = null; q.material.envMapIntensity = 1; seated(q.material);
      if (!seen.has(q.material)) { seen.add(q.material); tint && q.material.color.multiply(tint); q.material.color.multiply(CREAM); sharp(q.material); stoneOf.set(n, q.material); } } });
    g.add(holder); loaded++; window.__valley && (window.__valley.loaded = loaded);
    holder.updateWorldMatrix(true, true); topOf.set(n, crownOf(holder));
    sharpen();                                              // in case the camera set off toward it before it had loaded
  });
}
// How high each monument's model reaches, finials and all, and its crown, in the valley's metres, once loaded: what a
// shot must keep clear of the bar across the top of the screen. The crown is the top of every part of the model's
// upper two fifths, seen from above on a fine grid (cells a quarter of a metre across, or a 120th of the model's
// width): the highest point in each cell, the very top among them, so a gateway's lintel counts as much as its
// tallest tip. (Until 13 December it was a sample of the model's top seventh, and on a phone the gateway's lintel,
// below that, still touched the bar.)
const topOf = new Map();
function crownOf(o) {
  const all = new THREE.Box3().setFromObject(o, true), cut = all.max.y - (all.max.y - all.min.y) * 0.4, q = new THREE.Vector3();
  const cell = Math.max(0.25, Math.max(all.max.x - all.min.x, all.max.z - all.min.z) / 120), best = new Map();
  o.traverse((m) => { if (!m.isMesh) return; const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) { q.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld);
    if (q.y < cut) continue;
    const key = Math.floor((q.x - all.min.x) / cell) * 4096 + Math.floor((q.z - all.min.z) / cell), b = best.get(key);
    if (!b || q.y > b[1]) best.set(key, [q.x, q.y, q.z]); } });
  return { top: all.max.y, pts: [...best.values()] };
}
// Carved stone seen at a slant, a wall going away or a step from above, stays crisp: textures are read along the
// slant (anisotropic filtering) instead of being blurred to the coarsest level that fits it.
function sharp(m) { for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) if (m[k]) m[k].anisotropy = 8; return m; }
// Sharper stone close to. Each monument also comes with its colour and its relief at 2048 px (models/hd, made from
// the original model files the 1024 px ones were reduced from), and a computer fetches them for a monument as the
// camera sets off toward it, about 2.6 MB a stop. They are decoded off the page's own thread and put on as the camera
// lands, when it is all but still, so the moment it takes to hand them to the graphics card cannot show as a stutter
// in flight. The two stops visited last keep them; an earlier one goes back to the 1024 px it loaded with. Phones
// (LITE) keep 1024: on their screens it hardly shows, and the download would cost them. ?hd=0 turns it off.
const HD = !LITE && new URLSearchParams(location.search).get('hd') !== '0';
const stoneOf = new Map(), sharpWant = [], bitmaps = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none' });
const oldSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent) && +(navigator.userAgent.match(/Version\/(\d+)/)?.[1] ?? 99) < 17;
const fetchTex = (url, ok, bad) => oldSafari || typeof createImageBitmap === 'undefined'      // as three's own model loader does
  ? TL.load(url, ok, undefined, bad) : bitmaps.load(url, (img) => ok(new THREE.Texture(img)), undefined, bad);
const unload = (ts) => ts.forEach((t) => { if (t) { t.dispose(); t.image?.close?.(); } });
function sharpen(n) {
  if (!HD) return;
  if (n != null) { const i = sharpWant.indexOf(n); if (i >= 0) sharpWant.splice(i, 1); sharpWant.push(n); if (sharpWant.length > 2) sharpWant.shift(); }
  for (const [k, m] of stoneOf) {
    const u = m.userData, want = sharpWant.includes(k);
    if (want && !u.hd) {
      u.hd = 'loading';
      const one = (key, f) => new Promise((ok) => fetchTex(`models/hd/${k}_${f}.webp`, (t) => {
        const o = m[key]; t.flipY = false; t.colorSpace = o.colorSpace; t.wrapS = o.wrapS; t.wrapT = o.wrapT; t.channel = o.channel; t.anisotropy = 8; t.needsUpdate = true; ok(t);
      }, () => ok(null)));
      Promise.all([one('map', 'c'), one('normalMap', 'n')]).then((ts) => {
        if (ts.includes(null)) { unload(ts); u.hd = 'failed'; return; }   // not on this host: stay at 1024, and do not ask again
        u.ready = ts; u.hd = 'ready'; sharpen();
      });
    } else if (u.hd === 'ready' && !want) { unload(u.ready); u.ready = null; u.hd = false; }   // the visitor moved on meanwhile
    else if (u.hd === 'ready' && !fly) { u.lo = [m.map, m.normalMap]; [m.map, m.normalMap] = u.ready; u.ready = null; u.hd = true; }
    else if (u.hd === true && !want) { unload([m.map, m.normalMap]); [m.map, m.normalMap] = u.lo; u.lo = null; u.hd = false; }
  }
}
// A photo-scanned granite boulder (CC0 Poly Haven "namaqualand boulder 02"), simplified, used for every rock.
const boulder = new Promise((done) => {
  const asText = document.documentElement.dataset.models === 'txt';
  const fin = (gl) => { let mesh; gl.scene.traverse((q) => { if (q.isMesh && !mesh) mesh = q; });
    const g = mesh.geometry.clone(); g.applyMatrix4(mesh.matrixWorld); g.computeBoundingBox();
    const bb = g.boundingBox, c = bb.getCenter(new THREE.Vector3()), r = Math.max(...bb.getSize(new THREE.Vector3()).toArray()) / 2;
    g.translate(-c.x, -c.y, -c.z); g.scale(1 / r, 1 / r, 1 / r);
    const m = sharp(seated(mesh.material)); m.side = THREE.FrontSide; m.metalness = 0; m.metalnessMap = null; m.envMapIntensity = 0.8;
    done({ g, m }); };
  if (asText) fetch('models/boulder.txt').then((r) => r.text()).then((t) => loader.parse(Uint8Array.from(atob(t), (ch) => ch.charCodeAt(0)).buffer, '', fin));
  else loader.load('models/boulder.glb', fin);
});
// The hill's granite boulders are made in code, as stop 7's are: a ball pushed in and out by smooth noise,
// closed all round, so no open edge can show however a stone sits. Four shapes, with smooth normals
// worked out by hand (the shared corners of the faces are matched by position), so they look weathered round.
function graniteShapes() {
  const out = [];
  for (let k = 0; k < 4; k++) {
    const g = new THREE.IcosahedronGeometry(1, 5), p = g.attributes.position, v = new THREE.Vector3(), o = 11 + k * 17;
    for (let j = 0; j < p.count; j++) { v.fromBufferAttribute(p, j); const f = 0.8 + 0.42 * fbm(v.x * 1.3 + o, v.y * 1.3 + v.z * 1.1 + o * 0.5, 3); p.setXYZ(j, v.x * f, v.y * f, v.z * f); }
    const acc = new Map(), key = (i) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c);
      for (let q = 0; q < 3; q++) { const kk = key(i + q), t = acc.get(kk) ?? [0, 0, 0]; t[0] += b.x; t[1] += b.y; t[2] += b.z; acc.set(kk, t); }
    }
    const n = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const t = acc.get(key(i)), l = Math.hypot(...t) || 1; n.set([t[0] / l, t[1] / l, t[2] / l], i * 3); }
    g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    out.push(g);
  }
  return out;
}
// Small fallen stones need far fewer faces than the boulder model (2,000 each): a knobbly ball of 320,
// dented the same way wherever two of its corners meet, so it closes without cracks.
const pebble = (() => {
  const g = new THREE.IcosahedronGeometry(1, 2), a = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < a.count; i++) {
    v.fromBufferAttribute(a, i);
    const k = 1 + 0.16 * Math.sin(v.x * 4.1 + 1.3) * Math.sin(v.y * 3.7 + 2.1) * Math.sin(v.z * 4.6 + 0.7) + 0.07 * Math.sin(v.x * 9.3 + v.z * 7.1) + 0.05 * Math.sin(v.y * 11.0 - v.x * 6.0);
    a.setXYZ(i, v.x * k, v.y * k * 0.8, v.z * k);
  }
  g.computeVertexNormals(); return g;
})();
function boulders(list, tint, small = false) {             // list of [x, y, z, size, v]; y is the ground under the stone
  boulder.then(({ g, m }) => {
    const im = new THREE.InstancedMesh(small ? pebble : g, m, list.length), o = new THREE.Object3D(), c = new THREE.Color();
    if (small) im.layers.set(NO_MIRROR);
    list.forEach(([x, y, z, sz, v], i) => { o.position.set(x, y + sz * 0.25, z); o.rotation.set((v - 0.5) * 0.5, v * 37, (v - 0.5) * 0.3); o.scale.set(sz * (1 + v * 0.3), sz * (0.65 + v * 0.25), sz);
      o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(tint).multiplyScalar(0.85 + v * 0.3)); });
    im.castShadow = im.receiveShadow = true; scene.add(im); if (!small) stonesOf(im);
  });
}
let loaded = 0;
const HILL = { h: 40, y: 43, z: -2 };
const builders = {
  1(g) {                                                    // Konark wheel
    model(g, 1, { h: 22 });
    return { h: 22, size: 36, fw: 24 };
  },
  2(g) {                                                    // Thanjavur tower, the tallest stop
    model(g, 2, { h: 52 });
    return { h: 52, size: 60, fw: 48 };
  },
  3(g) {                                                    // Mahabalipuram shore towers
    model(g, 3, { w: 30 });
    for (const s of [-1, 1]) box(g, 0.9, 7.6, 0.9, stone(0x8f7f6a), 20 + s * 6.2, 3.8, 6);
    box(g, 13.4, 0.7, 1.1, stone(0x8f7f6a), 20, 7.5, 6); box(g, 11.6, 5.4, 0.5, stone(0xb3a185), 20, 4.6, 6);     // stone slab for the posters, as in the still
    for (const side of [-1, 1]) POSTERS.forEach((f, i) => poster(g, f, 3.2, 20 + (i - 1) * 3.75, 4.6, 6 + side * 0.27, side < 0 ? Math.PI : 0));   // the film's posters, on both faces
    return { h: 30, size: 44, fw: 40 };
  },
  4(g) {                                                    // semicircular amphitheatre with a wide screen
    const m2 = stone(0xa48e70);
    const prof = [new THREE.Vector2(15, 0)];
    for (let i = 0; i < 8; i++) prof.push(new THREE.Vector2(15 + i * 2.6, 0.75 * (i + 1)), new THREE.Vector2(15 + (i + 1) * 2.6, 0.75 * (i + 1)));
    prof.push(new THREE.Vector2(15 + 8 * 2.6, 0));
    // each tier is a lighter seat and a darker riser, so the rows still read when seen from above
    const tread = stone(0xbaa585, { side: THREE.DoubleSide }), tread2 = stone(0xa8916f, { side: THREE.DoubleSide }), riser = stone(0x6f5f4c, { side: THREE.DoubleSide }), aisle = stone(0x8c7a62);
    for (let i = 0; i < 8; i++) {
      const r0 = 15 + i * 2.6, r1 = r0 + 2.6, y = 0.75 * (i + 1);
      add(g, new THREE.LatheGeometry([new THREE.Vector2(r0, y - 0.75), new THREE.Vector2(r0, y)], 64, -Math.PI / 2, Math.PI), riser, 0, 0, 2).castShadow = false;
      add(g, new THREE.LatheGeometry([new THREE.Vector2(r0, y), new THREE.Vector2(r1 - 0.12, y), new THREE.Vector2(r1, y - 0.06)], 64, -Math.PI / 2, Math.PI), i % 2 ? tread2 : tread, 0, 0, 2).castShadow = false;
      for (const ang of [-1.0, -0.33, 0.33, 1.0]) for (const [k, hh] of [[0.25, 0.375], [0.75, 0.77]]) {     // aisles of half-height steps; the upper one stands a little proud of the seat, never level with it (level faces flicker)
        const rr = r0 + 2.6 * k, st = box(g, 1.5, hh + 0.4, 1.3, aisle, Math.sin(ang) * rr, y - 0.75 + (hh + 0.4) / 2 - 0.4, 2 + Math.cos(ang) * rr); st.rotation.y = ang; st.castShadow = false;
      }
    }
    // its back, seen from the hill and the path, is a dressed wall: sand-coloured stone on a stepped plinth, a
    // pilaster every 10 degrees and a moulded coping (until 12 December it was the dark stone of the risers, bare,
    // and from outside read as a plain red-brown box beside the hill)
    const R = 15 + 8 * 2.6, V = (x, y) => new THREE.Vector2(x, y), ring = (pts, mat) => add(g, new THREE.LatheGeometry(pts, 64, -Math.PI / 2, Math.PI), mat, 0, 0, 2);
    const back = stone(0xa48e70, { side: THREE.DoubleSide }), trim = stone(0xbaa585, { side: THREE.DoubleSide });
    ring([V(R, 6), V(R, 0)], back).castShadow = false;
    ring([V(R, 0), V(R + 0.7, 0), V(R + 0.7, 0.45), V(R + 0.4, 0.6), V(R + 0.4, 0.95), V(R, 1.05)], trim);                        // the plinth, in two steps
    ring([V(R - 0.6, 6), V(R + 0.5, 6), V(R + 0.5, 6.32), V(R + 0.25, 6.42), V(R - 0.6, 6.42)], trim);                              // the coping
    ring([V(R, 5.25), V(R + 0.22, 5.32), V(R + 0.22, 5.5), V(R, 5.58)], trim);                                                      // a moulding under it
    for (let i = 0; i <= 18; i++) { const a = -Math.PI / 2 + i * Math.PI / 18, pl = box(g, 1.1, 4.25, 0.36, trim, Math.sin(a) * (R + 0.18), 3.1, 2 + Math.cos(a) * (R + 0.18)); pl.rotation.y = a; }
    cyl(g, 15, 15, 0.3, stone(0xa99a80), 0, 0.15, 2, 64);
    model(g, 4, { w: 54, z: -15 });
    box(g, 27, 10.4, 0.6, mat(0x1f1c19), 0, 9.6, -15);
    // the screen shows the film's title card, and the trailer itself plays on it while a visitor is at this stop
    // (until 14 December it showed a still of the valley). The card is 2.71 to 1, the screen 2.78: a sliver is cut top and bottom.
    const film = TL.load('media/trailer-poster.jpg'); film.colorSpace = THREE.SRGBColorSpace; film.repeat.set(1, 0.975); film.offset.set(0, 0.0125);
    const scr = box(g, 25.6, 9.2, 0.2, new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: film, emissiveIntensity: 0.85, roughness: 1 }), 0, 9.6, -14.6); scr.castShadow = false;
    SCREEN.mat = scr.material; SCREEN.card = film;
    // two of the film's posters on stone plinths either side of the stage, turned toward the seats, like standees at a
    // cinema (in the bays beside the screen the pillars hid them)
    for (const side of [-1, 1]) {
      const { w, x, z, turn } = THEATRE_POSTER, pl = box(g, w * 0.55, 1.0, 0.9, m2, side * x, 0.5, z); pl.rotation.y = -side * turn;
      poster(g, POSTERS[side < 0 ? 0 : 2], w, side * x, 1.0 + 0.15 + w * 935 / 600 / 2, z, -side * turn);
    }
    // a film projector on a stone plinth in the middle of the floor, its brass lens on the screen and its two
    // reels standing up on top, so it reads as a projector from the seats and from the air (until 12 December
    // it was a plain dark box, and read as one)
    box(g, 1.6, 1.4, 1.6, m2, 0, 0.7, 12);
    const iron = new THREE.MeshStandardMaterial({ color: 0x34302b, metalness: 0.55, roughness: 0.5 }), brass = new THREE.MeshStandardMaterial({ color: 0xb08a48, metalness: 0.85, roughness: 0.32 });
    box(g, 0.56, 0.8, 1.15, iron, 0, 1.8, 12);                                                     // the body
    box(g, 0.62, 0.12, 1.25, iron, 0, 1.46, 12);                                                   // its base plate
    cyl(g, 0.13, 0.15, 0.42, brass, 0, 1.92, 11.25, 20).rotation.x = Math.PI / 2;                  // the lens, toward the screen
    cyl(g, 0.17, 0.17, 0.05, iron, 0, 1.92, 11.03, 20).rotation.x = Math.PI / 2;                   // its hood ring
    for (const [z, y, r] of [[11.55, 2.67, 0.42], [12.5, 2.63, 0.38]]) {                           // the feed reel in front, the take-up reel behind (clear of each other)
      cyl(g, r, r, 0.06, iron, 0, y, z, 32).rotation.z = Math.PI / 2;
      cyl(g, 0.07, 0.07, 0.14, brass, 0, y, z, 12).rotation.z = Math.PI / 2;                       // the hub
      box(g, 0.04, y - 2.15, 0.06, iron, 0.05, (y + 2.15) / 2, z);                                 // the arm it turns on
    }
    return { h: 21, size: 66, fw: 72 };
  },
  5(g) {                                                    // Khajuraho, the whole long temple
    model(g, 5, { w: 72, sz: 1.45, tint: 0xc9bba6 });
    return { h: 32, size: 78, fw: 96 };
  },
  6(g) {                                                    // Hoysala pillars on a star platform
    const m = stone(0x9c9182), m2 = stone(0x857b6e);
    const star = (R, r, n, h, mm, y) => {
      const sh = new THREE.Shape();
      for (let i = 0; i < n * 2; i++) { const a = (i + 0.5) / (n * 2) * Math.PI * 2, q = i % 2 ? r : R; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
      const e = add(g, new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }), mm, 0, y + h, 0); e.rotation.x = Math.PI / 2; return e;
    };
    star(21, 16.5, 16, 1.4, m2, 0); star(18.5, 14.6, 16, 1.2, m, 1.4);
    steps(g, 6, 3, 2.6, 5, m2, 0, 0, 17.5);
    model(g, 6, { w: 27, y: 2.45 });
    return { h: 13, size: 50, fw: 52 };
  },
  7(g) {                                                    // Vittala stone chariot and the musical pillars
    const m = stone(0xb3a08f), m2 = stone(0x9f8c7b);
    model(g, 7, { h: 8.4, sy: 0.9, z: 10 });
    box(g, 30, 1.6, 14, m2, 0, 0.8, -6); steps(g, 8, 3, 1.6, 4, m2, 0, 0, 1);
    for (let i = 0; i < 8; i++) for (const z of [-10.5, -6, -1.5]) {
      const x = -12.6 + i * 3.6;
      box(g, 1.3, 0.6, 1.3, m2, x, 1.9, z); box(g, 1.4, 0.6, 1.4, m2, x, 6.3, z);
      for (const k of [-0.32, 0.32]) cyl(g, 0.3, 0.34, 3.8, m, x + k, 4.1, z, 8);
    }
    box(g, 31, 0.9, 15, m, 0, 7.05, -6); box(g, 26, 0.7, 11, m2, 0, 7.85, -6);
    // (Until 12 December a ridge of nine great boulders, 8 to 18 m across, stood hard behind the hall and
    // rose above its roof; they were taken away so the hall stands clear against the trees. The broken
    // granite country round it is the boulder field below, kept back from the hall.)
    return { h: 10, size: 44, fw: 40 };
  },
  8(g) {                                                    // Koothambalam roof over a brass lamp
    model(g, 8, { w: 30 });
    cyl(g, 1.1, 1.4, 0.5, gold, 0, 0.25, 15, 16); cyl(g, 0.16, 0.22, 5.4, gold, 0, 3.2, 15, 10);
    for (let i = 0; i < 4; i++) cyl(g, 0.95 - i * 0.18, 0.5 - i * 0.08, 0.3, gold, 0, 2.2 + i * 1.1, 15, 16);
    cyl(g, 0, 0.12, 0.5, gold, 0, 6.15, 15, 10);                                    // a finial on top
    for (let i = 0; i < 5; i++) {                                                   // five wick flames round the top dish
      const a = i / 5 * Math.PI * 2 + 0.3;
      add(g, new THREE.SphereGeometry(0.09, 8, 6).scale(1, 1.8, 1), flameM, Math.cos(a) * 0.36, 5.82, 15 + Math.sin(a) * 0.36).castShadow = false;
    }
    return { h: 18, size: 46, fw: 46 };
  },
  9(g) {                                                    // Kakatiya gateway, the road runs through it
    model(g, 9, { h: 13 });
    box(g, 5, 3.2, 4, stone(0xb3aa9c), 15, 1.6, 2); box(g, 6.2, 0.4, 5.2, stone(0x9a9184), 15, 3.4, 2); hipRoof(g, 5.6, 4.6, 1.5, 2, stone(0x8a8176, { side: THREE.DoubleSide }), 15, 3.6, 2);
    return { h: 13, size: 34, fw: 24 };
  },
};

const places = [];                                         // everything the camera can visit
const BUILT = [];                                          // each monument's group and the hill's, for the low built things in them (see lumps)
for (const s of STOPS) {
  const p = new THREE.Vector3(s.at[0], s.pad.P, s.at[1]), face = s.face;
  const g = new THREE.Group(); g.position.copy(p); BUILT.push(g);
  g.rotation.y = face;
  const info = builders[s.n](g);
  box(g, info.size * 0.5, 4, info.size * 0.35, stone(0x8a8376), 0, -2.05, 0).castShadow = false;   // footing into the slope
  scene.add(g);
  places.push({ ...s, pos: p, face, ...info });
}

// ---------- the temple hill and the logo structure ----------
{
  const st = stone(0xc9c7c0), st2 = stone(0xaeaca5), g = new THREE.Group(); scene.add(g); BUILT.push(g);
  WAY ??= makeWay(); g.position.set(HX, WAY.gy, HZ);                                // the whole hill group, set at the head of the valley
  box(g, 35, 12, 45, stone(0xa8957c), 0, 36, -2); box(g, 32.5, 1, 42.5, stone(0xc2ad90), 0, 42.5, -2);            // plinth on the flat hilltop
  model(g, 0, HILL);                                                                // pillared hall and curved tower, front steps toward the terrace
  // carved terrace that carries the letters
  box(g, 66, 20, 15, st2, 0, 8, 56); box(g, 68, 0.8, 16.4, st, 0, 18.4, 56);
  box(g, 67, 0.7, 15.9, st, 0, 17.65, 56); box(g, 66.5, 0.35, 15.5, st, 0, 16.9, 56);          // a moulded cornice under the slab, two lines of shadow
  for (let i = -5; i <= 5; i++) box(g, 1.2, 14, 0.8, st, i * 6, 10, 63.7);
  buildWay(g, st, st2);
  // the logo, built as a row of standing stone letters cut from the real wordmark
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = img.width * 2; c.height = img.height * 2;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const w = 54, h = w * img.height / img.width, geo = new THREE.PlaneGeometry(w, h), N = 22, depth = 2.4;
    // The letters' body behind the face is the terrace's own dressed stone, at its size on the terrace (TILE metres a
    // repeat), so that seen from the side or turned round behind (the hand turns 110 degrees at the hill) they read as
    // carved stone: until 13 December they were a flat grey cut-out there. The face is as it was. The wordmark's outline
    // comes from a mask, its coverage in the green channel, cut where the face is cut (half covered), laid by a second
    // set of coordinates, the stone by the first, in metres, as blockUV lays it on the terrace.
    const mk = document.createElement('canvas'); mk.width = c.width; mk.height = c.height;
    const mx = mk.getContext('2d'); mx.fillStyle = '#000'; mx.fillRect(0, 0, mk.width, mk.height); mx.drawImage(c, 0, 0);
    const mask = new THREE.CanvasTexture(mk); mask.anisotropy = 8; mask.channel = 1;
    const bgeo = geo.clone(), buv = bgeo.attributes.uv, bpos = bgeo.attributes.position; bgeo.setAttribute('uv1', buv.clone());
    for (let k = 0; k < buv.count; k++) buv.setXY(k, bpos.getX(k) / TILE, bpos.getY(k) / TILE);
    const body = seated(new THREE.MeshStandardMaterial({ color: 0xb98a2c, metalness: 0.75, map: stone.map ??= tex('blocks'), alphaMap: mask, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, envMapIntensity: 1.2 }));
    for (let i = 0; i < N; i++) {
      const front = i === N - 1;
      const m = new THREE.Mesh(front ? geo : bgeo, front ? new THREE.MeshStandardMaterial({ map: tex, color: 0xe0aa3e, metalness: 0.9, roughness: 0.34, envMapIntensity: 1.5, emissive: 0x2a1a04, alphaTest: 0.5, side: THREE.DoubleSide }) : body);   // gold, as in the logo film (stone until 18 December)
      m.position.set(0, 18.8 + h / 2 + 0.9, 55 + depth * i / (N - 1)); m.castShadow = i % 7 === 0 || front; m.receiveShadow = true; g.add(m);   // on a plinth 0.9 m high (0.5 until 13 December), clear of the stairs' top
    }
    box(g, w + 2, 0.9, depth + 1.6, st, 0, 19.25, 56.2);
  };
  img.src = 'media/logo.png';
  places.push({ n: 0, title: 'Creativeland Studios', pos: new THREE.Vector3(HX, 22, HZ + 30), face: 0, h: 60, size: 105, hill: true });
}

// ---------- the set-ups: how the camera frames each stop ----------
// Every stop has a set-up, as on a film: where the camera stands round the monument (az, from its front;
// or th, a fixed bearing), how high above the ground under it (eye, in metres), what it aims at (ty, a share
// of the monument's height; dz moves the aim forward), how much of the frame the monument fills, and a
// longer lens than before. The
// monument sits on the left third of a wide screen (the card has the right) and in the upper part of a
// phone (the card has the bottom). That is done by shifting the lens, not by turning the camera, so
// walls and pillars stay upright, as with an architectural lens.
const SHOT = {
  1: { az: 0.55, eye: 3.5, ty: 0.42, fill: 0.7 },                // the wheel, low, three-quarter, the sun glancing off its far rim
  2: { th: 0.04, eye: 1.8, r: 103, ty: 0.3, fill: 0.7, fovW: 45, syW: 0.083, back: 0.1, round: 0, push: 0.02, keep: 0.35 },   // from low beside the flooded rice fields: the tower stands over them and again in their water, against the peaks (until 12 December: from the meadow to its south-east, against the evening sun)
     // At rest it only pushes in, and gently (2 m): the fields lie a few metres off, and the drift round (until 13 December) swung the camera 5 m
     // sideways, so the flooded field under the tower slid away and a planted one, which holds no reflection, took its place, and the full push-in
     // (5 m) brought the near field down behind the bar of stops. On a wide screen the lens is a little
     // wider (45 degrees, 40 until 13 December) and the picture sits a little higher, so the tower has room above it and its reflection stands clear
     // above the bar of stops instead of behind it. Only the lens changed, not where the camera stands, so nothing planted moved with it.
     // keep: where the tower's top has to be kept clear of the bar across the top of the screen (keepTop: on a phone, a tablet or a small
     // laptop), the reflection of its lower third stays in view as well, above the card or the bar of stops, while the panel is not open over it.
  3: { th: 0.55, camY: 6, r: 92, ty: 0.42, fill: 0.7 },        // from a crane out over the river, downstream: the water, the ghats running in along the bank, the towers side-lit by the low sun and again in the water
  4: { az: 0, eye: 3, dz: -10, r: 85, ty: 0.5, fill: 0.4 },     // from the top row of seats, down to the screen
  5: { th: 1.42, eye: 24, r: 112, ty: 0.06, fill: 0.5, fovW: 44, syW: 0.067 },   // from up on a crane over the stepped tank: its lotus and dark water lead the eye to the great tower
     // The crane stands 21 m up (18 m until 13 December). Where the tower's top has to be kept below the bar across the top of the screen (keepTop:
     // on a phone, a tablet or a small laptop), the picture slides down, and from 18 m up that brought the skyline of the far western hills down to
     // the very top of the screen, where the evening sky glowing through a dip in them showed as a pale half disc over the bar, like a sun or a moon
     // cut off. From 21 m the hills stand higher behind the tower, out of the frame. Looking down a little more put the tank lower in the frame, so on
     // a wide screen the lens is a little wider (44 degrees, 42 until 13 December) and the picture a little higher: the tank's water stands exactly
     // where it did above the bar of stops, and the tower's top has more room under the top of the screen (34 px on 1920 x 1080, 18 before).
  6: { az: -0.6, eye: 2.5, r: 58, rTall: 84, ty: 0.45, fill: 0.62 },       // low, close, the steps of the star platform
  7: { az: 0.6, eye: 3.2, r: 60, ty: 0.45, fill: 0.62 },        // past the boulders to the chariot and the hall
  8: { az: 0.3, eye: 2.6, r: 56, ty: 0.3, fill: 0.72, fovW: 38 },  // across the lotus pond, the hall and its brass lamp standing in the water
  9: { az: Math.atan2(-18 - HX, 236 - (HZ + 56)), eye: 2.5, ty: 0.5, fill: 0.62, centre: true, round: 0, rTall: 37 },   // through the gateway, from on the line that
     // runs from the letters on the hill through its middle, so they stand centred in its opening; at rest it only pushes in, along that line, as a drift round
     // would slide them behind a pillar. On a phone it stands as close as on a wide screen (37 m; the gate's feet go out of frame): from further back the
     // opening is too narrow to hold the letters. (Until 12 December it was square on, 5 degrees off that line, 67 m back on a phone, and drifted round:
     // the C, then the ND, stood behind a pillar.)
  0: { th: 0.1, eye: 4, r: 150, ty: 0.4, fill: 0.62, h: 80, w: 70, at: [HX, 0, HZ + 26], fovTall: 60, sxTall: -0.033 },   // the temple hill, from the meadow at the foot of its stairs
     // On a phone the lens is a little wider and shifted, so the whole name stands in the frame, centred (until 13 December the C was cut off
     // by the left edge). Only the lens changes, not where the camera stands, so nothing planted round the valley moves with it.
};
function camPos(v, out = new THREE.Vector3()) { const s = Math.sin(v.ph); return out.set(v.t.x + v.r * s * Math.sin(v.th), v.t.y + v.r * Math.cos(v.ph), v.t.z + v.r * s * Math.cos(v.th)); }
// A set-up from its description: stand back until the monument fills its share of the frame, at the
// given height above the ground under the camera, aiming at the given point on the monument.
function shotOf(p, s, aspect = camera.aspect) {
  const tall = aspect < 1, fov = s.fov ?? (tall ? s.fovTall ?? 50 : s.fovW ?? 34), k = 2 * Math.tan(THREE.MathUtils.degToRad(fov) / 2);
  const h = s.h ?? p.h, th = s.th ?? p.face + s.az, a = th - p.face;
  const wide = s.w ?? p.fw * Math.abs(Math.cos(a)) + p.size * 0.6 * Math.abs(Math.sin(a));   // how wide the monument looks from there
  const r = (tall ? s.rTall : 0) || s.r || Math.max(h / s.fill, wide / ((tall ? 0.88 : 0.6) * aspect)) / k;
  const base = p.hill ? ground0(HX, HZ + 96) : p.pos.y, t = s.at ? new THREE.Vector3(s.at[0], base + h * s.ty, s.at[2]) : p.pos.clone().setY(base + h * s.ty);
  if (s.dz) t.add(new THREE.Vector3(Math.sin(p.face) * s.dz, 0, Math.cos(p.face) * s.dz));
  const v = { t, r, th, ph: Math.PI / 2, fov, sx: tall ? s.sxTall ?? 0 : s.centre ? 0 : 1 / 6, sy: tall ? 0.17 : s.syW ?? 0.05 };
  for (let i = 0; i < 3; i++) { const c = camPos(v); v.ph = Math.acos(THREE.MathUtils.clamp(((s.camY ?? ground(c.x, c.z) + s.eye) - t.y) / r, -1, 1)); }
  return v;
}
// The line of sight of every set-up (on a wide screen and on a phone), kept clear of trees, from the
// monument to a little behind the camera, so nothing stands in the shot or in its way in.
const SIGHT = places.flatMap((p) => [16 / 9, 0.46].map((asp) => {
  const s = SHOT[p.hill ? 0 : p.n], v = shotOf(p, s, asp), c = camPos(v), d = Math.hypot(c.x - v.t.x, c.z - v.t.z), k = s.back ?? 0.35;   // back: how far it runs on behind the camera, as a share of the distance
  return { ax: v.t.x, az: v.t.z, bx: c.x + (c.x - v.t.x) * k, bz: c.z + (c.z - v.t.z) * k, cx: c.x, cz: c.z, w: 6 + d * 0.06 };
}));
// Stop 9 is shot through the gateway, to the letters on the hill 300 m beyond: what shows through it, out to
// the letters, is kept clear of trees as well, as a wedge from the camera that widens to the letters' width
// (and a tree's crown) at the hill. Until 12 December only the way to the gateway was kept clear, and a tree
// could stand in front of the letters. Only trees are taken out of it, and only once everything else has been
// placed (see the woods below), so nothing else moves: past the gateway the line to the letters runs well above
// stones and scrub. (Kept out as things were placed, they moved bushes and stones into four other shots.)
const THROUGH = [16 / 9, 0.46].map((asp) => {                                   // from the camera on a wide screen and on a phone
  const p = places.find((q) => q.n === 9), c = camPos(shotOf(p, SHOT[9], asp));
  return { cx: c.x, cz: c.z, lx: HX, lz: HZ + 56, half: 30 };                       // the letters stand 56 m in front of the hill's middle, 54 m wide
});
const inThrough = (x, z, m) => THROUGH.some((s) => {
  const ux = s.lx - s.cx, uz = s.lz - s.cz, L = Math.hypot(ux, uz), k = ((x - s.cx) * ux + (z - s.cz) * uz) / (L * L);
  return k > 0 && k < 1 && Math.abs((x - s.cx) * uz - (z - s.cz) * ux) / L < s.half * k + 7 + m;
});
function inSight(x, z, m, near = false) {             // near: only right in front of the camera (for bushes)
  for (const s of SIGHT) {
    if (near) { if (Math.hypot(x - s.cx, z - s.cz) < 16 + m) return true; continue; }
    const ux = s.bx - s.ax, uz = s.bz - s.az, k = THREE.MathUtils.clamp(((x - s.ax) * ux + (z - s.az) * uz) / (ux * ux + uz * uz), 0, 1);
    if (Math.hypot(x - s.ax - ux * k, z - s.az - uz * k) < s.w + m) return true;
  }
  return false;
}
const SIGHT7 = SIGHT.filter((s, i) => places[i >> 1].n === 7);   // stop 7's two shots (wide and phone)
// A monument stands clear in its own shot: no stone stands behind it, inside its outline as the camera sees
// it, unless it is far enough back to read as part of the distance (the bigger the stone, the further).
// (12 December: the hill's boulders sat on stop 6's roof line and two great stones stood behind stop 7's hall.)
function backdrop(x, z, sz) {
  for (let i = 0; i < SIGHT.length; i++) {
    const p = places[i >> 1], s = SIGHT[i]; if (p.hill) continue;           // the hill's own stones are its look
    const vx = p.pos.x - s.cx, vz = p.pos.z - s.cz, vd = Math.hypot(vx, vz), bx = x - s.cx, bz = z - s.cz, bd = Math.hypot(bx, bz);
    if (bd < vd || bd - vd > 40 + sz * 12) continue;                         // in front (other rules see to those), or far back
    const ang = Math.acos(THREE.MathUtils.clamp((vx * bx + vz * bz) / (vd * bd), -1, 1));
    if (ang < Math.atan2(p.size * 0.5, vd) + Math.atan2(sz, bd) + 0.04) return true;
  }
  return false;
}
// ---------- lamps on the pilgrim path ----------
// A lamp stands where a traveller would want one, never in rows: where the way in from the gateway meets the
// path, on the outside of the sharper bends, at the hamlet, and halfway along the longer dark stretches
// between the stone lanterns at the stops. Each is the same turned stone lamp pillar as those at the stops,
// a little smaller (see the stone lanterns below), so the valley has one kind of lamp. None stands in a shot's
// line of sight, crowds a stone lantern or a monument, stands in water, or stands within 45 m of another.
// (A carved timber post with a hanging brass lamp was tried first: from a few metres off it read as a street lamp.)
// (Until 12 December a post stood every 15 m along both sides of the path, which read as a runway.)
const ROAD_LAMPS = [];
{
  const P = loopPts, N = P.length, ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const dir = (i) => { const a = P[(i - 2 + N) % N], b = P[(i + 2) % N]; return Math.atan2(b.z - a.z, b.x - a.x); };
  const bend = (i) => ang(dir((i + 10) % N) - dir((i - 10 + N) % N));            // how far the path turns over about 50 m, and which way
  // the lights there are already: the stone lanterns at each stop, along the avenue, round the tank and up the hill
  const lit = [];
  for (const p of places) { if (p.hill) continue; const fx = Math.sin(p.face), fz = Math.cos(p.face), d = p.size * 0.5 + 3; for (const sg of [-1, 1]) lit.push([p.pos.x + fx * d + fz * sg * 7, p.pos.z + fz * d - fx * sg * 7]); }
  for (let z = 252; z <= 290; z += 19) for (const sg of [-1, 1]) lit.push([-18 + sg * 8.5, z]);
  lit.push([TANK.x - TANK.hx - 3, TANK.z - TANK.hz - 3], [TANK.x + TANK.hx + 3, TANK.z - TANK.hz - 3], [TANK.x - TANK.hx - 3, TANK.z + TANK.hz + 3], [TANK.x + TANK.hx + 3, TANK.z + TANK.hz + 3]);
  for (const [x, z] of HILL_LAMPS) lit.push([x, z]);
  const at = [];
  const clear = (x, z) => !inSight(x, z, 2) && lit.every(([a, b]) => Math.hypot(x - a, z - b) > 16) && at.every(([a, b]) => Math.hypot(x - a, z - b) > 45)
    && places.every((q) => q.hill ? Math.hypot(x - HX, z - HZ) > 70 : Math.hypot(x - q.pos.x, z - q.pos.z) > q.size * 0.6 + 7)
    && PONDS.every((q) => pondE(q, x, z) > 1.25) && !(Math.abs(x - TANK.x) < TANK.hx + 4 && Math.abs(z - TANK.z) < TANK.hz + 4) && x < bankX(z) - 4;
  // beside the path at loop point i, on side sg (+1 left of the way round), `off` metres from its middle, just off its edge
  const put = (i, sg, off = 5.2) => {
    const a = P[(i - 2 + N) % N], b = P[(i + 2) % N], l = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l;
    const x = P[i].x + nx * off * sg, z = P[i].z + nz * off * sg;
    if (!clear(x, z)) return false;
    at.push([x, z, Math.atan2(-nx * sg, -nz * sg)]); return true;
  };
  // 1. where the way in meets the path, on the corner, facing the gateway
  { let j = 0, d = Infinity; P.forEach((q, i) => { const e = Math.hypot(q.x + 18, q.z - 206); if (e < d) { d = e; j = i; } }); for (const k of [6, -6, 12, -12]) if (put((j + k + N) % N, -1)) break; }
  // 2. on the outside of each sharp bend, at its sharpest
  for (let i = 0; i < N; i++) {
    const t = bend(i); if (Math.abs(t) < 0.62) continue;
    if (Math.abs(bend((i + 1) % N)) > Math.abs(t) || Math.abs(bend((i - 1 + N) % N)) > Math.abs(t)) continue;
    put(i, -Math.sign(t));
  }
  // 3. at the hamlet, where its yard opens on to the path
  { let j = 0, d = Infinity; P.forEach((q, i) => { const e = Math.hypot(q.x - HAMLET.x, q.z - HAMLET.z); if (e < d) { d = e; j = i; } }); for (const k of [0, 4, -4, 8, -8]) if (put((j + k + N) % N, Math.sign((HAMLET.x - P[j].x) * -(P[(j + 2) % N].z - P[j].z) + (HAMLET.z - P[j].z) * (P[(j + 2) % N].x - P[j].x)) || 1)) break; }
  // 4. halfway along any stretch that is still long and dark, on whichever side is free
  const lightAt = (i) => [...lit, ...at].some(([a, b]) => Math.hypot(P[i].x - a, P[i].z - b) < 22);
  for (let pass = 0; pass < 2; pass++) {
    let run = 0;
    for (let i = 0; i < N * 1.2; i++) {
      const k = i % N;
      if (lightAt(k)) { run = 0; continue; }
      if (++run < 44) continue;                                                     // about 110 m of dark path
      const m = (k - 22 + N) % N, sg = hash(m, 5) < 0.5 ? 1 : -1;
      if (put(m, sg) || put(m, -sg) || put((m + 4) % N, sg) || put((m - 4 + N) % N, -sg)) run = 0;
    }
  }
  for (const q of at) ROAD_LAMPS.push(q);
}

// ---------- lotus ----------
// Built from petals: an open flower is three rings of pointed, cupped petals, cream at the base and
// flushing pink toward the tips, round a yellow seed head, held a little above the water on its stalk.
// Buds are closed pink tears on taller stalks. Some leaves float flat and notched; others stand above
// the water as shallow green bowls. Every pond, and the tank, fills these lists; they are drawn together.
// Water lilies keep to the water itself: star-shaped flowers of narrow pointed petals, white, pink or
// pale blue, opening flat on the surface beside their notched pads.
const LOTUS = { pads: [], leaves: [], flowers: [], buds: [], lilies: [] };   // [x, water level, z, size, v]
const lotusKit = (() => {
  const paint = (g, f) => { const p = g.attributes.position, c = new Float32Array(p.count * 3), k = new THREE.Color();
    for (let i = 0; i < p.count; i++) { f(k, p.getX(i), p.getY(i), p.getZ(i)); c.set([k.r, k.g, k.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  const join = (list) => { const P = [], N = [], C = [];
    for (const g0 of list) { if (!g0.attributes.normal) g0.computeVertexNormals(); const g = g0.index ? g0.toNonIndexed() : g0;
      P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); C.push(...g.attributes.color.array); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; };
  const cream = new THREE.Color(0xf7ecdc), pink = new THREE.Color(0xe0779a), seedC = new THREE.Color(0xd8b443), stem = new THREE.Color(0x4d6a2e), leafA = new THREE.Color(0x4f6f2a), leafB = new THREE.Color(0x748f40);
  const stalk = (len) => paint(new THREE.CylinderGeometry(0.012, 0.016, len, 5).translate(0, -len / 2, 0), (k) => k.copy(stem));
  const petal = (len, wid, tilt, ang, lift) => {
    const g = new THREE.PlaneGeometry(1, 1, 4, 8), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2, v = p.getY(i) + 0.5, w = 0.5 * wid * Math.sin(Math.PI * Math.pow(v, 0.75));
      p.setXYZ(i, u * w, v * len, -0.4 * wid * u * u * (0.3 + 0.7 * Math.sin(Math.PI * v)) + 0.12 * len * v * v);   // cupped across, the tip turned a little out
    }
    paint(g, (k, x, y) => k.copy(cream).lerp(pink, Math.pow(Math.max(0, y) / len, 1.7)));
    g.rotateX(tilt); g.translate(0, 0, 0.03); g.rotateY(ang); g.translate(0, lift, 0); g.computeVertexNormals(); return g;
  };
  const flower = []; 
  for (let i = 0; i < 9; i++) flower.push(petal(0.5, 0.26, 1.05, i / 9 * 6.283, 0));
  for (let i = 0; i < 8; i++) flower.push(petal(0.46, 0.24, 0.6, (i + 0.5) / 8 * 6.283, 0.02));
  for (let i = 0; i < 6; i++) flower.push(petal(0.36, 0.2, 0.25, (i + 0.3) / 6 * 6.283, 0.04));
  flower.push(paint(new THREE.CylinderGeometry(0.09, 0.07, 0.08, 12).translate(0, 0.1, 0), (k) => k.copy(seedC)), stalk(1.4));
  const V2 = (x, y) => new THREE.Vector2(x, y);
  const bud = [paint(new THREE.LatheGeometry([V2(0, 0), V2(0.05, 0.02), V2(0.085, 0.08), V2(0.09, 0.15), V2(0.07, 0.24), V2(0.035, 0.31), V2(0, 0.36)], 10), (k, x, y) => k.copy(stem).lerp(pink, Math.min(1, y / 0.2))), stalk(1.6)];
  const leaf = [paint(new THREE.LatheGeometry([V2(0, 0), V2(0.2, 0.015), V2(0.38, 0.05), V2(0.5, 0.1), V2(0.53, 0.13)], 20), (k, x, y, z) => k.copy(leafA).lerp(leafB, Math.hypot(x, z) / 0.53)), stalk(1.4)];
  const lilyPetal = (len, wid, tilt, ang, lift) => {
    const g = new THREE.PlaneGeometry(1, 1, 3, 6), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2, v = p.getY(i) + 0.5, w = 0.5 * wid * Math.sin(Math.PI * Math.pow(v, 0.6));   // narrow, and pointed at the tip
      p.setXYZ(i, u * w, v * len, -0.25 * wid * u * u * Math.sin(Math.PI * v) + 0.05 * len * v * v);
    }
    paint(g, (k, x, y) => k.setRGB(1, 1, 1).multiplyScalar(0.8 + 0.2 * Math.min(1, Math.max(0, y) / len * 1.6)));
    g.rotateX(tilt); g.translate(0, 0, 0.02); g.rotateY(ang); g.translate(0, lift, 0); g.computeVertexNormals(); return g;
  };
  const lily = [];
  for (let i = 0; i < 12; i++) lily.push(lilyPetal(0.32, 0.12, 1.42, i / 12 * 6.283, 0));
  for (let i = 0; i < 10; i++) lily.push(lilyPetal(0.28, 0.11, 1.08, (i + 0.5) / 10 * 6.283, 0.01));
  for (let i = 0; i < 8; i++) lily.push(lilyPetal(0.21, 0.09, 0.68, (i + 0.25) / 8 * 6.283, 0.02));
  const lilyHeart = paint(new THREE.CylinderGeometry(0.075, 0.05, 0.08, 12).translate(0, 0.05, 0), (k, x, y) => k.copy(seedC).multiplyScalar(0.8 + 2 * y));
  // the pads: veins running out from the middle and a darker rim, under each pad's own green
  const padT = (() => { const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const x = cv.getContext('2d');
    x.fillStyle = '#d6d6d6'; x.fillRect(0, 0, n, n);
    let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(90,90,90,0.10)'; x.beginPath(); x.arc(rnd() * n, rnd() * n, 3 + rnd() * 14, 0, 6.283); x.fill(); }
    x.strokeStyle = 'rgba(255,255,255,0.32)'; x.lineWidth = 1.6;
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; x.beginPath(); x.moveTo(n / 2, n / 2); x.quadraticCurveTo(n / 2 + Math.cos(a + 0.08) * n * 0.25, n / 2 + Math.sin(a + 0.08) * n * 0.25, n / 2 + Math.cos(a) * n * 0.49, n / 2 + Math.sin(a) * n * 0.49); x.stroke(); }
    const g = x.createRadialGradient(n / 2, n / 2, n * 0.36, n / 2, n / 2, n / 2); g.addColorStop(0, 'rgba(60,60,60,0)'); g.addColorStop(1, 'rgba(60,60,60,0.55)'); x.fillStyle = g; x.fillRect(0, 0, n, n);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const pad = new THREE.CircleGeometry(1, 16, 0.3, 5.7).rotateX(-Math.PI / 2);
  const bloomM = breeze(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide, envMapIntensity: 0.7 }), 0.6);
  const leafM = breeze(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide, envMapIntensity: 0.5 }), 0.4);
  const padM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: padT, roughness: 0.42, envMapIntensity: 0.45, side: THREE.DoubleSide });   // waxy, but not white with the sky
  const lilyM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, envMapIntensity: 0.6 });
  return { flower: join(flower), bud: join(bud), leaf: join(leaf), lily: join(lily), lilyHeart, pad, bloomM, leafM, padM, lilyM };
})();
// sow lotus in drifts over a water: at(u, v) maps -1..1 across it to the world, or returns null where not to grow
// lily: the share of pads that carry a water lily in flower beside them
function sowLotus(n, y, seed, at, lily = 0.3) {
  for (let i = 0; i < n; i++) {
    const u = hash(i, seed) * 2 - 1, v = hash(i + 1, seed + 5) * 2 - 1, q = at(u, v);
    if (!q || fbm(q[0] * 0.15 + seed * 9, q[1] * 0.15, 2) < 0.42) continue;
    const k = hash(i + 3, seed), r = hash(i + 4, seed);
    if (k < 0.58) {
      const pr = 0.45 + r * 0.6; LOTUS.pads.push([q[0], y, q[1], pr, hash(i + 2, seed)]);
      if (hash(i + 7, seed) < lily) { const a = hash(i + 8, seed) * 6.283, d = pr * 0.75;
        LOTUS.lilies.push([q[0] + Math.cos(a) * d, y, q[1] + Math.sin(a) * d, 0.75 + hash(i + 9, seed) * 0.45, hash(i + 10, seed)]); }
    }
    else if (k < 0.76) LOTUS.leaves.push([q[0], y, q[1], 0.7 + r * 0.5, hash(i + 2, seed)]);
    else if (k < 0.9) LOTUS.flowers.push([q[0], y, q[1], 0.55 + r * 0.3, hash(i + 2, seed)]);
    else LOTUS.buds.push([q[0], y, q[1], 0.9 + r * 0.3, hash(i + 2, seed)]);
  }
}

// ---------- lotus ponds ----------
// Each pond is an uneven oval of dark water in its basin, edged with worn stone, with a flight of
// bathing steps on the side facing the hill and lotus leaves gathered in drifts.
{
  PONDS.forEach((q, k) => {
    const n = 56, wet = new THREE.Shape(), out = new THREE.Shape(), hole = new THREE.Path();
    const rad = (a) => 1 + 0.09 * Math.sin(a * 2 + k) + 0.07 * (fbm(Math.cos(a) * 1.4 + k * 7, Math.sin(a) * 1.4, 3) - 0.5) * 2;
    for (let i = 0; i <= n; i++) {
      const a = i / n * Math.PI * 2, f = rad(a), ca = Math.cos(a), sa = Math.sin(a);
      const ix = ca * q.rx * f, iy = sa * q.ry * f, ox = ca * (q.rx * f + 1.7), oy = sa * (q.ry * f + 1.7);
      wet[i ? 'lineTo' : 'moveTo'](ix, iy); hole[i ? 'lineTo' : 'moveTo'](ix, iy); out[i ? 'lineTo' : 'moveTo'](ox, oy);
    }
    out.holes.push(hole);
    const L = q.level ?? (ground(q.p.x, q.p.z), q.level);
    const grp = new THREE.Group(); grp.position.set(q.p.x, 0, q.p.z); grp.rotation.y = -q.t; scene.add(grp);
    const water = new THREE.ShapeGeometry(wet, 40), wm = waterM(0x1d302d, 3, 3, q.mirror && !LITE ? 1.15 : 0.4);   // without a mirror (or on a phone), less of the pale sky, so it reads as deep water
    Object.assign(wm, { roughness: 0.13, metalness: 0 });
    const body = { ...(q.mirror && !LITE ? AQUA : AQUA_DEEP), kind: 'oval', at: new THREE.Vector4(q.p.x, q.p.z, Math.cos(q.t), Math.sin(q.t)), r: new THREE.Vector2(q.rx, q.ry) };
    const w = q.mirror ? mirrorWater(water, wm, new THREE.Vector3(q.p.x, L, q.p.z), 'pond' + k, 170, undefined, { body }) : new THREE.Mesh(water, waterFx(wm, { key: 'pond' + k, glint: 0.35, body }));
    w.rotation.x = -Math.PI / 2; w.position.y = L - 0.35; w.receiveShadow = true; grp.add(w);
    const rim = new THREE.ExtrudeGeometry(out, { depth: 1.1, bevelEnabled: false, curveSegments: 4 }); rim.rotateX(-Math.PI / 2);
    add(grp, rim, stone(0x948775), 0, L - 0.95, 0).castShadow = false;
    // bathing steps on the side nearest the hill
    const hl = Math.hypot(q.p.x, q.p.z), dX = -q.p.x / hl, dZ = -q.p.z / hl, cs = Math.cos(q.t), sn = Math.sin(q.t);
    const lu = dX * cs + dZ * sn, lv = -dX * sn + dZ * cs, kk = 0.97 / Math.hypot(lu / q.rx, lv / q.ry), ex = lu * kk, ez = -lv * kk;
    const st = new THREE.Group(); st.position.set(lu * kk, L, lv * kk); st.rotation.y = Math.atan2(lu, lv); grp.add(st);
    for (let i = 0; i < 4; i++) box(st, 7 - i * 0.4, 0.4, 1.1, stone(0x9c8f7c), 0, -0.1 - i * 0.38, -0.2 - i * 1.0).castShadow = false;
    // lotus in drifts, kept clear of the steps and of the stone edge
    sowLotus(Math.round(q.rx * q.ry * 3.2), L - 0.35, k * 13 + 3, (u, v) => {
      if (u * u + v * v > 0.8) return null;
      const x = u * q.rx, z = v * q.ry;
      if ((x - ex) ** 2 + (z + ez) ** 2 < 40) return null;
      if (q.mirror && Math.abs(x) < 5.5 && hash(u * 91, v * 37) > 0.3) return null;   // thinner where the hall stands in the water
      return [q.p.x + x * Math.cos(q.t) - z * Math.sin(q.t), q.p.z + x * Math.sin(q.t) + z * Math.cos(q.t)];
    });
  });
}

// ---------- the stepped tank, the ghats and the boulder field ----------
{
  // A stepped tank (kalyani) beside the long temple: six tiers of stone stepping down to dark water.
  ground(TANK.x, TANK.z); const L = TANK.level, tg = new THREE.Group(); tg.position.set(TANK.x, 0, TANK.z); scene.add(tg);
  const t1 = stone(0xa8977d), t2 = stone(0x948470), W1 = 1.7;
  for (let i = 0; i < 6; i++) {
    const a = TANK.hx - i * W1, b = TANK.hz - i * W1, top = L + 0.3 - i * 0.95, h = top - (L - 7), y = top - h / 2, m = i % 2 ? t2 : t1;
    box(tg, 2 * a, h, W1, m, 0, y, -(b - W1 / 2)); box(tg, 2 * a, h, W1, m, 0, y, b - W1 / 2);
    box(tg, W1, h, 2 * b - 2 * W1, m, -(a - W1 / 2), y, 0); box(tg, W1, h, 2 * b - 2 * W1, m, a - W1 / 2, y, 0);
  }
  {                                                                                // the open water inside the lowest tiers
    const ox = TANK.hx - 4 * W1 + 0.4, oz = TANK.hz - 4 * W1 + 0.4, wm = waterM(0x0f1b17, 3, 3, 0.35);
    Object.assign(wm, { roughness: 0.12, metalness: 0, envMapIntensity: 0.5 });
    const tw = mirrorWater(new THREE.PlaneGeometry(2 * ox, 2 * oz), wm, new THREE.Vector3(TANK.x, L, TANK.z), 'tank', 200, undefined,
      { body: { ...(LITE ? AQUA_DEEP : AQUA), kind: 'box', at: new THREE.Vector4(TANK.x, TANK.z, 0, 0), r: new THREE.Vector2(ox, oz) } });
    tw.rotation.x = -Math.PI / 2; tw.position.y = L - 3.62; tw.receiveShadow = true; tg.add(tw);   // just below the lowest dry tier (at L - 3.5): level with it, the two flickered
    sowLotus(230, L - 3.62, 31, (u, v) => [TANK.x + u * (ox - 1.2), TANK.z + v * (oz - 1.2)]);
  }
  // Ghats: broad steps down the west bank to the water beside the shore temple.
  const gz = 62, dX = riverC(gz + 2) - riverC(gz - 2), gh = new THREE.Group(), bx = bankX(gz);
  gh.position.set(bx, 0, gz); gh.rotation.y = Math.atan2(dX, 4); scene.add(gh);
  const top = ground(bx - 10, gz), gm = stone(0xb0a28a), gm2 = stone(0x9a8c76);
  for (let i = 0; i < 10; i++) {
    const y1 = lerp(top + 0.2, -1.9, i / 9), h = y1 + 7;
    box(gh, 1.8, h, 64 - i * 1.2, i % 2 ? gm2 : gm, -9 + i * 1.8, y1 - h / 2, 0).castShadow = false;
  }
  // Boulders: the broken granite country of Hampi round the recording studio.
  let sd = 21; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, at = [];
  const p7 = STOPS.find((s) => s.n === 7).at;
  for (let i = 0; i < 900 && at.length < (LITE ? 40 : 70); i++) {
    const a = rnd() * 6.283, r = 20 + Math.sqrt(rnd()) * 85, x = -248 + Math.cos(a) * r, z = 105 + Math.sin(a) * r * 1.2;
    if ((x - p7[0]) ** 2 + (z - p7[1]) ** 2 < 32 ** 2 || nearRoad(x, z, 12)) continue;
    const sz = 2 + rnd() * rnd() * 9;
    if (at.some(([ax, az, as]) => (ax - x) ** 2 + (az - z) ** 2 < ((as + sz) * 0.8) ** 2)) continue;
    at.push([x, z, sz, rnd()]);
  }
  // none right in front of the lens at stop 7: one stood 7 m off, a stone cut by the frame's edge and a long
  // ledge across the bottom of the shot (taken out after the drawing, so the rest keep their places)
  const near7 = ([x, z, sz]) => SIGHT7.some((s) => Math.hypot(x - s.cx, z - s.cz) < 14 + sz * 1.3);
  // and none crowding the hall (12 December: two great stones stood hard behind it, as big as the hall):
  // the bigger a stone, the further from the hall it keeps, and further still behind the hall as the
  // camera sees it, so the hall stands clear against the trees and the hills
  const crowd = ([x, z, sz]) => {
    const d = Math.hypot(x - p7[0], z - p7[1]);
    if (d < 34 + sz * 2.6) return true;
    return SIGHT7.some((s) => {
      const vx = p7[0] - s.cx, vz = p7[1] - s.cz, bx = x - s.cx, bz = z - s.cz, bd = Math.hypot(bx, bz), vd = Math.hypot(vx, vz);
      return Math.acos(THREE.MathUtils.clamp((vx * bx + vz * bz) / (vd * bd), -1, 1)) < 0.62 && bd > vd - 10 && d < 45 + sz * 4;
    });
  };
  boulders(at.filter((b) => !near7(b) && !crowd(b) && !backdrop(b[0], b[1], b[2])).map(([x, z, sz, r]) => [x, ground(x, z), z, sz, r]), 0xaab4c0);
}

{
  const o = new THREE.Object3D(), c = new THREE.Color(), K = lotusKit;
  const inst = (geo, m, list, set) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, m, list.length);
    list.forEach((t, i) => { set(t, i, im); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.receiveShadow = true; scene.add(im); return im;
  };
  inst(K.pad, K.padM, LOTUS.pads, ([x, y, z, r, v], i, im) => { o.position.set(x, y + 0.03, z); o.rotation.set(0, v * 6.283, 0); o.scale.setScalar(r);
    const young = hash(v * 71, 9) < 0.08;                                                            // a few young pads still bronze-red
    im.setColorAt(i, young ? c.setHSL(0.04 + v * 0.03, 0.36, 0.3, THREE.SRGBColorSpace) : c.setHSL(0.22 + v * 0.06, 0.46, 0.2 + v * 0.1, THREE.SRGBColorSpace)); });
  const LILY = [0xfffaf0, 0xfffaf0, 0xfff4e6, 0xf4bccb, 0xeaa3b8, 0xb3bdf0];                         // most white, some pink, a few pale blue
  const lilyAt = ([x, y, z, r, v]) => { o.position.set(x, y + 0.07, z); o.rotation.set((v - 0.5) * 0.12, v * 40, 0); o.scale.setScalar(r); };
  inst(K.lily, K.lilyM, LOTUS.lilies, (t, i, im) => { lilyAt(t); im.setColorAt(i, c.set(LILY[Math.floor(hash(t[4] * 53, 4) * LILY.length)])); });
  inst(K.lilyHeart, K.lilyM, LOTUS.lilies, lilyAt);
  inst(K.leaf, K.leafM, LOTUS.leaves, ([x, y, z, r, v]) => { o.position.set(x, y + 0.15 + v * 0.7, z); o.rotation.set((v - 0.5) * 0.5, v * 40, (hash(v * 99, 3) - 0.5) * 0.5); o.scale.setScalar(r); });
  inst(K.flower, K.bloomM, LOTUS.flowers, ([x, y, z, r, v]) => { o.position.set(x, y + 0.1 + v * 0.45, z); o.rotation.set((v - 0.5) * 0.25, v * 50, 0); o.scale.setScalar(r); });
  inst(K.bud, K.bloomM, LOTUS.buds, ([x, y, z, r, v]) => { o.position.set(x, y + 0.3 + v * 0.6, z); o.rotation.set((v - 0.5) * 0.3, v * 30, (v - 0.5) * 0.2); o.scale.setScalar(r); });
}
const wind = { value: 0 };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Everything tall that stands in the open, for the camera's flights to keep clear of (see flightPath): a palm's trunk
// and its crown, a photographed tree, a stone lamp pillar, a marigold garland, the well. Each is an upright cylinder
// [x, z, bottom, top, radius, over], `over` set for a thing to be passed over and never round (a garland runs on for metres).
const TALL = [];
// The big stones, each as it is placed, in the same form: low and wide, for the visitor's own turns to rise over (see
// liftAt). The flights already pass them clear, so they are kept out of TALL and the flights stay as they were.
const STONES = [];
function stonesOf(im) {
  const g = im.geometry, m = new THREE.Matrix4(), b = new THREE.Box3();
  if (!g.boundingBox) g.computeBoundingBox();
  for (let i = 0; i < im.count; i++) {
    im.getMatrixAt(i, m); b.copy(g.boundingBox).applyMatrix4(m);
    STONES.push([(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, b.min.y, b.max.y, Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2]);
  }
}
// ---------- the hamlet, the great tree, boats and festoons ----------
// The life of the valley between the monuments, all made here: rice fields with earth bunds, flooded
// ones holding the evening sky and green ones in rows; round thatched huts of red mud; a stone well with
// its pulley; haystacks; a bullock cart resting on its shafts; banana plants with torn leaves; a great
// tree with a stone platform and small oil lamps on its edge; country boats moored at the ghats; and
// strings of marigold hung between the lamps on the way in. No figures of gods anywhere.
{
  let s = 71; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const paint = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  // thatch: thousands of short straws running down the slope, weathered grey-gold
  const thatchT = paint(512, 256, (x, w, h) => {
    x.fillStyle = '#5e4c33'; x.fillRect(0, 0, w, h);
    const tone = ['#9c8256', '#8a7149', '#b39867', '#76613f', '#a68c5d', '#c0a674'];
    for (let i = 0; i < 9000; i++) { const px = rnd() * w, py = rnd() * h, l = 14 + rnd() * 40, a = (rnd() - 0.5) * 0.25;
      x.strokeStyle = tone[Math.floor(rnd() * tone.length)]; x.globalAlpha = 0.55 + 0.45 * rnd(); x.lineWidth = 1 + rnd() * 1.4;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.sin(a) * l, py + Math.cos(a) * l); x.stroke(); }
    x.globalAlpha = 1;
  });
  // red mud plaster, mottled, splashed darker at the foot, with a band of lime wash
  const mudT = paint(256, 128, (x, w, h) => {
    x.fillStyle = '#93704f'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(96,66,44,0.2)' : 'rgba(176,146,112,0.16)'; x.beginPath(); x.arc(rnd() * w, rnd() * h, 2 + rnd() * 9, 0, 6.283); x.fill(); }
    const g = x.createLinearGradient(0, h * 0.78, 0, h); g.addColorStop(0, 'rgba(80,46,26,0)'); g.addColorStop(1, 'rgba(80,46,26,0.75)'); x.fillStyle = g; x.fillRect(0, h * 0.7, w, h * 0.3);
    x.fillStyle = 'rgba(214,204,182,0.45)'; x.fillRect(0, h * 0.66, w, 2);
  });
  const woodT = paint(128, 128, (x, w, h) => {
    x.fillStyle = '#5a4a3a'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { x.strokeStyle = rnd() < 0.5 ? 'rgba(40,26,16,0.35)' : 'rgba(150,112,76,0.3)'; x.lineWidth = 1 + rnd() * 2; const yy = rnd() * h;
      x.beginPath(); x.moveTo(0, yy); x.bezierCurveTo(w * 0.3, yy + (rnd() - 0.5) * 6, w * 0.7, yy + (rnd() - 0.5) * 6, w, yy); x.stroke(); }
  });
  const thatchM = new THREE.MeshStandardMaterial({ map: thatchT, roughness: 1, side: THREE.DoubleSide, color: 0xe6dccb });
  const hayM = new THREE.MeshStandardMaterial({ map: thatchT, roughness: 1, color: 0xe2d2ae });
  const mudM = seated(new THREE.MeshStandardMaterial({ map: mudT, roughness: 1, side: THREE.DoubleSide, color: 0xd6cbbd })), plinthM = seated(new THREE.MeshStandardMaterial({ color: 0x6a5240, roughness: 1, map: tex('g_dry_c', 3, 1) }));
  const woodM = new THREE.MeshStandardMaterial({ map: woodT, roughness: 0.9 });
  const darkM = new THREE.MeshStandardMaterial({ color: 0x1e140c, roughness: 1 });
  const potM = new THREE.MeshStandardMaterial({ color: 0x7a4630, roughness: 0.85 });
  const V2 = (x, y) => new THREE.Vector2(x, y);
  const mesh = (geo, m, x, y, z, ry = 0, sc = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(sc); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  // a shaggy surface: every point pushed in or out a little by smooth noise of where it is, so seams stay closed
  const shag = (geo, amp, f = 1.6, keepBase = true) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 1e-4) continue;
      const k = 1 + amp * (vnoise(x * f + 3, y * f * 1.3 + z * f) - 0.5) * (keepBase ? sm(0, 0.4, y) : 1);
      p.setXYZ(i, x * k, y, z * k);
    }
    geo.computeVertexNormals(); return geo;
  };

  // ---- the rice fields ----
  {
    const L = FIELD.level, cw = 2 * FIELD.hx / FIELD.nx, cd = 2 * FIELD.hz / FIELD.nz;
    // still water a hand deep over dark mud: barely ruffled, holding its reflection against the dark, without
    // the glitter of open water (until 12 December it was a pale grey-green, and seen close it read as a grey
    // slab strewn with white sparks)
    const wm = waterM(0x1b211d, 6, 6, 2.4); Object.assign(wm, { roughness: 0.04, metalness: 0.05 }); wm.normalScale.set(0.07, 0.07);
    const wetAt = [];
    // the bunds: low banks of earth along every edge, rounded on top
    const bundM = seated(new THREE.MeshStandardMaterial({ color: 0xa8a47a, roughness: 1, map: tex('g_meadow_c', 2, 8) }));
    const bund = (len) => { const g = new THREE.CylinderGeometry(0.42, 0.42, len, 10, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); g.scale(1, 0.85, 1); return g; };
    for (let k = 0; k <= FIELD.nx; k++) { const g = bund(2 * FIELD.hz + 0.8); g.rotateY(Math.PI / 2); mesh(g, bundM, FIELD.x - FIELD.hx + k * cw, L + 0.02, FIELD.z); }
    for (let k = 0; k <= FIELD.nz; k++) mesh(bund(2 * FIELD.hx + 0.8), bundM, FIELD.x, L + 0.02, FIELD.z - FIELD.hz + k * cd);
    // flooded fields hold water a hand deep, with young rice standing out of it in rows; the others are green rice, knee high
    const young = [], grown = [];
    let rs = 73; const rr = () => (rs = (rs * 16807) % 2147483647) / 2147483647;   // a run of random numbers of the rice's own, so which fields are flooded moves nothing else in the hamlet
    for (let j = 0; j < FIELD.nz; j++) for (let i = 0; i < FIELD.nx; i++) {
      const wet = FIELD.wet[j * FIELD.nx + i], x0 = FIELD.x - FIELD.hx + i * cw, z0 = FIELD.z - FIELD.hz + j * cd;
      if (wet) wetAt.push([x0 + cw / 2 - FIELD.x, z0 + cd / 2 - FIELD.z]);
      const sp = LITE ? 1.3 : 1, dx = (wet ? 0.8 : 0.62) * sp, dz = (wet ? 0.55 : 0.45) * sp, list = wet ? young : grown;
      for (let x = x0 + 0.9; x < x0 + cw - 0.6; x += dx) for (let z = z0 + 0.8; z < z0 + cd - 0.6; z += dz) {
        if (wet && rr() < 0.18) continue;                                                    // gaps where seedlings failed
        list.push([x + (rr() - 0.5) * 0.12, L + (wet ? 0.05 : 0.02), z + (rr() - 0.5) * 0.12, wet ? 0.32 + rr() * 0.16 : 0.7 + rr() * 0.25, rr()]);
      }
    }
    // The flooded fields are one still mirror: from low beside them they hold the sky, the peaks and the tower of
    // stop 2 (until 12 December they had no reflection of their own, and seen low across they read as grey slabs).
    {
      const P = [], N = [], U = [], I = [];
      wetAt.forEach(([x, z], k) => { const q = new THREE.PlaneGeometry(cw - 0.6, cd - 0.6).translate(x, -z, 0);
        P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); U.push(...q.attributes.uv.array); I.push(...Array.from(q.index.array, (v) => v + k * 4)); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
      const w = mirrorWater(g, wm, new THREE.Vector3(FIELD.x, L + 0.14, FIELD.z), 'paddy', 150, 0.02, { glint: 0.2, lite: 480, rice: [90, 170] });   // rice: as the seedlings fade (riceM)
      w.rotation.x = -Math.PI / 2; w.position.set(FIELD.x, L + 0.14, FIELD.z); w.receiveShadow = true; scene.add(w);
    }
    const riceM = fadeOut(new THREE.MeshStandardMaterial({ map: tex('grassc'), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.7, color: new THREE.Color(1.25, 1.85, 0.8), alphaToCoverage: true }), 1.5, 90, 170);
    riceM.map.wrapS = riceM.map.wrapT = THREE.ClampToEdgeWrapping;
    const inner = riceM.onBeforeCompile;
    riceM.onBeforeCompile = (sh) => { inner(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal); nonPerturbedNormal = normal;'); };
    const lean = new THREE.Vector3(0, 1, 0).addScaledVector(SUN, 0.4).normalize(), pos = [], nor = [], uvs = [], idx = [];
    [0, 1].forEach((j) => { const q = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0).rotateY(j * Math.PI / 2 + 0.4), b = j * 4;
      pos.push(...q.attributes.position.array); for (let e = 0; e < 4; e++) nor.push(lean.x, lean.y, lean.z);
      const uv = q.attributes.uv.array; for (let e = 0; e < uv.length; e += 2) uvs.push((1 + uv[e]) / 3, uv[e + 1]);
      idx.push(...Array.from(q.index.array, (v) => v + b)); });
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); rg.setIndex(idx);
    const o = new THREE.Object3D(), c = new THREE.Color();
    for (const [list, hue, lit] of [[grown, 0.24, 0.56], [young, 0.26, 0.66]]) {
      const im = new THREE.InstancedMesh(rg, riceM, list.length);
      list.forEach(([x, y, z, h, v], i) => { o.position.set(x, y, z); o.rotation.set(0, v * 6.283, 0); o.scale.set(h * 0.8, h, h * 0.8); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHSL(hue + v * 0.03, 0.6, lit + v * 0.08)); });
      im.receiveShadow = true; im.layers.set(NO_MIRROR); scene.add(im);
    }
    window.__rice = young.length + grown.length;
  }

  // ---- the huts, round a yard ----
  const HUTS = [[-8.5, -3.5, 1.15, 0.25], [1.5, 5, 1.28, -0.12], [10, -2.5, 1.08, -0.3]];   // offsets from the yard's centre, size, turn (door toward the yard)
  {
    const wall = new THREE.CylinderGeometry(2.3, 2.42, 2.2, 28, 1, true).translate(0, 1.1, 0);
    const plinth = new THREE.CylinderGeometry(2.75, 2.9, 0.4, 28).translate(0, 0.12, 0);
    const prof = [V2(0.02, 4.75), V2(0.3, 4.55), V2(1.05, 3.95), V2(1.9, 3.2), V2(2.65, 2.5), V2(3.15, 2.08), V2(3.3, 1.95)];
    const roof = new THREE.LatheGeometry(prof, 36); roof.attributes.uv.array.forEach((v, i, a) => { if (i % 2 === 0) a[i] = v * 7; });
    { const p = roof.attributes.position;                                          // a ragged eave: the straws hang to uneven lengths
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y > 2.1) continue;
        const n = vnoise(Math.atan2(x, z) * 9 + 4, 1.3); p.setY(i, y - 0.28 * n); } }
    shag(roof, 0.07, 2.2, false);
    for (const [dx, dz, k, ry] of HUTS) {
      const x = HAMLET.x + dx, z = HAMLET.z + dz, y = ground(x, z) - 0.05;
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry + Math.atan2(-dx, -dz); g.scale.setScalar(k); scene.add(g);
      for (const [geo, m] of [[plinth, plinthM], [wall, mudM], [roof, thatchM]]) { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); }
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.7, 0.3), darkM); door.position.set(0, 1.05, 2.3); g.add(door);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.16, 0.36), woodM); lintel.position.set(0, 1.95, 2.34); lintel.castShadow = true; g.add(lintel);
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8).scale(1, 1.4, 1), plinthM); top.position.y = 4.78; g.add(top);
      TALL.push([x, z, y, y + 4.9 * k, 3.3 * k]);                                    // for the flights
    }
    // a lamp glowing in one doorway: the yard is lived in
    const [dx, dz, k, ry] = HUTS[1], a = ry + Math.atan2(-dx, -dz), lx = HAMLET.x + dx + Math.sin(a) * 2.6 * k, lz = HAMLET.z + dz + Math.cos(a) * 2.6 * k;
    mesh(new THREE.SphereGeometry(0.07, 8, 6).scale(1, 1.5, 1), flameM, lx, ground(lx, lz) + 0.12, lz).castShadow = false;
    // clay water pots by the doors
    const pot = new THREE.LatheGeometry([V2(0, 0), V2(0.16, 0.02), V2(0.3, 0.2), V2(0.32, 0.36), V2(0.22, 0.56), V2(0.12, 0.62), V2(0.15, 0.7), V2(0.13, 0.72)], 16);
    HUTS.forEach(([dx, dz, k, ry], i) => { const a = ry + Math.atan2(-dx, -dz) + 0.6 + i * 0.3, px = HAMLET.x + dx + Math.sin(a) * 2.9 * k, pz = HAMLET.z + dz + Math.cos(a) * 2.9 * k;
      mesh(pot, potM, px, ground(px, pz) - 0.02, pz, i, 0.9 + 0.2 * i); if (i !== 1) mesh(pot, potM, px + 0.6, ground(px + 0.6, pz) - 0.02, pz + 0.3, i + 1, 0.7); });
    // saris drying on a line between two bamboo poles
    { const x0 = HAMLET.x - 10, z0 = HAMLET.z + 6, len = 7, ang = 0.5, ex = Math.cos(ang), ez = -Math.sin(ang);
      for (const t of [0, len]) mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 6).translate(0, 1.2, 0), woodM, x0 + ex * t, ground(x0 + ex * t, z0 + ez * t) - 0.1, z0 + ez * t);
      const y0 = ground(x0, z0) + 2.15, rope = mesh(new THREE.CylinderGeometry(0.01, 0.01, len, 4).rotateZ(Math.PI / 2), darkM, x0 + ex * len / 2, y0, z0 + ez * len / 2, ang);
      rope.castShadow = false;
      [[0.6, 1.5, 0xc8782a], [2.4, 1.2, 0x8e2c2a], [3.9, 1.45, 0x3a4a72], [5.6, 1.1, 0x557a3c]].forEach(([t, w, col], i) => {
        const g = new THREE.PlaneGeometry(w, 1.35, 6, 6).translate(0, -0.68, 0), p = g.attributes.position;
        for (let k = 0; k < p.count; k++) { const X = p.getX(k), Y = p.getY(k); p.setZ(k, 0.09 * Math.sin(X * 6 + i) * (0.4 - Y) - 0.1 * Y * Math.sin(X * 2.5 + i)); p.setY(k, Y - 0.08 * Math.cos(X / w * 3.14) ** 2 * (-Y)); }
        g.computeVertexNormals();
        const cm = breeze(new THREE.MeshStandardMaterial({ color: col, roughness: 0.9, side: THREE.DoubleSide }), 0.8, false);
        mesh(g, cm, x0 + ex * t, y0, z0 + ez * t, ang);
      }); }
  }

  // ---- haystacks: domed, shaggy, a pole through the top ----
  {
    const stack = shag(new THREE.LatheGeometry([V2(0, 0), V2(1.6, 0), V2(1.82, 0.8), V2(1.78, 1.8), V2(1.45, 2.75), V2(0.95, 3.45), V2(0.4, 3.9), V2(0, 4.02)], 40), 0.3, 2.4);
    const pole = new THREE.CylinderGeometry(0.05, 0.07, 1.7, 6).translate(0, 4.6, 0);
    const at = [[HAMLET.x + 16, HAMLET.z + 10, 1, 0], [HAMLET.x + 20.5, HAMLET.z + 5, 0.8, 1], [THRESH.x - 4, THRESH.z - 3, 1.1, 2], [THRESH.x + 3, THRESH.z - 5, 0.9, 3], [THRESH.x + 6, THRESH.z + 1, 0.75, 4]];
    for (const [x, z, k, v] of at) { const y = ground(x, z) - 0.1; mesh(stack, hayM, x, y, z, v * 1.7, k); mesh(pole, woodM, x, y, z, 0, k); TALL.push([x, z, y, y + 5.4 * k, 1.85 * k]); }
  }

  // ---- the well: a ring of stone, two posts, a beam and a pulley, a rope down to dark water ----
  {
    const x = HAMLET.x + 1, z = HAMLET.z - 8, y = ground(x, z), wm = stone(0x9a8f80), g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    add(g, new THREE.CylinderGeometry(1.35, 1.45, 1.2, 20, 1, true), wm, 0, 0.35, 0);
    add(g, new THREE.CylinderGeometry(1.0, 1.0, 1.4, 20, 1, true), stone(0x6f675c, { side: THREE.BackSide }), 0, 0.25, 0);
    add(g, new THREE.RingGeometry(1.0, 1.38, 20).rotateX(-Math.PI / 2), wm, 0, 0.95, 0);
    add(g, new THREE.CircleGeometry(1.0, 20).rotateX(-Math.PI / 2), darkM, 0, -0.35, 0);
    for (const sx of [-1, 1]) box(g, 0.2, 2.5, 0.2, woodM, sx * 1.15, 1.6, 0);
    add(g, new THREE.CylinderGeometry(0.07, 0.07, 2.6, 8).rotateZ(Math.PI / 2), woodM, 0, 2.75, 0);
    add(g, new THREE.TorusGeometry(0.2, 0.05, 6, 16), woodM, 0, 2.62, 0);
    add(g, new THREE.CylinderGeometry(0.012, 0.012, 2.3, 4), darkM, 0.2, 1.4, 0);
    add(g, new THREE.SphereGeometry(0.24, 12, 8).scale(1, 0.85, 1), new THREE.MeshStandardMaterial({ color: 0xb08a3c, roughness: 0.35, metalness: 0.8 }), 0.95, 1.12, 0.75);
    TALL.push([x, z, y, y + 2.9, 1.5, 1]);
  }

  // ---- a bullock cart at rest on the threshing floor, its shafts on the ground ----
  {
    const x = THRESH.x - 2, z = THRESH.z + 5, g = new THREE.Group(); g.position.set(x, ground(x, z), z); g.rotation.y = 0.9; g.scale.setScalar(1.25); scene.add(g);
    const R = 0.78;
    for (const sx of [-1, 1]) {
      add(g, new THREE.TorusGeometry(R, 0.07, 6, 28).rotateY(Math.PI / 2), woodM, sx * 0.85, R, 0);
      add(g, new THREE.CylinderGeometry(0.13, 0.13, 0.32, 10).rotateZ(Math.PI / 2), woodM, sx * 0.85, R, 0);
      for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, sp = new THREE.BoxGeometry(0.05, R * 0.95, 0.07); sp.translate(0, R * 0.47, 0); sp.rotateX(a); add(g, sp, woodM, sx * 0.85, R, 0); }
    }
    add(g, new THREE.CylinderGeometry(0.06, 0.06, 1.9, 8).rotateZ(Math.PI / 2), woodM, 0, R, 0);
    const bed = new THREE.Group(); bed.position.set(0, R + 0.1, 0); bed.rotation.x = 0.21; g.add(bed);   // tipped forward onto the shafts
    for (let k = -2; k <= 2; k++) box(bed, 0.26, 0.06, 2.6, woodM, k * 0.27, 0.05, 0.2);
    for (const sx of [-1, 1]) { box(bed, 0.07, 0.5, 2.6, woodM, sx * 0.72, 0.3, 0.2); box(bed, 0.1, 0.1, 3.4, woodM, sx * 0.3, -0.02, 2.3); }
    box(bed, 1.3, 0.12, 0.12, woodM, 0, 0.0, 3.9);                                  // the yoke, resting where the bullocks will stand
  }

  // ---- bananas: a soft stem and long, bowed leaves torn into strips by the wind, behind the huts ----
  {
    const leafT = paint(256, 128, (x, w, h) => {                                      // two leaves in one picture: a green one above, a dead one below
      x.clearRect(0, 0, w, h);
      const leaf = (y0, hh, cols, rib, tears, tip) => {
        const g = x.createLinearGradient(0, y0, 0, y0 + hh); cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c)); x.fillStyle = g;
        x.beginPath(); x.moveTo(0, y0 + hh / 2); for (let i = 0; i <= 20; i++) { const u = i / 20; x.lineTo(u * w, y0 + hh / 2 - hh * 0.47 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.04)), 0.45)); }
        for (let i = 20; i >= 0; i--) { const u = i / 20; x.lineTo(u * w, y0 + hh / 2 + hh * 0.47 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.04)), 0.45)); } x.fill();
        x.strokeStyle = 'rgba(30,45,12,0.3)'; x.lineWidth = 1; for (let u = 6; u < w; u += 4) { x.beginPath(); x.moveTo(u, y0 + hh / 2); x.lineTo(u + 7, y0 + 2); x.moveTo(u, y0 + hh / 2); x.lineTo(u + 7, y0 + hh - 2); x.stroke(); }
        x.fillStyle = rib; x.fillRect(0, y0 + hh / 2 - 1.5, w * 0.96, 3);
        if (tip) { x.globalCompositeOperation = 'source-atop'; const tg = x.createLinearGradient(w * 0.8, 0, w, 0); tg.addColorStop(0, 'rgba(122,96,48,0)'); tg.addColorStop(0.5, tip); tg.addColorStop(1, tip); x.fillStyle = tg; x.fillRect(w * 0.8, y0, w * 0.2, hh); x.globalCompositeOperation = 'source-over'; }   // the dry tip, only on the leaf
        x.globalCompositeOperation = 'destination-out';                                  // tears from the edge in toward the midrib
        for (let i = 0; i < tears; i++) { const u = 16 + rnd() * (w - 24), side = rnd() < 0.5 ? y0 : y0 + hh; x.lineWidth = 1.2 + rnd() * 1.6;
          x.beginPath(); x.moveTo(u, side); x.lineTo(u + 5, side > y0 ? y0 + hh / 2 + 3 : y0 + hh / 2 - 3); x.stroke(); }
        x.globalCompositeOperation = 'source-over';
      };
      leaf(0, 64, ['#44622a', '#5a7830', '#4e6c2a', '#3a561e'], '#b4ba7c', 12, 'rgba(122,96,48,0.8)');
      leaf(64, 64, ['#3e3020', '#5a4a30', '#4c3c26', '#36291a'], '#6e5e40', 40, null);
    });
    const leafM = breeze(new THREE.MeshStandardMaterial({ map: leafT, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7, envMapIntensity: 0.6, alphaToCoverage: true }), 0.22);
    leafM.map.wrapS = leafM.map.wrapT = THREE.ClampToEdgeWrapping;
    const stemM = new THREE.MeshStandardMaterial({ color: 0x4c5530, roughness: 0.8 });
    const plant = (seed) => {                                                         // one plant: a squat soft stem and a fountain of broad leaves, the old ones dead and hanging
      const P = [], U = [], n = 8 + Math.floor(hash(seed, 3) * 4), top = 1.95;
      const blade = (base, az, el, bend, L, w, fold, dead) => {                        // a leaf as a strip that bends from upright to drooping; its halves sag from the midrib
        const d = [Math.sin(az), 0, Math.cos(az)], S = [Math.cos(az), 0, -Math.sin(az)], M = 10, pts = [];
        let p = base.slice();
        for (let k = 0; k <= M; k++) {
          const t = k / M, ang = el - bend * t, T = [d[0] * Math.cos(ang), Math.sin(ang), d[2] * Math.cos(ang)];
          const Nn = [T[1] * S[2] - T[2] * S[1], T[2] * S[0] - T[0] * S[2], T[0] * S[1] - T[1] * S[0]];
          pts.push([p.slice(), Nn, t]);
          p = [p[0] + T[0] * L / M, p[1] + T[1] * L / M, p[2] + T[2] * L / M];
        }
        const v0 = dead ? 0.005 : 0.505, v1 = dead ? 0.495 : 0.995, vm = (v0 + v1) / 2;
        const edge = (q, sgn) => [q[0][0] + sgn * S[0] * w - q[1][0] * fold * w, q[0][1] + sgn * S[1] * w - q[1][1] * fold * w, q[0][2] + sgn * S[2] * w - q[1][2] * fold * w];
        for (let k = 0; k < M; k++) {
          const A = pts[k], B = pts[k + 1];
          for (const [sgn, ve] of [[-1, v0], [1, v1]]) {
            const q = [[...A[0], A[2], vm], [...B[0], B[2], vm], [...edge(B, sgn), B[2], ve], [...edge(A, sgn), A[2], ve]];
            for (const vi of [0, 1, 2, 0, 2, 3]) { const v = q[vi]; P.push(v[0], v[1], v[2]); U.push(v[3], v[4]); }
          }
        }
      };
      for (let i = 0; i < n; i++) {                                                   // young leaves stand near upright at the heart; older ones arch out and hang their tips
        const age = 1 - i / (n - 1), az = i * 2.4 + hash(i, seed) * 0.6;
        const el = 1.42 - 0.38 * age + 0.1 * (hash(i + 3, seed) - 0.5), bend = 0.5 + 1.9 * age + 0.4 * hash(i + 7, seed), L = 1.9 + 0.8 * hash(i + 5, seed) + 0.4 * age;
        blade([Math.sin(az) * 0.1, top - 0.3 * age, Math.cos(az) * 0.1], az, el, bend, L, 0.34 + 0.04 * hash(i + 9, seed), 0.28, false);
      }
      for (let i = 0, m = 2 + Math.floor(hash(seed, 5) * 2); i < m; i++) {           // dead leaves folded down against the stem
        const az = i * 2.1 + hash(i, seed + 4) * 1.5, y = top - 0.3 - 0.25 * i;
        blade([Math.sin(az) * 0.2, y, Math.cos(az) * 0.2], az, -1.42 - 0.1 * hash(i, seed + 6), -0.1, 0.8 + 0.5 * hash(i, seed + 8), 0.15, 0.7, true);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.computeVertexNormals();
      return g;
    };
    const kinds = [plant(11), plant(23), plant(37)], stem = new THREE.CylinderGeometry(0.17, 0.3, 2.1, 10).translate(0, 1.0, 0);
    const spots = [];
    for (const [cx, cz] of [[-14, 18], [-2, 20], [11, 17]]) for (let k = 0, n = 4 + Math.floor(rnd() * 3); k < n; k++) {   // clumps: a tall mother plant and her suckers
      const a = rnd() * 6.283, r = k ? 1 + rnd() * 2.2 : 0, x = HAMLET.x + cx + Math.sin(a) * r, z = HAMLET.z + cz + Math.cos(a) * r;
      if (roadDist(x, z) < 7 || inSight(x, z, 1)) continue;
      spots.push([x, z, k ? 0.6 + rnd() * 0.45 : 1.05 + rnd() * 0.2, rnd()]);
    }
    for (const [x, z, h] of spots) TALL.push([x, z, ground(x, z), ground(x, z) + 4.2 * h, 2.2 * h]);   // for the flights
    const o = new THREE.Object3D();
    kinds.forEach((geo, k) => {
      const list = spots.filter((p, i) => i % 3 === k), lm = new THREE.InstancedMesh(geo, leafM, list.length), sm2 = new THREE.InstancedMesh(stem, stemM, list.length);
      list.forEach(([x, z, h, v], i) => { o.position.set(x, ground(x, z) - 0.05, z); o.rotation.set(0, v * 6.283, (v - 0.5) * 0.12); o.scale.setScalar(h); o.updateMatrix(); lm.setMatrixAt(i, o.matrix); sm2.setMatrixAt(i, o.matrix); });
      lm.castShadow = sm2.castShadow = true; lm.receiveShadow = sm2.receiveShadow = true;
      lm.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafT, alphaTest: 0.4 });
      scene.add(lm, sm2);
    });
    window.__bananas = spots.length;
  }

  // ---- the great tree's platform: two tiers of dressed stone, worn smooth, with small oil lamps on its edge ----
  {
    const { x, z } = BIGTREE, y = ground(x, z), g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    add(g, new THREE.CylinderGeometry(BIGTREE.r, BIGTREE.r + 0.25, 1.1, 10), stone(0xa09581), 0, 0.15, 0);
    add(g, new THREE.CylinderGeometry(BIGTREE.r - 0.7, BIGTREE.r - 0.55, 0.5, 10), stone(0xa89c88), 0, 0.95, 0);
    const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 8, 6).scale(1, 1.6, 1), flameM, 9), dishes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.05, 0.05, 10), potM, 9), o = new THREE.Object3D();
    for (let i = 0; i < 9; i++) { const a = 0.4 + i * 0.32, r = BIGTREE.r - 0.25;
      o.position.set(x + Math.sin(a) * r, y + 0.73, z + Math.cos(a) * r); o.updateMatrix(); dishes.setMatrixAt(i, o.matrix);
      o.position.y += 0.07; o.updateMatrix(); lamps.setMatrixAt(i, o.matrix); }
    scene.add(lamps, dishes);
  }

  // ---- country boats at the ghats: plank hulls with upswept ends, two thwarts, a pole ----
  {
    const L = 7.5, Wd = 1.35, D = 0.62, P = [], U = [], idx = [], NU = 18, NV = 8;
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
      const u = i / NU, v = j / NV * 2 - 1, hw = Wd / 2 * Math.pow(Math.sin(Math.PI * u), 0.6), sheer = 0.45 * Math.pow(2 * u - 1, 4), dep = D * Math.pow(Math.sin(Math.PI * u), 0.35);
      P.push(v * hw, sheer - dep * (1 - v * v), (u - 0.5) * L); U.push(u * 3, j / NV);
    }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const hull = new THREE.BufferGeometry(); hull.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); hull.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); hull.setIndex(idx); hull.computeVertexNormals();
    const hullT = paint(256, 64, (x, w, h) => {                                    // a painted band under each gunwale, tarred planks below
      x.fillStyle = '#2b2721'; x.fillRect(0, 0, w, h);
      for (const y0 of [0, h - 12]) { x.fillStyle = '#3d6a80'; x.fillRect(0, y0, w, 12); x.fillStyle = '#9a3a22'; x.fillRect(0, y0 ? y0 - 3 : 12, w, 3); }
      x.strokeStyle = 'rgba(0,0,0,0.35)'; for (let y = 18; y < h - 18; y += 5) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); }
      for (let i = 0; i < 400; i++) { x.fillStyle = 'rgba(200,190,170,0.08)'; x.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 10, 1); }
    });
    const hullM = new THREE.MeshStandardMaterial({ map: hullT, roughness: 0.8, side: THREE.DoubleSide });
    for (const [z, off, turn, k] of [[178, 11, 0.08, 1.1], [188, 13.5, -0.05, 1], [199, 10.5, 0.15, 1.15], [214, 28, -0.3, 0.95]]) {   // upstream of the ghats, out of the shore temple's shot
      const x = bankX(z) + off, g = new THREE.Group(); g.position.set(x, -1.3 + 0.32, z); g.rotation.set(0.02, turn, 0.03 * (k - 0.9)); g.scale.setScalar(k); scene.add(g);
      const h = new THREE.Mesh(hull, hullM); h.castShadow = h.receiveShadow = true; g.add(h);
      for (const zz of [-1.3, 1.2]) box(g, Wd * 0.85, 0.06, 0.28, woodM, 0, 0.0, zz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 5.5, 6), woodM); pole.position.set(0.25, 0.35, 0.4); pole.rotation.set(1.35, 0, 0.12); g.add(pole);
    }
  }

  // ---- marigold garlands between the lamps on the way in from the gateway: flower heads strung close, in
  // bands of orange and yellow, with short strands hanging from the swag every couple of metres ----
  {
    const heads = [], o = new THREE.Object3D(), c = new THREE.Color();
    const ORANGE = [0xd8661a, 0xe07a1e, 0xcc5814], YELLOW = [0xe8b030, 0xf0c040];
    for (const sx of [-1, 1]) for (let z = 252; z < 290; z += 19) {
      const x = -18 + sx * 8.5, y0 = ground(x, z) + 3.0, y1 = ground(x, z + 19) + 3.0, sag = 1.0, at = (t) => [x, lerp(y0, y1, t) - sag * 4 * t * (1 - t), z + 19 * t];
      let n = 0;
      for (let t = 0.015; t < 0.985; t += 0.07 / 19, n++) {
        const [px, py, pz] = at(t), band = n % 14 < 9;
        heads.push([px + (rnd() - 0.5) * 0.04, py + (rnd() - 0.5) * 0.04, pz, 0.85 + rnd() * 0.4, band ? ORANGE[n % 3] : YELLOW[n % 2]]);
      }
      for (let t = 0.1; t < 0.95; t += 0.1) {                                        // a strand hanging from the swag, ending in a bigger flower
        const [px, py, pz] = at(t), m = 4 + Math.floor(rnd() * 4);
        for (let k = 1; k <= m; k++) heads.push([px + (rnd() - 0.5) * 0.02, py - k * 0.075, pz + (rnd() - 0.5) * 0.02, k === m ? 1.5 : 0.8 + rnd() * 0.3, k === m ? 0xb8401a : (k % 2 ? ORANGE[k % 3] : YELLOW[0])]);
      }
      for (let t = 0; t <= 1.001; t += 0.1) { const [px, py, pz] = at(t); TALL.push([px, pz, py - 0.75, py + 0.1, 0.3, 1]); }   // the swag and its strands, every 1.9 m
    }
    const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.058, 1), new THREE.MeshStandardMaterial({ roughness: 0.9, emissive: 0x140800, flatShading: true }), heads.length);
    heads.forEach(([x, y, z, sc, col], i) => { o.position.set(x, y, z); o.rotation.set(i * 1.3, i * 2.1, i * 0.7); o.scale.set(sc, sc * (0.8 + 0.2 * hash(i, 7)), sc); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(col).multiplyScalar(0.9 + 0.2 * hash(i, 9))); });
    im.castShadow = false; scene.add(im);
  }
}

// ---------- trees, bushes, grass and rocks ----------
// the breeze: plants lean with slow gusts that roll across the valley, and their leaves flutter
// grass shrinks away beyond near distance (n to f metres from the camera) and sways like the trees
// Far off, a clump of grass on a card shrinks to a few pixels, the mipmaps thin out its blades' alpha, and only
// its dense dark heart passed the alpha test: the meadow was dotted with dark specks (until 12 December). Here
// the blades are kept as the clump shrinks (the alpha is raised with the mipmap level, so about the same share
// of the clump shows), and with distance (20 to 80 m) a clump of grass takes on the colour of the ground it grows
// from (gTone, read off the ground under each clump).
// Where the ground it grows from turns away from the low sun, a clump is lit as that ground is (gNrm, the drawn
// ground's own normal under it), keeping a quarter of its cards' lean to the sun near to; on level ground and
// slopes that face the sun its blades lean to the light and glow gold against it, and far off every clump is
// lit as the ground. Until 12 December the cards leaned to the sun everywhere: on slopes turned away from it,
// where the ground lies in shade, the clumps still caught it in full and stood out as pale puffs (behind the
// stop 7 hall). For a day after, every clump was lit as the ground, and the meadow's grass lost its glow.
// w, h: the texture's size in texels; tone: whether the mesh carries gTone and gNrm (the grass), or only keeps its blades.
const BLADES = { keep: { value: 0.3 }, far: { value: 0.9 } };
function keepBlades(sh, w, h, tone) {
  sh.uniforms.uKeep = BLADES.keep; sh.uniforms.uFar = BLADES.far;
  if (tone) sh.vertexShader = 'attribute vec3 gTone, gNrm; varying vec3 vGTone, vGNrm; varying float vGShade;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vGTone = gTone; vGNrm = normalize((viewMatrix * vec4(gNrm, 0.0)).xyz);
    vGShade = 0.75 * smoothstep(0.17, 0.03, dot(gNrm, vec3(${SUN.x.toFixed(4)}, ${SUN.y.toFixed(4)}, ${SUN.z.toFixed(4)})));`);
  sh.fragmentShader = 'uniform float uKeep, uFar;\n' + (tone ? 'varying vec3 vGTone, vGNrm; varying float vGShade;\n' : '') + sh.fragmentShader
    .replace('#include <alphatest_fragment>', `{
      vec2 ts = vMapUv * vec2(${w}.0, ${h}.0);
      float mp = max(0.0, 0.5 * log2(max(dot(dFdx(ts), dFdx(ts)), dot(dFdy(ts), dFdy(ts)))));
      diffuseColor.a *= 1.0 + uKeep * mp;
      ${tone ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vGTone, uFar * smoothstep(20.0, 80.0, length(vViewPosition)));' : ''}
    }
    #include <alphatest_fragment>`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    ${tone ? 'normal = normalize(mix(normal, normalize(vGNrm), mix(vGShade, 1.0, uFar * smoothstep(20.0, 80.0, length(vViewPosition)))));' : ''}`);
}
// the ground's own colour under a point, as the ground shader starts from (its vertex colour and the tint it
// lays over its photographs), for the grass that stands on it
function groundTone(x, z) {
  const [i, u] = gridCell(GX, x), [j, v] = gridCell(GZ, z), w = GX.length, c = GROUND_MESH.geometry.attributes.color.array, k = (j * w + i) * 3, kz = k + w * 3;
  const at = (e) => (c[k + e] * (1 - u) + c[k + 3 + e] * u) * (1 - v) + (c[kz + e] * (1 - u) + c[kz + 3 + e] * u) * v;
  return [at(0) * 0.4, at(1) * 0.45, at(2) * 0.27];
}
// and the drawn ground's normal there (it lies in world space: the ground mesh is neither moved nor turned)
function groundNormal(x, z) {
  const [i, u] = gridCell(GX, x), [j, v] = gridCell(GZ, z), w = GX.length, n = GROUND_MESH.geometry.attributes.normal.array, k = (j * w + i) * 3, kz = k + w * 3;
  const at = (e) => (n[k + e] * (1 - u) + n[k + 3 + e] * u) * (1 - v) + (n[kz + e] * (1 - u) + n[kz + 3 + e] * u) * v;
  const a = at(0), b = at(1), c = at(2), l = Math.hypot(a, b, c) || 1;
  return [a / l, b / l, c / l];
}
function fadeOut(material, amp, n, f) {
  breeze(material, amp); const inner = material.onBeforeCompile;
  material.onBeforeCompile = (sh) => { inner(sh); sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 gc = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        transformed *= 1.0 - smoothstep(${n}.0, ${f}.0, distance(gc, cameraPosition));
      #endif`); };
  material.customProgramCacheKey = () => 'fade' + amp + n;
  return material;
}
// Leaves, fronds and trunks that come right up to the lens melt away there, as foliage does in a well-made game: under
// 1.4 m from the camera none of it is drawn, past 2.4 m all of it, and between the two a fine even scatter of it, thinning
// as it nears. Only the visitor's own turns ever bring the camera that close (the flights and the set-ups keep 2.5 m and
// more from everything), and without it a palm's crown or a tree passed through filled the screen, cut open by the lens.
// Shadows are drawn without it, so a tree melting at the lens still casts its shadow.
const NEAR_FADE = (k) => `if (${k} < 0.999 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= ${k}) discard;`;
function breeze(material, amp = 1, flutter = true) {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uT = wind;
    sh.vertexShader = 'uniform float uT;\nvarying vec3 vNearW;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 wp = instanceMatrix[3].xyz;
      #else
        vec3 wp = vec3(0.0);
      #endif
      float ph = wp.x * 0.045 + wp.z * 0.06;
      float gust = sin(uT * 0.9 - ph) + 0.5 * sin(uT * 2.1 - ph * 1.7);
      float hh = transformed.y * transformed.y * ${amp.toFixed(1)};
      transformed.x += gust * 0.035 * hh; transformed.z += gust * 0.016 * hh;
      float fl = sin(uT * 5.5 + position.x * 61.0 + position.z * 47.0 + position.y * 39.0 + ph);
      transformed += normal * fl * ${flutter ? '0.006' : '0.0'} * (0.4 + 0.6 * abs(gust)) * step(0.05, transformed.y);
      #ifdef USE_INSTANCING
        vNearW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
      #else
        vNearW = (modelMatrix * vec4(transformed, 1.0)).xyz;
      #endif`);
    sh.fragmentShader = 'varying vec3 vNearW;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      float nearK = smoothstep(1.4, 2.4, distance(vNearW, cameraPosition));
      ${NEAR_FADE('nearK')}`);
  };
  material.customProgramCacheKey = () => 'breeze2' + amp + flutter;
  return material;
}
// Photographed trees (CC0 Poly Haven "island tree" 01 and 02), each drawn as a picture of the real model
// taken from twelve sides under this valley's own sun. The picture that matches the viewing side is shown,
// turning to face the camera, and blended into the next as you move round, so a whole grove costs little.
// A second set of twelve was taken from 40 degrees above: seen from high up, the trees show their sunlit
// crowns instead of standing up as thin flat cut-outs, and the card leans back to match that view.
const IMP = {
  tree1: { file: 'tree1', hi: 'tree1hi', n: 12, cols: 4, rows: 3, frame: 5.5552 / 5.0274, big: 3.1089 / 2.7758 },     // frame size over tree height; high frame over low frame
  tree2: { file: 'tree2', hi: 'tree2hi', n: 12, cols: 4, rows: 3, frame: 5.2954 / 3.4066, big: 2.9654 / 2.6477 },
};
function impostorMaterial(kind, depth) {
  const d = IMP[kind], clamp = (t) => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
  const map = d.map ??= clamp(tex(d.file)), hiMap = d.hiMap ??= clamp(tex(d.hi));
  const m = depth ? new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 })
    : new THREE.MeshBasicMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, color: new THREE.Color(0.4, 0.5, 0.33), alphaToCoverage: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = wind; sh.uniforms.uSun = { value: SUN }; sh.uniforms.hiMap = { value: hiMap };
    sh.vertexShader = `uniform float uT; uniform vec3 uSun; varying vec2 vQ; varying float vF, vHi, vNear, vSun;
      ` + sh.vertexShader.replace('#include <project_vertex>', `
      vec3 ctr = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      float sx = length(instanceMatrix[0].xyz), sy = length(instanceMatrix[1].xyz);
      vec3 dv = ${depth ? 'uSun' : 'cameraPosition - ctr'}; dv.y = 0.0; dv = normalize(dv + vec3(1e-4, 0.0, 0.0));
      vec3 rgt = vec3(dv.z, 0.0, -dv.x);
      ${depth ? 'float hi = 0.0;' : `vec3 toCam = normalize(cameraPosition - ctr - vec3(0.0, sy * 0.35, 0.0));
      float hi = smoothstep(0.21, 0.59, asin(clamp(toCam.y, -1.0, 1.0)));       // from about 12 to 34 degrees above the tree`}
      float tilt = hi * 0.698, grow = mix(1.0, ${d.big.toFixed(4)}, hi);         // lean back towards the 40-degree view, and widen to its frame
      vec3 upv = vec3(-dv.x * sin(tilt), cos(tilt), -dv.z * sin(tilt));
      float ph = ctr.x * 0.045 + ctr.z * 0.06, gust = sin(uT * 0.9 - ph) + 0.5 * sin(uT * 2.1 - ph * 1.7);
      vec3 wpos = ctr + rgt * position.x * sx * grow + upv * position.y * sy * grow;
      wpos.xz += vec2(0.6, 0.3) * gust * 0.012 * position.y * position.y * sy * (1.0 - hi);
      vec4 mvPosition = viewMatrix * vec4(wpos, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      vF = mod(atan(dv.x, dv.z) / 6.2831853 * ${d.n}.0 + ${d.n}.0, ${d.n}.0);
      vQ = vec2(position.x * grow + 0.5, position.y * grow); vHi = hi;
      vSun = dot(rgt, normalize(vec3(uSun.x, 0.0, uSun.z)));                    // which side of the picture the sun is on
      // how far the card stands from the lens (it faces the camera through the trunk, leaning back as above): the whole
      // tree melts away between 3 and 1.8 m, as the leaves do (see NEAR_FADE); its shadow is drawn without this
      vNear = ${depth ? '1.0' : 'smoothstep(1.8, 3.0, dot(cameraPosition - ctr, vec3(dv.x * cos(tilt), sin(tilt), dv.z * cos(tilt))))'};`);
    sh.fragmentShader = `uniform sampler2D hiMap; varying vec2 vQ; varying float vF, vHi, vNear, vSun;
      vec2 cellUV(float k, vec2 q){ float c = mod(k, ${d.cols}.0), r = floor(k / ${d.cols}.0); return vec2((c + q.x) / ${d.cols}.0, 1.0 - (r + 1.0 - q.y) / ${d.rows}.0); }
      vec4 frameAt(sampler2D t, vec2 q){                                       // nothing outside the picture's own frame
        float k0 = floor(vF), w = vF - k0; vec2 c = clamp(q, 0.002, 0.998);
        vec4 a = mix(texture2D(t, cellUV(k0, c)), texture2D(t, cellUV(mod(k0 + 1.0, ${d.n}.0), c)), w);
        return a * step(abs(q.x - 0.5), 0.5) * step(abs(q.y - 0.5), 0.5);
      }
      ` + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      ${depth ? '' : NEAR_FADE('vNear')}`).replace('#include <map_fragment>', `
      vec4 sampledDiffuseColor = frameAt(map, vQ);
      if (vHi > 0.001) sampledDiffuseColor = mix(sampledDiffuseColor, frameAt(hiMap, (vQ - vec2(0.5, 0.0)) / ${d.big.toFixed(4)} + vec2(0.5, 0.0)), vHi);
      diffuseColor *= sampledDiffuseColor;
      ${depth ? '' : `// 18 December: the pictures were flat and dark, so each tree is given light: its crown brighter than its
      // foot, the side toward the sun brighter than the far side, sunlit leaves yellow-green and shaded ones cool
      float up = smoothstep(0.1, 0.95, vQ.y), side = clamp((vQ.x - 0.5) * 2.0 * vSun, -1.0, 1.0);
      float lm = dot(sampledDiffuseColor.rgb, vec3(0.3333)), lit = smoothstep(0.08, 0.45, lm) * (0.5 + 0.5 * up) * (0.6 + 0.4 * side);
      diffuseColor.rgb *= mix(mix(0.72, 1.5, up) * (1.0 + 0.4 * side), 2.3, vHi);          // seen from above, the whole crown is in the light
      diffuseColor.rgb *= mix(vec3(0.82, 0.96, 1.12), vec3(1.22, 1.14, 0.72), mix(lit, smoothstep(0.05, 0.3, lm), vHi));`}`);
  };
  m.customProgramCacheKey = () => 'imp5' + kind + (depth ? 'd' : '');
  return m;
}
const impGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
{
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const turnA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // Granite boulders on the hill's sides, back and crown, in piles: a big stone with smaller ones round
  // it, some resting on it. They break the hill's outline against the sky. The terrace, the stairs, the
  // landing and the temple's plinth keep clear.
  const HILL_ROCKS = [], PILES = [];
  WAY ??= makeWay();
  const nearWay = (lx, lz, m) => {                                               // within m metres of the stairs, the terrace, the landing or the plinth
    for (const r of WAY.runs) {
      const u = (lx - r.o[0]) * r.d[0] + (lz - r.o[1]) * r.d[1], v = (lx - r.o[0]) * r.n[0] + (lz - r.o[1]) * r.n[1];
      if (Math.hypot(Math.max(-u, u - r.S, 0), Math.max(Math.abs(v) - r.w / 2 - 0.8, 0)) < m) return true;
    }
    const box = (x0, x1, z0, z1) => Math.hypot(Math.max(x0 - lx, lx - x1, 0), Math.max(z0 - lz, lz - z1, 0)) < m;
    return box(-34, 34, 48, 64) || box(-15.5, 15.5, 25.5, 34.5) || box(-17.5, 17.5, -24.5, 20.5);
  };
  // stones keep off the way and out of the front, and none stand right behind the letters
  const keepClear = (lx, lz, s) => lz > 56 || nearWay(lx, lz, s * 0.9 + 2) || (Math.abs(lx) < 30 + s && lz > 28 && lz < 50);
  const inRock = (x, z, m = 0) => HILL_ROCKS.some(([rx, , rz, rs]) => (x - rx) ** 2 + (z - rz) ** 2 < (rs * 1.15 + 1 + m) ** 2);
  let pileNo = 0;
  {
    // Each stone is a rounded granite boulder, as at Hampi, sitting up on the slope: buried a little on its
    // uphill side, its downhill face clear. Some rest on the big stone of their pile.
    const put = (x, z, s, on) => {
      let y;
      if (on) y = on.c + on.s * 0.62 + s * 0.45;
      else {
        const yc = ground(x, z); let lo = yc;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) lo = Math.min(lo, ground(x + dx * s * 0.7, z + dz * s * 0.7));
        y = (yc + lo) / 2 + 0.15 * s;
      }
      HILL_ROCKS.push([x, y, z, s, rnd(), pileNo]);                              // y: the stone's centre; and its pile
      return { x, z, s, c: y };
    };
    for (let i = 0; i < 6000 && PILES.length < (LITE ? 12 : 20); i++) {
      const a = rnd() * 6.283, d = 26 + rnd() * 54, lx = Math.sin(a) * d, lz = Math.cos(a) * d, big = 4 + rnd() * 3.5;
      if (keepClear(lx, lz, big) || PILES.some((p) => Math.hypot(p.x - HX - lx, p.z - HZ - lz) < p.s + big + 9)) continue;
      pileNo = PILES.length; const x = HX + lx, z = HZ + lz, main = put(x, z, big); PILES.push(main);
      for (let k = 0, n = 1 + Math.floor(rnd() * 4); k < n; k++) {
        const b = rnd() * 6.283, s = big * (0.35 + 0.35 * rnd());
        if (rnd() < 0.3) { put(x + Math.sin(b) * big * 0.3, z + Math.cos(b) * big * 0.3, s, main); continue; }
        const rr = big * (0.9 + 0.5 * rnd()), px = x + Math.sin(b) * rr, pz = z + Math.cos(b) * rr;
        if (!keepClear(px - HX, pz - HZ, s)) put(px, pz, s);
      }
    }
  }
  // the ground where the film unit works (stop 6) and the musicians sit (stop 7), and the spots of the stone
  // lanterns at the approach to each stop (see the stone lanterns, below): no tree or bush stands on them, so
  // none hides the people or a lantern's flame (until 12 December a young tree could grow in the middle of the
  // film unit, before the boom operator and a lantern)
  const WORK = [[6, -15, 26.3, 9.5], [7, 17, 17.5, 4.2]].map(([n, lx, lz, r]) => { const p = places.find((q) => q.n === n), c = Math.cos(p.face), sn = Math.sin(p.face); return [p.pos.x + lx * c + lz * sn, p.pos.z - lx * sn + lz * c, r]; });
  const STOP_LAMPS = places.filter((p) => !p.hill).flatMap((p) => { const fx = Math.sin(p.face), fz = Math.cos(p.face), d = p.size * 0.5 + 3; return [-1, 1].map((sg) => [p.pos.x + fx * d + fz * sg * 7, p.pos.z + fz * d - fx * sg * 7]); });
  const clearOfPeople = (x, z, m) => !WORK.some(([wx, wz, r]) => Math.hypot(x - wx, z - wz) < r + m) && !STOP_LAMPS.some(([lx, lz]) => Math.hypot(x - lx, z - lz) < m);
  const free = (x, z, m = 0) => {
    const d = Math.hypot(x - HX, z - HZ);
    if (x > bankX(z) - 10 - m && x < bankX(z) + 66) return false;
    if (d < 34 || (Math.abs(x - HX) < 42 && z - HZ > 30 && z - HZ < 100)) return false;
    if (d < 140 && inRock(x, z)) return false;
    if (Math.max(Math.abs(x - TANK.x) - TANK.hx, Math.abs(z - TANK.z) - TANK.hz) < 7 + m) return false;
    if (nearRoad(x, z, 11 + m)) return false;
    if (m === -5 ? PADS.some((q) => (x - q.x) ** 2 + (z - q.z) ** 2 < (q.R + 6) ** 2 && q.sdf(x, z) < 3 + 3 * vnoise(x * 0.2, z * 0.2))
      : places.some((p) => !p.hill && (p.pos.x - x) ** 2 + (p.pos.z - z) ** 2 < (p.size * 0.62 + m) ** 2)) return false;
    // keep each monument's forecourt open, so nothing stands between it and its close view
    if (m > -3 && places.some((p) => { if (p.hill) return false; const dx = x - p.pos.x, dz = z - p.pos.z, d = Math.hypot(dx, dz);
      return d < p.size * 1.5 + 25 && Math.cos(Math.atan2(dx, dz) - (p.gate ? 0 : p.face)) > 0.5; })) return false;
    if (PONDS.some((q) => (q.p.x - x) ** 2 + (q.p.z - z) ** 2 < (q.r + m) ** 2)) return false;
    if (inHamlet(x, z, m)) return false;
    if (m >= 0 ? inSight(x, z, m) : m > -4 && inSight(x, z, 0, true)) return false;   // nothing in the way of a set-up
    return true;
  };
  // flat cards that each carry a photo of a leafy branch; many of them make one crown
  const cards = () => {
    const P = [], N = [], C = [], U = [];
    return {
      quad(o, a, b, n, s0, s1 = s0) {                 // centre, half-width axis, half-height axis, lighting normal, shade at u=0 and u=1
        for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
          const ku = u * 2 - 1, kv = v * 2 - 1, sh = u ? s1 : s0;
          P.push(o.x + a.x * ku + b.x * kv, o.y + a.y * ku + b.y * kv, o.z + a.z * ku + b.z * kv); N.push(n.x, n.y, n.z); C.push(sh, sh, sh); U.push(u, v);
        }
      },
      build() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.normalizeNormals();
        g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
        return g;
      },
    };
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z), up = V(0, 1, 0);
  // a round mass of branch cards around a centre
  const crown = (k, c, r, n, seed, size, sq = 0.8) => {
    for (let i = 0; i < n; i++) {
      const u = hash(i, seed) * 2 - 1, th = hash(i + 7, seed + 3) * 6.283, rr = Math.sqrt(1 - u * u), d = V(rr * Math.cos(th), u, rr * Math.sin(th));
      const f = 0.45 + 0.6 * Math.sqrt(hash(i + 1, seed + 5)), o = V(c.x + d.x * r * f, c.y + d.y * r * f * sq, c.z + d.z * r * f);
      const a = V().crossVectors(d, up).normalize().applyAxisAngle(d, hash(i + 4, seed) * 6.283), b = V().crossVectors(d, a);
      if (hash(i + 9, seed) < 0.4) b.copy(d);                                   // some cards stand edge-on, so the crown has depth from every side
      const h = size * (0.8 + 0.5 * hash(i + 2, seed)), sh = (0.5 + 0.5 * sm(-0.8, 0.7, d.y)) * (0.55 + 0.45 * f);
      k.quad(o, a.multiplyScalar(h), b.multiplyScalar(h), V(d.x, d.y + 0.6, d.z), sh);
    }
  };
  const pines = [], leafy = [[], []], bushes = [], rocks = [], tufts = [];
  const GROVES = [[-200, -80, 70], [-10, -175, 90], [90, 250, 45], [-110, 200, 50], [-260, 20, 60]];
  // Each spot a tree may take draws its numbers from its own place in the list (th), so ground or a rule
  // changed in one part of the valley moves no tree anywhere else. Until 12 December they drew from one run
  // of numbers, and any change to the ground, or to where trees may stand, reshuffled every tree in the valley.
  const th = (i, k) => hash(i, 900 + k);
  for (let i = 0; i < 14000 && pines.length + leafy[0].length + leafy[1].length < (LITE ? 1100 : 1900); i++) {
    const x = (th(i, 0) - 0.5) * 1250, z = (th(i, 1) - 0.5) * 1080, d = Math.hypot(x * 0.9, z);
    if (!free(x, z) || !clearOfPeople(x, z, 9)) continue;
    const y = ground(x, z); if (y > 150) continue;
    let grove = fbm(x * 0.012 + 20, z * 0.012 + 7, 3);         // trees gather in groves, with open meadow between
    for (const [gx, gz, gr] of GROVES) grove += 0.35 * sm(gr, gr * 0.4, Math.hypot(x - gx, z - gz));
    if (d < 300 && (grove < 0.5 || th(i, 2) < 0.35)) continue;
    if (d >= 300 && grove < 0.3) continue;
    const pine = th(i, 3) < sm(200, 330, d) * 0.85 + 0.1;
    if (pine) pines.push([x, y, z, 12 + th(i, 4) * 11, th(i, 5)]); else leafy[th(i, 6) < 0.5 ? 0 : 1].push([x, y, z, 10 + th(i, 4) * 7, th(i, 5)]);
  }
  // a few great old shade trees standing alone in the open meadow inside the ring, so it feels lived in
  for (let i = 0, n = 0; i < 3000 && n < 16; i++) {
    const x = -170 + th(i, 10) * 330, z = -40 + th(i, 11) * 240;
    if (places.some((p) => !p.hill && (p.pos.x - x) ** 2 + (p.pos.z - z) ** 2 < (p.size * 0.9 + 12) ** 2)) continue;
    if (!free(x, z, 9) || !clearOfPeople(x, z, 12) || leafy.flat().some(([tx, , tz]) => (tx - x) ** 2 + (tz - z) ** 2 < 900)) continue;
    leafy[n % 2].push([x, ground(x, z), z, 20 + th(i, 12) * 8, th(i, 13)]); n++;
  }
  {                                                                                   // the village's great tree, its trunk inside the stone platform: in the
    const s = 27 * 1.08 * IMP.tree2.frame;                                             // pictures of this tree the foot of the trunk stands off the middle, by
    leafy[1].push([BIGTREE.x + 0.0116 * s, ground(BIGTREE.x, BIGTREE.z) - 0.2, BIGTREE.z + 0.1747 * s, 27, 0.35]);   // these fractions of the picture, so the tree is moved to put it there
  }
  // Each kind of plant and stone draws from a run of random numbers of its own, so a change to the trees
  // (or to the ground they stand on) does not move every bush, stone, clump of grass and flower in the
  // valley as well (until 12 December they all drew from one run, and any change reshuffled them all).
  s = 101;
  for (let i = 0; i < 6000 && bushes.length < (LITE ? 220 : 380); i++) {
    const x = (rnd() - 0.5) * 760, z = (rnd() - 0.5) * 700;
    if (!free(x, z, -3) || fbm(x * 0.02 + 5, z * 0.02, 3) < 0.48) continue;
    bushes.push([x, ground(x, z), z, 1.6 + rnd() * 2.2, rnd()]);
  }
  // on the hill: scrub at the foot of each pile of stones, and a few trees in its hollows and behind the temple
  const hillOk = (x, z, m) => !keepClear(x - HX, z - HZ, m) && !inRock(x, z, m) && !inSight(x, z, m);
  // The hill's scrub and trees, and the granite piles out in the meadow, take up the run of numbers where the
  // bushes left it on 12 December, when they were set where they stand: a camera moved since moves a few bushes,
  // and no longer moves all of these with them (moving stop 9's camera moved piles into four other shots).
  s = LITE ? 312236080 : 1820914812;
  for (const p of PILES) for (let k = 0, n = 3 + Math.floor(rnd() * 4); k < n; k++) {
    const b = rnd() * 6.283, rr = p.s * (1.1 + 0.9 * rnd()), x = p.x + Math.sin(b) * rr, z = p.z + Math.cos(b) * rr;
    if (hillOk(x, z, 0.5)) bushes.push([x, ground(x, z), z, 2.2 + rnd() * 3, rnd()]);
  }
  // scrub across the hill's front, round the stairs and on the dark face behind the letters, in patches
  for (let i = 0, n = 0; i < 4000 && n < (LITE ? 40 : 90); i++) {
    const lx = (rnd() - 0.5) * 100, lz = 4 + rnd() * 50, x = HX + lx, z = HZ + lz;
    if (hillH(x, z) < 5 || nearWay(lx, lz, 2.5) || inRock(x, z, 0.5) || inSight(x, z, 0, true) || vnoise(x * 0.09 + 3, z * 0.09 + 7) < 0.45) continue;
    const low = Math.abs(lx) < 34 && lz > 26;                                    // between the arms and behind the letters only low scrub, below the letters' tops
    bushes.push([x, ground(x, z), z, low ? 0.8 + rnd() * 0.9 : 1.6 + rnd() * 1.8, rnd()]); n++;
  }
  for (let i = 0, n = 0; i < 2000 && n < (LITE ? 6 : 11); i++) {
    const behind = n < 4, a = behind ? Math.PI + (rnd() - 0.5) * 1.3 : rnd() * 6.283, d = behind ? 32 + rnd() * 14 : 36 + rnd() * 40;
    const x = HX + Math.sin(a) * d, z = HZ + Math.cos(a) * d;
    if (z - HZ > 16 || !hillOk(x, z, 4) || leafy.flat().some(([tx, , tz]) => (tx - x) ** 2 + (tz - z) ** 2 < 144)) continue;
    leafy[n % 2].push([x, ground(x, z), z, 8 + rnd() * 5, rnd()]); n++;
  }
  // a few small piles of the hill's granite out in the open meadow, sunk in the grass with scrub at their
  // feet, so the open ground between the stops has landmarks of its own
  s = LITE ? 789984774 : 529638663;
  for (let i = 0, n = 0; i < 4000 && n < (LITE ? 8 : 14); i++) {
    const x = -230 + rnd() * 430, z = -50 + rnd() * 290;
    if (!free(x, z, 5) || Math.hypot(x - HX, z - HZ) < 110 || leafy.flat().some(([tx, , tz]) => (tx - x) ** 2 + (tz - z) ** 2 < 144)) continue;
    if (HILL_ROCKS.some(([rx, , rz]) => (rx - x) ** 2 + (rz - z) ** 2 < 50 ** 2)) continue;
    const big = 1.6 + rnd() * 1.8;
    for (let k = 0, m = 2 + Math.floor(rnd() * 3); k < m; k++) {
      const a = rnd() * 6.283, r = k ? big * (1 + 0.6 * rnd()) : 0, s = k ? big * (0.4 + 0.35 * rnd()) : big, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
      const yc = ground(px, pz); let lo = yc;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) lo = Math.min(lo, ground(px + dx * s * 0.7, pz + dz * s * 0.7));
      HILL_ROCKS.push([px, (yc + lo) / 2 + 0.05 * s, pz, s, rnd(), 1000 + n]);
    }
    for (let k = 0, m = 1 + Math.floor(rnd() * 3); k < m; k++) {
      const a = rnd() * 6.283, r = big * (1.3 + 0.8 * rnd()), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
      bushes.push([px, ground(px, pz), pz, 1.2 + rnd() * 1.6, rnd()]);
    }
    n++;
  }
  // On the slopes the woods stand in masses with open grass between them, and thin out high up, so from the
  // whole valley the mountainsides read as forest and clearing, not an even scatter. The trees are taken away
  // only after every tree has been placed, so all the ones near the stops stay exactly where they were. So are
  // the trees in the way of stop 9's view through its gateway to the letters on the hill (THROUGH).
  {
    const woods = (x, z) => { let g = fbm(x * 0.012 + 20, z * 0.012 + 7, 3); for (const [gx, gz, gr] of GROVES) g += 0.35 * sm(gr, gr * 0.4, Math.hypot(x - gx, z - gz)); return g; };
    const keep = ([x, y, z, , v]) => Math.hypot(x * 0.9, z) < 320 || (woods(x, z) > 0.42 + 0.06 * hash(v * 9973, 71) && hash(v * 9973, 77) > 0.55 * sm(70, 140, y));   // by each tree's own number, not its place in the list
    pines.forEach((t) => { t.k = hash(t[4] * 9973, 79) < 0.5 ? 0 : 1; });            // each keeps the kind of tree it was given
    const clear = (t) => keep(t) && !inThrough(t[0], t[2], Math.max(0, t[3] * 0.6 - 8));   // the bigger the tree, the wider its crown
    const p2 = pines.filter(clear); pines.length = 0; pines.push(...p2);
    for (const list of leafy) { const l2 = list.filter(clear); list.length = 0; list.push(...l2); }
    for (const list of [pines, ...leafy]) for (const [x, y, z, h] of list) perchAdd(x, y + h * 0.7, z);
  }
  for (let i = bushes.length; i--;) if (!clearOfPeople(bushes[i][0], bushes[i][2], 3)) bushes.splice(i, 1);   // none on the people's ground or at a lantern
  // the ground under each tree and bush is darker and strewn with fallen leaves, so it stands in its own shade
  {
    const col = GROUND_MESH.geometry.attributes.color, a = col.array, nx = GX.length, L = new THREE.Color(0x4e4128).multiplyScalar(1.22).toArray();
    const shade = (x, z, R, k) => {
      const [i0] = gridCell(GX, x - R), [i1] = gridCell(GX, x + R), [j0] = gridCell(GZ, z - R), [j1] = gridCell(GZ, z + R);
      for (let j = j0; j <= j1 + 1; j++) for (let i = i0; i <= i1 + 1; i++) {
        const d = Math.hypot(GX[i] - x, GZ[j] - z); if (d > R) continue;
        const w = k * sm(R, R * 0.3, d) * (0.65 + 0.35 * vnoise(GX[i] * 0.4, GZ[j] * 0.4)), n = (j * nx + i) * 3;
        for (let e = 0; e < 3; e++) a[n + e] = (a[n + e] + (L[e] - a[n + e]) * 0.7 * w) * (1 - 0.42 * w);
      }
    };
    for (const [x, , z, h] of leafy.flat()) shade(x, z, h * 0.5, 1);
    for (const [x, , z, h] of pines) shade(x, z, h * 0.4, 0.8);
    for (const [x, , z, h] of bushes) shade(x, z, h * 0.8, 0.6);
    col.needsUpdate = true;
  }
  s = 202;
  for (let i = 0; i < 6000 && rocks.length < 280; i++) {
    const x = (rnd() - 0.5) * 1100, z = (rnd() - 0.5) * 1000, d = Math.hypot(x * 0.9, z), b = bankX(z);
    const shore = x > b - 16 && x < b + 2;
    if (!shore && (!free(x, z, -4) || (d < 290 && rnd() < 0.92))) continue;
    if (places.some((p) => (p.pos.x - x) ** 2 + (p.pos.z - z) ** 2 < (p.size * 0.6) ** 2)) continue;
    rocks.push([x, ground(x, z), z, (shore ? 0.6 : 0.9) + rnd() * rnd() * (d > 290 ? 7 : 2.6), rnd()]);
  }
  s = 303;
  for (let i = 0; i < 200000 && tufts.length < (LITE ? 14000 : 42000); i++) {    // long grass in drifts across the meadow, short lawn between
    const x = (rnd() - 0.5) * 640, z = (rnd() - 0.5) * 600, f = fbm(x * 0.03 + 11, z * 0.03 + 2, 3);
    if (!free(x, z, -5) || (f < 0.5 + 0.14 * rnd() && rnd() < 0.8)) continue;   // in drifts, thick at their hearts, and a few strays between
    if (graniteAt(x, z) * sm(2.5, 10, hillH(x, z)) > 0.4) continue;            // no long grass on bare rock
    tufts.push([x, ground(x, z), z, 0.9 + rnd() * 1.1 + (f - 0.5) * 1.6, rnd(), sm(0.44, 0.7, fbm(x * 0.007 + 3, z * 0.007 + 1, 4))]);   // last: how dry the ground is there
  }
  // grass along the bunds between the rice fields, and round the edge of the block
  for (let k = 0; k <= FIELD.nx; k++) for (let z = FIELD.z - FIELD.hz; z <= FIELD.z + FIELD.hz; z += 0.8) if (rnd() < 0.55) {
    const x = FIELD.x - FIELD.hx + k * 2 * FIELD.hx / FIELD.nx + (rnd() - 0.5) * 0.5; tufts.push([x, ground(x, z), z, 0.5 + rnd() * 0.45, rnd(), 0.3 * rnd()]); }
  for (let k = 0; k <= FIELD.nz; k++) for (let x = FIELD.x - FIELD.hx; x <= FIELD.x + FIELD.hx; x += 0.8) if (rnd() < 0.55) {
    const z = FIELD.z - FIELD.hz + k * 2 * FIELD.hz / FIELD.nz + (rnd() - 0.5) * 0.5; tufts.push([x, ground(x, z), z, 0.5 + rnd() * 0.45, rnd(), 0.3 * rnd()]); }
  // wildflowers in drifts across the meadow, one kind to a drift: marigold orange, yellow, white daisies, pink
  const flowers = [];
  s = 404;
  for (let i = 0; i < 260000 && flowers.length < (LITE ? 3000 : 9000); i++) {
    const x = -300 + rnd() * 600, z = -230 + rnd() * 520, f = fbm(x * 0.05 + 31, z * 0.05 + 17, 3);
    if (f < 0.6 + 0.12 * rnd() || hillH(x, z) > 3 || !free(x, z, -5)) continue;
    const kind = Math.floor(4 * ((vnoise(x * 0.011 + 5, z * 0.011 + 9) * 3.7) % 1));
    flowers.push([x, ground(x, z), z, 0.5 + rnd() * 0.35 + (f - 0.6) * 0.8, rnd(), kind]);
  }
  // the marigold bed by the huts, in rows of orange and yellow
  for (let r = 0, a = -BED.hx + 0.4; a <= BED.hx - 0.4; a += 0.5, r++) for (let b = -BED.hz + 0.35; b <= BED.hz - 0.35; b += 0.5) {
    const x = BED.x + a + (rnd() - 0.5) * 0.12, z = BED.z + b + (rnd() - 0.5) * 0.12;
    flowers.push([x, ground(x, z), z, 0.62 + rnd() * 0.2, rnd(), Math.floor(r / 3) % 2]);
  }
  // the ground where the film unit works (stop 6) and the musicians sit (stop 7) is trodden: the long grass and
  // flowers thin out toward it, so they do not stand in front of the people (see the people, below)
  { const trodden = ([x, , z]) => WORK.some(([sx, sz, r]) => { const d = Math.hypot(x - sx, z - sz); return d < r * 0.7 || (d < r && hash(x, z) < (r - d) / (0.3 * r)); });
    for (const L of [tufts, flowers]) for (let i = L.length; i--;) if (trodden(L[i])) L.splice(i, 1); }
  // weeds in the angle where stone meets earth, and stones fallen from the monuments, in uneven drifts
  const footTufts = [], rubble = [];
  for (const q of PADS) {
    for (let i = 0, nt = 0, nr = 0; i < 20000 && (nt < q.R * 20 || nr < q.R * 2.6); i++) {
      const a = rnd() * 6.283, r = Math.sqrt(rnd()) * (q.R + 3), x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r, d = q.sdf(x, z);
      if (d < 0.1 || d > 2.8 || roadDist(x, z) < 6.5) continue;
      if (Math.max(Math.abs(x - TANK.x) - TANK.hx, Math.abs(z - TANK.z) - TANK.hz) < 3) continue;
      const k = vnoise(x * 0.22 + q.k, z * 0.22), [lx, lz] = q.local(x, z);
      if (nt < q.R * 20 && rnd() < 0.15 + 1.1 * k - 0.25 * d) { footTufts.push([x, ground(x, z), z, 0.6 + rnd() * 0.9 + 0.4 * (1 - d / 2.8), rnd()]); nt++; }
      else if (nr < q.R * 2.6 && d < 2.2 && k > 0.45 && !(lz > 0 && Math.abs(lx) < q.R * 0.35)) {   // the approach to the front stays clear
        const sz = 0.22 + rnd() * rnd() * 0.95; rubble.push([x, ground(x, z) - sz * 0.22, z, sz, rnd()]); nr++;
      }
    }
  }
  const o = new THREE.Object3D(), c = new THREE.Color();
  const scatter = (geo, material, list, set, shadow = true) => {
    if (!list.length) return;
    const m = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach((t, i) => { o.rotation.set(0, t[4] * 6.283, 0); set(t, i, m); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.castShadow = shadow; m.receiveShadow = true;
    if (material.alphaTest && shadow) m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: material.map, alphaTest: material.alphaTest });
    scene.add(m); return m;
  };
  const foliage = (name, amp = 1) => breeze(new THREE.MeshStandardMaterial({ map: tex(name), alphaTest: 0.38, side: THREE.DoubleSide, vertexColors: true, roughness: 0.85, envMapIntensity: 0.5, alphaToCoverage: true }), amp);   // leaf edges smoothed, not stair-stepped
  const pineM = foliage('pine');
  pineM.map.wrapS = pineM.map.wrapT = THREE.ClampToEdgeWrapping;
  const impostors = (kind, list, set) => {
    const m = scatter(impGeo, impostorMaterial(kind), list, set, true);
    if (m) { m.customDepthMaterial = impostorMaterial(kind, true); m.receiveShadow = false;
      // for the flights: a tree drawn on a card that turns to face the camera is only in the way within a few metres of
      // its middle (the card stands that far from the lens); its crown is the upper three quarters of the tree
      const M = new THREE.Matrix4();
      for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); const e = M.elements, h = Math.hypot(e[4], e[5], e[6]) / IMP[kind].frame;
        TALL.push([e[12], e[14], e[13] + 0.25 * h, e[13] + h, 0.8]); } }
  };
  // the wooded hills: the same photographed trees, taller, as a broadleaf forest
  for (const [k, kind] of [[0, 'tree1'], [1, 'tree2']]) impostors(kind, pines.filter((t) => t.k === k), ([x, y, z, h, v], i, m) => { o.position.set(x, y - 0.4, z); o.scale.setScalar(h * 1.15 * IMP[kind].frame); m.setColorAt(i, woodTint(c, x, z, v, 0.21, 0.08, 0.7)); });
  // near the stops each tree's colour varies a little on its own; out on the slopes it goes in patches a few hundred
  // metres across, darker woods beside lighter, yellower stands, as a real hillside does
  function woodTint(c, x, z, v, h0, hs, l0) {
    const w = sm(260, 360, Math.hypot(x * 0.9, z)), pv = Math.min(1, Math.max(0, 0.5 + 2.2 * (fbm(x * 0.007 + 3, z * 0.007 + 11, 2) - 0.5) + (v - 0.5) * 0.4));
    return c.setHSL(lerp(h0 + v * hs, 0.16 + pv * 0.13, w), lerp(0.38, 0.36, w), lerp(l0 + v * 0.18, 0.56 + pv * 0.38, w));
  }
  leafy.forEach((list, k) => {
    const kind = k ? 'tree2' : 'tree1';
    impostors(kind, list, ([x, y, z, h, v], i, m) => { o.position.set(x, y - 0.3, z); o.scale.setScalar(h * 1.08 * IMP[kind].frame); m.setColorAt(i, woodTint(c, x, z, v, 0.21, 0.07, 0.74)); });
  });
  // Coconut palms, made here: a ringed trunk with a swollen foot, leaning to the light; a crown of about twenty
  // arching fronds, the young ones standing up, the old ones bowed, each a blade of slender leaflets; two or
  // three dry fronds hanging down the trunk; and bunches of coconuts under the crown. They stand in clumps
  // of two to five at mixed heights, round the koothambalam and along the river bank, leaning to the water.
  {
    const frondTex = (() => {                       // the frond: green above, a dry torn one below
      const W = 1024, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d'); let sd = 5; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (const [y0, dry] of [[0, false], [H / 2, true]]) {
        for (let u = 0.04; u < 0.985; u += 0.0072) {
          if (r() < (dry ? 0.22 : 0.035)) continue;                                  // a torn leaflet
          const len = Math.pow(Math.sin(Math.PI * Math.min(1, (u - 0.02) / 0.99)), 0.5) * (0.84 + 0.16 * r());
          const x0 = u * W, x1 = x0 + (0.11 + 0.05 * r()) * W * len * (dry ? 0.6 : 1), y1 = y0 + 6 + (H / 2 - 12) * len * (dry ? 0.85 : 1), wd = 9 + 4 * r();
          g.fillStyle = dry ? `hsl(${28 + 12 * r()},${38 + 12 * r()}%,${34 + 14 * r()}%)` : `hsl(${62 + 14 * r()},${40 + 14 * r()}%,${32 + 12 * r() + 8 * (1 - len)}%)`;
          g.beginPath(); g.moveTo(x0 - wd * 0.6, y0 + 3);
          g.quadraticCurveTo(x0 + (x1 - x0) * 0.35 + wd, y0 + (y1 - y0) * 0.45, x1, y1);
          g.quadraticCurveTo(x0 + (x1 - x0) * 0.45 - wd * 0.4, y0 + (y1 - y0) * 0.55, x0 + wd * 0.6, y0 + 3); g.fill();
        }
        g.fillStyle = dry ? 'hsl(32,36%,42%)' : 'hsl(58,40%,50%)'; g.fillRect(0, y0, W, 8);        // the midrib
      }
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
    })();
    const barkTex = (() => {                        // the trunk: grey-brown, ringed with old leaf scars
      const W = 128, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d'); let sd = 9; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      g.fillStyle = '#a69c8e'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '60,52,44' : '170,160,146'},${0.08 + 0.1 * r()})`; g.fillRect(r() * W, r() * H, 1 + r() * 2, 6 + r() * 30); }
      for (let k = 0; k < 4; k++) {
        const y = k * 64 + 10 * r();
        g.fillStyle = 'rgba(52,44,36,0.75)'; g.fillRect(0, y, W, 4 + 2 * r());
        g.fillStyle = 'rgba(190,178,160,0.35)'; g.fillRect(0, y - 3, W, 3);
      }
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
    })();
    const frondM = breeze(new THREE.MeshStandardMaterial({ map: frondTex, alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: true, roughness: 0.75, envMapIntensity: 0.5, alphaToCoverage: true }), 1);
    { const inner = frondM.onBeforeCompile;
      frondM.onBeforeCompile = (sh, r) => { inner(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `
        { vec2 tx = dFdx(vMapUv * vec2(1024.0, 512.0)), ty = dFdy(vMapUv * vec2(1024.0, 512.0));
          float lod = max(0.0, 0.5 * log2(min(dot(tx, tx), dot(ty, ty))));
          diffuseColor.a *= 1.0 + lod * 0.32; }
        #include <alphatest_fragment>`); };
      const key = frondM.customProgramCacheKey; frondM.customProgramCacheKey = () => key() + 'frond'; }
    const trunkM = breeze(new THREE.MeshStandardMaterial({ map: barkTex, vertexColors: true, roughness: 0.95, envMapIntensity: 0.6 }), 1, false);
    const nutM = breeze(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.3 }), 1, false);
    const mesh = () => {                            // positions, normals, colours and uvs, as triangles
      const P = [], N = [], C = [], U = [];
      return {
        tri(a, b, c) { for (const q of [a, b, c]) { P.push(q.p.x, q.p.y, q.p.z); N.push(q.n.x, q.n.y, q.n.z); C.push(q.c[0], q.c[1], q.c[2]); U.push(q.u, q.v); } },
        quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); },
        build() {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.normalizeNormals();
          g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
          return g;
        },
      };
    };
    // one palm, a metre tall (scaled to its height when placed), leaning toward +x
    const palmKind = (lean, seed) => {
      const spine = new THREE.QuadraticBezierCurve3(V(0, 0, 0), V(lean * 0.15, 0.55, 0), V(lean, 1, 0));
      const tk = mesh(), K = 30, RS = 10;
      const ring = [];
      for (let k = 0; k <= K; k++) {
        const t = k / K, c0 = spine.getPoint(t), tg = spine.getTangent(t), sd = V(0, 0, 1), fw = V().crossVectors(sd, tg).normalize();
        const r = 0.0108 * (1 - 0.25 * t) + 0.018 * (1 - sm(0, 0.06, t)) + 0.001 * Math.sin(t * 90);   // the swollen foot, and a slight waviness
        const shade = 0.62 + 0.38 * sm(0, 0.25, t);
        ring.push(Array.from({ length: RS + 1 }, (_, j) => {
          const a = j / RS * 6.283, n = V().addScaledVector(fw, Math.cos(a)).addScaledVector(sd, Math.sin(a));
          return { p: c0.clone().addScaledVector(n, r), n, c: [shade, shade, shade], u: j / RS * 2, v: t * 15 };
        }));
      }
      for (let k = 0; k < K; k++) for (let j = 0; j < RS; j++) tk.quad(ring[k][j], ring[k][j + 1], ring[k + 1][j + 1], ring[k + 1][j]);
      const top = spine.getPoint(1), fk = mesh(), nk = mesh(), S = 9;
      // a frond: a midrib arching out and down, with a blade of leaflets on each side folded down in a V
      const frond = (az, el, droop, L, w, fold, dry, shade) => {
        const d = V(Math.cos(az), 0, Math.sin(az)), base = top.clone().addScaledVector(d, 0.008).add(V(0, -0.006, 0));
        const pts = [], tans = [];
        for (let i = 0; i <= S; i++) {
          const q = i / S; pts.push(base.clone().addScaledVector(d, L * q * Math.cos(el)).add(V(0, L * (q * Math.sin(el) - droop * q * q), 0)));
          tans.push(d.clone().multiplyScalar(Math.cos(el)).add(V(0, Math.sin(el) - 2 * droop * q, 0)).normalize());
        }
        for (const side of [-1, 1]) {
          const row = pts.map((pt, i) => {
            const q = i / S, sv = V().crossVectors(tans[i], up).normalize().multiplyScalar(side), nv = V().crossVectors(sv, tans[i]).multiplyScalar(side).normalize();
            const f = fold + 0.35 * q, wq = w * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, q * 1.15)));
            const edge = pt.clone().addScaledVector(sv, wq * Math.cos(f)).addScaledVector(nv, -wq * Math.sin(f));
            const ln = nv.clone().add(V(0, 0.7, 0)).normalize(), c = shade * (0.78 + 0.22 * q);
            const v0 = dry ? 0.5 : 1, v1 = dry ? 0.02 : 0.52;
            return [{ p: pt, n: ln, c: [c, c, c], u: q, v: v0 }, { p: edge, n: ln, c: [c * 1.05, c * 1.05, c * 1.05], u: q, v: v1 }];
          });
          for (let i = 0; i < S; i++) fk.quad(row[i][0], row[i][1], row[i + 1][1], row[i + 1][0]);
        }
      };
      const NF = 22;
      for (let j = 0; j < NF; j++) {
        const rk = j / (NF - 1), az = j * 2.39996 + 0.3 * (hash(j, seed) - 0.5);
        const el = THREE.MathUtils.lerp(1.2, -0.5, Math.pow(rk, 0.85)) + 0.18 * (hash(j + 3, seed) - 0.5);
        const L = (0.24 + 0.06 * hash(j + 5, seed)) * (rk < 0.12 ? 0.7 : 1);
        frond(az, el, THREE.MathUtils.lerp(0.08, 0.5, rk), L, 0.055 * L / 0.27, rk < 0.1 ? 1.15 : 0.5, false, 0.8 + 0.2 * (1 - rk));
      }
      for (let j = 0; j < 3; j++) frond(j * 2.1 + hash(j, seed + 9), -1.25 - 0.15 * hash(j + 1, seed), 0.05, 0.19, 0.03, 1.3, true, 0.75);
      // the coconuts: two bunches tucked under the crown
      const nut = new THREE.IcosahedronGeometry(1, 1), np = nut.attributes.position;   // already one triangle per face
      for (let b = 0; b < 2; b++) {
        const ba = b * 3.1 + hash(b, seed) * 1.2;
        for (let i = 0; i < 6; i++) {
          const a = ba + (hash(i, seed + b) - 0.5) * 1.4, rr = 0.016 + 0.006 * hash(i + 2, seed), cen = top.clone().add(V(Math.cos(a) * rr, -0.016 - 0.012 * hash(i + 4, seed + b), Math.sin(a) * rr));
          const ripe = hash(i + 6, seed + b), col = ripe < 0.6 ? [0.2, 0.25, 0.08] : [0.3, 0.19, 0.08], R0 = 0.0072;
          for (let k = 0; k < np.count; k += 3) nk.tri(...[0, 1, 2].map((m) => { const n = V(np.getX(k + m), np.getY(k + m), np.getZ(k + m)); return { p: cen.clone().addScaledVector(n, R0 * (1 + 0.12 * n.y)), n, c: col, u: 0, v: 0 }; }));
        }
      }
      return { trunk: tk.build(), crown: fk.build(), nuts: nk.build() };
    };
    const KINDS = [palmKind(0.05, 3), palmKind(0.13, 11), palmKind(0.24, 19)];
    // where they stand: clumps round the koothambalam, and a line of clumps along the river bank
    const palms = [], clumps = [], p8 = places.find((p) => p.n === 8);
    const ok = (x, z) => {
      if (!free(x, z, -6) || inSight(x, z, 2)) return false;
      if (palms.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < 6)) return false;
      return !places.some((p) => { if (p.hill) return false; const dx = x - p.pos.x, dz = z - p.pos.z, d = Math.hypot(dx, dz);   // keep every view of a monument open
        return d < p.size * 0.7 + 5 || (d < (p === p8 ? 90 : p.size * 1.5 + 25) && Math.cos(Math.atan2(dx, dz) - (p.gate ? 0 : p.face)) > (p === p8 ? 0.55 : 0.5)); });
    };
    for (let i = 0; i < 3000 && palms.length < (LITE ? 40 : 76); i++) {
      const byRiver = rnd() < 0.5, z = byRiver ? 30 + rnd() * 250 : 212 + (rnd() - 0.5) * 110, x = byRiver ? bankX(z) - 12 - rnd() * 10 : 182 + (rnd() - 0.5) * 120;
      if (!ok(x, z) || clumps.some(([cx, cz]) => (cx - x) ** 2 + (cz - z) ** 2 < 14 ** 2)) continue;   // clumps with open ground between
      clumps.push([x, z]);
      const n = 2 + Math.floor(rnd() * 4), tall = 16 + rnd() * 8;
      for (let k = 0; k < n; k++) {
        const a = rnd() * 6.283, r = k ? 2 + rnd() * 4.5 : 0, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        if (k && !ok(px, pz)) continue;
        const h = k ? (rnd() < 0.25 ? 6 + rnd() * 4 : tall * (0.6 + 0.3 * rnd())) : tall;
        // lean out of the clump toward the open light, and toward the water on the bank
        const lx = (k ? Math.cos(a) : 0) + (byRiver ? 1.2 : 0.3 * (rnd() - 0.5)), lz = (k ? Math.sin(a) : 0) + 0.4 * (rnd() - 0.5);
        palms.push({ x: px, y: ground(px, pz) - 0.2, z: pz, h, yaw: Math.atan2(-lz, lx), v: rnd(), kind: k ? 1 + Math.floor(rnd() * 2) : Math.floor(rnd() * 2) });
      }
    }
    for (const q of palms) perchAdd(q.x, q.y + q.h * 0.95, q.z);                     // birds in the palm crowns too
    // For the flights: the trunk, and the crown at its top, where the lean has carried it, as far round and as high and
    // low as its fronds really reach, measured from each kind's own fronds (a metre-tall palm): 0.30 of the palm's height
    // round the top of the trunk, from 0.69 to 1.19 of its height (until 13 December a guess, 0.32 round and 0.76 to 1.15,
    // which left the drooping fronds and the young ones standing up out of it).
    const REACH = KINDS.map((K, ki) => {
      const p = K.crown.attributes.position, ln = [0.05, 0.13, 0.24][ki]; let r = 0, y0 = Infinity, y1 = -Infinity;
      for (let i = 0; i < p.count; i++) { r = Math.max(r, Math.hypot(p.getX(i) - ln, p.getZ(i))); y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); }
      return [r, y0, y1];
    });
    for (const q of palms) {
      const ln = [0.05, 0.13, 0.24][q.kind] * q.h, cx = q.x + ln * Math.cos(q.yaw), cz = q.z - ln * Math.sin(q.yaw), [r, y0, y1] = REACH[q.kind];
      TALL.push([(q.x + cx) / 2, (q.z + cz) / 2, q.y, q.y + q.h * 0.8, 0.5 + ln / 2], [cx, cz, q.y + q.h * y0, q.y + q.h * y1, q.h * r]);
    }
    KINDS.forEach((K, ki) => {
      const list = palms.filter((q) => q.kind === ki).map((q) => [q.x, q.y, q.z, q.h, 0, q.yaw, q.v]);
      const put = ([x, y, z, h, , yaw]) => { o.position.set(x, y, z); o.rotation.set(0, yaw, 0); o.scale.setScalar(h); };
      scatter(K.trunk, trunkM, list, put);
      scatter(K.crown, frondM, list, (t, i, m) => { put(t); m.setColorAt(i, c.setHSL(0.13 + t[6] * 0.04, 0.35, 0.84 + t[6] * 0.12)); });
      scatter(K.nuts, nutM, list, put, false);
    });
    window.__palms = palms.length;
  }
  for (const [k, kind] of [[0, 'tree1'], [1, 'tree2']]) impostors(kind, bushes.filter((b, i) => i % 2 === k), ([x, y, z, h, v], i, m) => { o.position.set(x, y - 0.15, z); o.scale.setScalar(h * 1.9 * IMP[kind].frame); m.setColorAt(i, c.setHSL(0.18 + v * 0.1, 0.4, 0.8 + v * 0.17).multiplyScalar(1.35)); });   // a third lighter than the trees: in the open they read as dark specks
  {
    // grass: three photographed clumps (CC0 Poly Haven "grass medium 01"), each on three crossed cards
    const grassM = (near, far) => {
      const gm = fadeOut(new THREE.MeshStandardMaterial({ map: grassM.map ??= tex('grassc'), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.7, color: new THREE.Color(1.5, 1.75, 1.15), alphaToCoverage: true }), 2.5, near, far);
      gm.map.wrapS = gm.map.wrapT = THREE.ClampToEdgeWrapping;
      const inner = gm.onBeforeCompile;                                          // both faces of a card take the light the same way, so a clump seen
      gm.onBeforeCompile = (sh) => { inner(sh);                                  // against the sun glows instead of turning into a dark speck
        sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal); nonPerturbedNormal = normal;');
        keepBlades(sh, 768, 256, true); };
      return gm;
    };
    const gm = grassM(70, 130), gmFoot = grassM(150, 260);                      // the weeds at the monuments' feet stay in view further off
    const lean = new THREE.Vector3(0, 1, 0).addScaledVector(SUN, 0.5).normalize();
    for (let t = 0; t < 3; t++) {
      const parts = [0, 1, 2].map((j) => { const q = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0).rotateY(j * Math.PI / 3), uv = q.attributes.uv, nr = q.attributes.normal;
        for (let i = 0; i < uv.count; i++) { uv.setX(i, (t + uv.getX(i)) / 3); nr.setXYZ(i, lean.x, lean.y, lean.z); }
        return q; });
      const g = parts[0].clone(); const pos = [], nor = [], uvs = [], idx = [];
      parts.forEach((q, j) => { const b = j * 4; pos.push(...q.attributes.position.array); nor.push(...q.attributes.normal.array); uvs.push(...q.attributes.uv.array); idx.push(...Array.from(q.index.array, (v) => v + b)); });
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx);
      const toned = (list) => { const gg = g.clone(), a = new Float32Array(list.length * 3), nn = new Float32Array(list.length * 3);
        list.forEach(([x, , z], i) => { a.set(groundTone(x, z), i * 3); nn.set(groundNormal(x, z), i * 3); });
        gg.setAttribute('gTone', new THREE.InstancedBufferAttribute(a, 3)); gg.setAttribute('gNrm', new THREE.InstancedBufferAttribute(nn, 3)); return gg; };
      const near = tufts.filter((f, i) => i % 3 === t), foot = footTufts.filter((f, i) => i % 3 === t);
      // each clump takes its colour from the ground it grows on (green on the lush ground, straw on the dry), a
      // little darker than the ground and varied clump to clump; until 12 December it had its own pattern of
      // dryness, which did not match the ground's, and straw clumps dotted the green lawn
      scatter(toned(near), gm, near, ([x, y, z, h, v], i, m) => { o.position.set(x, y - 0.05, z); o.scale.set(h, h * (0.85 + v * 0.3), h);
        const [r, gg, b] = groundTone(x, z), k = 0.55 * (0.85 + 0.3 * v); m.setColorAt(i, c.setRGB(Math.min(2, r / 0.141 * k), Math.min(2, gg / 0.117 * k), Math.min(2, b / 0.018 * k))); }, false)?.layers.set(NO_MIRROR);   // 0.141...: the grass photo's mean colour, tinted
      // the weeds at the monuments' feet: half the ground's colour, half dry straw
      const dryC = new THREE.Color();
      scatter(toned(foot), gmFoot, foot, ([x, y, z, h, v], i, m) => { o.position.set(x, y - 0.05, z); o.scale.set(h, h * (0.8 + v * 0.4), h);
        const [r, gg, b] = groundTone(x, z), k = 0.6 * (0.85 + 0.3 * v);
        m.setColorAt(i, c.setRGB(Math.min(2, r / 0.141 * k), Math.min(2, gg / 0.117 * k), Math.min(2, b / 0.018 * k)).lerp(dryC.setHSL(0.16 + v * 0.07, 0.32, 0.6 + v * 0.25), 0.5)); }, false)?.layers.set(NO_MIRROR);
    }
    // the wildflowers: four kinds painted on one sheet, each on two crossed cards that lean to the sun like the grass
    {
      const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S * 2; const x = cv.getContext('2d');
      const KIND = [['#e8801a', '#b4520c', 'ball'], ['#eec43a', '#a77a10', 'spray'], ['#f2eee2', '#e0b030', 'daisy'], ['#dc7a9c', '#a8456a', 'cup']];
      KIND.forEach(([c1, c2, form], k) => {
        const ox = (k % 2) * S, oy = (1 - (k >> 1)) * S, R = (a, b) => a + (b - a) * hash(k * 97 + (R.n = (R.n || 0) + 1), 41 + k);
        for (let st = 0, n = 7 + (k % 2) * 3; st < n; st++) {
          const bx = ox + R(0.3, 0.7) * S, by = oy + S, tx = ox + R(0.14, 0.86) * S, ty = oy + R(0.22, 0.62) * S;
          x.strokeStyle = '#4f6a2c'; x.lineWidth = 3; x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo((bx + tx) / 2 + R(-12, 12), (by + ty) / 2, tx, ty); x.stroke();
          x.fillStyle = '#58772f'; for (let l = 0; l < 2; l++) { const ly = by - (by - ty) * R(0.15, 0.55), lx = bx + (tx - bx) * (by - ly) / (by - ty);
            x.beginPath(); x.ellipse(lx + R(-9, 9), ly, 9, 3.5, R(-0.8, 0.8), 0, 6.283); x.fill(); }
          const r = R(10, 17);
          if (form === 'ball') { for (let q = 0; q < 9; q++) { x.fillStyle = q % 3 ? c1 : c2; x.beginPath(); x.arc(tx + R(-0.5, 0.5) * r, ty + R(-0.4, 0.4) * r, r * R(0.45, 0.7), 0, 6.283); x.fill(); } }
          else if (form === 'spray') { for (let q = 0; q < 7; q++) { x.fillStyle = q % 2 ? c1 : c2; x.beginPath(); x.ellipse(tx + R(-0.6, 0.6) * r, ty - q * r * 0.32, r * 0.32, r * 0.42, 0, 0, 6.283); x.fill(); } }
          else { const np = form === 'daisy' ? 12 : 5, pl = form === 'daisy' ? r : r * 0.8;
            x.fillStyle = c1; for (let q = 0; q < np; q++) { const a = q / np * 6.283; x.beginPath(); x.ellipse(tx + Math.cos(a) * pl * 0.5, ty + Math.sin(a) * pl * 0.32, pl * (form === 'daisy' ? 0.5 : 0.55), pl * 0.22, a, 0, 6.283); x.fill(); }
            x.fillStyle = c2; x.beginPath(); x.arc(tx, ty, r * 0.26, 0, 6.283); x.fill(); }
        }
      });
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      // they shrink away between 45 and 95 m: further off a flower head is under a pixel, and the cards read as
      // pale specks (until 12 December they went at 80 to 140 m); a drift's colour is in the ground itself
      const fm = fadeOut(new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85, envMapIntensity: 0.6, alphaToCoverage: true }), 2, 45, 95);
      const inner = fm.onBeforeCompile;
      fm.onBeforeCompile = (sh) => { inner(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal); nonPerturbedNormal = normal;');
        keepBlades(sh, 512, 512, false); };
      for (let k = 0; k < 4; k++) {
        const pos = [], nor = [], uvs = [], idx = [];
        [0, 1].forEach((j) => { const q = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0).rotateY(j * Math.PI / 2), b = j * 4;
          pos.push(...q.attributes.position.array); for (let e = 0; e < 4; e++) nor.push(lean.x, lean.y, lean.z);
          const uv = q.attributes.uv.array; for (let e = 0; e < uv.length; e += 2) uvs.push(((k % 2) + uv[e]) / 2, ((k >> 1) + uv[e + 1]) / 2);
          idx.push(...Array.from(q.index.array, (v) => v + b)); });
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx);
        scatter(g, fm, flowers.filter((f) => f[5] === k), ([x, y, z, h, v], i, m) => { o.position.set(x, y - 0.03, z); o.scale.set(h * 1.2, h, h * 1.2); m.setColorAt(i, c.setScalar(0.85 + 0.3 * v)); }, false)?.layers.set(NO_MIRROR);
      }
      window.__flowers = flowers.length;
    }
  }
  boulders(rocks.filter(([x, , z, h]) => !backdrop(x, z, h)).map(([x, y, z, h, v]) => [x, y - h * 0.45, z, h, v]), 0xa2acb8);
  {
    const shapes = graniteShapes(), m = seated(new THREE.MeshStandardMaterial({ color: 0xd2c0aa, roughness: 0.92, map: tex('rock', 1.5, 1.5), envMapIntensity: 0.7 }));
    const away = new Set(HILL_ROCKS.filter(([x, , z, sz]) => backdrop(x, z, sz)).map((r) => r[5]));   // whole piles that crowd a monument's shot
    const o = new THREE.Object3D(), c = new THREE.Color();
    shapes.forEach((geo, k) => {
      const list = HILL_ROCKS.filter((r, i) => i % shapes.length === k), shown = list.map((r, j) => [r, j]).filter(([r]) => !away.has(r[5]));
      const im = new THREE.InstancedMesh(geo, m, shown.length);
      shown.forEach(([[x, y, z, s, v], j], i) => {                         // j: its place among all, so the others keep their looks
        o.position.set(x, y, z); o.rotation.set((v - 0.5) * 0.3, v * 41, (v - 0.5) * 0.2); o.scale.set(s * (1 + 0.25 * v), s * 0.72, s * (0.85 + 0.25 * hash(j, k)));
        o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setRGB(1, 1, 1).multiplyScalar(0.85 + 0.3 * hash(j + 3, k)));
      });
      im.castShadow = im.receiveShadow = true; scene.add(im); stonesOf(im);
    });
  }
  window.__hillRocks = HILL_ROCKS.length;
  boulders(rubble, 0xb9b0a0, true);
}

// ---------- stone lanterns ----------
// A pair at the approach to each stop, a row along the avenue from the gateway and a few on the pilgrim path
// (placed above), each with a small flame, so the evening has points of warm light between the monuments.
{
  const at = [];
  for (const p of places) {
    if (p.hill) continue;
    const fx = Math.sin(p.face), fz = Math.cos(p.face), sx = fz, sz = -fx, d = p.size * 0.5 + 3;
    for (const s of [-1, 1]) at.push([p.pos.x + fx * d + sx * s * 7, p.pos.z + fz * d + sz * s * 7]);
  }
  for (let z = 252; z <= 290; z += 19) for (const s of [-1, 1]) at.push([-18 + s * 8.5, z]);
  for (const [x, z] of [[TANK.x - TANK.hx - 3, TANK.z - TANK.hz - 3], [TANK.x + TANK.hx + 3, TANK.z - TANK.hz - 3], [TANK.x - TANK.hx - 3, TANK.z + TANK.hz + 3], [TANK.x + TANK.hx + 3, TANK.z + TANK.hz + 3]]) at.push([x, z]);
  at.push(...HILL_LAMPS);                                                            // up the processional way, standing on its landings
  // a turned stone deepastambha: stepped plinth, a shaft with rings, an open lamp house of four posts and a curved cap
  const V2 = (x, y) => new THREE.Vector2(x, y);
  const shaft = new THREE.LatheGeometry([V2(0, 0), V2(0.42, 0), V2(0.42, 0.12), V2(0.3, 0.22), V2(0.26, 0.9), V2(0.34, 1.0), V2(0.34, 1.1), V2(0.24, 1.2), V2(0.22, 1.95), V2(0.36, 2.1), V2(0.5, 2.3), V2(0.5, 2.4), V2(0, 2.4)], 14);
  const cap = new THREE.LatheGeometry([V2(0, 0), V2(0.72, 0), V2(0.72, 0.1), V2(0.55, 0.28), V2(0.3, 0.5), V2(0.14, 0.62), V2(0.18, 0.72), V2(0.08, 0.86), V2(0, 0.9)], 12);
  const parts = [[new THREE.CylinderGeometry(0.72, 0.8, 0.28, 8), 0, 0.14, 0], [new THREE.CylinderGeometry(0.56, 0.6, 0.22, 8), 0, 0.39, 0], [shaft, 0, 0.5, 0],
    ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [new THREE.BoxGeometry(0.14, 0.7, 0.14), a * 0.36, 3.25, b * 0.36]), [cap, 0, 3.6, 0]];
  const o = new THREE.Object3D(), sm1 = stone(0x8d8170, { roughness: 0.9 });
  const posts = (list, k) => {                                                       // k: how many times the size of a lantern, unless one gives its own
    for (const [geo, dx, y, dz] of parts) {
      const m = new THREE.InstancedMesh(blockUV(geo), sm1, list.length);
      list.forEach(([x, z, y0, q = k], i) => { o.scale.setScalar(q); o.position.set(x + dx * q, (y0 ?? ground(x, z)) + y * q, z + dz * q); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
      m.castShadow = m.receiveShadow = true; scene.add(m);
    }
    const f = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 10, 8).scale(1, 1.5, 1), flameM, list.length);
    list.forEach(([x, z, y0, q = k], i) => { o.scale.setScalar(q); o.position.set(x, (y0 ?? ground(x, z)) + 3.2 * q, z); o.updateMatrix(); f.setMatrixAt(i, o.matrix); });
    scene.add(f);
    for (const [x, z, y0, q = k] of list) { const y = y0 ?? ground(x, z); TALL.push([x, z, y, y + 4.5 * q, 0.8 * q]); }   // for the flights
  };
  posts(at, 1);
  posts(ROAD_LAMPS.map(([x, z]) => [x, z]), 0.85);                                  // the lamps on the pilgrim path, a little smaller (their third number is a facing, not a height)
  // two tall lamp pillars on the high landing, flanking the last flight up to the temple
  WAY ??= makeWay();
  posts([-1, 1].map((sg) => [HX + 13 * sg, HZ + 27.6, WAY.gy + WAY.landing.y]), 2.6);
}

// ---------- leaves drifting on the breeze ----------
const drift = (() => {
  const n = 520, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.3, 0, 0, 0, 0, 0.13, 0.3, 0, 0, -0.3, 0, 0, 0.3, 0, 0, 0, 0, -0.13]), 3)); g.computeVertexNormals();
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }), n);
  const base = [], c = new THREE.Color(), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    base.push([hash(i, 1) * 600, hash(i, 2) * 600, hash(i, 3) * 26, hash(i, 4) * 6.283, 0.7 + hash(i, 5) * 0.8]);
    m.setColorAt(i, hash(i, 6) < 0.45 ? c.setHSL(0.1 + hash(i, 7) * 0.04, 0.7, 0.42) : c.setHSL(0.22 + hash(i, 7) * 0.08, 0.5, 0.3));
  }
  m.frustumCulled = false; scene.add(m);
  return (t) => {
    for (let i = 0; i < n; i++) {
      const [bx, bz, by, ph, sp] = base[i];
      const x = ((bx + t * 5.5 * sp) % 600) - 300, z = ((bz + t * 2.2 * sp + 12 * Math.sin(t * 0.3 + ph)) % 600 + 600) % 600 - 300;
      const y = ground(x, z) + 1 + (((by - t * 0.9 * sp) % 26) + 26) % 26 + 1.2 * Math.sin(t * 1.3 + ph);
      const near = sm(3, 9, camera.position.distanceTo(o.position.set(x, y, z)));   // a leaf never drifts across the lens
      o.rotation.set(t * 1.7 * sp + ph, t * 1.1 + ph * 2, Math.sin(t * 2 + ph)); o.scale.setScalar(0.42 * sp * near); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  };
})();

// ---------- the monuments, to click on ----------
// The view of the whole valley carries no numbers or badges: a monument is itself the thing to click, and
// the name of its service appears by the pointer as it passes over. Each has an unseen target round it.
const markers = [], hitM = new THREE.SpriteMaterial({ visible: false });
for (const p of places) {
  const sp = new THREE.Sprite(hitM); sp.userData.place = p;
  sp.position.set(p.pos.x, p.hill ? 80 : p.pos.y + p.h * 0.45, p.hill ? p.pos.z - 30 : p.pos.z);
  sp.scale.setScalar(p.hill ? 62 : Math.max(20, p.size * 0.75));
  scene.add(sp); markers.push(sp);
}

// ---------- camera: composed shots, flights and the hand on the camera ----------
const view = { t: new THREE.Vector3(-5, 10, 45), r: 560, th: 0.5, ph: 1.2, fov: 40, sx: 0, sy: 0 };
function viewOf(p, aspect = camera.aspect) {
  // the whole valley: a lower three-quarter view from the south-east, so the monuments stand up in the side light, the
  // logo on the hill faces the camera and the river sweeps in from the right
  // pulled back on tall screens so every stop stays in frame, and looking down more steeply there, so the edge of the land stays out of it
  // 23 December: lower still, so the view has a horizon (mountains and sky) and reads as a place, not as a map
  if (!p) return { t: new THREE.Vector3(aspect < 1 ? -10 : 6, 30, aspect < 1 ? 10 : 22), r: aspect < 1 ? 640 : 455 * Math.max(1, Math.min(1.3, 1.5 / aspect)), th: 0.35, ph: aspect < 1 ? 1.22 : 1.38, fov: aspect < 1 ? 58 : 42, sx: 0, sy: 0 };
  return shotOf(p, SHOT[p.hill ? 0 : p.n], aspect);
}
let current = 0, fly = null, dwell = null, hand = null, last = performance.now(), lifted = 0;
const ORDER = [null, ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => places.find((p) => p.n === n)), places.find((p) => p.hill)];
const turn = (a) => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };
const flatD = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// The lowest the camera may pass over a spot: above the ground, and well over any monument or the hill temple.
function clearance(x, z) {
  let y = ground(x, z) + 3;
  for (const q of places) {
    const R = q.hill ? 70 : q.size * 0.7 + 12, d = q.hill ? Math.hypot(x - HX, z - HZ) : Math.hypot(x - q.pos.x, z - q.pos.z);
    if (d < R) y = Math.max(y, lerp(ground(x, z) + 3, q.hill ? ground0(HX, HZ + 96) + 90 : q.pos.y + q.h + 9, sm(R, R * 0.7, d)));
  }
  return y;
}
function route(a, b) {                                     // the pilgrim path from near a to near b, the short way round
  const N = LOOP_PTS.length, idx = (v) => LOOP_PTS.indexOf(nearestOnRoad(v.x, v.z));
  const i0 = idx(a), i1 = idx(b), fwd = (i1 - i0 + N) % N, step = fwd <= N / 2 ? 1 : -1, n = step > 0 ? fwd : N - fwd, out = [];
  for (let k = 0; k <= n; k++) out.push(LOOP_PTS[(i0 + step * k + N) % N]);
  return out;
}
// ---------- flying clear of what stands in the valley ----------
// A flight keeps CLEAR metres from everything tall in the open (TALL: palm trunks and crowns, the photographed trees, the
// stone lamp pillars, the marigold garlands on the way in, the well). Where a set-up has one beside it, in the way of the
// camera coming down into it or rising out of it, that stretch is flown straight along the clearest line: coming down,
// the set-up's own line from behind it first, then lines either side of it; rising, the way it is going first. What is
// still in the way in mid-flight is cleared by moving the path itself, over a low thing or round a tall thin one, the
// move eased in and out over 20 m either side, so the flight still reads as one smooth line. A flight that passes clear of
// everything is flown exactly as before.
// (Until 13 December nothing kept the flights clear of these. A lens check that flew all 110 flights frame by frame
// found the camera coming down through the garland and the top of a lamp pillar beside the gateway's set-up, the garland's
// flower heads filling the screen as big faceted balls, and brushing palm crowns and trunks on the river bank.)
const CLEAR = 2.5, NONE = [], UP = new THREE.Vector3(0, 1, 0);
let tallAt = null;
function tallNear(x, z) {                                  // the tall things that reach this spot, from a grid of 16 m squares
  if (!tallAt || tallAt.n !== TALL.length) {               // (made again should anything be added after the first flight)
    tallAt = new Map(); tallAt.n = TALL.length;
    for (const t of TALL) {
      t.low ??= !!t[5] || t[3] - ground(t[0], t[1]) <= LOW;   // see liftAt
      const e = t[4] + CLEAR + 6;
      for (let i = Math.floor((t[0] - e) / 16); i <= Math.floor((t[0] + e) / 16); i++)
        for (let j = Math.floor((t[1] - e) / 16); j <= Math.floor((t[1] + e) / 16); j++) { const k = i * 4096 + j; let c = tallAt.get(k); if (!c) tallAt.set(k, c = []); c.push(t); }
    }
  }
  return tallAt.get(Math.floor(x / 16) * 4096 + Math.floor(z / 16)) ?? NONE;
}
// What the camera keeps 2.5 m above: the ground, and over water the water's face. Under water the ground is the river's
// bed, the tank's pit or a pond's basin, so until 13 December a view turned low over the river at stop 3 stood the lens
// on the water, or a metre under it in a pale haze.
function floorAt(x, z) {
  let y = Math.max(ground(x, z), RIVER_Y);
  if (TANK.level !== undefined && Math.abs(x - TANK.x) < TANK.hx + 2 && Math.abs(z - TANK.z) < TANK.hz + 2) y = Math.max(y, TANK.level);
  for (const q of PONDS) if (q.level !== undefined && pondE(q, x, z) < 1.1) y = Math.max(y, q.level);
  return y;
}
const atLens = new THREE.Vector3();
function clearMove(p) {                                    // how far the lens must move here to be clear, up or out to the side; null if it is
  const q = atLens.copy(p); q.y = Math.max(q.y, floorAt(q.x, q.z) + 2.5);   // where place() puts it
  let up = 0, sx = 0, sz = 0, hit = false, top = 0;          // top: how far up clears everything here
  for (const [x, z, y0, y1, r, over] of tallNear(q.x, q.z)) {
    const dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz), R = r + CLEAR;
    if (d >= R || q.y >= y1 + CLEAR || q.y <= y0 - CLEAR) continue;
    hit = true;
    const lift = y1 + CLEAR - q.y, out = R - d; top = Math.max(top, lift);
    if (over || lift < out * 1.6) up = Math.max(up, lift);                     // a low thing, or one that runs on: over it
    else if (out * out > sx * sx + sz * sz) { if (d < 0.01) { sx = out; sz = 0; } else { sx = dx / d * out; sz = dz / d * out; } }   // a tall thin one: round it
  }
  return hit ? { up, sx, sz, top } : null;
}
// The visitor's own turns keep clear too. Dragged round a set-up, the camera rises over what stands low in its way, up
// to LOW metres above the ground: a lamp pillar, a garland, a hut, a haystack, the well, a banana clump, a small tree or
// bush, a boulder or a granite stone (STONES), and the low things built with the monuments (lumps: the little shrine
// beside the gateway, plinths, slabs, steps). It eases up as it nears one and down again past it, and once risen it looks
// again from its new height, so rising over one thing cannot carry it into another. What stands taller (a palm, a big
// tree, a monument) is not risen over: lifting the camera 20 m over a palm only put the lens in its crown (the first try,
// on 13 December). Those are kept out of reach by how far the hand may turn at a set-up (see turnBy).
const LOW = 7;
let LUMPS = null;
function lumps() {                                         // the low built things, found once, the first time the hand turns
  if (LUMPS) return LUMPS;
  LUMPS = []; const b = new THREE.Box3();
  for (const g of BUILT) {
    g.updateWorldMatrix(true, true);
    g.traverse((m) => {
      if (!m.isMesh || m.isInstancedMesh || !m.geometry) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      b.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
      const x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2, r = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2;
      if (r <= 8 && b.max.y - ground(x, z) <= LOW + 0.5) LUMPS.push([x, z, b.min.y, b.max.y, r]);
    });
  }
  return LUMPS;
}
// Beside a steep bank, the hill's flank or a terrace's wall the ground can be nearer sideways than the 2.5 m kept over
// it (1.2 m at stop 4 tilted low, and at the hill stop turned far round, until 13 December): how far the camera must
// rise to stand 2 m from the ground every way, sampled on rings 1, 1.5 and 2 m round it.
const SLOPE_R = 2, SLOPE_RING = [];
for (const d of [1, 1.5, 2]) for (let k = 0; k < 8; k++) SLOPE_RING.push([d * Math.cos(k * Math.PI / 4), d * Math.sin(k * Math.PI / 4), Math.sqrt(SLOPE_R * SLOPE_R - d * d)]);
function slopeLift(c) {
  let up = 0;
  for (const [dx, dz, h] of SLOPE_RING) up = Math.max(up, ground(c.x + dx, c.z + dz) + h - c.y);
  return up;
}
function liftAt(c) {
  let up = 0;
  const own = current ? ownParts(current) : null, l = own && oL.copy(c).applyMatrix4(own.inv);   // the camera in the stop's own frame
  for (let pass = 0; pass < 3; pass++) {
    const y = c.y + up; let more = up;
    for (const list of [tallNear(c.x, c.z), STONES, lumps()])
      for (const t of list) {
        if (t.low === false) continue;                     // a palm, a big tree, a tall pillar
        const d = Math.hypot(c.x - t[0], c.z - t[1]), R = t[4] + CLEAR;
        if (d < R + 6 && y < t[3] + CLEAR && y > t[2] - CLEAR) more = Math.max(more, (t[3] + CLEAR - c.y) * sm(R + 6, R, d));
      }
    if (own) for (const [x0, x1, y1, z0, z1] of own.low) {   // the stop's own floors, platforms and seats, by their true outline
      const d = Math.hypot(Math.max(x0 - l.x, l.x - x1, 0), Math.max(z0 - l.z, l.z - z1, 0));
      if (d < 6 && l.y + up < y1) more = Math.max(more, (y1 - l.y) * sm(6, 0, d));
    }
    if (more < up + 0.01) break;
    up = more;
  }
  return Math.max(up, slopeLift(c));
}
// Where the hand takes the camera it stands as composed (or as the flight had it), and clear, even a few metres from a
// lantern, as at stop 9. So the rise starts from nothing there and comes in fully once the camera has moved 4 m:
// taking hold never lifts it, and a turn back to that spot brings it down to the shot as it was.
function handLift(c) {
  const up = liftAt(c);
  if (hand.base === undefined) { hand.base = up; hand.at = c.clone(); }
  return Math.max(0, up - hand.base * sm(4, 0, c.distanceTo(hand.at)));
}
// The hand keeps OWN metres from the stop's own monument, measured from its own triangles on a 3 m grid, so a stair or a
// sloping roof counts by its real shape (a box round each part held the zoom 76 m off the hill temple, the box round its
// stairs filling the air over them). Its tall parts are kept out as if they stood solid down to the ground, so the camera
// goes neither into a tower nor in under a roof: the zoom stops at the first wall on its line, and
// where a turn would carry the camera into one it stands back along its line to the aim point, coming in again to the
// zoom asked for as the turn goes on round. Its low parts, a floor, a platform, the theatre's seats, it rises over, as over
// everything low (see liftAt). (Until 13 December the hand came to 18 m from the aim point whatever stood there, which put
// the lens inside the stop 2 tower, the theatre's screen house and the stop 5 tower, and lifted it under the stop 7 roof.)
const OWN = 4, CELL = 3;
const ownAt = [], oA = new THREE.Vector3(), oD = new THREE.Vector3(), oL = new THREE.Vector3();
function ownParts(i) {                                     // the monument in its own frame, on a 3 m grid: how high it stands in each square
  if (ownAt[i]?.n === loaded) return ownAt[i];             // (found again as each model comes in)
  const g = BUILT[places.indexOf(ORDER[i])], inv = new THREE.Matrix4(), m = new THREE.Matrix4(), mi = new THREE.Matrix4();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), top = new Map();
  g.updateWorldMatrix(true, true); inv.copy(g.matrixWorld).invert();
  g.traverse((q) => {                                      // every triangle marks the squares under it with its top
    if (!q.isMesh || !q.geometry) return;
    const pos = q.geometry.attributes.position, idx = q.geometry.index, n = idx ? idx.count : pos.count;
    for (let k = 0; k < (q.isInstancedMesh ? q.count : 1); k++) {
      m.multiplyMatrices(inv, q.matrixWorld);
      if (q.isInstancedMesh) { q.getMatrixAt(k, mi); m.multiply(mi); }
      for (let t = 0; t + 2 < n; t += 3) {
        a.fromBufferAttribute(pos, idx ? idx.getX(t) : t).applyMatrix4(m);
        b.fromBufferAttribute(pos, idx ? idx.getX(t + 1) : t + 1).applyMatrix4(m);
        c.fromBufferAttribute(pos, idx ? idx.getX(t + 2) : t + 2).applyMatrix4(m);
        const y = Math.max(a.y, b.y, c.y);
        for (let ix = Math.floor(Math.min(a.x, b.x, c.x) / CELL); ix <= Math.floor(Math.max(a.x, b.x, c.x) / CELL); ix++)
          for (let iz = Math.floor(Math.min(a.z, b.z, c.z) / CELL); iz <= Math.floor(Math.max(a.z, b.z, c.z) / CELL); iz++) {
            const key = ix * 4096 + iz;
            if (!(top.get(key) >= y)) top.set(key, y);
          }
      }
    }
  });
  const tall = [], low = [], cells = new Map(), hs = [];
  let most = 0;
  for (const [key, y] of top) {
    const ix = Math.round(key / 4096), iz = key - ix * 4096;
    c.set(ix * CELL + CELL / 2, 0, iz * CELL + CELL / 2).applyMatrix4(g.matrixWorld);
    const h = y - (ground(c.x, c.z) - g.position.y);          // over the ground there, in the monument's frame
    if (h < 0.5) continue;                                    // the footing in the slope
    hs.push([key, y, h]); most = Math.max(most, h);
  }
  // A single-storey hall, its roof only just over LOW (stop 7's, 8.2 m), is all one mass: its eaves count with its roof,
  // so the camera stands back from the hall instead of rising 7 m over the eaves to skim across the roof.
  const lowest = most <= LOW + 2.5 ? 4 : LOW;
  for (const [key, y, h] of hs) {
    const ix = Math.round(key / 4096), iz = key - ix * 4096, x0 = ix * CELL, z0 = iz * CELL;
    if (h > lowest) { tall.push([x0 - OWN, x0 + CELL + OWN, y + OWN, z0 - OWN, z0 + CELL + OWN]); cells.set(key, y); }   // solid down to the ground
    else low.push([x0 - CLEAR, x0 + CELL + CLEAR, y + CLEAR, z0 - CLEAR, z0 + CELL + CLEAR]);
  }
  return (ownAt[i] = { n: loaded, inv, tall, low, cells });
}
function ownSpans(t, th, ph) {                             // where the line from the aim point out to the camera runs in the room kept round the tall parts
  if (!current) return NONE;
  const { inv, tall } = ownParts(current), s = Math.sin(ph), hit = [];
  const o = oA.copy(t).applyMatrix4(inv), d = oD.set(s * Math.sin(th), Math.cos(ph), s * Math.cos(th)).transformDirection(inv);
  for (const [x0, x1, y1, z0, z1] of tall) {               // (written out, as it runs every frame the hand holds the camera)
    let a = -Infinity, b = Infinity;
    if (Math.abs(d.x) < 1e-9) { if (o.x < x0 || o.x > x1) continue; }
    else { const u0 = (x0 - o.x) / d.x, u1 = (x1 - o.x) / d.x; a = Math.min(u0, u1); b = Math.max(u0, u1); }
    if (Math.abs(d.z) < 1e-9) { if (o.z < z0 || o.z > z1) continue; }
    else { const u0 = (z0 - o.z) / d.z, u1 = (z1 - o.z) / d.z; a = Math.max(a, Math.min(u0, u1)); b = Math.min(b, Math.max(u0, u1)); }
    if (a >= b || b <= 0) continue;
    if (Math.abs(d.y) < 1e-9) { if (o.y > y1) continue; }    // below its top, open beneath
    else if (d.y > 0) b = Math.min(b, (y1 - o.y) / d.y);
    else a = Math.max(a, (y1 - o.y) / d.y);
    if (a < b && b > 0) hit.push([a, b]);
  }
  hit.sort((p, q) => p[0] - q[0]);
  const out = [];                                          // as runs, each from where it goes in to where it comes out
  for (const [a, b] of hit) { const L = out.length; if (L && a <= out[L - 1]) out[L - 1] = Math.max(out[L - 1], b); else out.push(a, b); }
  return out;
}
// The camera keeps to the open stretch of its line that it is in. What holds the aim point (the tower the shot looks
// at) it always stands out of. A part further out (the hill's letters, seen from beside the temple) it gets round on
// whichever side it is on: in front of the letters it stays in front, behind them it stays behind, so a turn never
// carries it through them, and only a zoom out (see zoom) takes it past one, at a cut. (The first version, on 13
// December, always stood out of a part, and turning beside the hill temple threw the camera 30 m back behind the
// letters in one frame.)
const PULL = 5;                                            // a part whose room begins nearer than this holds the aim point
function freeAt(sp, now) {                                 // [nearest, furthest] of that stretch, for a camera now at `now`
  let lo = 0, hi = Infinity;
  for (let i = 0; i < sp.length; i += 2) {
    const a = sp[i], b = sp[i + 1];
    if (a < PULL || b <= now) lo = Math.max(lo, b);        // what holds the aim point, or a part between it and the camera
    else if (a >= now) hi = Math.min(hi, a);               // a part beyond the camera
    else if (now - a < b - now) hi = Math.min(hi, a);      // the camera in a part's room (a turn has swept it there): out on the nearer side
    else lo = Math.max(lo, b);
  }
  return [lo, Math.max(lo, hi)];
}
// A palm, a big tree or a lamp pillar that a turn would put the camera in, it comes in short of, on the near side, as a
// camera on a boom does in a game: never into the stop's own monument for that, and what is left very near it melts away
// (see NEAR_FADE). The turn rises over the low things only; lifting it over a 20 m palm would be a leap.
const pA = new THREE.Vector3();
function pullIn(t, th, ph, r) {
  const s = Math.sin(ph), ux = s * Math.sin(th), uy = Math.cos(ph), uz = s * Math.cos(th), hh = ux * ux + uz * uz;
  if (hh < 1e-6) return r;
  for (let n = 0; n < 4; n++) {
    const c = pA.set(t.x + r * ux, t.y + r * uy, t.z + r * uz); c.y = Math.max(c.y, floorAt(c.x, c.z) + 2.5);
    c.y += liftAt(c);                                        // as place() stands it, risen over what is low there (which must not lift it into a crown)
    let m = r;
    for (const q of tallNear(c.x, c.z)) {
      if (q.low !== false) continue;                          // low things are risen over (see liftAt)
      const R = q[4] + CLEAR, dx = c.x - q[0], dz = c.z - q[1];
      if (dx * dx + dz * dz >= R * R || c.y >= q[3] + CLEAR || c.y <= q[2] - CLEAR) continue;
      const px = t.x - q[0], pz = t.z - q[1], b = px * ux + pz * uz, disc = b * b - hh * (px * px + pz * pz - R * R);
      if (disc >= 0) { const s0 = (-b - Math.sqrt(disc)) / hh; if (s0 > 0) m = Math.min(m, s0 - 0.05); }   // where the line first meets its room
    }
    if (m >= r) break;
    r = m;
  }
  return r;
}
// Another monument the turn would carry the camera into (the hill's letters, swung round from the theatre), it comes in
// short of as well, keeping OWN metres from its tall parts: stepped in a metre at a time along its line till clear.
function inOther(P, l) {                                   // a point (in that monument's frame) in the room kept round its tall parts?
  const n = Math.ceil(OWN / CELL), ix0 = Math.floor(l.x / CELL), iz0 = Math.floor(l.z / CELL);
  for (let ix = ix0 - n; ix <= ix0 + n; ix++)
    for (let iz = iz0 - n; iz <= iz0 + n; iz++) {
      const y = P.cells.get(ix * 4096 + iz);
      if (y === undefined || l.y >= y + OWN) continue;
      if (Math.max(ix * CELL - l.x, l.x - (ix + 1) * CELL) <= OWN && Math.max(iz * CELL - l.z, l.z - (iz + 1) * CELL) <= OWN) return true;
    }
  return false;
}
const boxAt = [];
function boxOf(i) {                                        // where a monument can be near at all (found before its grid is)
  if (boxAt[i]?.n !== loaded) { const b = boxAt[i] = new THREE.Box3().setFromObject(BUILT[places.indexOf(ORDER[i])]).expandByScalar(OWN + 1); b.min.y = -Infinity; b.n = loaded; }
  return boxAt[i];
}
function aside(t, th, ph, r) {
  const s = Math.sin(ph), ux = s * Math.sin(th), uy = Math.cos(ph), uz = s * Math.cos(th);
  for (let n = 0; n < 200 && r > 2; n++, r -= 1) {
    const c = pA.set(t.x + r * ux, t.y + r * uy, t.z + r * uz); c.y = Math.max(c.y, floorAt(c.x, c.z) + 2.5);   // as place() stands it
    let hit = false;
    for (let i = 1; i < ORDER.length && !hit; i++) {
      if (i === current) continue;
      if (!boxOf(i).containsPoint(c)) continue;
      const P = ownParts(i); hit = inOther(P, oL.copy(c).applyMatrix4(P.inv));
    }
    if (!hit) return r;
  }
  return r;
}
function inFront(t, th, ph, r) {                           // in short of a palm, a tree, a pillar or another monument
  for (let k = 0; k < 4; k++) { const q = aside(t, th, ph, pullIn(t, th, ph, r)); if (q === r) break; r = q; }
  return r;
}
function handReach(t, th, ph, r, now = r, sp = ownSpans(t, th, ph)) {   // where the hand's camera stands on its line: as asked, within its open stretch, in short of the rest
  const [lo, hi] = freeAt(sp, now);
  return Math.max(lo, inFront(t, th, ph, Math.min(hi, Math.max(lo, r))));
}
const handR = (t, th, ph, r, now = r) => handReach(t, th, ph, r, now);   // (for checking)
function warm() {                                          // the monuments measured one at a time, while nothing else is going on
  const i = [current, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].find((k) => k && ownAt[k]?.n !== loaded);
  if (i) { ownParts(i); (window.requestIdleCallback ?? setTimeout)(warm, { timeout: 3000 }); }
}
function endHit(curve, atEnd, m = 30) {                    // anything in the way in the last (or first) m metres?
  const L = curve.getLength();
  for (let d = 1.5; d <= Math.min(m, L * 0.5); d += 1.5) if (clearMove(curve.getPointAt(atEnd ? 1 - d / L : d / L))) return true;
  return false;
}
function clearFlight(pts, from, to, div) {
  const make = (p) => { const c = new THREE.CatmullRomCurve3(p, false, 'centripetal'); c.arcLengthDivisions = div; return c; };
  let curve = make(pts), how = '';                         // how: what was changed ('' for nothing), for checking
  for (const atEnd of [true, false]) {
    if (!endHit(curve, atEnd)) continue;
    const n = pts.length, pe = atEnd ? pts[n - 1] : pts[0], v = atEnd ? to : from, nb = atEnd ? pts[n - 2] : pts[1];
    const back = new THREE.Vector3(Math.sin(v.th), 0, Math.cos(v.th)), toward = new THREE.Vector3(nb.x - pe.x, 0, nb.z - pe.z).normalize();
    const tries = atEnd ? [[back, 0], [back, 0.35], [back, -0.35], [toward, 0], [back, 0.7], [back, -0.7], [toward, 0.45], [toward, -0.45]]
      : [[toward, 0], [toward, 0.45], [toward, -0.45], [back, 0], [back, 0.35], [back, -0.35], [back, 0.7], [back, -0.7]];
    for (const [base, a] of tries) {
      const dir = base.clone().applyAxisAngle(UP, a), rise = atEnd ? 0.35 : 0.55;              // down a gentle glide; up first, more steeply
      const near = pe.clone().addScaledVector(dir, 9), far = pe.clone().addScaledVector(dir, 22);
      near.y = pe.y + 9 * rise; far.y = Math.max(pe.y + 22 * rise, clearance(far.x, far.z));
      const rest = pts.filter((q, i) => (atEnd ? i < n - 1 : i > 0) && (q === pts[atEnd ? 0 : n - 1] || q.distanceTo(pe) > 26));
      const p2 = atEnd ? [...rest, far, near, pe] : [pe, near, far, ...rest], c2 = make(p2);
      if (!endHit(c2, atEnd)) { pts = p2; curve = c2; how += atEnd ? 'land ' : 'rise '; break; }
    }
  }
  // the moved path is drawn through every third of its points, so it is looked over again, as many as three times, until
  // nothing is in its way (until 13 December it was not, and on a wide screen the flight from stop 9 to stop 3 cut back
  // into a palm's crown between two of them)
  let c3 = curve;
  for (let k = 0; k < 3; k++) { const c4 = clearOf(c3, make); if (c4 === c3) break; c3 = c4; }
  return { curve: c3, pts, how: how + (c3 !== curve ? 'moved' : '') };
}
// What is still in the way after two goes at going round it is flown over: two palms whose crowns all but meet leave no
// way between them, and pushed out of one crown the path went into the other and back, on the flight from stop 9 to
// stop 3 (13 December), so it now rises over the pair as a drone would.
function clearOf(curve, make) {                            // what is still in the way: the path moves, eased over 20 m either side; the ends stay put
  const L = curve.getLength(), n = Math.max(24, Math.min(240, Math.round(L / 2))), step = L / n, W = Math.max(3, Math.round(20 / step)), E = Math.max(2, Math.round(5 / step));
  let P = curve.getSpacedPoints(n), moved = false;
  for (let it = 0; it < 6; it++) {
    const D = P.map(() => [0, 0, 0]); let hit = false;
    for (let i = 1; i < n; i++) {
      const m = clearMove(P[i]); if (!m) continue; hit = true;
      const up = it < 2 ? m.up : m.top, round = it < 2;
      for (let j = Math.max(1, i - W); j <= Math.min(n - 1, i + W); j++) {
        const w = (0.5 + 0.5 * Math.cos(Math.PI * (j - i) / W)) * sm(0, E, Math.min(j, n - j)), d = D[j];
        if (up > 0) d[1] = Math.max(d[1], (up + 0.4) * w);
        if (round && (m.sx * m.sx + m.sz * m.sz) * w * w > d[0] * d[0] + d[2] * d[2]) { d[0] = m.sx * w * 1.15; d[2] = m.sz * w * 1.15; }
      }
    }
    if (!hit) break;
    moved = true; P = P.map((q, j) => q.clone().add(new THREE.Vector3(...D[j])));
  }
  return moved ? make(P.filter((q, i) => i % 3 === 0 || i === n)) : curve;
}
// Between set-ups the camera flies like a crane or a drone rather than sliding. Its path is a smooth curve:
// it rises away from where it stands, follows the pilgrim path at a cruising height (or rises over the
// middle of the valley), and comes down into the new set-up from the side it arrives on, never overshooting
// and turning back. Its view does not chase points: it pans steadily from the old subject to the new one,
// leaning a little toward the way ahead in mid-flight and dipping to take in the valley floor. Speed builds,
// holds and fades smoothly, and the camera banks a degree or two into bends.
function flightPath(from, to, was, now) {
  const pa = camPos(from), pb = camPos(to), D = pa.distanceTo(pb), V = (x, y, z) => new THREE.Vector3(x, y, z);
  if (D < 70) {                                             // a short hop: one smooth arc up and over
    const m = pa.clone().lerp(pb, 0.5); m.y = Math.max(m.y + 4 + D * 0.25, clearance(m.x, m.z));
    const { curve, how } = clearFlight([pa, m, pb], from, to, 400);
    return { curve, len: curve.getLength(), road: false, how };
  }
  let way = [];
  const r = was && now && !was.hill && !now.hill ? route(from.t, to.t) : [];
  let len = 0; for (let k = 1; k < r.length; k++) len += flatD(r[k], r[k - 1]);
  const road = r.length && len < 1.45 * flatD(from.t, to.t);           // follow the path unless it wanders far round
  if (road) {
    const cruise = THREE.MathUtils.clamp(18 + len * 0.08, 28, 64); let acc = 0;
    for (let k = 1; k < r.length - 1; k++) { acc += flatD(r[k], r[k - 1]); if (acc < 60) continue; acc = 0; way.push(V(r[k].x, 0, r[k].z)); }
    for (const q of way) q.y = Math.max(ground(q.x, q.z) + cruise, clearance(q.x, q.z));
    way = way.filter((q) => flatD(q, pa) > 50 && flatD(q, from.t) > was.size * 0.6 + 25 && flatD(q, pb) > 60 && flatD(q, to.t) > now.size * 0.6 + 25);
  }
  if (!way.length && D > 160) {                             // a long way with no path to follow: rise over the middle
    const m = pa.clone().lerp(pb, now ? 0.5 : 0.35);
    m.y = Math.max(lerp(pa.y, pb.y, now ? 0.5 : 0.35) + D * (now ? 0.04 : 0.06), clearance(m.x, m.z) + 25);
    way.push(m);
  }
  // lift off: up first, and a little toward where the flight is going
  const next = way[0] ?? pb, go1 = V(next.x - pa.x, 0, next.z - pa.z).normalize();
  const lift = pa.clone().addScaledVector(go1, 10); lift.y = Math.max(pa.y + Math.min(16, D * 0.05 + 4), clearance(lift.x, lift.z));
  // come in: from the side we arrive on, turned toward the line of the set-up, a little above it
  let land = null;
  if (now) {
    const E = way[way.length - 1] ?? lift, arrive = V(E.x - pb.x, 0, E.z - pb.z).normalize(), back = V(Math.sin(to.th), 0, Math.cos(to.th));
    const d = Math.min(45, 12 + to.r * 0.3);
    land = pb.clone().addScaledVector(arrive.multiplyScalar(1).addScaledVector(back, 0.6).normalize(), d);
    land.y = Math.max(pb.y + d * 0.35, clearance(land.x, land.z));
  }
  let pts = [pa, lift, ...way]; if (land) pts.push(land); pts.push(pb);
  pts = pts.filter((q, i) => i === 0 || i === pts.length - 1 || q.distanceTo(pts[i - 1]) > 4);
  for (let it = 0; it < 3; it++) {                         // round off the corners, keeping both ends where they are
    pts = pts.map((q, i) => i === 0 || i === pts.length - 1 ? q : q.clone().multiplyScalar(0.5).addScaledVector(pts[i - 1], 0.25).addScaledVector(pts[i + 1], 0.25));
    for (let i = 1; i < pts.length - 1; i++) pts[i].y = Math.max(pts[i].y, clearance(pts[i].x, pts[i].z));
  }
  const { curve, pts: clean, how } = clearFlight(pts, from, to, 1000);
  return { curve, len: curve.getLength(), road: road && way.length > 1, pts: clean.length, how };
}
// share of the way travelled at share k of the time: speed eases up, holds, then eases down
function cruise(k, a = 0.26, d = 0.42) {
  const v = 1 / (1 - (a + d) / 2);
  if (k < a) { const x = k / a; return v * a * (x ** 3 - x ** 4 / 2); }
  if (k > 1 - d) { const y = (1 - k) / d; return 1 - v * d * (y ** 3 - y ** 4 / 2); }
  return v * (a / 2 + k - a);
}
const smoother = (a, b, v) => { const t = THREE.MathUtils.clamp((v - a) / (b - a), 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
function setView(v) { view.t.copy(v.t); view.r = v.r; view.th = v.th; view.ph = v.ph; view.fov = v.fov; view.sx = v.sx; view.sy = v.sy; }
// At rest the camera keeps breathing: a slow push in and a slight drift round, over half a minute.
function settle() { arrive(); sharpen(); (window.requestIdleCallback ?? setTimeout)(warm, { timeout: 3000 }); dwell = still ? null : { t0: performance.now(), r: view.r, th: view.th, k: ORDER[current] ? SHOT[ORDER[current].n].push ?? 0.05 : 0.0, a: (current % 2 ? 1 : -1) * (ORDER[current] ? SHOT[ORDER[current].n].round ?? 0.05 : 0.06) }; }   // push, round: a set-up's own push-in and drift
const look = new THREE.Vector3();
function go(i, instant, dur) {
  const was = ORDER[current];
  current = (i + ORDER.length) % ORDER.length;
  const now = ORDER[current], to = viewOf(now), from = { t: view.t.clone(), r: view.r, th: view.th, ph: view.ph, fov: view.fov, sx: view.sx, sy: view.sy };
  if (fly) { from.t.copy(fly.aim); const c = camera.position, d = c.distanceTo(fly.aim) || 1; Object.assign(from, { r: d, th: Math.atan2(c.x - fly.aim.x, c.z - fly.aim.z), ph: Math.acos(THREE.MathUtils.clamp((c.y - fly.aim.y) / d, -1, 1)) }); }
  else if (lifted > 0.01) { const c = camera.position, d = c.distanceTo(from.t) || 1; Object.assign(from, { r: d, th: Math.atan2(c.x - from.t.x, c.z - from.t.z), ph: Math.acos(THREE.MathUtils.clamp((c.y - from.t.y) / d, -1, 1)) }); }   // from where the camera has risen to
  lifted = 0;
  to.th = from.th + turn(to.th - from.th);
  hand = null; dwell = null;
  closePanel(); showCard(now);                                        // before an instant arrival opens the new words
  if (now) sharpen(now.n);                                            // fetch its sharper stone while the camera is on the way
  if (instant || still || camPos(from).distanceTo(camPos(to)) < 0.5) { setView(to); fly = null; settle(); }
  else {
    const p = flightPath(from, to, was, now);
    camera.getWorldDirection(look);
    const yawA = Math.atan2(look.x, look.z), pitchA = Math.asin(THREE.MathUtils.clamp(look.y, -1, 1));
    const dYaw = turn(to.th + Math.PI - yawA);
    fly = { from, to, ...p, yawA, dYaw, pitchA, pitchB: to.ph - Math.PI / 2, cy: yawA, cp: pitchA, vy: 0, vp: 0, dip: p.road ? 0.12 : 0.05, aim: from.t.clone(), t0: performance.now(),
      dur: dur ?? THREE.MathUtils.clamp(1800 + 4.6 * p.len + 600 * Math.abs(dYaw), 2400, 6200) };
  }
}
// The visitor takes the camera: from wherever it is, even mid-flight, it turns round its aim point.
function grab() {
  if (fly) { const c = camera.position, a = fly.aim, d = c.distanceTo(a) || 1;
    view.t.copy(a); view.r = d; view.th = Math.atan2(c.x - a.x, c.z - a.z); view.ph = Math.acos(THREE.MathUtils.clamp((c.y - a.y) / d, -1, 1)); fly = null; camera.rotation.z = 0; }
  dwell = null; hand ??= { th: view.th, ph: view.ph, r: view.r, th0: view.th };
  sharpen();                                                           // sharp stone held back for the landing goes on now
}
const tA = new THREE.Vector3(), tB = new THREE.Vector3(), tC = new THREE.Vector3();
camera.rotation.order = 'YXZ';
function place() {
  const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (fly) {
    const k = Math.min(1, (now - fly.t0) / fly.dur), s = cruise(k), cv = fly.curve;
    const P = cv.getPointAt(s, camera.position); P.y = Math.max(P.y, floorAt(P.x, P.z) + 2.5);
    // Where to look: the view pans steadily from the old set-up's direction to the new one's, leaning a
    // little toward the way ahead in mid-flight and dipping to take in the valley floor; it tilts toward a
    // point gliding from the old monument to the new one, so a descent looks down at where it is going.
    // Only the tilt follows that point, and only while it is well off to the side, so nothing ever whips round.
    const w = smoother(0, 0.94, s), mid = Math.sin(Math.PI * Math.min(1, s / 0.94)), T = cv.getTangentAt(s, tC), fl = Math.hypot(T.x, T.z);
    let yaw = fly.yawA + fly.dYaw * w, pitch = lerp(fly.pitchA, fly.pitchB, w) - fly.dip * mid, roll = 0;
    if (fly.road) { const d = turn(Math.atan2(T.x, T.z) - yaw); yaw += d * 0.3 * mid * mid * sm(2.6, 1.6, Math.abs(d)) * sm(0.2, 0.7, fl); }
    look.lerpVectors(fly.from.t, fly.to.t, w).sub(P);
    const fd = Math.hypot(look.x, look.z);
    pitch = lerp(pitch, Math.atan2(look.y, fd), sm(40, 110, fd) * 0.85 * (1 - w * w));
    if (fly.road) {                                          // bank a degree or two into bends
      const h = 0.003, ds = h * fly.len, v = fly.len / (fly.dur / 1000) * 1.5;
      cv.getPointAt(Math.max(0, s - h), tA); cv.getPointAt(Math.min(1, s + h), tB);
      const ax = (tA.x + tB.x - 2 * P.x) / (ds * ds) * v * v, az = (tA.z + tB.z - 2 * P.z) / (ds * ds) * v * v;
      roll = -0.035 * Math.tanh((ax * -Math.cos(yaw) + az * Math.sin(yaw)) / 25) * mid;
    }
    // a steadicam on top: the view follows all that through a soft spring, so no turn is ever sudden,
    // and meets it exactly as the camera lands
    const om = 4.5, ey = turn(yaw - fly.cy), ep = pitch - fly.cp;
    fly.vy += (ey * om * om - 2 * om * fly.vy) * dt; fly.cy += fly.vy * dt;
    fly.vp += (ep * om * om - 2 * om * fly.vp) * dt; fly.cp += fly.vp * dt;
    const exact = sm(0.88, 1, k);
    yaw = fly.cy + turn(yaw - fly.cy) * exact; pitch = lerp(fly.cp, pitch, exact);
    camera.rotation.set(pitch, yaw + Math.PI, roll);
    const dist = lerp(fly.from.r, fly.to.r, w);                // the point it is looking at, for a hand that takes over
    fly.aim.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(dist).add(P);
    const e = smoother(0.05, 0.95, s);
    view.fov = lerp(fly.from.fov, fly.to.fov, e); view.sx = lerp(fly.from.sx, fly.to.sx, e); view.sy = lerp(fly.from.sy, fly.to.sy, e);
    if (k > 0.82 && !fly.shown) { fly.shown = true; arrive(); }   // the words come in as the camera lands
    if (k >= 1) { setView(fly.to); fly = null; settle(); }
  }
  if (!fly) {
    if (hand) {
      const a = 1 - Math.exp(-dt * 9); view.th += (hand.th - view.th) * a; view.ph += (hand.ph - view.ph) * a;
      // clear of the stop's own monument (see OWN, freeAt), in short of a palm or another monument (see pullIn, aside);
      // however fast the turn, never more than 1 m into the room kept round those nor 1.5 m into that round its own
      const sp = ownSpans(view.t, view.th, view.ph), [lo, hi] = freeAt(sp, view.r);
      view.r += (handReach(view.t, view.th, view.ph, hand.r, view.r, sp) - view.r) * a;
      view.r = Math.min(view.r, inFront(view.t, view.th, view.ph, view.r) + 1);
      view.r = Math.min(hi + 1.5, Math.max(lo - 1.5, view.r));
    }
    else if (dwell) { const k = Math.min(1, (now - dwell.t0) / 32000), e = 0.5 - 0.5 * Math.cos(Math.PI * k); view.r = dwell.r * (1 - dwell.k * e); view.th = dwell.th + dwell.a * e; }
    const c = camPos(view, camera.position); c.y = Math.max(c.y, floorAt(c.x, c.z) + 2.5);
    lifted += ((hand ? handLift(c) : 0) - lifted) * (1 - Math.exp(-dt * 10)); c.y += lifted;   // the visitor's turns rise over what is in the way
    camera.lookAt(view.t);
  }
  // the lens: its angle, and the shift that places the subject (plus the slide that clears an open panel)
  const fov = view.fov + slide.f;
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  const W = innerWidth, H = innerHeight, ox = view.sx * W + slide.x, oy = view.sy * H + slide.y;
  if (Math.abs(ox) + Math.abs(oy) > 0.5) camera.setViewOffset(W, H, ox, oy, W, H);
  else if (camera.view?.enabled) camera.clearViewOffset();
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
  if (moved <= 4) return;
  grab(); turnBy(-dx * 0.005); hand.ph = Math.min(phMax(hand.r), Math.max(0.2, hand.ph - dy * 0.004));
});
// At a set-up the hand turns the view up to TURN either way from where it took hold; past that the drag gives less and
// less, and on letting go the view eases back to it. Turned on round, the camera would swing into the next monument
// (the theatre behind stop 2, the stop 2 tower behind stop 3) or a palm's crown. The whole-valley view turns all the way.
const TURN = 1.92;                                         // 110 degrees
function turnBy(d) {
  const o = hand.th - hand.th0, x = Math.abs(o) - TURN;
  if (current && x > 0 && Math.sign(d) === Math.sign(o)) d /= 1 + (x * 5) ** 2;
  hand.th += d;
}
const up = (e) => {
  ptr.delete(e.pointerId); pinch = 0; canvas.classList.remove('is-drag');
  if (hand && current && !ptr.size) hand.th = hand.th0 + THREE.MathUtils.clamp(hand.th - hand.th0, -TURN, TURN);
  if (moved < 5 && e.type === 'pointerup') { const m = pick(e); if (m) go(ORDER.indexOf(m.userData.place)); }
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
// The hand can pull back only a little past the whole-valley view, and the further out it is the more it
// looks down, so the edge of the land never comes into the frame.
const phMax = (r) => lerp(1.75, 1.2, sm(150, 560, r)) - 0.3 * sm(560, 1000, r);
function zoom(f) {
  grab();
  let r = hand.r, lo = 18;
  if (current) {                                              // from where the camera stands, in no nearer than the first wall in the way
    const sp = ownSpans(view.t, hand.th, hand.ph), [l0, h0] = freeAt(sp, view.r);
    r = Math.min(h0, Math.max(l0, r)); lo = Math.max(lo, l0);
    if (f > 1 && r * f > h0 - 0.5) {                          // out, against a part further out: past it, at a cut, so the zoom out never sticks
      for (let i = 0; i < sp.length; i += 2) if (sp[i] === h0) r = sp[i + 1];
      view.r = r;
    }
  }
  hand.r = Math.min(viewOf(null).r * 1.08, Math.max(lo, r * f)); hand.ph = Math.min(hand.ph, phMax(hand.r));
}
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(e) { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.intersectObjects(markers.filter((m) => m.visible))[0]?.object; }
const tip = $('#tip');
function hover(e) {
  const m = e.pointerType === 'mouse' ? pick(e) : null; canvas.classList.toggle('is-hover', !!m); tip.hidden = !m;
  if (m) { tip.textContent = m.userData.place.title; tip.style.left = e.clientX + 'px'; tip.style.top = e.clientY + 'px'; }
}
canvas.addEventListener('pointerleave', () => { tip.hidden = true; });
addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(current + 1); if (e.key === 'ArrowLeft') go(current - 1); if (e.key === 'Escape') { if (!menu.hidden) toggleMenu(false); else if (panel.hidden) go(0); else closePanel(); } });

// ---------- interface ----------
// Each stop has its own air (21 December): a faint cast over the picture and its own accent in the interface, so nine
// stone monuments in one evening light no longer read as one place. The casts are small, a film's change of stock
// between scenes, and the whole valley and the hill keep the plain evening and the gold.
//          cast over the picture   colour  accent
const MOOD = [
  [[1.00, 1.00, 1.00], 1.00, '#f0b445'],   // whole valley
  [[1.05, 1.00, 0.92], 1.04, '#f0b445'],   // production: late amber sun
  [[0.95, 1.00, 1.06], 1.02, '#86c8dc'],   // distribution: a clear cool day
  [[1.04, 0.99, 0.95], 1.14, '#f0855a'],   // marketing: loud colour
  [[0.92, 0.93, 1.03], 0.96, '#e0605a'],   // theatre: the dark before the film
  [[0.98, 1.00, 1.03], 0.86, '#cdd5dc'],   // syndication: silver
  [[1.01, 1.02, 0.95], 1.00, '#a8cc72'],   // studio services: workshop daylight
  [[0.91, 0.99, 1.05], 0.98, '#58cdbd'],   // recording: teal dusk
  [[1.07, 1.01, 0.89], 1.06, '#f6d274'],   // vision: gold
  [[1.05, 0.98, 0.96], 0.98, '#f2a68e'],   // contact: a soft rose
  [[1.00, 1.00, 1.00], 1.00, '#f0b445'],   // the hill
];
const moodOf = (i) => { const p = ORDER[i]; return MOOD[!p ? 0 : p.hill ? 10 : p.n] ?? MOOD[0]; };
const nav = $('#stops');
ORDER.forEach((p, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.title = p ? p.title : 'Whole valley';                     // the stops are dots: no numbers
  if (!p || p.hill) { b.textContent = p ? 'Creativeland' : 'Whole valley'; b.className = 'end'; } else { b.className = 'dot'; b.setAttribute('aria-label', p.title); const n = document.createElement('span'); n.textContent = p.title; n.setAttribute('aria-hidden', 'true'); b.append(n); }   // the stop you are at shows its name in the bar (18 December)
  b.addEventListener('click', () => go(i)); nav.append(b);
});
// on a narrow screen the bar scrolls: its ends fade where there is more to see, rather than cutting a word off
const edges = () => { nav.classList.toggle('fade-l', nav.scrollLeft > 2); nav.classList.toggle('fade-r', nav.scrollLeft < nav.scrollWidth - nav.clientWidth - 2); };
nav.addEventListener('scroll', edges, { passive: true }); addEventListener('resize', edges); edges();
$('#prev').addEventListener('click', () => go(current - 1));
$('#next').addEventListener('click', () => go(current + 1));
function showCard(p) {
  [...nav.children].forEach((b, i) => b.setAttribute('aria-current', String(i === current)));
  document.querySelectorAll('#menu .list button').forEach((b, i) => b.setAttribute('aria-current', String(i === current)));
  const cur = nav.children[current]; nav.scrollTo({ left: cur.offsetLeft - (nav.clientWidth - cur.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
  const card = $('#card');
  tip.hidden = true;
  if (!p) { card.hidden = true; return; }
  // words only, no picture and no number: the name of the service and its first line. It shows while the
  // camera flies there; on arrival the full words open by themselves, and the card brings them back if closed.
  card.hidden = false; card.classList.toggle('is-hill', !!p.hill);
  $('#card-title').textContent = p.title;
  cardLine(p);
}
function arrive() { const p = ORDER[current]; if (p && !p.hill && $('#panel').hidden) openPanel(true); }
// The card says what the studio does there, as the first version did: the service and the first sentence
// of its description. The places the buildings are modelled on are for the look only and are never named.
const first = (t) => (t || '').match(/^.*?[.!?](?=\s|$)/)?.[0] ?? t ?? '';
function cardLine(p) {
  if (!p) return;
  $('#card-from').textContent = first(p.hill ? content?.site.intro : content?.stops[p.n - 1]?.lead);
}

// ---------- menu ----------
const menu = $('#menu'), menuBtn = $('#menu-btn');
ORDER.forEach((p, i) => {
  const b = document.createElement('button'); b.type = 'button';
  b.textContent = !p ? 'Whole valley' : p.title;
  b.addEventListener('click', () => { toggleMenu(false); go(i); }); menu.querySelector('.list').append(b);
});
function toggleMenu(on = menu.hidden) { menu.hidden = !on; menuBtn.setAttribute('aria-expanded', String(on)); if (on) closePanel(); }
menuBtn.addEventListener('click', () => toggleMenu());
canvas.addEventListener('pointerdown', () => toggleMenu(false));

// ---------- sound ----------
// The evening is heard as well as seen (sound.js): the river, the breeze, crickets, birds and lapping
// water, all following the camera, all kept soft. The first version's score (music.js) plays softly under it.
// Entering the valley is the click that lets it start; one button turns it all off and on, and the
// visitor's choice is remembered for the next visit.
// a tree top near (x, z), r0 to r1 metres off, for a bird to call from
function perch(x, z, r0, r1) {
  const c = [];
  for (let i = Math.floor((x - r1) / 50); i <= Math.floor((x + r1) / 50); i++) for (let j = Math.floor((z - r1) / 50); j <= Math.floor((z + r1) / 50); j++)
    for (const q of PERCH.get(i + ',' + j) ?? []) { const d = Math.hypot(q[0] - x, q[2] - z); if (d >= r0 && d <= r1) c.push(q); }
  return c.length ? c[Math.floor(Math.random() * c.length)] : null;
}
// dry ground, where a cricket can sit: not the river, a pond or the tank
const dry = (x, z) => ground(x, z) > RIVER_Y + 0.4 && PONDS.every((q) => pondE(q, x, z) > 1.05) && !(Math.abs(x - TANK.x) < TANK.hx && Math.abs(z - TANK.z) < TANK.hz);
const amb = createAmbience({ lite: LITE, ground, perch, dry }), music = createMusic({ level: 0.2 }), soundBtn = $('#sound-btn');
const soundOff = () => { try { return localStorage.getItem('cl-sound') === 'off'; } catch { return false; } };
function setSound(on, save) {
  if (on) { amb.start(); music.start(); } else { amb.stop(); music.stop(); }
  soundBtn.textContent = on ? 'Sound on' : 'Sound off'; soundBtn.setAttribute('aria-pressed', String(on));
  if (save) try { localStorage.setItem('cl-sound', on ? 'on' : 'off'); } catch { /* private mode */ }
}
soundBtn.addEventListener('click', () => setSound(!amb.on, true));
// What the camera hears, worked out ten times a second: how near the river, the water, the ground and the
// trees are, as shares from 0 to 1, and where the camera and the sounds are, so sound.js can place each sound.
const ear = { at: 0, pos: new THREE.Vector3(), speed: 0, f: new THREE.Vector3(), u: new THREE.Vector3(), w: [0, 0, 0] };
let BAND_AT = null;                                        // where the musicians sit before the Rollingstone hall (set with them)
function hear(ms) {
  if (!amb.on || ms - ear.at < 100) return;
  const dt = Math.min(0.5, (ms - ear.at) / 1000), p = camera.position; ear.at = ms;
  const v = ear.pos.distanceTo(p) / dt, cut = v >= 600; ear.pos.copy(p);           // the fastest flight stays under 300 m a second; a cut jumps far further
  if (!cut) ear.speed += (Math.min(150, v) - ear.speed) * 0.35;                  // a cut is a jump, not a flight: no rush of air
  camera.getWorldDirection(ear.f); ear.u.setFromMatrixColumn(camera.matrixWorld, 1);
  const gy = ground(p.x, p.z), h = Math.max(0, p.y - gy), far = (x, y, z) => Math.hypot(x - p.x, y - p.y, z - p.z);
  const rc = riverC(p.z), rd = Math.hypot(Math.max(0, Math.abs(p.x - rc) - 18), h);
  let water = 1 - sm(4, 45, Math.hypot(Math.max(0, Math.abs(p.x - TANK.x) - TANK.hx), Math.max(0, Math.abs(p.z - TANK.z) - TANK.hz), h));
  for (const q of PONDS) water = Math.max(water, 1 - sm(q.r, q.r + 40, far(q.p.x, ground(q.p.x, q.p.z), q.p.z)));
  water = Math.max(water, 1 - sm(10, 60, rd));                                   // the river's edge and the ghats
  // the nearest water's edge, where the lapping is heard: the tank's rim, a pond's or the river bank
  const w = ear.w, C = THREE.MathUtils.clamp; let wd;
  { const x = C(p.x, TANK.x - TANK.hx, TANK.x + TANK.hx), z = C(p.z, TANK.z - TANK.hz, TANK.z + TANK.hz); wd = Math.hypot(x - p.x, z - p.z); w[0] = x; w[1] = ground(x, z) - 2; w[2] = z; }
  for (const q of PONDS) {
    const dx = p.x - q.p.x, dz = p.z - q.p.z, l = Math.hypot(dx, dz) || 1, r = Math.min(l, Math.min(q.rx, q.ry));
    if (l - r < wd) { wd = l - r; w[0] = q.p.x + dx / l * r; w[1] = ground(q.p.x, q.p.z); w[2] = q.p.z + dz / l * r; }
  }
  { const d = Math.max(0, Math.abs(p.x - rc) - 20); if (d < wd) { w[0] = d ? rc + Math.sign(p.x - rc) * 20 : p.x; w[1] = RIVER_Y; w[2] = p.z; } }
  // the musicians are heard from 75 m in (only faintly from the film unit's ground next door), and while
  // they play the score steps back
  const near = BAND_AT ? 1 - sm(40, 75, far(...BAND_AT)) : 0;
  music.mix(1 - 0.85 * near);
  const gph = p.x * 0.045 + p.z * 0.06;
  amb.update({
    ear: { x: p.x, y: p.y, z: p.z, fx: ear.f.x, fy: ear.f.y, fz: ear.f.z, ux: ear.u.x, uy: ear.u.y, uz: ear.u.z, gy }, cut,
    reach: [riverC(p.z - 70), RIVER_Y, p.z - 70, rc, RIVER_Y, p.z, riverC(p.z + 70), RIVER_Y, p.z + 70],
    river: 1 - sm(60, 340, rd), water, waterAt: w, band: BAND_AT, near,        // (nearer than that, distance does the rest)
    ground: 1 - sm(8, 110, h), trees: 0.55 + 0.45 * sm(120, 320, Math.hypot(p.x, p.z - 60)),
    speed: ear.speed, gust: 0.5 + 0.33 * Math.sin(wind.value * 0.9 - gph) + 0.17 * Math.sin(wind.value * 2.1 - gph * 1.7),   // the trees' own gusts
  });
}

// ---------- content panels ----------
// The words for each stop live in content.json, in stop order. The panel opens by itself when the camera
// arrives at a stop; closed, the card brings it back.
let content = null;
fetch('content.json').then((r) => r.json()).then((d) => { content = d; $('#intro-line').textContent = d.site.intro; if (d.site.eyebrow) $('#intro-eye').textContent = d.site.eyebrow; cardLine(ORDER[current]); if (!fly) arrive(); }).catch(() => {});
const panel = $('#panel');
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
function openPanel(auto) {
  const p = ORDER[current], c = p && !p.hill && content?.stops[p.n - 1];
  if (!c) return;
  $('#panel-title').textContent = c.title;
  $('#panel-lead').textContent = c.lead;
  const body = $('#panel-body'); body.replaceChildren();
  const list = (rows, a, b) => { const dl = el('dl'); for (const r of rows) { if (!r[b]) continue; const d = el('div'); d.append(el('dt', r[a]), el('dd', r[b])); dl.append(d); } if (dl.children.length) body.append(dl); };   // a row still waiting for its words is left out
  if (c.items?.length) list(c.items, 'label', 'text');
  for (const n of c.notes ?? []) body.append(el('p', n));
  if (c.signName) { const s = el('p', null, 'sign'); s.append(el('b', c.signName), document.createTextNode(c.signTitle ?? '')); body.append(s); }
  if (c.showing) {                                                      // the theatre: what is on its screen, its credits, and the trailer's two buttons
    const now = el('div', null, 'now'); now.append(el('span', 'Now showing', 'k'), el('b', c.showing));
    if (c.film?.length) { const dl = el('dl'); for (const r of c.film) { const d = el('div'); d.append(el('dt', r.label), el('dd', r.value)); dl.append(d); } now.append(dl); }
    const act = el('div', null, 'act'), snd = el('button', SCREEN.sound ? 'Mute the trailer' : 'Play with sound', 'cta'), fs = el('button', 'Watch full screen', 'cta ghost');
    snd.type = fs.type = 'button'; snd.id = 'trailer-sound';
    snd.onclick = () => trailerSound(!SCREEN.sound); fs.onclick = trailerFull;
    act.append(snd, fs); now.append(act); body.append(now);
  }
  if (c.rows?.length) list(c.rows, 'label', 'value');
  const last = p.n === 9;
  $('#panel-go').textContent = last ? 'Back to the whole valley' : c.button;
  $('#panel-go').onclick = () => go(last ? 0 : 9);                      // every stop's button leads to Contact for now
  let k = 2; for (const n of body.children) { if (n.tagName === 'DL') for (const d of n.children) d.style.setProperty('--i', k++); else n.style.setProperty('--i', k++); }
  $('#panel-lead').style.setProperty('--i', 1); $('#panel-go').style.setProperty('--i', k);
  panel.classList.remove('is-new'); void panel.offsetWidth; panel.classList.add('is-new');   // the words come in one after another
  panel.hidden = false; document.body.classList.add('has-panel'); panel.querySelector('.scroll').scrollTop = 0; more();
  if (auto !== true) $('#panel-close').focus();                         // opened by arriving, it leaves the keyboard where it was
}
// ---------- the trailer in the theatre ----------
// It plays on the screen, without sound, while a visitor is at stop 4, and stops when they leave. "Play with sound"
// starts it again from the top and lets the valley's own sound fall to a whisper under it; "Watch full screen" gives
// it the whole screen with the browser's own controls. The file is fetched only on the first visit to the theatre
// (16 MB; 854 px wide and 7 MB on a phone).
function trailer() {
  if (SCREEN.video) return SCREEN.video;
  const v = SCREEN.video = document.createElement('video');
  v.id = 'trailer'; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
  v.src = Math.min(screen.width, screen.height) < 600 ? 'media/trailer-854.mp4' : 'media/trailer.mp4';
  v.setAttribute('aria-label', 'Trailer: ' + (content?.stops[3]?.showing ?? 'the film'));
  v.setAttribute('aria-hidden', 'true');                               // only the picture for the 3D screen; the panel's buttons speak for it
  document.body.append(v);
  v.addEventListener('playing', () => {
    if (!SCREEN.tex) { SCREEN.tex = new THREE.VideoTexture(v); SCREEN.tex.colorSpace = THREE.SRGBColorSpace; SCREEN.tex.repeat.copy(SCREEN.card.repeat); SCREEN.tex.offset.copy(SCREEN.card.offset); }
    if (SCREEN.mat && SCREEN.mat.emissiveMap !== SCREEN.tex) { SCREEN.mat.emissiveMap = SCREEN.tex; SCREEN.mat.needsUpdate = true; }
  });
  const fsEnd = () => { if (!document.fullscreenElement && !document.webkitFullscreenElement) { v.controls = false; v.classList.remove('is-full'); v.setAttribute('aria-hidden', 'true'); } };
  document.addEventListener('fullscreenchange', fsEnd); document.addEventListener('webkitfullscreenchange', fsEnd); v.addEventListener('webkitendfullscreen', fsEnd);
  return v;
}
const atTheatre = () => ORDER[current]?.n === 4;
function trailerSound(on) {
  const v = trailer(); SCREEN.sound = on; v.muted = !on;
  if (on) { v.currentTime = 0; v.play().catch(() => { SCREEN.sound = false; v.muted = true; trailerLabel(); }); }
  amb.duck(on); music.duck(on); trailerLabel();
}
function trailerLabel() { const b = $('#trailer-sound'); if (b) b.textContent = SCREEN.sound ? 'Mute the trailer' : 'Play with sound'; }
function trailerFull() {
  const v = trailer(); v.controls = true; v.classList.add('is-full'); v.removeAttribute('aria-hidden');
  if (!SCREEN.sound) trailerSound(true);
  const ask = v.requestFullscreen?.bind(v) ?? v.webkitRequestFullscreen?.bind(v) ?? v.webkitEnterFullscreen?.bind(v);
  try { const r = ask?.(); r?.catch?.(() => {}); } catch { /* the trailer still plays on the screen */ }
}
setInterval(() => {                                                     // twice a second: is anyone in the theatre?
  const full = document.fullscreenElement === SCREEN.video || document.webkitFullscreenElement === SCREEN.video;
  if (atTheatre() && !document.hidden) { const v = trailer(); if (v.paused) v.play().catch(() => {}); }
  else if (SCREEN.video && !full) { if (!SCREEN.video.paused) SCREEN.video.pause(); if (SCREEN.sound) trailerSound(false); }
}, 500);
function closePanel() { if (panel.hidden) return; panel.hidden = true; document.body.classList.remove('has-panel'); }
// the panel's foot fades while there is more to scroll to, so nothing looks cut off
const more = () => { const sc = panel.querySelector('.scroll'); panel.classList.toggle('is-more', sc.scrollTop + sc.clientHeight < sc.scrollHeight - 6); };
panel.querySelector('.scroll').addEventListener('scroll', more, { passive: true }); addEventListener('resize', () => { if (!panel.hidden) more(); });
// While a panel is open the picture slides aside, or up where the panel lies along the foot of the screen (on a
// phone, or a tablet, held upright), so the monument stays clear of it, as far as the shot's own framing does not
// already keep it clear.
const slide = { x: 0, y: 0, f: 0 };                     // f: how much wider the lens is, to keep the whole monument in
function slideView(k) {                                   // k: how far to ease this frame
  const r = panel.hidden ? null : { top: panel.offsetTop, width: panel.offsetWidth, height: panel.offsetHeight };   // where the panel rests, its rise as it opens left out
  const below = !!r && r.top > innerHeight * 0.3;          // a sheet along the foot of the screen, or a column at its side
  const tx = r && !below ? Math.max(0, r.width / 2 - view.sx * innerWidth) : 0, ty = below ? Math.max(0, r.height * 0.5 - view.sy * innerHeight) : 0;
  const fit = keepTop(r, below);
  slide.x += (tx - slide.x) * k; slide.y += ((fit ? fit.y : ty) - slide.y) * k; slide.f += ((fit ? fit.f : 0) - slide.f) * k;
  if (Math.abs(slide.f) < 0.001) slide.f = 0;
}
// The bar across the top of the screen must never cut off a monument's top. On a phone held upright the open panel
// takes the lower half of the screen, and sliding the picture up by half the panel lost the tops of the tall ones
// under that bar (until 13 December the crowns of the stop 2 and stop 5 towers and the roof of the stop 8 hall were
// cut off). On a phone held sideways the bar stands over the left of a short screen, where the shots put their
// monuments, and hid the crowns of the stop 2, 3 and 5 towers, panel or no panel. Where that would happen, the picture
// is set so the monument's real top (measured from its model, finials and all) stands just under the bar, while the
// point the shot aims at (the lamp in the pond at stop 8) stays above the panel or the bar of stops; where the room
// between them is too small for both, the lens widens until it fits, with at most an eighth of the monument, its
// plinth, tucked behind. Worked out once for each stop and screen, from where the camera ends its rest, so the slow
// push-in cannot cut the top again. Where the top is clear, as at every stop on a big screen (1536 x 864 and up), the
// shot is left exactly as composed.
const fitOf = new Map(), head = $('.head'), bar = $('.bar'), card = $('#card');
function keepTop(r, below) {
  const p = ORDER[current]; if (!p) return null;
  const W = innerWidth, H = innerHeight, T = topOf.get(p.n), R = (el) => { const b = el.getBoundingClientRect(); return b.height > 0 ? b : null; };
  const hb = R(head), cb = R(card), bb = R(bar), ups = [hb, cb && cb.top < H * 0.3 ? cb : null].filter(Boolean);   // what stands across the top of the screen
  const key = `${current} ${W} ${H} ${r ? `${below} ${Math.round(r.top)} ${Math.round(r.width)}` : '-'} ${[hb, cb, bb].map((b) => b ? `${Math.round(b.left)},${Math.round(b.top)},${Math.round(b.right)},${Math.round(b.bottom)}` : '-').join(' ')} ${!!T}`;
  if (fitOf.has(key)) return fitOf.get(key);
  const s = SHOT[p.hill ? 0 : p.n], v = viewOf(p); v.r *= 1 - (s.push ?? 0.05);
  const c = camPos(v); c.y = Math.max(c.y, floorAt(c.x, c.z) + 2.5);
  const f = v.t.clone().sub(c).normalize(), side = new THREE.Vector3().crossVectors(f, THREE.Object3D.DEFAULT_UP).normalize(), up = new THREE.Vector3().crossVectors(side, f);
  const lens = (x, y, z) => { const d = new THREE.Vector3(x, y, z).sub(c), w = d.dot(f); return [d.dot(side) / w, d.dot(up) / w]; };   // where a point stands in the lens
  const base = p.hill ? ground0(HX, HZ + 96) : p.pos.y, h = s.h ?? p.h, crown = (T ? T.pts : [[v.t.x, base + h, v.t.z]]).map((q) => lens(...q));
  const tT = Math.max(...crown.map((q) => q[1])), tB = lens(v.t.x, base, v.t.z)[1], tK = s.keep && !below ? lens(v.t.x, base - s.keep * h, v.t.z)[1] : null;
  const k0 = H / 2 / Math.tan(THREE.MathUtils.degToRad(v.fov) / 2), kMin = H / 2 / Math.tan(THREE.MathUtils.degToRad(37.5));
  const tx = r && !below ? Math.max(0, r.width / 2 - v.sx * W) : 0, ty = below ? Math.max(0, r.height * 0.5 - v.sy * H) : 0, ox = v.sx * W + tx, oy0 = v.sy * H + ty;
  const y1 = Math.min(below ? r.top : H, cb && cb.top >= H * 0.3 ? cb.top : H, bb ? bb.top : H) - 6;   // the top of the panel, the card or the bar of stops, whichever is highest
  // how far the picture may be raised, with a lens of k, before a point of the crown comes within m of what stands
  // across the top of the screen over that point (the bar, or the card where it stands up there), or of the top itself
  // (a point out past either side of the screen counts for nothing: the gateway's curled tips, at stop 9 on a phone)
  const room = (k, m) => { let o = Infinity; for (const [a, b] of crown) { const x = W / 2 + k * a - ox; if (x < 0 || x > W) continue; let lim = 0; for (const u of ups) if (x > u.left - 8 && x < u.right + 8) lim = Math.max(lim, u.bottom); o = Math.min(o, H / 2 - k * b - lim - m); } return o; };
  let out = null;
  if (tT > 0 && oy0 > room(k0, 6)) {                                              // the top is cut, or all but touches: under the bar, or off the screen
    for (let k = k0; ; k *= 0.99) {                                               // the lens widens only as far as it must
      const oy = Math.min(oy0, room(k, 18)), yT = H / 2 - k * tT - oy, yB = H / 2 - k * tB - oy;
      const fits = H / 2 - oy <= y1 - 40 && yB - y1 <= (yB - yT) / 8 && (tK === null || H / 2 - k * tK - oy <= y1);   // the aim clear above what is below, at most an eighth of the monument behind it, and what the shot keeps (keep)
      if (fits || k <= kMin) { out = { y: oy - v.sy * H, f: THREE.MathUtils.radToDeg(2 * Math.atan(H / 2 / k)) - v.fov }; break; }
    }
  }
  fitOf.set(key, out); return out;
}
$('#card-open').addEventListener('click', () => openPanel());
$('#panel-close').addEventListener('click', () => { closePanel(); $('#card-open').focus(); });

// ---------- people ----------
// The valley is lived in. Twenty-four people go about their evening: a couple and a priest walking the
// pilgrim path, a woman walking round the great tower with it on her right hand, women at the stepped
// tank and on the river ghats, a man standing in the river offering water to the setting sun, a woman
// lighting the brass lamp before the koothambalam, two people waiting on the theatre's tiers, a carver
// kneeling at the stone chariot, two friends talking by the wheel, and a torch-bearer on the terrace
// under the letters. The figures and their movements are CC0 (Quaternius "Universal Base Characters"
// and "Universal Animation Library", models/people.glb); their dhotis and sarees, blouses, shirts and
// upper cloths, and the women's buns with jasmine, are made here.
const crowd = { list: [], ready: false };
{
  const asText = document.documentElement.dataset.models === 'txt';
  const got = (gl) => {
    gl.scene.updateMatrixWorld(true);
    const T = {}; for (const c of gl.scene.children) T[c.name] = c;
    // two skeletons in one file share their bone names, so the loader numbered the second: undo that
    const names = new Set(); T.Male.traverse((o) => { if (o.isBone) names.add(o.name); });
    T.Female.traverse((o) => { if (o.isBone && !names.has(o.name)) { const b = o.name.replace(/_\d+$/, ''); if (names.has(b)) o.name = b; } });
    const kit = {};
    for (const [k, tpl] of [['M', T.Male], ['F', T.Female]]) {
      tpl.updateMatrixWorld(true);
      let body = null; tpl.traverse((o) => { if (o.isSkinnedMesh && (!body || o.geometry.attributes.position.count > body.geometry.attributes.position.count)) body = o; });
      const bone = (n) => { let b = null; tpl.traverse((o) => { if (o.isBone && o.name === n) b = o; }); return b; };
      const P = (n) => bone(n).getWorldPosition(new THREE.Vector3());
      // the library's hips stand 0.917 m up; this figure's stand a little higher or lower
      const k0 = bone('pelvis').position.z / 0.917;
      const clips = {}; for (const c of gl.animations) { const cc = c.clone(); for (const t of cc.tracks) if (t.name === 'pelvis.position') for (let i = 0; i < t.values.length; i++) t.values[i] *= k0; clips[c.name] = cc; }
      // the file stores the body's points compressed; its skeleton turns them back into metres (Q)
      const pi = body.skeleton.bones.findIndex((b) => b.name === 'pelvis'), Q = body.skeleton.bones[pi].matrixWorld.clone().multiply(body.skeleton.boneInverses[pi]);
      kit[k] = { tpl, body, bone, P, clips, Q, Qi: Q.clone().invert(), sL: Math.sign(P('upperarm_l').x) || 1 };
    }
    // ---- the lower garment: a skirt of cloth from the waist, wrapped round the hips and falling past
    // the legs (to the ankle, or folded up to the knee), skinned to the hips above and the legs below
    const skirtGeo = (K, top, hem, o = {}) => {
      const pos = K.body.geometry.attributes.position, si = K.body.geometry.attributes.skinIndex, sw = K.body.geometry.attributes.skinWeight, bones = K.body.skeleton.bones;
      const army = new Set(bones.map((b, i) => (/arm|hand|thumb|index|middle|ring|pinky|clavicle/.test(b.name) ? i : -1)).filter((i) => i >= 0));
      const NA = 36, NR = 16, c = K.P('pelvis'), R = [...Array(NR)].map(() => new Float32Array(NA)), v = new THREE.Vector3();
      const ys = [...Array(NR)].map((_, j) => top + (hem - top) * j / (NR - 1));
      for (let i = 0; i < pos.count; i++) {
        let best = 0, bi = 0; for (let q = 0; q < 4; q++) { const w = sw.getComponent(i, q); if (w > best) { best = w; bi = si.getComponent(i, q); } }
        if (army.has(bi)) continue;
        v.fromBufferAttribute(pos, i).applyMatrix4(K.Q);
        if (v.y > top + 0.06 || v.y < hem - 0.06) continue;
        const r = Math.hypot(v.x - c.x, v.z - c.z), a = Math.floor(((Math.atan2(v.x - c.x, v.z - c.z) / (2 * Math.PI) + 0.5) * NA)) % NA;
        for (let j = 0; j < NR; j++) if (Math.abs(v.y - ys[j]) < 0.05) R[j][a] = Math.max(R[j][a], r);
      }
      for (const row of R) {
        for (let a = 0; a < NA; a++) if (!row[a]) { let l = 1; while (!row[(a + NA - l) % NA] && l < NA) l++; row[a] = row[(a + NA - l) % NA] || 0.12; }
        for (let pass = 0; pass < 3; pass++) { const t = Float32Array.from(row); for (let a = 0; a < NA; a++) row[a] = (t[(a + NA - 1) % NA] + 2 * t[a] + t[(a + 1) % NA]) / 4; }
      }
      // the cloth hangs from the widest point of the hips and narrows only a little toward the hem
      for (let j = 1; j < NR; j++) for (let a = 0; a < NA; a++) R[j][a] = Math.max(R[j][a], R[j - 1][a] * (o.drape ?? 0.985));
      const yH = K.P('thigh_l').y, yK = K.P('calf_l').y, idx = (n) => bones.findIndex((b) => b.name === n);
      const B = { p: idx('pelvis'), tl: idx('thigh_l'), tr: idx('thigh_r'), cl: idx('calf_l'), cr: idx('calf_r') };
      const P = [], N = [], UV = [], SI = [], SW = [], I = [];
      for (let j = 0; j < NR; j++) for (let k = 0; k <= NA; k++) {
        const a = (k / NA - 0.5) * 2 * Math.PI, f = j / (NR - 1);
        let r = R[j][k % NA] + 0.014 + 0.012 * f;
        if (o.pleats) r += 0.03 * f * Math.max(0, Math.cos(a)) ** 6;                         // the pleats gathered at the front
        const x = c.x + r * Math.sin(a), z = c.z + r * Math.cos(a), y = ys[j];
        P.push(x, y, z); UV.push(k / NA, 1 - f);
        const wl = sm(-0.07, 0.07, (x - c.x) * K.sL), wP = sm(yH - 0.12, yH + 0.06, y), wC = sm(yK + 0.12, yK - 0.12, y), lg = 1 - wP;
        const ws = [[B.p, wP], [B.tl, lg * (1 - wC) * wl], [B.tr, lg * (1 - wC) * (1 - wl)], [B.cl, lg * wC * wl], [B.cr, lg * wC * (1 - wl)]].sort((p, q) => q[1] - p[1]).slice(0, 4);
        const tot = ws.reduce((s, q) => s + q[1], 0) || 1; for (const [b, w] of ws) { SI.push(b); SW.push(w / tot); }
      }
      for (let j = 0; j < NR - 1; j++) for (let k = 0; k < NA; k++) { const a = j * (NA + 1) + k, b = a + NA + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
      g.setIndex(I); g.computeVertexNormals(); return g;
    };
    const waist = (K, d) => K.P('pelvis').y + d;
    const GEO = {
      saree: skirtGeo(kit.F, waist(kit.F, 0.07), 0.03, { pleats: true, drape: 0.99 }),
      dhoti: skirtGeo(kit.M, waist(kit.M, 0.06), 0.07, { drape: 0.985 }),
      mundu: skirtGeo(kit.M, waist(kit.M, 0.06), kit.M.P('calf_l').y - 0.04, { drape: 0.98 }),   // folded up to the knee for work
    };
    // ---- cloth: the ground colour with a woven border at the hem (and up the front edge of a dhoti),
    // faint pleats down a saree's front, gold flecks in silk
    const TEX = new Map();
    const clothTex = (base, border, kind) => {
      const key = base + border + kind; if (TEX.has(key)) return TEX.get(key);
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const x = cv.getContext('2d');
      x.fillStyle = base; x.fillRect(0, 0, 512, 128);
      let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 3000; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)'; x.fillRect(rnd() * 512, rnd() * 128, 1 + rnd() * 3, 1); }
      x.fillStyle = border; x.fillRect(0, 128 - (kind === 'saree' ? 16 : 10), 512, kind === 'saree' ? 16 : 10); x.fillRect(0, 128 - (kind === 'saree' ? 22 : 14), 512, 2);
      if (kind === 'saree') {
        for (let u = 222; u < 290; u += 5) { x.fillStyle = 'rgba(0,0,0,0.16)'; x.fillRect(u, 0, 2, 128); x.fillStyle = 'rgba(255,255,255,0.07)'; x.fillRect(u + 2, 0, 1, 128); }
        x.fillStyle = border; for (let i = 0; i < 160; i++) x.fillRect(rnd() * 512, rnd() * 100, 2, 2);
      } else { x.fillStyle = border; x.fillRect(282, 0, 7, 128); x.fillStyle = 'rgba(0,0,0,0.13)'; x.fillRect(0, 0, 512, 7); x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(0, 7, 512, 2); }
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
      TEX.set(key, t); return t;
    };
    // ---- the upper garments, painted onto the figure where they lie in its resting pose: a short
    // blouse or a half-sleeved shirt, and across the body from the left shoulder to the right hip a
    // saree's pallu or a man's upper cloth, each with a woven border
    const bodyMat = (K, base, o) => {
      const m = base.clone(), u = {
        uTop: { value: new THREE.Color(o.top ?? 0x000000) }, uTopOn: { value: o.top === undefined ? 0 : 1 }, uSleeve: { value: o.sleeve ?? 0.3 },
        uSash: { value: new THREE.Color(o.sash ?? 0x000000) }, uSashB: { value: new THREE.Color(o.sashB ?? o.sash ?? 0x000000) }, uSashW: { value: o.sash === undefined ? 0 : o.sashW ?? 0.1 },
        uSkin: { value: new THREE.Color(o.skin ?? 0xffffff) }, uBack: { value: o.back ? 1 : 0 }, uQ: { value: K.Q },
        uShL: { value: K.P('upperarm_l') }, uElL: { value: K.P('lowerarm_l') }, uShR: { value: K.P('upperarm_r') }, uElR: { value: K.P('lowerarm_r') },
        uY: { value: new THREE.Vector4(waist(K, K === kit.F ? 0.07 : 0.06), o.topLow ?? K.P('spine_02').y + (K === kit.F ? 0.06 : -0.1), K.P('neck_01').y, K.P('pelvis').x) },
      };
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, u);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest; uniform mat4 uQ;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = (uQ * vec4(position, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRest; uniform vec3 uTop, uSash, uSashB, uSkin, uShL, uElL, uShR, uElR; uniform float uTopOn, uSleeve, uSashW, uBack; uniform vec4 uY;
vec2 armSeg(vec3 p, vec3 a, vec3 b) { vec3 ab = b - a; float t = dot(p - a, ab) / dot(ab, ab); return vec2(t, length(p - a - ab * clamp(t, 0.0, 1.0))); }
float clothK = 0.0;`)
          .replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 p = vRest; float cx = uY.w;
  vec2 al = armSeg(p, uShL, uElL), ar = armSeg(p, uShR, uElR); vec2 an = al.y < ar.y ? al : ar;
  float onArm = step(-0.02, an.x) * step(an.y, 0.085) * step(abs(cx - p.x), abs(cx - uShL.x) + 0.6) * step(0.1, abs(p.x - cx) - 0.04 * step(an.x, 0.15));
  float dip = p.z > 0.0 ? mix(0.03, 0.08, uBack) * (1.0 - smoothstep(0.02, 0.1, abs(p.x - cx))) : 0.025;
  float torso = (1.0 - onArm) * step(abs(p.x - cx), abs(uShL.x - cx) + 0.015) * step(uY.y, p.y) * step(p.y, uY.z - dip);
  float top = uTopOn * max(torso, onArm * step(an.x, uSleeve));
  vec2 A = vec2(cx + 0.8 * (uShL.x - cx), uShL.y + 0.04), B = vec2(cx - 0.9 * (uShL.x - cx), uY.x - 0.02);
  vec2 d2 = B - A; float tt = clamp(dot(p.xy - A, d2) / dot(d2, d2), 0.0, 1.0); float dd = length(p.xy - A - d2 * tt);
  float sash = step(0.001, uSashW) * step(dd, uSashW) * step(B.y - 0.02, p.y) * step(p.y, A.y + 0.08) * (1.0 - onArm * step(0.14, an.x));
  float edge = step(uSashW - 0.016, dd);
  float wv = 0.94 + 0.06 * fract(sin(dot(floor(p.xy * 400.0), vec2(12.9898, 78.233))) * 43758.5453);
  vec3 cloth = sash > 0.5 ? mix(uSash, uSashB, edge) : uTop;
  clothK = max(top, sash);
  diffuseColor.rgb = mix(diffuseColor.rgb * uSkin, cloth * wv, clothK); }`)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.88, clothK);')
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, clothK * 0.85));');
      };
      m.customProgramCacheKey = () => 'people-body';
      return m;
    };
    // ---- hair: the plain dark hair from the kit, and for the women a bun at the nape wound with jasmine
    const hairOf = {}; for (const n of ['Hair_SimpleParted', 'Hair_Buzzed', 'Hair_Beard', 'Hair_BuzzedFemale']) { let h = null; T[n]?.traverse((o) => { if (o.isMesh) h = o; }); hairOf[n] = h; }
    const jasmine = new THREE.MeshStandardMaterial({ color: 0xf6f2e6, roughness: 0.6 });
    const bunGeo = new THREE.SphereGeometry(0.064, 14, 10).scale(1, 0.85, 0.8), flowerGeo = new THREE.TorusGeometry(0.062, 0.015, 6, 14, Math.PI * 1.1);
    // ---- making a person
    const make = (o) => {
      const K = kit[o.g], root = SkeletonUtils.clone(K.tpl); root.name = 'person';
      let body = null; const head = [], small = []; root.traverse((q) => { if (q.isSkinnedMesh) { q.receiveShadow = true; small.push(q); if (!body || q.geometry.attributes.position.count > body.geometry.attributes.position.count) body = q; } if (q.isBone && q.name === 'Head') head.push(q); });
      small.splice(small.indexOf(body), 1); body.castShadow = !LITE;                   // eyes and brows: close up only, no shadow
      body.material = bodyMat(K, body.material, o);
      const skirt = new THREE.SkinnedMesh(GEO[o.lower], new THREE.MeshStandardMaterial({ map: clothTex(o.cloth, o.border, o.lower === 'saree' ? 'saree' : 'dhoti'), roughness: 0.9, side: THREE.DoubleSide }));
      skirt.castShadow = !LITE; skirt.receiveShadow = true; skirt.frustumCulled = false;
      body.parent.add(skirt); skirt.bind(body.skeleton, K.Qi);
      const hd = head[0], inv = K.bone('Head').matrixWorld.clone().invert();
      const pin = (mesh) => { mesh.applyMatrix4(inv); mesh.castShadow = !LITE; hd.add(mesh); };
      for (const n of o.hair ?? []) if (hairOf[n]) { const h = hairOf[n].clone(); h.applyMatrix4(hairOf[n].parent.matrixWorld); pin(h); }
      if (o.bun) {
        const hm = hairOf.Hair_BuzzedFemale?.material ?? new THREE.MeshStandardMaterial({ color: 0x0a0806, roughness: 0.5 });
        const c = K.P('Head'), b = new THREE.Mesh(bunGeo, hm); b.position.set(c.x, c.y + 0.02, c.z - 0.105); pin(b); b.castShadow = false;
        const f = new THREE.Mesh(flowerGeo, jasmine); f.position.set(c.x, c.y + 0.025, c.z - 0.125); f.rotation.set(0.25, 0, Math.PI * 0.95); pin(f); f.castShadow = false; small.push(f);
      }
      root.scale.setScalar(o.s ?? 0.94);
      const mixer = new THREE.AnimationMixer(root), act = mixer.clipAction(K.clips[o.act]); act.play(); act.time = (o.t0 ?? hash(crowd.list.length, 5)) * act.getClip().duration; mixer.update(0);
      scene.add(root);
      const P = { root, mixer, o, small, s: o.s0 ?? 0 };
      if (o.at) { root.position.set(o.at[0], o.at[1] ?? ground(o.at[0], o.at[2]), o.at[2]); root.rotation.y = o.ry ?? 0; }
      if (o.torch) {                                   // a cloth-wound torch through the raised left fist, set upright in that pose
        const B = {}; root.traverse((q) => { if (q.isBone) B[q.name] ??= q; }); root.updateMatrixWorld(true);
        const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.8, 6).translate(0, 0.1, 0), mat(0x3b2a1c)));
        t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.14, 8).translate(0, 0.52, 0), mat(0x2a2018)));
        t.add(new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8).scale(1, 2.1, 1).translate(0, 0.72, 0), flameM));
        const hand = B.hand_l, grip = B.hand_l.getWorldPosition(new THREE.Vector3()).lerp(B.middle_02_l.getWorldPosition(new THREE.Vector3()), 0.55);
        hand.add(t); t.position.copy(hand.worldToLocal(grip));
        t.quaternion.copy(hand.getWorldQuaternion(new THREE.Quaternion()).invert()); t.scale.setScalar(1 / root.scale.x);
      }
      crowd.list.push(P); return P;
    };
    // ---- where they are
    const atP = (n, lx, lz, ly) => { const p = places.find((q) => q.n === n), c = Math.cos(p.face), s = Math.sin(p.face); const x = p.pos.x + lx * c + lz * s, z = p.pos.z - lx * s + lz * c; return [x, ly === undefined ? undefined : p.pos.y + ly, z, p.face]; };
    const W = { saree: 'saree', dhoti: 'dhoti', mundu: 'mundu' };
    const ROAD = (() => { const pts = loopPts, L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1])); return { pts, L, len: L[L.length - 1] }; })();
    const onRoad = (s, side) => {
      s = ((s % ROAD.len) + ROAD.len) % ROAD.len; let lo = 0, hi = ROAD.L.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ROAD.L[m] <= s) lo = m; else hi = m; }
      const a = ROAD.pts[lo], b = ROAD.pts[hi], f = (s - ROAD.L[lo]) / (ROAD.L[hi] - ROAD.L[lo] || 1);
      const a2 = ROAD.pts[Math.max(0, lo - 3)], b2 = ROAD.pts[Math.min(ROAD.pts.length - 1, hi + 3)], dx = b2.x - a2.x, dz = b2.z - a2.z, l = Math.hypot(dx, dz) || 1;
      const cx = lerp(a.x, b.x, f), cz = lerp(a.z, b.z, f), x = cx - dz / l * side, z = cz + dx / l * side, gc = ground(cx, cz);
      const yE = (k) => Math.max(ground(cx - dz / l * 5.25 * k, cz + dx / l * 5.25 * k), gc) + 0.4;
      return [x, z, Math.atan2(dx, dz), lerp(yE(-1), yE(1), (side / 5.25 + 1) / 2)];
    };
    const walker = (o, path) => { const p = make(o); p.path = path; return p; };
    // a couple and a priest on the pilgrim path, keeping to the left of it
    const roadPath = (side) => (P, dt) => { P.s += dt * 0.98 * P.root.scale.x; const [x, z, h, y] = onRoad(P.s, side); P.root.position.set(x, y, z); P.root.rotation.y = h; };
    walker({ g: 'M', act: 'Walk_Loop', lower: W.dhoti, cloth: '#efe8d8', border: '#b88a2e', top: 0x8fa3b5, sleeve: 0.55, topLow: kit.M.P('pelvis').y - 0.02, skin: 0xd9c2a8, hair: ['Hair_SimpleParted', 'Hair_Beard'], s: 0.95, s0: 180, t0: 0 }, roadPath(-2.0));
    walker({ g: 'F', act: 'Walk_Loop', lower: W.saree, cloth: '#8c1c1f', border: '#c99a3a', top: 0x2c5a2e, sash: 0x8c1c1f, sashB: 0xc99a3a, skin: 0xe0c3a4, bun: true, hair: ['Hair_BuzzedFemale'], s: 0.93, s0: 180, t0: 0.5 }, roadPath(-1.25));
    walker({ g: 'M', act: 'Walk_Formal_Loop', lower: W.dhoti, cloth: '#f2ecdf', border: '#a97c25', sash: 0xf0e8d6, sashB: 0xa97c25, sashW: 0.06, skin: 0xc8a688, hair: ['Hair_Buzzed'], s: 0.93, s0: 820 }, roadPath(-1.6));
    // round the great tower, keeping it on her right
    { const [cx, , cz] = atP(2, 0, 0); walker({ g: 'F', act: 'Walk_Formal_Loop', lower: W.saree, cloth: '#c58f1f', border: '#6d1420', top: 0x6d1420, sash: 0xc58f1f, sashB: 0x6d1420, skin: 0xd4b190, bun: true, hair: ['Hair_BuzzedFemale'], s: 0.92, s0: 2 },
      (P, dt) => { P.s += dt * 0.98 * P.root.scale.x / 31; const x = cx + 31 * Math.cos(P.s), z = cz + 31 * Math.sin(P.s); P.root.position.set(x, ground(x, z), z); P.root.rotation.y = Math.atan2(-Math.sin(P.s), Math.cos(P.s)); }); }
    // the stepped tank: one crouched at the water on the far side, one standing at its edge with an offering
    { const L = TANK.level, W1 = 1.7;
      make({ g: 'F', act: 'Crouch_Idle_Loop', lower: W.saree, cloth: '#2b3f78', border: '#d08a2a', top: 0xd08a2a, sash: 0x2b3f78, sashB: 0xd08a2a, skin: 0xd6b493, bun: true, hair: ['Hair_BuzzedFemale'], s: 0.92, at: [TANK.x - TANK.hx + 3 * W1 + 0.5, L + 0.3 - 3 * 0.95, TANK.z + 3.5], ry: Math.PI / 2 });
      make({ g: 'F', act: 'Interact', lower: W.saree, cloth: '#efe6cf', border: '#c18f2e', top: 0x7a1424, sash: 0xefe6cf, sashB: 0xc18f2e, skin: 0xe2c6a6, bun: true, hair: ['Hair_BuzzedFemale'], s: 0.92, at: [TANK.x + 4, L - 3.5 - 0.2, TANK.z - TANK.hz + 4 * W1 + 0.6], ry: 0 }); }   // ankle-deep on the drowned step
    // the river ghats: a woman washing at the water, a man in the river offering water to the sun
    { const gz = 62, dX = riverC(gz + 2) - riverC(gz - 2), bx = bankX(gz), rg = Math.atan2(dX, 4), top = ground(bx - 10, gz), c = Math.cos(rg), s = Math.sin(rg);
      const gw = (lx, lz) => [bx + lx * c + lz * s, gz - lx * s + lz * c];
      const [x1, z1] = gw(-9 + 7 * 1.8, 6); make({ g: 'F', act: 'Crouch_Idle_Loop', lower: W.saree, cloth: '#3d6a30', border: '#a51d5c', top: 0xa51d5c, sash: 0x3d6a30, sashB: 0xa51d5c, skin: 0xcfa985, bun: true, hair: ['Hair_BuzzedFemale'], s: 0.92, at: [x1, lerp(top + 0.2, -1.9, 7 / 9), z1], ry: Math.PI / 2 + rg });
      const [x2, z2] = gw(10.5, -2); make({ g: 'M', act: 'Interact', lower: W.dhoti, cloth: '#f1ebdd', border: '#b08a3a', sash: 0xf1ebdd, sashB: 0xb08a3a, sashW: 0.05, skin: 0xc29e7e, hair: ['Hair_SimpleParted'], s: 0.95, at: [x2, -1.3 - 0.62, z2], ry: Math.atan2(SUN.x, SUN.z) }); }
    // the koothambalam: lighting the ring of small clay lamps round the foot of the great brass lamp
    { const p8 = places.find((q) => q.n === 8), clay = mat(0x8a4a2a, { roughness: 0.9 }), cup = new THREE.CylinderGeometry(0.07, 0.045, 0.05, 8), wick = new THREE.SphereGeometry(0.03, 6, 5).scale(1, 2, 1);
      for (let i = 0; i < 9; i++) { const a = (i / 9 - 0.5) * 2.4, [x, y, z] = atP(8, Math.sin(a) * 1.18, 15 + Math.cos(a) * 1.18, 0.525);
        const c = new THREE.Mesh(cup, clay); c.position.set(x, y, z); scene.add(c); if (i !== 6 && i !== 7) { const w = new THREE.Mesh(wick, flameM); w.position.set(x, y + 0.07, z); scene.add(w); } }
      const [x, , z, f] = atP(8, 0.55, 16.95); make({ g: 'F', act: 'Fixing_Kneeling', lower: W.saree, cloth: '#f0e6cc', border: '#c79a3c', top: 0xb02a2a, sash: 0xf0e6cc, sashB: 0xc79a3c, skin: 0xd8b996, bun: true, hair: ['Hair_BuzzedFemale'], s: 0.92, at: [x, undefined, z], ry: f + Math.PI - 0.28 }); }
    // the theatre: two waiting on the tiers for the film
    for (const [i, ph, g] of [[2, 0.3, 'M'], [2, 0.37, 'F']]) {
      const r0 = 15 + i * 2.6, [x, y, z, f] = atP(4, Math.sin(ph) * (r0 - 0.18), 2 + Math.cos(ph) * (r0 - 0.18), 0.75 * (i + 1) - 0.46);
      make(g === 'M' ? { g, act: 'Sitting_Talking_Loop', lower: W.dhoti, cloth: '#ebe4d3', border: '#8a6a2a', top: 0x9fb4c8, sleeve: 0.55, topLow: kit.M.P('pelvis').y - 0.02, skin: 0xcaa483, hair: ['Hair_SimpleParted'], s: 0.95, at: [x, y, z], ry: f + ph + Math.PI }
        : { g, act: 'Sitting_Idle_Loop', lower: W.saree, cloth: '#a0205a', border: '#d2a446', top: 0xd2a446, sash: 0xa0205a, sashB: 0xd2a446, skin: 0xdcbc9a, bun: true, hair: ['Hair_BuzzedFemale'], s: 0.92, at: [x, y, z], ry: f + ph + Math.PI });
    }
    // the stone chariot: a carver at work
    { const [x, , z, f] = atP(7, 5.25, 10.6); make({ g: 'M', act: 'Fixing_Kneeling', lower: W.mundu, cloth: '#c9852f', border: '#6b3a16', sash: 0xe9e1cf, sashB: 0x9c7a35, sashW: 0.045, skin: 0xb98f6c, hair: ['Hair_Buzzed', 'Hair_Beard'], s: 0.95, at: [x, undefined, z], ry: f - Math.PI / 2 }); }
    // the wheel: two friends talking
    { const [x1, , z1, f] = atP(1, 12.5, 9), [x2, , z2] = atP(1, 13.6, 10.3);
      make({ g: 'M', act: 'Idle_Talking_Loop', lower: W.dhoti, cloth: '#eee7d7', border: '#3c5a8a', top: 0xd6bf86, sleeve: 0.55, topLow: kit.M.P('pelvis').y - 0.02, skin: 0xc9a382, hair: ['Hair_SimpleParted'], s: 0.95, at: [x1, undefined, z1], ry: f + Math.atan2(x2 - x1, z2 - z1) - f });
      make({ g: 'M', act: 'Idle_Loop', lower: W.dhoti, cloth: '#e6dcc4', border: '#7a2a1a', top: 0x3f5170, sleeve: 0.55, topLow: kit.M.P('pelvis').y - 0.02, skin: 0xb48d6c, hair: ['Hair_Buzzed'], s: 0.96, at: [x2, undefined, z2], ry: Math.atan2(x1 - x2, z1 - z2) }); }
    // the stairs under the letters: a torch-bearer on the upper landing, between its lamps, waiting for the evening's visitors
    // (until 13 December he stood at the head of the stairs, and from the hill's own shot he stood in front of the last S of STUDIOS)
    make({ g: 'M', act: 'Idle_Torch_Loop', lower: W.dhoti, cloth: '#efe8d8', border: '#a87b2a', sash: 0xefe8d8, sashB: 0xa87b2a, sashW: 0.05, skin: 0xbf9a78, hair: ['Hair_SimpleParted', 'Hair_Beard'], s: 0.95, torch: true, at: [HX + 1.8, WAY.gy + 13.1, HZ + 72.4], ry: 0.12 });
    // ---- two working scenes, all props made here. Before the Rollingstone hall (stop 7), a recording: four
    // musicians on cane stools on a durrie (tanpura, the singer, veena and mridangam), with two microphones on
    // stands. Before the star-shaped temple of Studio Services (stop 6), a film unit shooting a scene: two actors
    // in costume, the camera on its tripod with its operator, the director in a canvas chair at a monitor, a boom
    // held over the actors, a soft light and a gold reflector.
    {
      const wood = mat(0x4a2c18, { roughness: 0.45 }), dark = mat(0x1c1b1a, { roughness: 0.45, metalness: 0.4 }), brass = mat(0xc8a050, { roughness: 0.3, metalness: 0.85 }), cane = mat(0xb48c58, { roughness: 0.8 });
      const bonesOf = (P) => { const o = {}; P.root.traverse((q) => { if (q.isBone) o[q.name] ??= q; }); P.root.updateMatrixWorld(true); return o; };
      const wp = (b) => b.getWorldPosition(new THREE.Vector3());
      const shade = (obj) => { obj.traverse((m) => { if (m.isMesh) { m.castShadow = !LITE; m.receiveShadow = true; } }); return obj; };
      // fix a thing to a bone at a point and a turn given in the world, so it moves with the body
      const hold = (P, bone, obj, pos, q) => { bone.add(shade(obj)); obj.position.copy(bone.worldToLocal(pos.clone())); obj.quaternion.copy(bone.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q)); obj.scale.setScalar(1 / P.root.scale.x); };
      const put = (obj, x, y, z, ry = 0) => { obj.position.set(x, y, z); obj.rotation.y = ry; scene.add(shade(obj)); return obj; };
      const qOf = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
      const along = (from, to) => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
      const rod = (r, len, m) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8).translate(0, len / 2, 0), m);
      const legs = (g, h, spread, r, m) => { for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5, f = new THREE.Vector3(Math.cos(a) * spread, 0, Math.sin(a) * spread), t = new THREE.Vector3(0, h, 0), l = rod(r, f.distanceTo(t), m); l.position.copy(f); l.quaternion.copy(along(f, t)); g.add(l); } };
      // a cane stool (mooda), hourglass-shaped, with a cloth cushion
      const stool = (h, cloth) => { const g = new THREE.Group(), k = h / 0.45;
        g.add(new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.19, 0], [0.15, 0.1], [0.12, 0.22], [0.15, 0.34], [0.19, 0.43], [0.19, 0.45]].map(([r, y]) => new THREE.Vector2(r, y * k)), 18), cane));
        g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 18).translate(0, h, 0), mat(cloth, { roughness: 0.9 }))); return g; };
      // a durrie: woven cotton, red with ochre and indigo bands and a border, lying on the ground
      const durrie = (cx, cz, yaw, w, d) => {
        const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const x = cv.getContext('2d');
        x.fillStyle = '#8e2a22'; x.fillRect(0, 0, 256, 160);
        for (let i = 0; i < 160; i += 20) { x.fillStyle = i % 40 ? '#c88a2e' : '#2f3b6b'; x.fillRect(0, i + 8, 256, 4); }
        x.strokeStyle = '#e7d3a0'; x.lineWidth = 6; x.strokeRect(9, 9, 238, 142); x.strokeStyle = '#2f3b6b'; x.lineWidth = 3; x.strokeRect(17, 17, 222, 126);
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
        const geo = new THREE.PlaneGeometry(w, d, 16, 10).rotateX(-Math.PI / 2), p = geo.attributes.position, c = Math.cos(yaw), s = Math.sin(yaw);
        for (let i = 0; i < p.count; i++) { const lx = p.getX(i), lz = p.getZ(i), X = cx + lx * c + lz * s, Z = cz - lx * s + lz * c; p.setXYZ(i, X, ground(X, Z) + 0.03, Z); }
        geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 })); m.receiveShadow = true; scene.add(m); };
      // instruments, each laid along x (a veena and a mridangam lie across the lap) or standing along y (a tanpura)
      const veena = () => { const g = new THREE.Group(), body = mat(0x5a2e14, { roughness: 0.35 });
        g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 1.2, 10).rotateZ(Math.PI / 2), body));                       // the neck
        g.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12).scale(0.9, 0.85, 1).translate(0.58, -0.02, 0), body));        // the great bowl
        g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 16).rotateZ(Math.PI / 2).translate(0.42, 0.0, 0), brass));
        g.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10).translate(-0.4, -0.13, 0), mat(0x8a5a2a, { roughness: 0.5 })));   // the gourd under the neck
        g.add(new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 8).rotateZ(Math.PI / 2).translate(-0.67, 0.02, 0), brass));     // the carved head
        for (let i = 0; i < 9; i++) g.add(new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.012, 0.07).translate(-0.3 + i * 0.07, 0.04, 0), brass));
        return g; };
      const mridangam = () => { const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.LatheGeometry([[0, -0.3], [0.11, -0.3], [0.15, -0.08], [0.155, 0], [0.15, 0.08], [0.12, 0.3], [0, 0.3]].map(([r, y]) => new THREE.Vector2(r, y)), 18).rotateZ(Math.PI / 2), mat(0x6b3a1c, { roughness: 0.4 })));
        for (const s of [-1, 1]) g.add(new THREE.Mesh(new THREE.CylinderGeometry(s < 0 ? 0.105 : 0.12, s < 0 ? 0.105 : 0.12, 0.012, 18).rotateZ(Math.PI / 2).translate(s * 0.306, 0, 0), mat(0xc9b08a, { roughness: 0.7 })));
        g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.014, 14).rotateZ(Math.PI / 2).translate(0.312, 0, 0), mat(0x141210, { roughness: 0.6 })));
        return g; };
      const tanpura = () => { const g = new THREE.Group(), body = mat(0x6a3818, { roughness: 0.3 });
        g.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12).scale(1, 0.95, 0.75).translate(0, 0.24, 0), body));
        g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.045, 1.05, 10).translate(0, 0.95, 0), body));
        g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.015, 16).rotateX(Math.PI / 2).translate(0, 0.25, 0.165), mat(0x7a5530, { roughness: 0.45 })));
        for (let i = 0; i < 4; i++) g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 6).rotateZ(Math.PI / 2).translate(0, 1.2 + i * 0.06, 0), wood));
        return g; };
      // a microphone on a stand, its arm reaching to `to`
      const micStand = (base, to) => { const g = new THREE.Group(), y = to.y - base.y; g.position.copy(base);
        legs(g, 0.04, 0.28, 0.012, dark); const h = Math.max(0.5, y - 0.25); g.add(rod(0.011, h, dark));
        const top = new THREE.Vector3(0, h, 0), tip = to.clone().sub(base), arm = rod(0.009, top.distanceTo(tip), dark); arm.position.copy(top); arm.quaternion.copy(along(top, tip)); g.add(arm);
        const mic = new THREE.Group(); mic.add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.016, 0.12, 10), dark)); mic.add(new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8).translate(0, 0.075, 0), mat(0x55534f, { roughness: 0.6, metalness: 0.6 })));
        mic.position.copy(tip); mic.quaternion.copy(along(top, tip)); g.add(mic); scene.add(shade(g)); };

      // -- the recording
      {
        const [cx, , cz, f] = atP(7, 17, 17.5), yaw = f + 0.35;                         // turned out from the hall, a little toward the camera
        BAND_AT = [cx, ground(cx, cz) + 1.1, cz];                                       // their music is heard from here (sound.js)
        const tx = Math.cos(yaw), tz = -Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw);
        durrie(cx, cz, yaw, 5.6, 3.2);
        const seat = (k, o) => {
          const x = cx + tx * k * 1.3 + fx * 0.22 * k * k, z = cz + tz * k * 1.3 + fz * 0.22 * k * k, ry = yaw - k * 0.16;
          const P = make({ ...o, at: [x, ground(x, z) + 0.03, z], ry }), b = bonesOf(P), pv = wp(b.pelvis), gy = ground(pv.x, pv.z) + 0.03;
          put(stool(P.root.position.y + 0.46 - gy, o.cushion), pv.x, gy, pv.z);
          const knee = wp(b.calf_l).add(wp(b.calf_r)).multiplyScalar(0.5), lap = pv.clone().lerp(knee, 0.62); lap.y += 0.1;
          const side = kit[o.g].sL;                                                   // which way the left hand lies
          return { P, b, ry, lap, fwd: new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)), left: new THREE.Vector3(Math.cos(ry), 0, -Math.sin(ry)).multiplyScalar(side) };
        };
        const tap = (P, b, rate, amp) => { let t = hash(rate, amp) * 10; P.after = (p, dt) => { t += dt; b.hand_l.rotateZ(amp * Math.max(0, Math.sin(t * rate))); b.hand_r.rotateZ(-amp * Math.max(0, Math.sin(t * rate * 1.31 + 1.7))); }; };
        // the tanpura, upright on the durrie by her right knee, leaning back to her shoulder
        const A = seat(-1.5, { g: 'F', act: 'Sitting_Idle_Loop', lower: W.saree, cloth: '#1f5a3a', border: '#d4a640', top: 0xd4a640, sash: 0x1f5a3a, sashB: 0xd4a640, skin: 0xd6b392, bun: true, hair: ['Hair_BuzzedFemale'], s: 0.92, cushion: 0x7a2a3a });
        { const p = A.P.root.position.clone().addScaledVector(A.left, -0.3).addScaledVector(A.fwd, 0.3); put(tanpura(), p.x, ground(p.x, p.z) + 0.03, p.z, A.ry).rotateX(-0.22); }
        // the singer, at a microphone
        const S = seat(-0.5, { g: 'M', act: 'Sitting_Talking_Loop', lower: W.dhoti, cloth: '#f3eedf', border: '#b08a32', sash: 0xf0e6cf, sashB: 0xb08a32, sashW: 0.06, skin: 0xc49c7a, hair: ['Hair_SimpleParted'], s: 0.95, cushion: 0x2f3b6b });
        { const mouth = wp(S.b.Head).addScaledVector(S.fwd, 0.22); mouth.y -= 0.04; const base = S.P.root.position.clone().addScaledVector(S.fwd, 0.75); base.y = ground(base.x, base.z) + 0.03; micStand(base, mouth); }
        // the veena, across her lap, its great bowl to her right
        const V = seat(0.5, { g: 'F', act: 'Sitting_Idle_Loop', lower: W.saree, cloth: '#3a2a6e', border: '#d8ab45', top: 0x8e1f2c, sash: 0x3a2a6e, sashB: 0xd8ab45, skin: 0xdcbd9c, bun: true, hair: ['Hair_BuzzedFemale'], s: 0.92, cushion: 0x8e2a22 });
        hold(V.P, V.b.pelvis, veena(), V.lap.clone().addScaledVector(V.fwd, 0.05), qOf(0, V.ry - (kit.F.sL > 0 ? Math.PI : 0), -0.12)); tap(V.P, V.b, 5.5, 0.12);
        // the mridangam, across his lap, both hands on its heads
        const M = seat(1.5, { g: 'M', act: 'Sitting_Idle_Loop', lower: W.dhoti, cloth: '#f1ebdd', border: '#7a1f1f', sash: 0x7a1f1f, sashB: 0xd2a446, sashW: 0.05, skin: 0xb48a68, hair: ['Hair_Buzzed'], s: 0.95, cushion: 0x2f3b6b });
        hold(M.P, M.b.pelvis, mridangam(), M.lap.clone().addScaledVector(M.fwd, 0.04), qOf(0, M.ry, 0)); tap(M.P, M.b, 8.5, 0.32);
        { const to = M.lap.clone().addScaledVector(M.fwd, 0.25); to.y += 0.05; const base = M.P.root.position.clone().addScaledVector(M.fwd, 0.8).addScaledVector(M.left, -0.45); base.y = ground(base.x, base.z) + 0.03; micStand(base, to); }
      }

      // -- the film unit
      {
        const L = (lx, lz) => { const [x, , z] = atP(6, lx, lz); return new THREE.Vector3(x, ground(x, z), z); };
        const face = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
        const a1 = L(-13.0, 22.2), a2 = L(-11.7, 23.3), mid = a1.clone().lerp(a2, 0.5);
        // the actors, in costume: she speaks, he listens
        make({ g: 'F', act: 'Idle_Talking_Loop', lower: W.saree, cloth: '#b3121c', border: '#e0b040', top: 0x1f6a3a, sash: 0xb3121c, sashB: 0xe0b040, skin: 0xe2c2a0, bun: true, hair: ['Hair_BuzzedFemale'], s: 0.92, at: [a1.x, a1.y, a1.z], ry: face(a1, a2) - 0.35 });
        make({ g: 'M', act: 'Idle_Loop', lower: W.dhoti, cloth: '#efe3c4', border: '#c79a3a', top: 0x6e1a26, sleeve: 0.75, topLow: kit.M.P('pelvis').y - 0.02, sash: 0xd9b45a, sashB: 0x8a6a2a, sashW: 0.05, skin: 0xc8a07c, hair: ['Hair_SimpleParted'], s: 0.96, at: [a2.x, a2.y, a2.z], ry: face(a2, a1) + 0.35 });
        // the camera on its tripod, and its operator behind it
        const cam = L(-18.2, 30.6), yawC = face(cam, mid);
        { const g = new THREE.Group(); legs(g, 1.32, 0.42, 0.018, dark);
          const head = new THREE.Group(); head.position.y = 1.34; g.add(head);
          head.add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.16), dark));
          head.add(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.19, 0.36).translate(0, 0.14, 0.02), mat(0x2b2a28, { roughness: 0.5, metalness: 0.3 })));
          head.add(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.24, 14).rotateX(Math.PI / 2).translate(0, 0.13, 0.32), dark));
          head.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.17, 0.1).translate(0, 0.13, 0.48), dark));                                 // matte box
          head.add(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.26).translate(0, 0.26, 0.02), dark));                                // top handle
          head.add(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.015).translate(-0.12, 0.2, -0.05).rotateY(-0.5), new THREE.MeshStandardMaterial({ color: 0x0a0c10, emissive: 0x8fb0d8, emissiveIntensity: 1.2 })));
          head.add(rod(0.012, 0.5, dark).rotateZ(Math.PI / 2).translateY(-0.05));                                                         // pan bar
          head.rotation.x = 0.04; put(g, cam.x, cam.y, cam.z, yawC); }
        const op = cam.clone().addScaledVector(new THREE.Vector3(Math.sin(yawC), 0, Math.cos(yawC)), -0.62);
        make({ g: 'M', act: 'Interact', lower: W.mundu, cloth: '#e9e2d0', border: '#4a5a7a', top: 0x2a2d33, sleeve: 0.35, topLow: kit.M.P('pelvis').y - 0.02, skin: 0xb88f6d, hair: ['Hair_Buzzed', 'Hair_Beard'], s: 0.95, at: [op.x, op.y, op.z], ry: yawC });
        // the director, in a canvas chair at a monitor
        const dc = L(-21.4, 31.2), yawD = face(dc, mid);
        { const g = new THREE.Group(), frame = mat(0x9a7a52, { roughness: 0.6 }), canvas = mat(0x232a3c, { roughness: 0.9 });
          for (const sx of [-0.25, 0.25]) for (const sz of [-0.2, 0.2]) g.add(new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.46, 0.035).translate(sx, 0.23, sz), frame));
          g.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.025, 0.42).translate(0, 0.45, 0), canvas));
          for (const sx of [-0.25, 0.25]) { g.add(new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.5, 0.035).translate(sx, 0.7, -0.2), frame)); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.44).translate(sx, 0.68, 0), frame)); }
          g.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.015).translate(0, 0.84, -0.205), canvas));
          put(g, dc.x, dc.y, dc.z, yawD); }
        { const P = make({ g: 'M', act: 'Sitting_Talking_Loop', lower: W.dhoti, cloth: '#e8e1cf', border: '#6a5a3a', top: 0xe8dcc0, sleeve: 0.75, topLow: kit.M.P('pelvis').y - 0.1, skin: 0xc29a78, hair: ['Hair_SimpleParted', 'Hair_Beard'], s: 0.95, at: [dc.x, dc.y, dc.z], ry: yawD });
          const b = bonesOf(P), pv = wp(b.pelvis); P.root.position.x += dc.x - pv.x; P.root.position.z += dc.z - pv.z; }
        { const mp = dc.clone().addScaledVector(new THREE.Vector3(Math.sin(yawD), 0, Math.cos(yawD)), 0.85).addScaledVector(new THREE.Vector3(Math.cos(yawD), 0, -Math.sin(yawD)), 0.35);
          const g = new THREE.Group(); legs(g, 0.05, 0.3, 0.012, dark); g.add(rod(0.014, 1.05, dark));
          g.add(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.28, 0.04).translate(0, 1.18, 0), dark));
          g.add(new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.24).rotateY(Math.PI).translate(0, 1.18, -0.021), new THREE.MeshStandardMaterial({ color: 0x0c0a08, emissive: 0xd8a870, emissiveIntensity: 1.1 })));
          put(g, mp.x, mp.y, mp.z, face(mp, dc) + Math.PI); }
        // the boom: a pole from the boom operator's raised hand out over the actors, the microphone in its furry windshield at the end
        { const bo = L(-9.0, 25.4), P = make({ g: 'M', act: 'Idle_Torch_Loop', lower: W.mundu, cloth: '#ddd5c2', border: '#7a3a1a', top: 0x5a6a4a, sleeve: 0.35, topLow: kit.M.P('pelvis').y - 0.02, skin: 0xa87e5c, hair: ['Hair_Buzzed'], s: 0.95, at: [bo.x, bo.y, bo.z], ry: face(bo, mid) + 0.5 });
          const b = bonesOf(P), grip = wp(b.hand_l).lerp(wp(b.middle_02_l), 0.55), over = mid.clone(); over.y += 2.35;
          const dir = over.clone().sub(grip), len = dir.length() + 0.1, g = new THREE.Group();
          g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, len + 0.7, 8).translate(0, (len + 0.7) / 2 - 0.7, 0), dark));
          g.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.2, 4, 10).rotateX(Math.PI / 2).translate(0, len + 0.02, -0.08), mat(0x8e8b84, { roughness: 1 })));
          hold(P, b.hand_l, g, grip, along(grip, over)); }
        // a soft light on a stand beside the camera, and a gold reflector across from it
        const lightAt = (lx, lz, h, w, d, m, tilt) => { const p = L(lx, lz), g = new THREE.Group(); legs(g, 0.6, 0.45, 0.015, dark); g.add(rod(0.016, h, dark));
          const lamp = new THREE.Group(); lamp.position.y = h; g.add(lamp); m(lamp, w, d); lamp.rotation.x = tilt; put(g, p.x, p.y, p.z, face(p, mid)); };
        lightAt(-17.4, 24.0, 2.1, 0.75, 0.55, (o, w, d) => { o.add(new THREE.Mesh(new THREE.BoxGeometry(w, d, 0.32), dark));
          o.add(new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, d * 0.9).translate(0, 0, 0.161), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0d8, emissiveIntensity: 2.6 }))); }, 0.3);
        lightAt(-8.6, 21.4, 0.95, 0.5, 0, (o, w) => { o.add(new THREE.Mesh(new THREE.CircleGeometry(w, 24), new THREE.MeshStandardMaterial({ color: 0xe0b860, roughness: 0.3, metalness: 0.7, side: THREE.DoubleSide }))); }, -0.15);
      }
    }
    crowd.ready = true; window.__valley && (window.__valley.people = crowd.list);
  };
  if (asText) fetch('models/people.txt').then((r) => r.text()).then((t) => loader.parse(Uint8Array.from(atob(t), (ch) => ch.charCodeAt(0)).buffer, '', got));
  else loader.load('models/people.glb', got);
}
// each frame: walkers move on and everyone breathes. A person further than 220 m (150 m on a phone)
// would be a few pixels tall, so is not drawn (and holds still); eyes, brows and jasmine are drawn only close up.
const FAR2 = (LITE ? 150 : 220) ** 2;
function peopleTick(dt) {
  for (const p of crowd.list) {
    if (p.path) p.path(p, dt);
    const d2 = p.root.position.distanceToSquared(camera.position);
    p.root.visible = d2 < FAR2;
    if (!p.root.visible) continue;
    p.mixer.update(dt);
    if (p.after) p.after(p, dt);                         // a hand at work on an instrument
    for (const m of p.small) m.visible = d2 < 30 * 30;
  }
}

// ---------- the film look ----------
// The frame is finished like a film still: soft shadow where things meet (desktop), a glow round the
// lanterns and the sun, a gentle evening grade (warm light, cool shade), a soft vignette and fine grain.
// ?fx=0 in the address turns it off.
const FX = new URLSearchParams(location.search).get('fx') !== '0';
let composer = null, grain = null, aoPass = null, gradePass = null;
if (FX) {
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  // glow only round the lantern flames: anything dimmer (the bright evening sky above all) stays out of it,
  // or on a tall phone screen the sky's glow spreads down over the whole valley as a veil
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.2, 3.6));
  // sun shafts: where the low sun shows through the trees, past a tower or over a ridge, its light streams
  // out through the evening air toward the camera. The bright sky round the sun is drawn small, smeared
  // out from the sun in three passes, then added over the picture; it fades as the sun leaves the frame.
  {
    const opt = { type: THREE.HalfFloatType, depthBuffer: false }, rA = new THREE.WebGLRenderTarget(1, 1, opt), rB = new THREE.WebGLRenderTarget(1, 1, opt);
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const sunUv = new THREE.Vector2(), px = new THREE.Vector2();
    const maskM = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: vs,
      uniforms: { tDiffuse: { value: null }, sun: { value: sunUv }, px: { value: px }, aspect: { value: 1 } },
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 sun, px; uniform float aspect; varying vec2 vUv;
        void main(){ vec4 q = 0.25 * (texture2D(tDiffuse, vUv + px * vec2(-1.5, -1.5)) + texture2D(tDiffuse, vUv + px * vec2(1.5, -1.5))
                                    + texture2D(tDiffuse, vUv + px * vec2(-1.5, 1.5)) + texture2D(tDiffuse, vUv + px * vec2(1.5, 1.5)));
          vec3 c = q.rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); vec2 d = (vUv - sun) * vec2(aspect, 1.0);
          // only open sky sends shafts (its alpha is 0). Until 24 December any bright pixel did, so a sunlit hillside
          // behind a dark ridge was smeared into a pale, ragged veil across the picture (Rollingstone).
          gl_FragColor = vec4(c * smoothstep(0.55, 1.6, l) * exp(-dot(d, d) / 0.14) * clamp(1.0 - q.a, 0.0, 1.0), 1.0); }` });
    const blurM = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: vs,
      uniforms: { tIn: { value: null }, sun: { value: sunUv }, len: { value: 1 } },
      fragmentShader: `uniform sampler2D tIn; uniform vec2 sun; uniform float len; varying vec2 vUv;
        void main(){ vec2 st = (sun - vUv) * len / 16.0, uv = vUv; vec3 a = vec3(0.0); float w = 1.0, ws = 0.0;
          for (int i = 0; i < 16; i++) { a += texture2D(tIn, uv).rgb * w; ws += w; w *= 0.92; uv += st; }
          gl_FragColor = vec4(a / ws, 1.0); }` });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), maskM), qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false;
    const shafts = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, tShafts: { value: null }, k: { value: 0 }, tint: { value: new THREE.Color(1.0, 0.78, 0.5) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse, tShafts; uniform float k; uniform vec3 tint; varying vec2 vUv;
        void main(){ vec4 c = texture2D(tDiffuse, vUv); gl_FragColor = vec4(c.rgb + texture2D(tShafts, vUv).rgb * tint * k, 1.0); }` });
    // set after the pass is made: making it copies its uniforms, and a render target's picture cannot be copied
    // (it came out empty, so until 12 December the shafts were worked out every frame and never shown)
    shafts.uniforms.tShafts.value = rB.texture;
    const sp = new THREE.Vector3(), look = new THREE.Vector3(), base = shafts.render.bind(shafts);
    shafts.render = (r, wb, rb, ...a) => {
      sp.copy(SUN).multiplyScalar(2000).add(camera.position).project(camera);
      const facing = camera.getWorldDirection(look).dot(SUN), off = Math.max(Math.abs(sp.x), Math.abs(sp.y));
      const k = 2.5 * sm(0.15, 0.55, facing) * (1 - sm(1.0, 1.7, off));
      shafts.uniforms.k.value = k;
      if (k > 0.005) {
        sunUv.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5); px.set(1 / rb.width, 1 / rb.height); maskM.uniforms.aspect.value = rb.width / rb.height;
        const was = r.getRenderTarget();
        maskM.uniforms.tDiffuse.value = rb.texture; quad.material = maskM; r.setRenderTarget(rA); r.render(quad, qcam);
        quad.material = blurM;
        for (const [src, dst, len] of [[rA, rB, 1.0], [rB, rA, 0.28], [rA, rB, 0.08]]) { blurM.uniforms.tIn.value = src.texture; blurM.uniforms.len.value = len; r.setRenderTarget(dst); r.render(quad, qcam); }
        r.setRenderTarget(was);
      }
      base(r, wb, rb, ...a);
    };
    shafts.setSize = (w, h) => { rA.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2)); rB.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2)); };
    composer.addPass(shafts);
  }
  composer.addPass(gradePass = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uCast: { value: new THREE.Vector3(1, 1, 1) }, sat: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 uCast; uniform float sat; varying vec2 vUv;
      void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 x = c.rgb * uCast;
        float l = dot(x, vec3(0.2126, 0.7152, 0.0722));
        x = max(mix(vec3(l), x, 1.14 * sat), 0.0);   // never below zero: a strong gold or flame orange went negative here, and a real graphics card drew it black (18 December)
                                                          // a touch less saturated, like print film
        float t = l / (l + 0.5);
        x *= mix(vec3(0.93, 1.0, 1.06), vec3(1.04, 1.0, 0.95), t);               // cool shade, warm light
        x = pow(max(x, 0.0), vec3(1.06)) * 1.08; x += vec3(0.012, 0.015, 0.017) * (1.0 - t);          // a faint milky lift in the shade, the logo film's air                                               // a little more contrast
        vec2 q = vUv - 0.5; x *= 1.0 - 0.3 * dot(q, q);                             // soft vignette
        gl_FragColor = vec4(x, c.a); }`,
  }));
  composer.addPass(new OutputPass());
  grain = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, t: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float t; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ vec4 c = texture2D(tDiffuse, vUv); float g = h(gl_FragCoord.xy + fract(t) * 91.7) - 0.5;
        c.rgb += g * 0.03 * (1.0 - 0.6 * c.rgb); gl_FragColor = c; }`,
  });
  composer.addPass(grain);
  // Haze is normally laid over a finished picture, but with the film finish it goes in before the picture
  // is finished, where the same colour comes out pale beige and veils the whole valley from far away.
  // This colour comes out as a soft gold haze instead, between the approved amber and the sky at the horizon.
  scene.fog.color.setRGB(0.42, 0.47, 0.5);          // shows as #bc966e, a soft gold, worked out for exposure 1.3
}
function resize() {
  renderer.setPixelRatio(baseRatio() * SCALE);
  renderer.setSize(innerWidth, innerHeight, false);
  if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight); }
  const was = camera.aspect < 1;
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  if (was !== camera.aspect < 1 && !fly && !hand) { setView(viewOf(ORDER[current])); settle(); }   // turned the phone: frame the shot afresh
}
addEventListener('resize', resize); resize();
go(0, true);
// On phones the sun's shadows are drawn once the scene has settled, then only refreshed now and then,
// which halves the work per frame. The sun never moves, so only the sway of leaf shadows is lost.
let frame = 0, prevMs = 0;
renderer.shadowMap.autoUpdate = false;
// The governor: the valley keeps itself smooth on the machine it finds itself on. It watches how long frames take;
// when they come slower than about 40 a second for a second and a half, it takes one step down: first the sun's
// shadows are redrawn only now and then (as on phones; only the sway of leaf shadows is lost), then a slightly softer
// picture, then no contact shadows, then softer again. It never steps back
// up within a visit (a screen caps the rate, so spare speed cannot be seen), and a visit remembers its step.
// ?adapt=0 turns it off (for captures on a machine without a graphics card).
const ADAPT = new URLSearchParams(location.search).get('adapt') !== '0';
const STEPS = [[1, false, false], [0.82, false, false], [0.68, false, false], [0.55, false, false]];   // picture scale (contact shadows and shadows redrawn every frame were cut: two thirds of the work for little of the picture)
let step = 0, slow = 0, lastStep = 0, sparse = true;
function setStep(n) {
  step = Math.max(0, Math.min(STEPS.length - 1, n)); const [sc, ao, every] = STEPS[step];
  SCALE = sc; if (aoPass) aoPass.enabled = ao;
  sparse = LITE || !every; renderer.shadowMap.autoUpdate = !sparse; renderer.shadowMap.needsUpdate = true;
  resize();
  try { sessionStorage.setItem('cl-step', String(step)); } catch (e) { /* private mode */ }
}
if (ADAPT) { let s0 = 0; try { s0 = +sessionStorage.getItem('cl-step') || 0; } catch (e) { /* private mode */ } if (s0) setStep(s0); }
function govern(ms, span) {
  if (!ADAPT || document.hidden || span <= 0 || span > 4 || loaded < 10 || ms - lastStep < 2500) { slow = 0; return; }   // not while loading, nor over a pause (another tab)
  span = Math.min(span, 0.5);
  slow = span > 0.0245 ? slow + span : Math.max(0, slow - span * 2);
  if (slow > 1.5 && step < STEPS.length - 1) { lastStep = ms; slow = 0; setStep(step + 1); }
}
canvas.addEventListener('webglcontextrestored', () => { frame = 0; });   // after a dropped context the shadows are drawn afresh at once
const tick = (ms) => {                                  // one frame; the page's own clock drives it (tests can too)
  const span = Math.min(0.1, (ms - (prevMs || ms)) / 1000), dt = still ? 0 : span; prevMs = ms;
  if (sparse && (frame < 900 ? frame % 45 === 0 : frame % 600 === 0)) renderer.shadowMap.needsUpdate = true;
  frame++;
  govern(ms, (ms - (govern.prev ?? ms)) / 1000); govern.prev = ms;
  // behind the logo film nothing of the valley is seen: draw one frame in thirty (enough to get its shaders ready),
  // and leave the rest of the machine to the film and the download
  if (document.getElementById('ident') && frame % 30) return;
  slideView(still ? 1 : 1 - Math.pow(0.92, span * 60));   // eases over about half a second at any screen rate (it went by
  // frames until 13 December, twice as fast on a 120 Hz screen); at once for a visitor who has asked for less motion
  place();
  peopleTick(dt);                                       // after the camera has moved, so a cut shows who is near at once
  hear(ms);
  if (!still || !wind.value) { wind.value = still ? 1 : ms / 1000; drift(wind.value); for (const t of waterM.all) t.offset.set(wind.value * 0.012, wind.value * 0.02); }
  const canPick = !ORDER[current] && !fly && !document.body.classList.contains('is-intro');   // monuments are clicked in the whole valley
  for (const m of markers) m.visible = canPick;
  { const far = Math.max(0, view.r - 300);                 // from far back the haze stands off, so the whole valley is not seen through a veil
    scene.fog.near = 380 + far * 0.9 + (wind.value / 1000) % 1; scene.fog.far = 1750 + far * 2.2; }      // the mist's slow clock (a fraction of a metre on the haze, unseen)
  SKY_CLOCK.value = wind.value;
  if (gradePass) { const m = moodOf(current), u = gradePass.uniforms, k = still ? 1 : 0.03; u.uCast.value.x += (m[0][0] - u.uCast.value.x) * k; u.uCast.value.y += (m[0][1] - u.uCast.value.y) * k; u.uCast.value.z += (m[0][2] - u.uCast.value.z) * k; u.sat.value += (m[1] - u.sat.value) * k; }   // the stop's air comes in over the flight
  if (composer) { grain.uniforms.t.value = ms / 1000; composer.render(); } else renderer.render(scene, camera);
};
renderer.setAnimationLoop(tick);
// ---------- the opening ----------
// The valley waits behind a title screen while the models load, seen low on the avenue outside the
// gateway, looking through it between the lanterns. "Enter" cranes the camera up and back through the
// evening air to the view of the whole valley.
const OPENING = () => ({ t: new THREE.Vector3(-18, 13, 120), r: 190, th: 0, ph: 1.6, fov: camera.aspect < 1 ? 50 : 34, sx: 0, sy: camera.aspect < 1 ? 0.1 : 0 });
const intro = $('#intro'), skipIntro = new URLSearchParams(location.search).get('intro') === '0';
function enter() {
  intro.classList.add('is-gone'); setTimeout(() => { intro.hidden = true; }, 900);
  document.body.classList.remove('is-intro'); go(0, false, 4800);
  if (!soundOff()) setSound(true, false);                          // the click on Enter is what lets a browser play it
}
if (skipIntro) { intro.hidden = true; document.body.classList.remove('is-intro'); }
else {
  setView(OPENING()); dwell = null;
  const t0 = performance.now(), TOTAL = 10;
  const tick = setInterval(() => {
    const late = performance.now() - t0 > 25000;                     // never trap a visitor behind a slow download
    $('#intro-bar').style.width = Math.round(Math.min(1, loaded / TOTAL) * 100) + '%';
    if (loaded >= TOTAL || late) { clearInterval(tick); $('#enter').disabled = false; $('#enter').textContent = 'Enter the valley'; intro.classList.add('is-ready'); $('#enter').focus(); }
  }, 200);
  $('#enter').addEventListener('click', enter);
}
document.body.classList.remove('is-loading');
// for checks: hold(v) holds the camera on a set-up given as { t, r, th, ph, fov, sx, sy }
const hold = (v) => { fly = null; hand = null; dwell = null; setView({ ...view, ...v, t: v.t ? new THREE.Vector3(...v.t) : view.t }); };
window.__draft = window.__valley = { go, view, places, loaded, roadLamps: ROAD_LAMPS, renderer, scene, composer, lite: LITE, enter, camera, viewOf, sound: { amb, music, setSound }, shotOf, SHOT, hold, ORDER, ground, place, roadDist, SIGHT, get fly() { return fly; }, tick, wind, panel: { open: openPanel, close: closePanel }, blades: BLADES, hillLamps: HILL_LAMPS, get way() { return WAY; }, get step() { return step; }, keepTop, slide, topOf, tall: TALL, liftAt, clearMove, built: BUILT, handR, floor: floorAt, slopeLift };
