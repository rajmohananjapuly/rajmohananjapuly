// The valley's score, made in the browser with no audio files. It is written in
// the manner of 1970s Hindi film music (the Kalyanji-Anandji sound) without
// quoting any song: a gentle keherwa on tabla, a walking bass, warm strings on
// simple chords, a singing reed lead that slides between notes, and a
// vibraphone that answers it. Every tune is made up afresh as it plays.
// It only ever starts from a click or a key press.
const SA = 146.83;                                             // the tonic (D)
const MAJOR = [1, 9 / 8, 5 / 4, 4 / 3, 3 / 2, 5 / 3, 15 / 8];
const note = (d) => SA * MAJOR[((d % 7) + 7) % 7] * Math.pow(2, Math.floor(d / 7));   // scale degree to pitch
const CHORDS = [[0, 2, 4], [0, 2, 4], [5, 7, 9], [5, 7, 9], [3, 5, 7], [4, 6, 8], [0, 2, 4], [0, 2, 4]];   // I I vi vi IV V I I, a bar each
const STEP = 60 / 88 / 2;                                    // an eighth note at an easy 88
// keherwa: dha ge na ti | na ka dhi na  (low drum, high drum, loudness)
const TAAL = [[1, 1, 1], [1, 0, 0.5], [0, 1, 0.8], [0, 1, 0.5], [0, 1, 0.8], [0, 0, 0.35], [1, 1, 0.9], [0, 1, 0.7]];

