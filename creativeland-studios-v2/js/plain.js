// The plain version of the site: every stop as a picture and its words, no 3D. Shown on request
// (?plain=1) and by itself where 3D graphics are not available. Reads the same content.json.
window.showPlain = function (why) {
  if (document.body.classList.contains('is-plain')) return;
  document.body.classList.add('is-plain'); document.body.classList.remove('is-loading', 'is-intro');
  window.__ident?.done(true);
  const root = document.getElementById('plain'); root.hidden = false;
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const logo = el('img', null, 'logo'); logo.src = 'media/logo.png'; logo.alt = 'Creativeland Studios Entertainment'; logo.width = 900; logo.height = 178;
  const h1 = el('h1'); h1.style.margin = '0'; h1.append(logo); root.append(h1);
  const note = el('p', why === 'no3d' ? 'This device cannot show the 3D valley, so here is the plain version. ' : 'This is the plain version, without 3D. ', 'note');
  if (why !== 'no3d') { const a = el('a', 'Open the 3D valley'); a.href = location.pathname; note.append(a); }
  root.append(note);
  fetch('content.json').then((r) => r.json()).then((d) => {
    root.append(el('p', d.site.intro, 'intro'));
    d.stops.forEach((c, i) => {
      const art = el('article'), img = el('img'); img.loading = i ? 'lazy' : 'eager'; img.alt = ''; img.src = 'draft/ref/' + (i + 1) + '.jpg';   // how to load, then what: set after, lazy never took; the first is in view at once
      art.append(img, el('h2', c.title), el('p', c.lead, 'lead'));
      const list = (rows, a, b) => { const dl = el('dl'); for (const r of rows) { if (!r[b]) continue; const w = el('div'); w.append(el('dt', r[a]), el('dd', r[b])); dl.append(w); } if (dl.children.length) art.append(dl); };
      if (c.items && c.items.length) list(c.items, 'label', 'text');
      for (const n of c.notes || []) art.append(el('p', n));
      if (c.signName) art.append(el('p', c.signName + ', ' + (c.signTitle || '')));
      if (c.showing) art.append(el('p', 'Now showing: ' + c.showing));
      if (c.film && c.film.length) list(c.film, 'label', 'value');
      if (c.rows && c.rows.length) list(c.rows, 'label', 'value');
      root.append(art);
    });
    root.append(el('footer', '© ' + new Date().getFullYear() + ' ' + d.site.name));
  }).catch(() => root.append(el('p', 'The text could not be loaded. Please try again.', 'note')));
};
// The opening: the studio's logo film plays over the title screen while the valley loads behind it, muted (as a
// browser asks), with Sound on and Skip. It plays once a visit, not for a visitor who has asked for less motion, and
// gives way at once if it cannot play or stalls before it starts. When it ends, the title screen is there, its bar
// showing how far the valley has come and Enter as soon as it is ready.
(function ident() {
  const wrap = document.getElementById('ident'), v = document.getElementById('ident-film'), intro = document.getElementById('intro');
  if (!wrap) return;
  let seen = false; try { seen = sessionStorage.getItem('cl-ident') === '1'; } catch (e) { /* private mode */ }
  const q = new URLSearchParams(location.search);
  if (seen || q.get('intro') === '0' || q.get('plain') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches) { wrap.remove(); return; }
  if (intro) intro.inert = true;
  let gone = false;
  const done = (now) => {
    if (gone) return; gone = true;
    try { sessionStorage.setItem('cl-ident', '1'); } catch (e) { /* private mode */ }
    wrap.classList.add('is-gone'); v.pause(); if (intro) intro.inert = false;
    setTimeout(() => wrap.remove(), now === true ? 0 : 900);
    const en = document.getElementById('enter'); if (en && !en.disabled) en.focus();
    removeEventListener('keydown', key);
  };
  const key = (e) => { if (e.key === 'Escape') done(); };
  addEventListener('keydown', key);
  window.__ident = { done, video: v };
  v.src = Math.min(screen.width, screen.height) < 600 ? 'media/logo-1280.mp4' : 'media/logo.mp4';
  v.addEventListener('ended', done); v.addEventListener('error', done);
  document.getElementById('ident-skip').addEventListener('click', done);
  const snd = document.getElementById('ident-sound');
  snd.addEventListener('click', () => { v.muted = !v.muted; snd.textContent = v.muted ? 'Sound on' : 'Sound off'; snd.setAttribute('aria-pressed', String(!v.muted)); if (v.paused) v.play().catch(() => {}); });
  const p = v.play(); if (p) p.catch(() => done(true));
  setTimeout(() => { if (!gone && v.currentTime === 0) done(); }, 8000);          // never keep a visitor waiting on a film that will not start
})();
// Start: the plain version on request, otherwise the 3D valley, falling back to plain if it cannot run.
if (new URLSearchParams(location.search).get('plain') === '1') window.showPlain('asked');
else import('./valley.js').catch((e) => { console.error(e); window.showPlain('no3d'); });   // say why, for whoever looks
