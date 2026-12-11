// The valley's evening, heard. Everything is made in the browser, with no audio files, and follows the camera:
// the river is loud on its bank and faint from the hill, and sits on whichever side of the picture the water
// is; the breeze swells with the same gusts that move the trees and grows on high; crickets and the birds
// settling for the night belong to the meadow and fade as the camera climbs; the hill temple's great bell
// rings now and then and carries across the whole valley, muffled with distance; a small hand bell rings
// at the koothambalam's lamp; water laps at the tank, the ponds and the ghats; and in flight the air rushes
// past. A koel calls from somewhere in the trees. Nothing plays until the visitor clicks.
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (l) => l[Math.floor(Math.random() * l.length)];

export function createAmbience(opts = {}) {
  let ctx = null, master = null, verb = null, want = false, timer = null;
  const bus = {}, next = {};
  let white, pink, brown;
  const gain = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const filt = (type, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const pan = (v) => { const p = ctx.createStereoPanner(); p.pan.value = v; return p; };
  const chain = (...n) => { for (let i = 1; i < n.length; i++) n[i - 1].connect(n[i]); return n[n.length - 1]; };
  const loopSrc = (buf, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.start(0, Math.random() * buf.duration); return s; };
  const lfo = (rate, depth, param) => { const o = ctx.createOscillator(), g = gain(depth); o.frequency.value = rate; o.connect(g); g.connect(param); o.start(); return o; };
  const env = (g, t, peak, a, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const send = (node, dry, wet) => { const d = gain(dry), w = gain(wet); node.connect(d); d.connect(master); node.connect(w); w.connect(verb); };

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
    white = make((m) => Float32Array.from({ length: m }, () => Math.random() * 2 - 1), 1);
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

  function build() {
    ctx = opts.ctx || new (window.AudioContext || window.webkitAudioContext)();
    noises();
    master = gain(0.0001);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3;
    master.connect(comp); comp.connect(ctx.destination);
    // the open air of the valley: a soft tail, so far sounds sit back among the hills
    const len = Math.floor(ctx.sampleRate * 3.4), ir = ctx.createBuffer(2, len, ctx.sampleRate), on = ctx.sampleRate * 0.03;
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4) * Math.min(1, i / on); }
    verb = ctx.createConvolver(); verb.buffer = ir; chain(verb, gain(0.45), master);

    // the river: a deep wash, the babble over stones, and bright glints, panned to where the water is
    bus.river = gain(0); bus.riverPan = pan(0);
    chain(loopSrc(brown), filt('lowpass', 420), gain(0.9), bus.river);
    const bab = filt('bandpass', 900, 0.9); lfo(0.23, 260, bab.frequency); chain(loopSrc(pink), bab, gain(1.3), bus.river);
    const gl = filt('bandpass', 2800, 2.5), glg = gain(0.2); lfo(0.71, 700, gl.frequency); lfo(1.3, 0.14, glg.gain); chain(loopSrc(pink, 1.13), gl, glg, bus.river);
    chain(bus.river, bus.riverPan); send(bus.riverPan, 1, 0.12);
    // the breeze, swelling with each gust, and leaves stirring in the trees
    bus.windF = filt('bandpass', 380, 0.6); bus.wind = gain(0.02); chain(loopSrc(pink, 0.7), bus.windF, bus.wind); send(bus.wind, 1, 0.1);
    bus.leaf = gain(0); chain(loopSrc(white), filt('highpass', 2600), filt('lowpass', 7000), bus.leaf); send(bus.leaf, 0.8, 0.25);
    // the camera in flight: air going past
    bus.airF = filt('bandpass', 500, 0.5); bus.air = gain(0); chain(loopSrc(pink, 1.4), bus.airF, bus.air, master);
    // crickets in the grass, each with its own pitch, pace and place
    bus.crickets = gain(0); send(bus.crickets, 1, 0.3);
    bus.cricket = Array.from({ length: 7 }, () => {
      const o = ctx.createOscillator(), g = gain(0); o.frequency.value = rnd(3900, 5300); chain(o, g, pan(rnd(-0.9, 0.9)), bus.crickets); o.start();
      return { g, t: ctx.currentTime + rnd(0, 2), period: rnd(0.42, 0.9), pulses: pick([2, 3, 3, 4]) };
    });
    // birds, the bells and the water: a bus each
    bus.birds = gain(0.5); send(bus.birds, 0.9, 0.5);
    bus.bell = gain(0.2); bus.bellF = filt('lowpass', 2500); bus.bellPan = pan(0); chain(bus.bell, bus.bellF, bus.bellPan); send(bus.bellPan, 0.7, 0.8);
    bus.water = gain(0); send(bus.water, 1, 0.3);
    bus.aarti = gain(0); bus.aartiPan = pan(0); chain(bus.aarti, bus.aartiPan); send(bus.aartiPan, 0.9, 0.6);
    const t = ctx.currentTime;
    Object.assign(next, { bird: t + 1.5, koel: t + rnd(7, 14), bell: t + rnd(4, 9), lap: t + 1, aarti: t + rnd(6, 12) });
  }

  // one oscillator, swept from f0 to f1 under a quick envelope
  function tone(dest, t, f0, f1, dur, peak, p = 0, type = 'sine') {
    const o = ctx.createOscillator(), g = gain(0.0001); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.85);
    env(g, t, peak, Math.min(0.012, dur * 0.2), dur); chain(o, g, pan(p), dest); o.start(t); o.stop(t + dur + 0.05);
  }
  // birds settling for the night: sparrow chips, a bulbul's few bright notes, a myna's whistle
  function birdPhrase(t) {
    const p = rnd(-0.9, 0.9), far = rnd(0.25, 1), kind = Math.random();
    if (kind < 0.45) {                                              // chips
      let at = t; const f = rnd(3600, 5200);
      for (let i = 0, n = 3 + Math.floor(rnd(0, 5)); i < n; i++) { tone(bus.birds, at, f * rnd(0.95, 1.05), f * rnd(0.68, 0.82), rnd(0.04, 0.07), 0.03 * far, p); at += rnd(0.08, 0.17); }
      return at;
    }
    if (kind < 0.8) {                                               // a little tune, sliding from note to note
      const o = ctx.createOscillator(), g = gain(0.0001); let at = t, f = rnd(1500, 2400);
      o.frequency.setValueAtTime(f, t);
      for (let i = 0, n = 3 + Math.floor(rnd(0, 3)); i < n; i++) {
        const len = rnd(0.1, 0.22); f = Math.min(3400, Math.max(1200, f * pick([0.8, 0.9, 1.12, 1.25, 1.33])));
        o.frequency.exponentialRampToValueAtTime(f, at + len * 0.4);
        g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.028 * far, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
        at += len + rnd(0.02, 0.08);
      }
      chain(o, g, pan(p), bus.birds); o.start(t); o.stop(at + 0.1);
      return at;
    }
    const f = rnd(1800, 2600);                                       // a whistle that rises and falls
    tone(bus.birds, t, f, f * 1.35, 0.22, 0.025 * far, p); tone(bus.birds, t + 0.26, f * 1.3, f * 0.85, 0.3, 0.022 * far, p);
    return t + 0.6;
  }
  // the koel: its rising two-note call, repeated, a little higher each time
  function koel(t) {
    const p = rnd(-0.8, 0.8), n = 3 + Math.floor(rnd(0, 4)); let f = rnd(560, 650), at = t;
    for (let i = 0; i < n; i++) {
      const o = ctx.createOscillator(), g = gain(0.0001);
      o.frequency.setValueAtTime(f, at); o.frequency.setValueAtTime(f * 1.02, at + 0.16); o.frequency.exponentialRampToValueAtTime(f * 1.48, at + 0.3);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.03, at + 0.03); g.gain.setValueAtTime(0.026, at + 0.15);
      g.gain.exponentialRampToValueAtTime(0.008, at + 0.18); g.gain.exponentialRampToValueAtTime(0.034, at + 0.24); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.52);
      chain(o, g, pan(p), bus.birds); o.start(at); o.stop(at + 0.6);
      at += 0.62 + rnd(0, 0.1); f *= 1.045;
    }
    return at;
  }
  // a great bronze bell: its partials sit at bell, not string, ratios, and the low ones ring longest
  const BELL = [[0.5, 0.9, 7], [1, 0.75, 5.5], [1.19, 0.45, 3.8], [1.5, 0.3, 3], [2, 0.42, 2.6], [2.52, 0.18, 1.9], [2.66, 0.16, 1.6], [3.01, 0.12, 1.2], [4.08, 0.06, 0.8]];
  function bell(dest, t, f, vol) {
    for (const [r, a, d] of BELL) for (const k of [1, 1.0018]) {
      const o = ctx.createOscillator(), g = gain(0.0001); o.frequency.value = f * r * k;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a * vol * 0.17, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      chain(o, g, dest); o.start(t); o.stop(t + d + 0.05);
    }
    const s = ctx.createBufferSource(), g = gain(0.0001); s.buffer = white; env(g, t, vol * 0.1, 0.002, 0.04);   // the clapper's knock
    chain(s, filt('bandpass', f * 6, 1.5), g, dest); s.start(t, rnd(0, 3), 0.08);
  }
  // water lapping at stone, and now and then a drop
  function lap(t) {
    const s = ctx.createBufferSource(), g = gain(0.0001); s.buffer = white;
    env(g, t, rnd(0.06, 0.14), rnd(0.06, 0.14), rnd(0.25, 0.5));
    chain(s, filt('bandpass', rnd(260, 720), 1.3), g, pan(rnd(-0.6, 0.6)), bus.water); s.start(t, rnd(0, 3), 0.8);
    if (Math.random() < 0.3) tone(bus.water, t + rnd(0.1, 0.4), rnd(900, 1300), rnd(1700, 2600), 0.06, 0.035, rnd(-0.6, 0.6));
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
    while (next.bird < until) next.bird = birdPhrase(next.bird) + rnd(0.4, 3.2);
    while (next.koel < until) next.koel = koel(next.koel) + rnd(28, 55);
    while (next.bell < until) {                                     // the temple bell: a few strokes, then a long quiet
      let at = next.bell; const f = rnd(380, 400);
      for (let i = 0, n = 3 + Math.floor(rnd(0, 4)); i < n; i++) { bell(bus.bell, at, f, i ? 0.8 : 1); at += rnd(1.2, 1.5); }
      next.bell = at + rnd(35, 70);
    }
    while (next.aarti < until) {                                    // the hand bell at the lamp, rung quickly for a few seconds
      let at = next.aarti; const f = rnd(1900, 2300), end = at + rnd(3, 5);
      while (at < end) { bell(bus.aarti, at, f, 0.25); at += rnd(0.13, 0.17); }
      next.aarti = end + rnd(25, 45);
    }
    while (next.lap < until) { lap(next.lap); next.lap += rnd(0.5, 2); }
  }

  const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // where the camera is, as shares from 0 to 1 (see valley.js): river, water, hill, lamp, ground, trees,
  // their sides of the picture (riverPan, hillPan, lampPan), the gust and the camera's speed in metres a second
  function update(s, t = ctx?.currentTime) {
    if (!ctx) return;
    const T = (param, v, tc = 0.4) => param.setTargetAtTime(v, t, tc), gust = Math.max(0, s.gust), high = 1 - s.ground;
    T(bus.river.gain, 0.32 * s.river); T(bus.riverPan.pan, s.riverPan * 0.8);
    T(bus.wind.gain, 0.05 + 0.05 * high + 0.03 * gust, 0.6); T(bus.windF.frequency, 320 + 160 * gust + 260 * high, 0.6);
    T(bus.leaf.gain, (0.008 + 0.02 * gust) * s.ground * s.trees, 0.5);
    T(bus.air.gain, 0.09 * Math.min(1, s.speed / 45), 0.3); T(bus.airF.frequency, 350 + 10 * Math.min(60, s.speed), 0.3);
    T(bus.crickets.gain, 0.12 * s.ground, 1);
    T(bus.birds.gain, 3 * (0.35 + 0.65 * s.ground) * (0.5 + 0.5 * s.trees), 1);
    T(bus.bell.gain, 0.2 + 0.8 * s.hill, 0.8); T(bus.bellF.frequency, 700 + 5500 * s.hill ** 1.5, 0.8); T(bus.bellPan.pan, s.hillPan * 0.7, 0.8);
    T(bus.water.gain, s.water, 0.5);
    T(bus.aarti.gain, 0.4 * s.lamp, 0.5); T(bus.aartiPan.pan, (s.lampPan ?? 0) * 0.7, 0.5);
  }

  function start() {
    want = true;
    try { if (!ctx) build(); if (ctx.state === 'suspended' && !opts.ctx) ctx.resume(); } catch { want = false; return false; }
    master.gain.setTargetAtTime(1.4, ctx.currentTime, 1.2);
    if (!timer && !opts.ctx) timer = setInterval(() => { if (ctx.state === 'running') schedule(ctx.currentTime + 1.2); }, 250);
    return true;
  }
  function stop() { want = false; if (ctx) master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3); }
  if (!opts.ctx) document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (want) ctx.resume(); });

  // cue('koel' | 'bell' | 'aarti' | 'bird' | 'lap', t): bring the next of these forward to time t (for previews)
  const cue = (name, t) => { if (ctx && name in next) next[name] = t; };
  return { start, stop, update, schedule, cue, get on() { return want; }, toggle() { if (want) stop(); else start(); return want; } };
}
