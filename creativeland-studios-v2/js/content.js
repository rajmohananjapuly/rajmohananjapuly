// All the words on the site come from one object. It is read from content.json
// (the copy that ships with the site) and, when the page is open inside Claude,
// from the shared store that the "Edit content" screen saves to.
// Shape: { site: { name, eyebrow, intro }, stops: [{ id, place, short, title, lead, items, button, ... }] }
const $ = (s, el = document) => el.querySelector(s);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export const state = { content: null, db: null, source: 'file' };
const listeners = [];
export const onContent = (fn) => listeners.push(fn);

// an email becomes a mail link, a phone number a call link, a web address a link; anything else is plain text
function contactValue(v) {
  const t = String(v || '').trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) { const a = el('a', t); a.href = 'mailto:' + t; return a; }
  if (/^\+?[\d\s().-]{7,}$/.test(t)) { const a = el('a', t); a.href = 'tel:' + t.replace(/[^\d+]/g, ''); return a; }
  if (/^https:\/\/\S+$/.test(t)) { const a = el('a', t.replace(/^https:\/\//, '')); a.href = t; a.target = '_blank'; a.rel = 'noopener'; return a; }
  return document.createTextNode(t);
}

export function applyContent(c) {
  if (!c || !Array.isArray(c.stops)) return;
  state.content = c;
  const site = c.site || {};
  if (site.name) { document.title = site.name; const h = $('#title-h'); if (h) h.textContent = site.name; }
  if ($('.eyebrow')) $('.eyebrow').textContent = site.eyebrow || '';
  if ($('.title-sub')) $('.title-sub').textContent = site.intro || '';
  c.stops.forEach((s, i) => {
    const a = document.getElementById(s.id); if (!a) return;
    a.dataset.place = s.place || ''; a.dataset.short = s.short || s.title || '';
    const k = $('.kicker', a); if (k) { k.textContent = ''; k.append(el('span', String(i + 1).padStart(2, '0'), 'num'), ' ' + (s.place || '')); }
    if ($('h2', a)) $('h2', a).textContent = s.title || '';
    if ($('.lead', a)) $('.lead', a).textContent = s.lead || '';
    const ul = $('ul', a);
    if (ul) { ul.textContent = ''; (s.items || []).filter((it) => it.label || it.text).forEach((it) => { const li = el('li'); li.append(el('b', it.label || ''), ' ' + (it.text || '')); ul.append(li); }); ul.hidden = !ul.children.length; }
    if (s.showing != null && $('.showing p', a)) { const p = $('.showing p', a); p.textContent = ''; p.append(el('span', 'Now showing'), ' ' + s.showing); }
    if (s.notes) { a.querySelectorAll('.note').forEach((n) => n.remove()); const sig = $('.sig', a); s.notes.filter(Boolean).forEach((n) => sig.before(el('p', n, 'note'))); if (sig) { sig.textContent = ''; sig.append(el('b', s.signName || ''), s.signTitle || ''); } }
    if (s.rows) {
      const dl = $('.contact', a); dl.textContent = '';
      s.rows.filter((r) => r.label && r.value).forEach((r) => { const d = el('div'), dd = el('dd'); dd.append(contactValue(r.value)); d.append(el('dt', r.label), dd); dl.append(d); });   // a row with nothing in it is left out, never shown as a blank
      dl.hidden = !dl.children.length;
    }
    if ($('.cta', a) && s.button) $('.cta', a).textContent = s.button;
    // the map labels and the dock are built from the articles once; keep their names in step
    document.querySelectorAll(`.label[data-go="${s.id}"] .label-name, .dock-btn[data-go="${s.id}"] .t`).forEach((n) => { n.textContent = a.dataset.short; });
    const b = $(`.dock-btn[data-go="${s.id}"]`); if (b) b.title = a.dataset.short;
  });
  listeners.forEach((fn) => fn(c));
}

// 1. the copy that ships with the site (the importer of this file waits for it)
try { const r = await fetch('content.json', { cache: 'no-cache' }); if (r.ok) applyContent(await r.json()); } catch { /* the words already in index.html stay */ }

// 2. inside Claude: the saved copy, live, and the editor for people allowed to use it
if (window.claude && window.claude.use) {
  window.claude.use('db').then((db) => {
    if (!db) return;
    state.db = db;
    db.doc('site/content').onSnapshot((snap) => {
      if (snap.exists) { const d = snap.data(); if (d && d.json) { try { state.source = 'saved'; applyContent(JSON.parse(d.json)); } catch { /* keep what is showing */ } } }
    }, () => {});
    showEditor();
  }).catch(() => {});
}
// outside Claude, add ?edit to the address: the editor opens and its Download button gives a content.json to ship
if (new URLSearchParams(location.search).has('edit')) showEditor();
function showEditor() { const btn = $('#edit-btn'); if (btn) { btn.hidden = false; btn.onclick = () => import('./admin.js').then((m) => m.openAdmin()); } }
