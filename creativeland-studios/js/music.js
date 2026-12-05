// The valley's score, made in the browser with no audio files. Soothing and
// devotional, in the spirit of the Krishnavataram album without quoting it:
// a soft tanpura, a slow bansuri (Krishna's flute) in a sweet five-note raga
// (Bhupali), and a swarmandal's harp-like ripple now and then.
// It only ever starts from a click or a key press.
const SA = 146.83;                                             // the tonic (D)
const SCALE = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3];    // Sa Re Ga Pa Dha, over two octaves
const REST = [3, 5, 8];                                     // phrases come to rest on Sa or Pa

export function createMusic() {
  let ctx = null, master = null, wet = null, tanWave = null, timer = null, want = false, ducked = false;
  const next = { tan: 0, tanI: 0, flute: 0, deg: 5, bell: 0 };
  const level = () => (want ? (ducked ? 0.0001 : 0.5) : 0.0001);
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
    const t = ctx.currentTime;
    next.tan = t + 0.3; next.flute = t + 6; next.bell = t + 16;
  }

  function pluck(f, t) {
    const o = ctx.createOscillator(), a = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.setPeriodicWave(tanWave); o.frequency.value = f;
    lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1100, t + 2); lp.frequency.exponentialRampToValueAtTime(360, t + 7);
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(0.036, t + 0.2); a.gain.exponentialRampToValueAtTime(0.0001, t + 8);
    o.connect(lp); lp.connect(a); out(a); o.start(t); o.stop(t + 8.1);
  }

  function flute(f, from, t, dur) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), a = ctx.createGain(), a2 = ctx.createGain(), v = ctx.createOscillator(), va = ctx.createGain();
    o.type = 'sine'; o2.type = 'sine'; a2.gain.value = 0.1;
    [o, o2].forEach((x, i) => { const k = i + 1; x.frequency.setValueAtTime(from * k, t); x.frequency.exponentialRampToValueAtTime(f * k, t + 0.45); });
    v.frequency.value = 4.2; va.gain.setValueAtTime(0, t); va.gain.linearRampToValueAtTime(f * 0.005, t + Math.min(1, dur * 0.6));
    v.connect(va); va.connect(o.frequency);
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(0.045, t + 1); a.gain.setValueAtTime(0.045, t + dur - 0.2); a.gain.exponentialRampToValueAtTime(0.0001, t + dur + 1.4);
    o.connect(a); o2.connect(a2); a2.connect(a); out(a);
    [o, o2, v].forEach((x) => { x.start(t); x.stop(t + dur + 1.5); });
  }

  // a swarmandal: a soft ripple up the raga
  function bell(t) {
    const up = Math.random() < 0.7, n = 9;
    for (let i = 0; i < n; i++) {
      const deg = up ? i : n - 1 - i, at = t + i * 0.2, o = ctx.createOscillator(), a = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = SA * 2 * SCALE[deg];
      a.gain.setValueAtTime(0.0001, at); a.gain.exponentialRampToValueAtTime(0.01, at + 0.03); a.gain.exponentialRampToValueAtTime(0.0001, at + 3.5);
      o.connect(a); out(a); o.start(at); o.stop(at + 3.6);
    }
  }

  // keep a little music written ahead of the clock
  function schedule() {
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime, ahead = now + 1.2;
    while (next.tan < ahead) { pluck([SA * 0.75, SA, SA, SA / 2][next.tanI++ % 4], Math.max(next.tan, now)); next.tan += 3.4; }
    if (next.flute < ahead) {
      let t = Math.max(next.flute, now); const n = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const from = SA * SCALE[next.deg];
        if (i === n - 1) next.deg = REST.reduce((b, d) => (Math.abs(d - next.deg) < Math.abs(b - next.deg) ? d : b), REST[0]);
        else next.deg = Math.max(3, Math.min(SCALE.length - 1, next.deg + [-1, -1, 1, 1, -2, 2, 1, -1][Math.floor(Math.random() * 8)]));
        const dur = i === n - 1 ? 6 : 2.6 + Math.random() * 2.4;
        flute(SA * SCALE[next.deg], from, t, dur); t += dur;
      }
      next.flute = t + 9 + Math.random() * 9;
    }
    if (next.bell < ahead) { bell(Math.max(next.bell, now)); next.bell += 40 + Math.random() * 30; }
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
