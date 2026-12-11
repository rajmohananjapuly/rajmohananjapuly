// The valley's score, made in the browser with no audio files. It is an alaap:
// unhurried, with no beat. A tanpura drone and low strings hold the ground, a
// bansuri sings long notes that slide into one another, a sarod answers it, a
// swarmandal ripples now and then, and a deep drum sounds far away to give it
// scale. The notes are those of raga Bhoopali (Sa Re Ga Pa Dha), so nothing
// ever clashes, and every phrase is made up afresh as it plays.
// It only ever starts from a click or a key press.
const SA = 146.83;                                             // the tonic (D)
const RAGA = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];
const note = (d) => SA * RAGA[((d % 5) + 5) % 5] * Math.pow(2, Math.floor(d / 5));   // step of the raga to pitch
const PADS = [[0, 3, 5], [0, 2, 3], [-1, 2, 5], [0, 3, 7]];     // slow harmonies, all inside the raga
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function createMusic(opts = {}) {
  const LEVEL = opts.level ?? 0.8;                              // the valley plays it lower, under its own sounds
  let ctx = null, master = null, wet = null, tanWave = null, timer = null, want = false, ducked = false;
  const next = { tan: 0, tanI: 0, phrase: 0, pad: 0, n: 0, padI: 0, deg: 8 };
  let fluteWave = null, breath = null;
  let noise = null;
  const level = () => (want ? (ducked ? 0.0001 : LEVEL) : 0.0001);
  const out = (node) => { node.connect(master); node.connect(wet); };

  function build() {
    ctx = opts.ctx || new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.0001;
    const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
    // a long hall: noise that dies away
    const len = Math.floor(ctx.sampleRate * 6.5), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    const hall = ctx.createConvolver(); hall.buffer = buf;
    wet = ctx.createGain(); wet.gain.value = 0.9; wet.connect(hall); hall.connect(master);
    // the buzz of a tanpura string: many overtones, some stronger than others
    const N = 28, re = new Float32Array(N), im = new Float32Array(N);
    for (let n = 1; n < N; n++) im[n] = (1 / n) * (0.55 + 0.45 * Math.abs(Math.sin(n * 1.31)));
    tanWave = ctx.createPeriodicWave(re, im);
    // a bamboo flute: nearly pure, with a little of the octave and twelfth
    fluteWave = ctx.createPeriodicWave(new Float32Array(6), new Float32Array([0, 1, 0.3, 0.11, 0.04, 0.015]));
    breath = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); { const d = breath.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    // a bed of low tone under everything, breathing slowly
    [[SA / 2, 0.05, 0.07], [SA * 0.75, 0.03, 0.05], [SA, 0.024, 0.09], [SA * 2.5, 0.008, 0.04]].forEach(([f, g, rate]) => {
      const o = ctx.createOscillator(), a = ctx.createGain(), l = ctx.createOscillator(), la = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f; a.gain.value = g; l.frequency.value = rate; la.gain.value = g * 0.5;
      l.connect(la); la.connect(a.gain); o.connect(a); out(a); o.start(); l.start();
    });
    // air: a low wind that rises and falls, barely there
    const nb = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), nd = nb.getChannelData(0); let last = 0;
    for (let i = 0; i < nd.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; nd[i] = last * 3.5; }
    const wind = ctx.createBufferSource(), wf = ctx.createBiquadFilter(), wg = ctx.createGain(), wl = ctx.createOscillator(), wla = ctx.createGain();
    wind.buffer = nb; wind.loop = true; wf.type = 'lowpass'; wf.frequency.value = 420; wg.gain.value = 0.05; wl.frequency.value = 0.06; wla.gain.value = 0.03;
    wl.connect(wla); wla.connect(wg.gain); wind.connect(wf); wf.connect(wg); wg.connect(master); wind.start(); wl.start();
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t = ctx.currentTime;
    next.tan = t + 0.3; next.pad = t + 1; next.phrase = t + 5;
  }

  function pluck(f, t) {
    const o = ctx.createOscillator(), a = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.setPeriodicWave(tanWave); o.frequency.value = f;
    lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1100, t + 2); lp.frequency.exponentialRampToValueAtTime(360, t + 7);
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(0.02, t + 0.2); a.gain.exponentialRampToValueAtTime(0.0001, t + 8);
    o.connect(lp); lp.connect(a); out(a); o.start(t); o.stop(t + 8.1);
  }

  const env = (g, t, peak, attack, len) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len); };

  // low strings: a slow swell that takes seconds to arrive and longer to leave
  function pad(chord, t, len) {
    chord.forEach((d, i) => [-6, 5].forEach((cents) => {
      const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), a = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = note(d) * (i === 0 ? 0.5 : 1); o.detune.value = cents;
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(380, t); lp.frequency.linearRampToValueAtTime(900, t + len * 0.5); lp.frequency.linearRampToValueAtTime(380, t + len);
      a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(i === 0 ? 0.013 : 0.008, t + len * 0.45); a.gain.linearRampToValueAtTime(0.0001, t + len);
      o.connect(lp); lp.connect(a); out(a); o.start(t); o.stop(t + len + 0.1);
    }));
  }

  // bansuri: one breath for the whole phrase, the pitch sliding from note to note
  function bansuri(notes, t) {
    const o = ctx.createOscillator(), a = ctx.createGain(), v = ctx.createOscillator(), va = ctx.createGain();
    const n = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), na = ctx.createGain();
    o.setPeriodicWave(fluteWave); n.buffer = breath; n.loop = true; nf.type = 'bandpass'; nf.Q.value = 1.1;
    v.frequency.value = 4.6; v.connect(va); va.connect(o.frequency); va.gain.setValueAtTime(0, t);
    o.frequency.setValueAtTime(notes[0].f * 0.97, t); nf.frequency.setValueAtTime(notes[0].f * 2, t);
    a.gain.setValueAtTime(0.0001, t); na.gain.setValueAtTime(0.0001, t);
    let at = t;
    notes.forEach((nt, i) => {
      const glide = i ? Math.min(0.4, nt.len * 0.3) : 0.25, peak = 0.05 * (nt.vol || 1);
      o.frequency.exponentialRampToValueAtTime(nt.f, at + glide); nf.frequency.exponentialRampToValueAtTime(nt.f * 2, at + glide);
      o.frequency.setValueAtTime(nt.f, at + nt.len);
      a.gain.linearRampToValueAtTime(peak, at + Math.min(0.7, nt.len * 0.4)); a.gain.linearRampToValueAtTime(peak * 0.6, at + nt.len);
      na.gain.linearRampToValueAtTime(peak * 0.16, at + 0.15); na.gain.linearRampToValueAtTime(peak * 0.05, at + nt.len);
      va.gain.setValueAtTime(0, at + glide); va.gain.linearRampToValueAtTime(nt.f * 0.005, at + Math.max(glide + 0.1, nt.len * 0.8));   // the note wavers only once it has settled
      va.gain.linearRampToValueAtTime(0, at + nt.len);
      at += nt.len;
    });
    a.gain.linearRampToValueAtTime(0.0001, at + 1.4); na.gain.linearRampToValueAtTime(0.0001, at + 0.6);
    o.connect(a); n.connect(nf); nf.connect(na); out(a); out(na);
    [o, v, n].forEach((x) => { x.start(t); x.stop(at + 1.5); });
    return at;
  }

  // sarod: a plucked string that bends into the note and rings on
  function sarod(f, from, t, vol) {
    const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), a = ctx.createGain();
    o.setPeriodicWave(tanWave); o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.14);
    lp.type = 'lowpass'; lp.Q.value = 3; lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(500, t + 2.4);
    env(a, t, 0.045 * vol, 0.006, 4.5); o.connect(lp); lp.connect(a); out(a); o.start(t); o.stop(t + 4.6);
  }

  // swarmandal: a ripple up the strings
  function ripple(t) {
    for (let i = 0; i < 9; i++) {
      const o = ctx.createOscillator(), a = ctx.createGain(), at = t + i * 0.085 + Math.random() * 0.015;
      o.type = 'triangle'; o.frequency.value = note(5 + i); env(a, at, 0.009 + i * 0.0008, 0.004, 3.2); o.connect(a); a.connect(wet); o.start(at); o.stop(at + 3.3);
    }
  }

  // a great drum, far off
  function drum(t, vol) {
    const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.setValueAtTime(SA / 2, t); o.frequency.exponentialRampToValueAtTime(SA / 4, t + 0.5);
    env(a, t, 0.11 * vol, 0.012, 2.6); o.connect(a); out(a); o.start(t); o.stop(t + 2.7);
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = noise; f.type = 'lowpass'; f.frequency.value = 260;
    env(g, t, 0.05 * vol, 0.004, 0.25); n.connect(f); f.connect(g); out(g); n.start(t); n.stop(t + 0.3);
  }

  const home = (d) => { const m = ((d % 5) + 5) % 5; return m === 0 || m === 3; };       // Sa or Pa: a place to rest

  // one phrase: the flute sings, or the sarod answers; then silence
  function phrase(n, t) {
    if (n % 4 === 0) { drum(t, 1); if (Math.random() < 0.5) drum(t + 1.1, 0.5); }
    if (n % 3 === 0) ripple(t + 0.4);
    const answer = n % 3 === 2, count = answer ? 4 + Math.floor(Math.random() * 4) : 3 + Math.floor(Math.random() * 3);
    let end = t + 1.2;
    if (answer) {
      let d = next.deg - 5, from = note(d);
      for (let i = 0; i < count; i++) {
        d = Math.max(-2, Math.min(7, d + pick([-2, -1, -1, 1, 1, 2])));
        if (i === count - 1) while (!home(d)) d--;
        sarod(note(d), i ? from * 0.97 : note(d) * 0.94, end, i === count - 1 ? 1 : 0.8); from = note(d);
        end += i === count - 1 ? 3 : pick([0.7, 0.9, 1.4, 1.8]);
      }
      return end + rnd(3, 5);
    }
    const notes = [];
    for (let i = 0; i < count; i++) {
      const last = i === count - 1;
      if (i) next.deg = Math.max(5, Math.min(12, next.deg + pick([-2, -1, -1, 1, 1, 2])));
      if (last) while (!home(next.deg)) next.deg--;
      notes.push({ f: note(next.deg), len: last ? rnd(4, 5.5) : pick([1.3, 1.8, 2.4, 3.2]), vol: last ? 0.9 : rnd(0.8, 1) });
    }
    return bansuri(notes, end) + rnd(4, 7);
  }

  // keep a little music written ahead of the clock
  function schedule(until) {
    if (!ctx || (until === undefined && ctx.state !== 'running')) return;
    const now = ctx.currentTime, ahead = until ?? now + 1.2;
    while (next.tan < ahead) { pluck([SA * 0.75, SA, SA, SA / 2][next.tanI++ % 4], Math.max(next.tan, now)); next.tan += 1.7; }
    while (next.pad < ahead) { pad(PADS[next.padI++ % PADS.length], Math.max(next.pad, now), 22); next.pad += 15; }
    if (next.phrase < ahead) next.phrase = phrase(next.n++, Math.max(next.phrase, now));
  }

  function fade(seconds) { if (master) master.gain.setTargetAtTime(level(), ctx.currentTime, seconds / 3); }
  function start() {
    want = true;
    try { if (!ctx) build(); if (!opts.ctx) ctx.resume(); } catch { want = false; return false; }
    fade(3);
    if (!timer && !opts.ctx) timer = setInterval(schedule, 300);
    return true;
  }
  function stop() { want = false; fade(1); }

  if (!opts.ctx) document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (want) ctx.resume(); });

  return {
    start, stop, schedule,
    get on() { return want; },
    toggle() { if (want) stop(); else start(); return want; },
    // step back while a film plays with its own sound
    duck(b) { ducked = b; if (ctx) fade(1); },
  };
}
