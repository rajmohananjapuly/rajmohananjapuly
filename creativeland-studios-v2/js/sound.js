// The valley's evening, heard. Everything is made in the browser, with no audio files, and every sound that
// has a place in the valley is heard from that place: the camera is the listener's head, and a sound reaches
// it from its own direction and distance (through a head-related transfer function, so that with headphones
// it is ahead or behind, to the side, above or below; on phones a plain left and right, which costs far less).
// It is kept soft and slow, a bed to rest in rather than a show: the river murmurs from its own bed, upstream
// and down, and is gone from the hill; the breeze is a faint, slow breath all round that rises a little on
// high; crickets sit in the grass round the visitor and fade as the camera climbs; birds settling for the
// night call from the trees; water laps quietly at the nearest edge of the tank, a pond or the ghats; and in
// flight the air only sighs past. A koel calls now and then from somewhere in the trees. Before the
// Rollingstone hall the musicians play, a veena over a tanpura, heard from where they sit (valley.js has the
// score step back while they do). There are no bells, no knocks and no sudden sounds (the owner found the
// temple bell and the hand bell too much). Nothing plays until the visitor clicks.
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (l) => l[Math.floor(Math.random() * l.length)];
// the score's raga (music.js), so the musicians play in its key: Bhoopali (Sa Re Ga Pa Dha) on D
const SA = 146.83, RAGA = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];
const ratio = (d) => RAGA[((d % 5) + 5) % 5] * Math.pow(2, Math.floor(d / 5));   // step of the raga, from Sa

