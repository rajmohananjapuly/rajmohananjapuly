// The valley's evening, heard. Everything is made in the browser, with no audio files, and follows the camera.
// It is kept soft and slow, a bed to rest in rather than a show: the river is a low murmur on its bank and
// gone from the hill, and sits on whichever side of the picture the water is; the breeze is a faint, slow
// breath that rises a little on high; crickets and the birds settling for the night belong to the meadow
// and fade as the camera climbs; water laps quietly at the tank, the ponds and the ghats; and in flight the
// air only sighs past. A koel calls now and then from somewhere in the trees. There are no bells, no knocks
// and no sudden sounds (the owner found the temple bell and the hand bell too much). Nothing plays until
// the visitor clicks.
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (l) => l[Math.floor(Math.random() * l.length)];

export function createAmbience(opts = {}) {
  let ctx = null, master = null, verb = null, want = false, timer = null;
  const bus = {}, next = {};
  let pink, brown;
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
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 2.5; comp.attack.value = 0.05; comp.release.value = 0.8;   // only catches a peak: a low threshold would lift the quiet sounds back up
    master.connect(comp); comp.connect(ctx.destination);
    // the open air of the valley: a soft tail, so far sounds sit back among the hills
    const len = Math.floor(ctx.sampleRate * 3.4), ir = ctx.createBuffer(2, len, ctx.sampleRate), on = ctx.sampleRate * 0.03;
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4) * Math.min(1, i / on); }
    verb = ctx.createConvolver(); verb.buffer = ir; chain(verb, gain(0.45), master);

    // the river: a deep wash and a soft murmur over stones, slowly changing, panned to where the water is;
    // everything above 1.6 kHz is taken off, so it never hisses or gushes
    bus.river = gain(0); bus.riverPan = pan(0);
    chain(loopSrc(brown), filt('lowpass', 300), gain(0.9), bus.river);
    const bab = filt('bandpass', 620, 0.7), babg = gain(0.42); lfo(0.07, 90, bab.frequency); lfo(0.05, 0.08, babg.gain); chain(loopSrc(pink), bab, babg, bus.river);
    chain(bus.river, filt('lowpass', 1600, 0.5), bus.riverPan); send(bus.riverPan, 1, 0.15);
    // the breeze, a faint low breath that rises slowly with the gusts, and leaves stirring in the trees
    bus.windF = filt('bandpass', 300, 0.5); bus.wind = gain(0.01); chain(loopSrc(pink, 0.7), bus.windF, filt('lowpass', 700), bus.wind); send(bus.wind, 1, 0.1);
    bus.leaf = gain(0); chain(loopSrc(pink), filt('highpass', 1800), filt('lowpass', 4200), bus.leaf); send(bus.leaf, 0.8, 0.25);
    // the camera in flight: air going past
    bus.airF = filt('lowpass', 300, 0.5); bus.air = gain(0); chain(loopSrc(brown, 1.2), bus.airF, bus.air, master);
    // crickets in the grass, each with its own pitch, pace and place
    bus.crickets = gain(0); send(bus.crickets, 1, 0.3);
    bus.cricket = Array.from({ length: 7 }, () => {
      const o = ctx.createOscillator(), g = gain(0); o.frequency.value = rnd(3900, 5300); chain(o, g, pan(rnd(-0.9, 0.9)), bus.crickets); o.start();
      return { g, t: ctx.currentTime + rnd(0, 2), period: rnd(0.42, 0.9), pulses: pick([2, 3, 3, 4]) };
    });
    // birds and the water: a bus each
    bus.birds = gain(0.5); send(bus.birds, 0.9, 0.5);
    bus.water = gain(0); send(chain(bus.water, filt('lowpass', 1400)), 1, 0.3);
    const t = ctx.currentTime;
    Object.assign(next, { bird: t + 1.5, koel: t + rnd(10, 20), lap: t + 1 });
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
  // water lapping softly at stone: a slow swell and fall, no splash
  function lap(t) {
    const s = ctx.createBufferSource(), g = gain(0.0001); s.buffer = pink;
    env(g, t, rnd(0.03, 0.06), rnd(0.25, 0.45), rnd(0.7, 1.2));
    chain(s, filt('bandpass', rnd(220, 480), 1.1), g, pan(rnd(-0.5, 0.5)), bus.water); s.start(t, rnd(0, 2.5), 1.8);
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
    while (next.koel < until) next.koel = koel(next.koel) + rnd(60, 110);
    while (next.lap < until) { lap(next.lap); next.lap += rnd(1.4, 3); }
  }

  const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // where the camera is, as shares from 0 to 1 (see valley.js): river, water, hill, lamp, ground, trees,
  // their sides of the picture (riverPan, hillPan, lampPan), the gust and the camera's speed in metres a second
  function update(s, t = ctx?.currentTime) {
    if (!ctx) return;
    // every level glides over seconds, so a cut or a gust never jumps
    const T = (param, v, tc = 1.5) => param.setTargetAtTime(v, t, tc), gust = Math.max(0, s.gust), high = 1 - s.ground;
    T(bus.river.gain, 0.11 * s.river, 2); T(bus.riverPan.pan, s.riverPan * 0.6, 2);
    T(bus.wind.gain, 0.012 + 0.016 * high + 0.006 * gust, 3); T(bus.windF.frequency, 260 + 40 * gust + 90 * high, 3);
    T(bus.leaf.gain, (0.003 + 0.004 * gust) * s.ground * s.trees, 3);
    T(bus.air.gain, 0.018 * Math.min(1, s.speed / 60), 1.5); T(bus.airF.frequency, 220 + 2 * Math.min(60, s.speed), 1.5);
    T(bus.crickets.gain, 0.05 * s.ground, 2);
    T(bus.birds.gain, 1.6 * (0.35 + 0.65 * s.ground) * (0.5 + 0.5 * s.trees), 2);
    T(bus.water.gain, 0.6 * s.water, 2);
  }

  function start() {
    want = true;
    try { if (!ctx) build(); if (ctx.state === 'suspended' && !opts.ctx) ctx.resume(); } catch { want = false; return false; }
    master.gain.setTargetAtTime(0.9, ctx.currentTime, 2.5);
    if (!timer && !opts.ctx) timer = setInterval(() => { if (ctx.state === 'running') schedule(ctx.currentTime + 1.2); }, 250);
    return true;
  }
  function stop() { want = false; if (ctx) master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3); }
  if (!opts.ctx) document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (want) ctx.resume(); });

  // cue('koel' | 'bird' | 'lap', t): bring the next of these forward to time t (for previews)
  const cue = (name, t) => { if (ctx && name in next) next[name] = t; };
  return { start, stop, update, schedule, cue, get on() { return want; }, toggle() { if (want) stop(); else start(); return want; } };
}
