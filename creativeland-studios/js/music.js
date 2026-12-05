// The valley's score, made in the browser with no audio files: a tanpura drone,
// a slow bansuri line in raga Shivaranjani, and a temple bell now and then.
// It only ever starts from a click or a key press.
const SA = 146.83;                                             // the tonic (D)
const SCALE = [1, 9 / 8, 6 / 5, 3 / 2, 5 / 3, 2, 9 / 4, 12 / 5, 3];   // Sa Re ga Pa Dha, over two octaves
const REST = [0, 3, 5, 8];                                     // phrases come to rest on Sa or Pa

export function createMusic() {
  let ctx = null, master = null, wet = null, tanWave = null, timer = null, want = false, ducked = false;
  const next = { tan: 0, tanI: 0, flute: 0, deg: 5, bell: 0 };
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
    wet = ctx.createGain(); wet.gain.value = 0.55; wet.connect(hall); hall.connect(master);
    // the buzz of a tanpura string: many overtones, some stronger than others
    const N = 28, re = new Float32Array(N), im = new Float32Array(N);
    for (let n = 1; n < N; n++) im[n] = (1 / n) * (0.55 + 0.45 * Math.abs(Math.sin(n * 1.31)));
    tanWave = ctx.createPeriodicWave(re, im);
    // a bed of low tone under everything, breathing slowly
    [[SA / 2, 0.05, 0.07], [SA * 0.75, 0.028, 0.05], [SA, 0.022, 0.09]].forEach(([f, g, rate]) => {
      const o = ctx.createOscillator(), a = ctx.createGain(), l = ctx.createOscillator(), la = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f; a.gain.value = g; l.frequency.value = rate; la.gain.value = g * 0.5;
      l.connect(la); la.connect(a.gain); o.connect(a); out(a); o.start(); l.start();
    });
    const t = ctx.currentTime;
    next.tan = t + 0.3; next.flute = t + 5; next.bell = t + 14;
  }

  function pluck(f, t) {
    const o = ctx.createOscillator(), a = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.setPeriodicWave(tanWave); o.frequency.value = f;
    lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime(700, t); lp.frequency.linearRampToValueAtTime(2600, t + 1.2); lp.frequency.exponentialRampToValueAtTime(420, t + 6);
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(0.085, t + 0.05); a.gain.exponentialRampToValueAtTime(0.0001, t + 6.5);
    o.connect(lp); lp.connect(a); out(a); o.start(t); o.stop(t + 6.6);
  }

  function flute(f, from, t, dur) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), a = ctx.createGain(), a2 = ctx.createGain(), v = ctx.createOscillator(), va = ctx.createGain();
    o.type = 'sine'; o2.type = 'triangle'; a2.gain.value = 0.16;
    [o, o2].forEach((x, i) => { const k = i + 1; x.frequency.setValueAtTime(from * k, t); x.frequency.exponentialRampToValueAtTime(f * k, t + 0.22); });
    v.frequency.value = 4.8; va.gain.setValueAtTime(0, t); va.gain.linearRampToValueAtTime(f * 0.007, t + Math.min(1, dur * 0.6));
    v.connect(va); va.connect(o.frequency);
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(0.075, t + 0.3); a.gain.setValueAtTime(0.075, t + dur - 0.2); a.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.7);
    o.connect(a); o2.connect(a2); a2.connect(a); out(a);
    [o, o2, v].forEach((x) => { x.start(t); x.stop(t + dur + 0.8); });
  }

  function bell(t) {
    [[1, 1], [2.01, 0.6], [2.74, 0.45], [4.1, 0.25], [5.43, 0.15]].forEach(([r, g]) => {
      const o = ctx.createOscillator(), a = ctx.createGain(); o.type = 'sine'; o.frequency.value = SA * 4 * r;
      a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(0.03 * g, t + 0.01); a.gain.exponentialRampToValueAtTime(0.0001, t + 7 / Math.sqrt(r));
      o.connect(a); out(a); o.start(t); o.stop(t + 7.2);
    });
  }

  // keep a little music written ahead of the clock
  function schedule() {
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime, ahead = now + 1.2;
    while (next.tan < ahead) { pluck([SA * 0.75, SA, SA, SA / 2][next.tanI++ % 4], Math.max(next.tan, now)); next.tan += 1.75; }
    if (next.flute < ahead) {
      let t = Math.max(next.flute, now); const n = 3 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) {
        const from = SA * 2 * SCALE[next.deg];
        if (i === n - 1) next.deg = REST.reduce((b, d) => (Math.abs(d - next.deg) < Math.abs(b - next.deg) ? d : b), REST[0]);
        else next.deg = Math.max(0, Math.min(SCALE.length - 1, next.deg + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]));
        const dur = i === n - 1 ? 3.4 : 1.1 + Math.random() * 1.7;
        flute(SA * 2 * SCALE[next.deg], from, t, dur); t += dur;
      }
      next.flute = t + 5 + Math.random() * 6;
    }
    if (next.bell < ahead) { bell(Math.max(next.bell, now)); next.bell += 30 + Math.random() * 25; }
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