export function createAmbience(opts = {}) {
  let ctx = null, master = null, verb = null, want = false, timer = null;
  const bus = {}, next = {};
  let pink, brown, strings = null;
  // the listener as update() last placed it, with the ground under it; the nearest water's edge; the musicians
  const ear = { x: 0, y: 0, z: 0, gy: 0, placed: false }, spot = { water: null, band: null, near: 0 };
  const gain = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const filt = (type, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const chain = (...n) => { for (let i = 1; i < n.length; i++) n[i - 1].connect(n[i]); return n[n.length - 1]; };
  const loopSrc = (buf, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.start(0, Math.random() * buf.duration); return s; };
  const lfo = (rate, depth, param) => { const o = ctx.createOscillator(), g = gain(depth); o.frequency.value = rate; o.connect(g); g.connect(param); o.start(); return o; };
  const env = (g, t, peak, a, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const send = (node, dry, wet) => { const d = gain(dry), w = gain(wet); node.connect(d); d.connect(master); node.connect(w); w.connect(verb); };
  // a sound with a place: heard from where it is, and softer with distance beyond `ref` metres
  // (gain ref / (ref + roll * (d - ref)), so twice as far is a little under half as loud at roll 1)
  const place = (p, x, y, z, t, tc) => {
    if (!p.positionX) { p.setPosition(x, y, z); return; }
    const when = t ?? ctx.currentTime;
    for (const [q, v] of [[p.positionX, x], [p.positionY, y], [p.positionZ, z]]) if (tc) q.setTargetAtTime(v, when, tc); else q.setValueAtTime(v, when);
  };
  const panner = (ref, roll, x = 0, y = -1e4, z = 0, t) => {
    const p = ctx.createPanner(); p.panningModel = opts.lite ? 'equalpower' : 'HRTF'; p.distanceModel = 'inverse';
    p.refDistance = ref; p.rolloffFactor = roll; p.maxDistance = 1e5; place(p, x, y, z, t); return p;
  };

  // four seconds of each kind of noise, its end blended into its start so the loop has no seam
  function noises() {
    const sr = ctx.sampleRate, n = sr * 4, K = Math.floor(sr * 0.25);
    const make = (fill, chans) => {
      const buf = ctx.createBuffer(chans, n, sr);
      for (let ch = 0; ch < chans; ch++) {
        const raw = fill(n + K), d = buf.getChannelData(ch);
        for (let i = 0; i < n; i++) d[i] = i < K ? raw[n + i] * (1 - i / K) + raw[i] * (i / K) : raw[i];
      }
      return buf;
    };
    pink = make((m) => {                                       // Paul Kellet's filter
      const o = new Float32Array(m); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < m; i++) {
        const x = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + x * 0.0555179; b1 = 0.99332 * b1 + x * 0.0750759; b2 = 0.969 * b2 + x * 0.153852;
        b3 = 0.8665 * b3 + x * 0.3104856; b4 = 0.55 * b4 + x * 0.5329522; b5 = -0.7616 * b5 - x * 0.016898;
        o[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + x * 0.5362) * 0.11; b6 = x * 0.115926;
      }
      return o;
    }, 2);
    brown = make((m) => { const o = new Float32Array(m); let l = 0; for (let i = 0; i < m; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; o[i] = l * 3.5; } return o; }, 2);
  }

  // A plucked string, worked out sample by sample (Karplus and Strong): a burst of noise runs round a loop one
  // period long and loses a little of its brightness each time round. Where the wave swings past `edge` it
  // lies against the bridge, as on the curved bridge of a veena or a tanpura (jawari), and that gives the
  // long, singing overtones. `soft` smooths the burst: a fingertip rather than a pick.
  function string(f, secs, t60, soft, edge) {
    const sr = ctx.sampleRate, n = Math.floor(sr * secs), N = Math.max(2, Math.round(sr / f - 0.5));
    const buf = ctx.createBuffer(1, n, sr), y = buf.getChannelData(0), rho = Math.pow(10, -3 / (t60 * f));
    let lp = 0;
    for (let i = 0; i < N; i++) { lp += (Math.random() * 2 - 1 - lp) * soft; y[i] = lp; }
    let pk = 0; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(y[i]));
    const e = edge * pk;
    for (let i = N; i < n; i++) {
      let v = rho * 0.5 * (y[i - N] + (i > N ? y[i - N - 1] : 0));
      if (v > e) v = e + (v - e) * 0.3;
      y[i] = v;
    }
    // take off the offset the bridge leaves, ease the start in, and set the loudest point to 1
    let dc = 0, prev = 0, top = 0;
    for (let i = 0; i < n; i++) { const x = y[i]; dc = x - prev + 0.995 * dc; prev = x; y[i] = dc * Math.min(1, i / (sr * 0.004)); top = Math.max(top, Math.abs(y[i])); }
    for (let i = 0; i < n; i++) y[i] /= top || 1;
    const fade = Math.floor(sr * 0.3); for (let i = 0; i < fade; i++) y[n - 1 - i] *= i / fade;
    return { buf, f };
  }
  const makeStrings = () => ({
    veena: [string(SA, 4.5, 4, 0.35, 0.4), string(SA * 2, 4, 3.2, 0.45, 0.4)],   // played from Dha below Sa to Pa above the next Sa
    tanpura: [string(SA / 2, 6.5, 7, 0.25, 0.16), string(SA, 6, 6, 0.3, 0.16)],
  });

  function build() {
    ctx = opts.ctx || new (window.AudioContext || window.webkitAudioContext)();
    noises();
    master = gain(0.0001);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 2.5; comp.attack.value = 0.05; comp.release.value = 0.8;   // only catches a peak: a low threshold would lift the quiet sounds back up
    master.connect(comp); comp.connect(ctx.destination);
    // the open air of the valley: a soft tail, so far sounds sit back among the hills
    const len = Math.floor(ctx.sampleRate * 3.4), ir = ctx.createBuffer(2, len, ctx.sampleRate), on = ctx.sampleRate * 0.03;
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4) * Math.min(1, i / on); }
    verb = ctx.createConvolver(); verb.buffer = ir; chain(verb, gain(0.45), master);

    // the river, heard from three stretches of it (abreast of the camera, upstream and down), each a deep wash
    // and a soft murmur over stones, slowly changing and unlike the others; everything above 1.6 kHz is taken
    // off, so it never hisses or gushes
    bus.river = gain(0); send(bus.river, 1, 0.15);
    bus.reach = [0, 1, 2].map(() => {
      const mix = gain(0.85), p = panner(40, 0.6);
      chain(loopSrc(brown), filt('lowpass', 300), gain(0.9), mix);
      const bab = filt('bandpass', 620, 0.7), babg = gain(0.42); lfo(rnd(0.05, 0.09), 90, bab.frequency); lfo(rnd(0.04, 0.06), 0.08, babg.gain); chain(loopSrc(pink), bab, babg, mix);
      chain(mix, filt('lowpass', 1600, 0.5), p, bus.river);
      return p;
    });
    // the breeze, a faint low breath that rises slowly with the gusts, and leaves stirring in the trees: all round
    bus.windF = filt('bandpass', 300, 0.5); bus.wind = gain(0.01); chain(loopSrc(pink, 0.7), bus.windF, filt('lowpass', 700), bus.wind); send(bus.wind, 1, 0.1);
    bus.leaf = gain(0); chain(loopSrc(pink), filt('highpass', 1800), filt('lowpass', 4200), bus.leaf); send(bus.leaf, 0.8, 0.25);
    // the camera in flight: air going past
    bus.airF = filt('lowpass', 300, 0.5); bus.air = gain(0); chain(loopSrc(brown, 1.2), bus.airF, bus.air, master);
    // crickets in the grass round the visitor, each with its own pitch, pace and place
    bus.crickets = gain(0); send(bus.crickets, 1, 0.3);
    bus.cricket = Array.from({ length: 7 }, () => {
      const o = ctx.createOscillator(), g = gain(0), here = gain(0), p = panner(10, 1); o.frequency.value = rnd(3900, 5300); chain(o, g, here, p, bus.crickets); o.start();
      return { g, here, p, x: 0, z: 0, placed: false, t: ctx.currentTime + rnd(0, 2), period: rnd(0.42, 0.9), pulses: pick([2, 3, 3, 4]) };
    });
    // birds, the water and the musicians: a bus each
    bus.birds = gain(0.5); send(bus.birds, 0.9, 0.5);
    bus.water = gain(0); send(chain(bus.water, filt('lowpass', 1400)), 1, 0.3);
    const body = filt('peaking', 240, 0.9); body.gain.value = 3;          // the warmth of the veena's great bowl
    bus.band = gain(0); bus.bandAt = panner(12, 1); chain(bus.band, body, filt('lowpass', 3800, 0.5), bus.bandAt); send(bus.bandAt, 1, 0.22);
    if (opts.ctx) strings = makeStrings(); else setTimeout(() => { strings ??= makeStrings(); }, 3000);   // worked out once, while nothing is happening
    const t = ctx.currentTime;
    Object.assign(next, { bird: t + 1.5, koel: t + rnd(10, 20), lap: t + 1, tan: t, tanI: 0, veena: t + 2, deg: 0 });
  }

  // where a bird sits: a tree near the visitor if valley.js knows one, else a spot at branch height
  function perch(r0, r1, up0, up1) {
    const q = opts.perch?.(ear.x, ear.z, r0, r1);
    if (q) return q;
    const a = rnd(0, Math.PI * 2), r = rnd(r0, r1);
    return [ear.x + Math.cos(a) * r, ear.gy + rnd(up0, up1), ear.z + Math.sin(a) * r];
  }
  // one oscillator, swept from f0 to f1 under a quick envelope
  function tone(dest, t, f0, f1, dur, peak, type = 'sine') {
    const o = ctx.createOscillator(), g = gain(0.0001); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.85);
    env(g, t, peak, Math.min(0.012, dur * 0.2), dur); chain(o, g, dest); o.start(t); o.stop(t + dur + 0.05);
  }
  // birds settling for the night, each phrase from one tree: sparrow chips, a bulbul's few bright notes, a myna's whistle
  function birdPhrase(t) {
    const [x, y, z] = perch(15, 60, 6, 14), p = panner(12, 1, x, y, z, t), kind = Math.random(); p.connect(bus.birds);
    if (kind < 0.45) {                                              // chips
      let at = t; const f = rnd(3600, 5200);
      for (let i = 0, n = 3 + Math.floor(rnd(0, 5)); i < n; i++) { tone(p, at, f * rnd(0.95, 1.05), f * rnd(0.68, 0.82), rnd(0.04, 0.07), 0.054, 'sine'); at += rnd(0.08, 0.17); }
      return at;
    }
    if (kind < 0.8) {                                               // a little tune, sliding from note to note
      const o = ctx.createOscillator(), g = gain(0.0001); let at = t, f = rnd(1500, 2400);
      o.frequency.setValueAtTime(f, t);
      for (let i = 0, n = 3 + Math.floor(rnd(0, 3)); i < n; i++) {
        const len = rnd(0.1, 0.22); f = Math.min(3400, Math.max(1200, f * pick([0.8, 0.9, 1.12, 1.25, 1.33])));
        o.frequency.exponentialRampToValueAtTime(f, at + len * 0.4);
        g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.05, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
        at += len + rnd(0.02, 0.08);
      }
      chain(o, g, p); o.start(t); o.stop(at + 0.1);
      return at;
    }
    const f = rnd(1800, 2600);                                       // a whistle that rises and falls
    tone(p, t, f, f * 1.35, 0.22, 0.046); tone(p, t + 0.26, f * 1.3, f * 0.85, 0.3, 0.04);
    return t + 0.6;
  }
  // the koel, from further off: its rising two-note call, repeated, a little higher each time
  function koel(t) {
    const [x, y, z] = perch(40, 110, 8, 12), p = panner(30, 1, x, y, z, t), n = 3 + Math.floor(rnd(0, 4)); let f = rnd(560, 650), at = t; p.connect(bus.birds);
    for (let i = 0; i < n; i++) {
      const o = ctx.createOscillator(), g = gain(0.0001);
      o.frequency.setValueAtTime(f, at); o.frequency.setValueAtTime(f * 1.02, at + 0.16); o.frequency.exponentialRampToValueAtTime(f * 1.48, at + 0.3);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.05, at + 0.03); g.gain.setValueAtTime(0.043, at + 0.15);
      g.gain.exponentialRampToValueAtTime(0.013, at + 0.18); g.gain.exponentialRampToValueAtTime(0.058, at + 0.24); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.52);
      chain(o, g, p); o.start(at); o.stop(at + 0.6);
      at += 0.62 + rnd(0, 0.1); f *= 1.045;
    }
    return at;
  }
  // water lapping softly at stone, along the nearest edge: a slow swell and fall, no splash
  function lap(t) {
    if (!spot.water) return;
    const [x, y, z] = spot.water, s = ctx.createBufferSource(), g = gain(0.0001), p = panner(10, 0.8, x + rnd(-4, 4), y, z + rnd(-4, 4), t); s.buffer = pink;
    env(g, t, rnd(0.036, 0.07), rnd(0.25, 0.45), rnd(0.7, 1.2));
    chain(s, filt('bandpass', rnd(220, 480), 1.1), g, p, bus.water); s.start(t, rnd(0, 2.5), 1.8);
  }

  // the musicians. A veena string sounds a step of the raga (`d`, counted from Sa) at time t: it slides up
  // into the note from just under it, rings for `hold` seconds and is then stilled over `damp` seconds, as the
  // next pluck stills it. `bend` makes it a meend: [step, when, over] bends the string on to another note.
  function pluck(d, t, peak, hold, damp, bend) {
    const kit = strings.veena, k = ratio(d) < 1.6 ? 0 : 1, rate = (x) => ratio(x) * SA / kit[k].f, s = ctx.createBufferSource(), g = gain(peak);
    s.buffer = kit[k].buf;
    s.playbackRate.setValueAtTime(rate(d) * 0.985, t); s.playbackRate.exponentialRampToValueAtTime(rate(d), t + 0.07);
    if (bend) { s.playbackRate.setValueAtTime(rate(d), t + bend[1]); s.playbackRate.exponentialRampToValueAtTime(rate(bend[0]), t + bend[1] + bend[2]); }
    g.gain.setValueAtTime(peak, t); g.gain.setTargetAtTime(0.0001, t + hold, damp);
    chain(s, g, bus.band); s.start(t); s.stop(t + hold + damp * 6);
  }
  // the tanpura: Pa below, Sa, Sa, and Sa an octave down, over and over, each string left to ring
  const TAN = [[0, 1.5], [1, 1], [1, 1], [0, 1]];
  function drone(i, t) {
    const [k, rate] = TAN[i % 4], s = ctx.createBufferSource(), g = gain(0.15);
    s.buffer = strings.tanpura[k].buf; s.playbackRate.value = rate;
    chain(s, g, bus.band); s.start(t);
  }
  // the veena's phrases, in steps of the raga (0 Sa, 1 Re, 2 Ga, 3 Pa, 4 Dha, 5 the Sa above, -1 Dha below)
  const PHRASES = [[0, 1, 2, 2], [2, 1, 0, -1, 0], [-1, 0, 1, 2, 3, 2], [3, 4, 5, 4, 3], [2, 3, 4, 3, 2, 1, 0], [5, 4, 3, 2, 3, 2, 1, 0], [0, 2, 1, 2, 3], [4, 3, 2, 1, 2], [2, 3, 5, 4, 3, 2]];
  function veenaPhrase(t) {
    const ph = pick(PHRASES);
    let at = t;
    for (let i = 0; i < ph.length; i++) {
      const last = i === ph.length - 1, len = last ? rnd(2.4, 3.4) : pick([0.45, 0.6, 0.6, 0.9, 1.2]);
      if (!last && i > 0 && Math.random() < 0.28) {                // now and then the next note is reached by bending the string, not plucked again
        const over = Math.min(0.32, len * 0.5), stay = pick([0.6, 0.9]);
        pluck(ph[i], at, 0.3, len + stay, 0.06, [ph[i + 1], len - over, over]);
        at += len + stay; i++; continue;
      }
      pluck(ph[i], at, last ? 0.33 : rnd(0.24, 0.3), last ? 2.6 : len, last ? 0.5 : 0.06);
      at += len;
    }
    return at;
  }

  // keep the next second or so written ahead of the clock
  function schedule(until) {
    if (!ctx) return;
    for (const c of bus.cricket) {
      while (c.t < until) {
        for (let k = 0; k < c.pulses; k++) {
          const at = c.t + k * 0.045;
          c.g.gain.setValueAtTime(0, at); c.g.gain.linearRampToValueAtTime(0.5, at + 0.008); c.g.gain.linearRampToValueAtTime(0, at + 0.03);
        }
        c.t += Math.random() < 0.06 ? rnd(2, 7) : c.period * rnd(0.97, 1.03);
      }
    }
    if (ear.placed) {
      while (next.bird < until) next.bird = birdPhrase(next.bird) + rnd(0.4, 3.2);
      while (next.koel < until) next.koel = koel(next.koel) + rnd(60, 110);
    }
    while (next.lap < until) { lap(next.lap); next.lap += rnd(1.4, 3); }
    // the musicians play only while the camera is near enough to hear them; from far off they start afresh
    if (spot.band && spot.near > 0 && strings) {
      while (next.tan < until) { drone(next.tanI++, next.tan); next.tan += 1.25; }
      while (next.veena < until) next.veena = veenaPhrase(next.veena) + rnd(2.2, 4.5);
    } else { next.tan = until; next.veena = Math.max(next.veena, until + rnd(0.8, 2)); }
  }

  const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // the listener's head: where the camera is, the way it looks and which way is up
  function listen(e, t, cut) {
    const l = ctx.listener;
    if (!l.positionX) { l.setPosition(e.x, e.y, e.z); l.setOrientation(e.fx, e.fy, e.fz, e.ux, e.uy, e.uz); return; }
    for (const [q, v] of [[l.positionX, e.x], [l.positionY, e.y], [l.positionZ, e.z], [l.forwardX, e.fx], [l.forwardY, e.fy], [l.forwardZ, e.fz], [l.upX, e.ux], [l.upY, e.uy], [l.upZ, e.uz]]) if (cut) q.setValueAtTime(v, t); else q.setTargetAtTime(v, t, 0.06);   // a cut jumps: turning through the middle would point the head nowhere
  }
  // what the camera hears (see valley.js): shares from 0 to 1 for the river, the water, the ground and the
  // trees, the gust and the camera's speed in metres a second; and where things are: the camera (ear), three
  // points on the river (reach), the nearest water's edge (water) and the musicians (band, near)
  function update(s, t = ctx?.currentTime) {
    if (!ctx) return;
    // every level glides over seconds, so a cut or a gust never jumps
    const T = (param, v, tc = 1.5) => param.setTargetAtTime(v, t, tc), gust = Math.max(0, s.gust), high = 1 - s.ground;
    if (s.ear) {
      listen(s.ear, t, s.cut); Object.assign(ear, { x: s.ear.x, y: s.ear.y, z: s.ear.z, gy: s.ear.gy, placed: true });
      if (s.reach) bus.reach.forEach((p, i) => place(p, s.reach[i * 3], s.reach[i * 3 + 1], s.reach[i * 3 + 2], t, s.cut ? 0 : 0.08));
      // a cricket left far behind falls silent and starts again somewhere near, 8 to 30 m off, on dry ground
      // (over the river they sing from its banks; with no dry ground in reach, that one stays quiet)
      for (const c of bus.cricket) if (!c.placed || Math.hypot(c.x - ear.x, c.z - ear.z) > 45) {
        let ok = false;
        for (let k = 0; k < 10 && !ok; k++) { const a = rnd(0, Math.PI * 2), r = Math.sqrt(rnd(64, 900)); c.x = ear.x + Math.cos(a) * r; c.z = ear.z + Math.sin(a) * r; ok = !opts.dry || opts.dry(c.x, c.z); }
        const y = (opts.ground ? opts.ground(c.x, c.z) : ear.gy) + 0.2, on = ok ? 1 : 0;
        if (c.placed) { c.here.gain.setTargetAtTime(0, t, 0.1); place(c.p, c.x, y, c.z, t + 0.6); c.here.gain.setTargetAtTime(on, t + 0.65, 0.4); }
        else { place(c.p, c.x, y, c.z, t); c.here.gain.setTargetAtTime(on, t, 0.4); }
        c.placed = true;
      }
    }
    spot.water = s.water > 0.01 ? s.waterAt : null;
    if (s.band && s.band !== spot.band) place(bus.bandAt, s.band[0], s.band[1], s.band[2], t);
    spot.band = s.band || null; spot.near = s.near || 0;
    T(bus.river.gain, 0.11 * s.river, 2);
    T(bus.wind.gain, 0.012 + 0.016 * high + 0.006 * gust, 3); T(bus.windF.frequency, 260 + 40 * gust + 90 * high, 3);
    T(bus.leaf.gain, (0.003 + 0.004 * gust) * s.ground * s.trees, 3);
    T(bus.air.gain, 0.018 * Math.min(1, s.speed / 60), 1.5); T(bus.airF.frequency, 220 + 2 * Math.min(60, s.speed), 1.5);
    T(bus.crickets.gain, 0.14 * s.ground, 2);
    T(bus.birds.gain, 1.6 * (0.35 + 0.65 * s.ground) * (0.5 + 0.5 * s.trees), 2);
    T(bus.water.gain, 0.6 * s.water, 2);
    T(bus.band.gain, spot.near, 1.2);
  }

  function start() {
    want = true;
    try { if (!ctx) build(); if (ctx.state === 'suspended' && !opts.ctx) ctx.resume(); } catch { want = false; return false; }
    master.gain.setTargetAtTime(ducked ? 0.08 : 0.9, ctx.currentTime, 2.5);
    if (!timer && !opts.ctx) timer = setInterval(() => { if (ctx.state === 'running') schedule(ctx.currentTime + 1.2); }, 250);
    return true;
  }
  function stop() { want = false; if (ctx) master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3); }
  // duck(true): the valley falls to a whisper under something else that plays, such as the trailer in the theatre
  let ducked = false;
  const duck = (d) => { ducked = d; if (ctx && want) master.gain.setTargetAtTime(d ? 0.08 : 0.9, ctx.currentTime, d ? 0.4 : 1.5); };
  if (!opts.ctx) document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (want) ctx.resume(); });

  // cue('koel' | 'bird' | 'lap' | 'veena', t): bring the next of these forward to time t (for previews)
  const cue = (name, t) => { if (ctx && name in next) next[name] = t; };
  return { start, stop, update, schedule, cue, duck, get on() { return want; }, toggle() { if (want) stop(); else start(); return want; } };
}
