// The plain version of the site: every stop as a picture and its words, no 3D. Shown on request
// (?plain=1) and by itself where 3D graphics are not available. Reads the same content.json.
window.showPlain = function (why) {
  if (document.body.classList.contains('is-plain')) return;
  document.body.classList.add('is-plain'); document.body.classList.remove('is-loading', 'is-intro');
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
      const list = (rows, a, b) => { const dl = el('dl'); for (const r of rows) { const w = el('div'); w.append(el('dt', r[a]), el('dd', r[b] || 'Details to come', r[b] ? '' : 'tbc')); dl.append(w); } art.append(dl); };
      if (c.items && c.items.length) list(c.items, 'label', 'text');
      for (const n of c.notes || []) art.append(el('p', n));
      if (c.signName) art.append(el('p', c.signName + ', ' + (c.signTitle || '')));
      if (c.showing) art.append(el('p', 'Now showing: ' + c.showing));
      if (c.rows && c.rows.length) list(c.rows, 'label', 'value');
      root.append(art);
    });
  }).catch(() => root.append(el('p', 'The text could not be loaded. Please try again.', 'note')));
};
// Start: the plain version on request, otherwise the 3D valley, falling back to plain if it cannot run.
if (new URLSearchParams(location.search).get('plain') === '1') window.showPlain('asked');
else import('./valley.js').catch((e) => { console.error(e); window.showPlain('no3d'); });   // say why, for whoever looks