export function createMusic() {
  let ctx = null, master = null, wet = null, tanWave = null, timer = null, want = false, ducked = false;
  const next = { tan: 0, tanI: 0, step: 0, n: 0, deg: 9, hold: 0, last: 0 };
  let noise = null;
  const level = () => (want ? (ducked ? 0.0001 : 0.8) : 0.0001);
  const out = (node) => { node.connect(master); node.connect(wet); };

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.0001;
    const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
    // a long hall: noise that dies away
    const len = Math.floor(ctx.sampleRate * 4.5), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
    const hall = ctx.createConvolver(); hall.buffer = buf;
    wet = ctx.createGain(); wet.gain.value = 0.7; wet.connect(hall); hall.connect(master);
    // the buzz of a tanpura string: many overtones, some stronger than others
    const N = 28, re = new Float32Array(N), im = new Float32Array(N);
    for (let n = 1; n < N; n++) im[n] = (1 / n) * (0.55 + 0.45 * Math.abs(Math.sin(n * 1.31)));
    tanWave = ctx.createPeriodicWave(re, im);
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
    next.tan = t + 0.3; next.step = t + 3;
  }

  function pluck(f, t) {
    const o = ctx.createOscillator(), a = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.setPeriodicWave(tanWave); o.frequency.value = f;
    lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1100, t + 2); lp.frequency.exponentialRampToValueAtTime(360, t + 7);
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(0.02, t + 0.2); a.gain.exponentialRampToValueAtTime(0.0001, t + 8);
    o.connect(lp); lp.connect(a); out(a); o.start(t); o.stop(t + 8.1);
  }

  const env = (g, t, peak, attack, len) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len); };

  // tabla: the bayan is a low thump that bends, the dayan a short ringing tap on Sa
  function tabla(low, high, vol, t) {
    if (low) { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(64, t + 0.16); env(a, t, 0.085 * vol, 0.006, 0.34); o.connect(a); out(a); o.start(t); o.stop(t + 0.4); }
    if (high) { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = 'triangle'; o.frequency.value = SA * 2; env(a, t, 0.03 * vol, 0.003, 0.16); o.connect(a); out(a); o.start(t); o.stop(t + 0.2); }
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain(); n.buffer = noise; f.type = 'bandpass'; f.frequency.value = high ? 2600 : 900; f.Q.value = 1.2;
    env(a, t, 0.012 * vol, 0.002, 0.05); n.connect(f); f.connect(a); out(a); n.start(t); n.stop(t + 0.08);
  }

  function bass(f, t, len) {
    const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), a = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 420;
    env(a, t, 0.085, 0.02, len); o.connect(lp); lp.connect(a); a.connect(master); o.start(t); o.stop(t + len + 0.05);
  }

  // strings: a few slightly detuned voices per note, swelling in and out over the bar
  function strings(chord, t, len) {
    chord.forEach((d) => [-5, 6].forEach((cents) => {
      const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), a = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = note(d + 7); o.detune.value = cents; lp.type = 'lowpass'; lp.frequency.value = 1300;
      a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(0.0085, t + len * 0.4); a.gain.linearRampToValueAtTime(0.0001, t + len + 0.6);
      o.connect(lp); lp.connect(a); out(a); o.start(t); o.stop(t + len + 0.7);
    }));
  }

  // the lead: a reedy, singing voice that slides up to each note and wavers as it holds
  function lead(f, from, t, len) {
    const o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), a = ctx.createGain(), v = ctx.createOscillator(), va = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.09);
    bp.type = 'peaking'; bp.frequency.value = 1150; bp.Q.value = 1.4; bp.gain.value = 9; lp.type = 'lowpass'; lp.frequency.value = 2400;
    v.frequency.value = 5.4; va.gain.setValueAtTime(0, t); va.gain.linearRampToValueAtTime(f * 0.007, t + Math.min(0.5, len));
    v.connect(va); va.connect(o.frequency);
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(0.03, t + 0.05); a.gain.setValueAtTime(0.03, t + Math.max(0.06, len - 0.05)); a.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.25);
    o.connect(bp); bp.connect(lp); lp.connect(a); out(a); [o, v].forEach((x) => { x.start(t); x.stop(t + len + 0.3); });
  }

  function vibes(f, t) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), a = ctx.createGain(), a2 = ctx.createGain(); o.frequency.value = f; o2.frequency.value = f * 4; a2.gain.value = 0.18;
    env(a, t, 0.022, 0.004, 1.6); o.connect(a); o2.connect(a2); a2.connect(a); out(a); [o, o2].forEach((x) => { x.start(t); x.stop(t + 1.7); });
  }

  // one eighth note of the arrangement
  function step(n, t) {
    const bar = Math.floor(n / 8), beat = n % 8, chord = CHORDS[bar % 8], phrase = Math.floor(bar / 2) % 2 === 0;   // the lead sings two bars, the vibraphone answers for two
    const [lo, hi, vol] = TAAL[beat]; tabla(lo, hi, vol, t);
    if (beat === 0) { strings(chord, t, STEP * 8); bass(note(chord[0] - 7), t, STEP * 3); }
    if (beat === 3) bass(note(chord[2] - 7), t, STEP * 1.5);
    if (beat === 4) bass(note(chord[0] - 7), t, STEP * 2.5);
    if (phrase) {
      if (n >= next.hold) {
        const end = bar % 2 === 1 && beat >= 5, from = note(next.deg);
        if (end) next.deg = chord[0] + 7;                                   // come home to the root of the chord
        else if (beat % 4 === 0) next.deg = chord.map((d) => d + 7).reduce((b, d) => (Math.abs(d - next.deg) < Math.abs(b - next.deg) ? d : b)) + (Math.random() < 0.3 ? 2 : 0);
        else next.deg = Math.max(6, Math.min(15, next.deg + [-1, -1, 1, 1, 2, -2][Math.floor(Math.random() * 6)]));
        const len = end ? 8 - beat : [1, 1, 2, 2, 3][Math.floor(Math.random() * 5)];
        if (Math.random() < 0.88 || end) lead(note(next.deg), from, t, len * STEP * 0.95);
        next.hold = n + len;
      }
    } else if (beat % 2 === 0 || Math.random() < 0.3) vibes(note(chord[(beat >> 1) % 3] + 14 + (beat === 6 ? 2 : 0)), t);
  }

  // keep a little music written ahead of the clock
  function schedule() {
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime, ahead = now + 1.2;
    while (next.tan < ahead) { pluck([SA * 0.75, SA, SA, SA / 2][next.tanI++ % 4], Math.max(next.tan, now)); next.tan += STEP * 8; }
    if (next.step < now - 0.5) next.step = now + 0.1;              // after a pause, pick the beat up from now
    while (next.step < ahead) { step(next.n++, next.step); next.step += STEP; }
  }

  function fade(seconds) { if (master) master.gain.setTargetAtTime(level(), ctx.currentTime, seconds / 3); }
  function start() {
    want = true;
    try { if (!ctx) build(); ctx.resume(); } catch { want = false; return false; }
    fade(3);
    if (!timer) timer = setInterval(schedule, 300);
    return true;
  }
  function stop() { want = false; fade(1); }

  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (want) ctx.resume(); });

  return {
    start, stop,
    get on() { return want; },
    toggle() { if (want) stop(); else start(); return want; },
    // step back while a film plays with its own sound
    duck(b) { ducked = b; if (ctx) fade(1); },
  };
}
