// The content editor: one screen with every word on the site. Changes show on
// the site behind it as you type; Save stores them for everyone who opens the page.
import { state, applyContent } from './content.js';

const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); e.append(...kids); return e; };
const CSS = `
#admin{position:fixed;inset:0;z-index:100;display:flex;justify-content:flex-end;background:rgba(6,10,6,.55);font-family:var(--body,system-ui);color:#f3efe4}
#admin .sheet{width:min(560px,100%);height:100%;display:flex;flex-direction:column;background:#141a13;border-left:1px solid rgba(255,255,255,.12)}
#admin header{display:flex;align-items:center;gap:10px;padding:16px 20px;border-bottom:1px solid rgba(255,255,255,.12)}
#admin header h2{margin:0;flex:1;font-size:18px;font-weight:600}
#admin .body{flex:1;overflow:auto;padding:8px 20px 40px}
#admin details{border-bottom:1px solid rgba(255,255,255,.1);padding:4px 0}
#admin summary{cursor:pointer;padding:12px 0;font-weight:600;font-size:15px}
#admin summary small{font-weight:400;opacity:.6;margin-left:8px}
#admin label{display:block;margin:0 0 12px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;opacity:.75}
#admin input,#admin textarea{display:block;width:100%;margin-top:5px;padding:9px 11px;border-radius:8px;border:1px solid rgba(255,255,255,.18);background:#0d120c;color:#fff;font-family:inherit;font-size:15px;line-height:1.4;letter-spacing:0;text-transform:none}
#admin textarea{min-height:74px;resize:vertical}
#admin input:focus,#admin textarea:focus{outline:2px solid #eaa932;outline-offset:1px}
#admin .row{display:grid;grid-template-columns:1fr 1.6fr auto;gap:8px;align-items:start;margin-bottom:8px}
#admin .row input{margin-top:0}
#admin h4{margin:14px 0 8px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;opacity:.6;font-weight:600}
#admin button{font:inherit;font-size:13px;padding:8px 13px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:transparent;color:inherit;cursor:pointer}
#admin button.primary{background:#eaa932;border-color:#eaa932;color:#1a1408;font-weight:600}
#admin button.x{padding:8px 11px}
#admin button:disabled{opacity:.5;cursor:default}
#admin footer{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:14px 20px;border-top:1px solid rgba(255,255,255,.12)}
#admin .status{flex:1 1 100%;font-size:13px;opacity:.8;min-height:18px}
#admin .hint{font-size:13px;opacity:.65;margin:10px 0 14px;line-height:1.45}
`;

let root = null, draft = null, statusEl = null, dirty = false;
const say = (t) => { if (statusEl) statusEl.textContent = t; };
const changed = () => { dirty = true; applyContent(draft); say('Not saved yet.'); };

function field(label, obj, key, long) {
  const input = el(long ? 'textarea' : 'input', { value: obj[key] || '' });
  input.oninput = () => { obj[key] = input.value; changed(); };
  return el('label', {}, label, input);
}

// a list of two-part lines (service + description, or contact label + value) that can grow and shrink
function rows(title, list, a, b, ph) {
  const box = el('div'), wrap = el('div');
  const draw = () => {
    box.textContent = '';
    list.forEach((it, i) => {
      const ia = el('input', { value: it[a] || '', placeholder: ph[0] }), ib = el('input', { value: it[b] || '', placeholder: ph[1] });
      ia.oninput = () => { it[a] = ia.value; changed(); }; ib.oninput = () => { it[b] = ib.value; changed(); };
      const x = el('button', { type: 'button', className: 'x', textContent: 'Remove' }); x.onclick = () => { list.splice(i, 1); draw(); changed(); };
      box.append(el('div', { className: 'row' }, ia, ib, x));
    });
  };
  const add = el('button', { type: 'button', textContent: 'Add a line' }); add.onclick = () => { list.push({ [a]: '', [b]: '' }); draw(); };
  draw(); wrap.append(el('h4', {}, title), box, add); return wrap;
}

function paragraphs(title, list) {
  const box = el('div'), wrap = el('div');
  const draw = () => {
    box.textContent = '';
    list.forEach((p, i) => {
      const t = el('textarea', { value: p }); t.oninput = () => { list[i] = t.value; changed(); };
      const x = el('button', { type: 'button', className: 'x', textContent: 'Remove paragraph' }); x.onclick = () => { list.splice(i, 1); draw(); changed(); };
      box.append(t, el('div', { style: 'margin:6px 0 12px' }, x));
    });
  };
  const add = el('button', { type: 'button', textContent: 'Add a paragraph' }); add.onclick = () => { list.push(''); draw(); };
  draw(); wrap.append(el('h4', {}, title), box, add); return wrap;
}

function build() {
  const body = root.querySelector('.body'); body.textContent = '';
  body.append(el('p', { className: 'hint', textContent: 'Every word on the site is here. What you type shows on the site straight away, for you only; Save makes it what everyone sees. A contact line left empty is not shown.' }));
  const site = draft.site || (draft.site = {});
  const s0 = el('details', { open: true }, el('summary', {}, 'Opening screen'));
  s0.append(field('Company name', site, 'name'), field('Line above the description', site, 'eyebrow'), field('Description', site, 'intro', true));
  body.append(s0);
  draft.stops.forEach((s, i) => {
    const d = el('details', {}, el('summary', {}, `${String(i + 1).padStart(2, '0')}  ${s.title || s.id}`, el('small', {}, s.place || '')));
    d.append(field('Heading', s, 'title'), field('Short name (map and bottom bar)', s, 'short'), field('Place name (small line above the heading)', s, 'place'), field('Introduction', s, 'lead', true));
    if (s.showing != null) d.append(field('Now showing', s, 'showing'));
    if (s.notes) d.append(paragraphs('Note', s.notes), el('div', { style: 'height:12px' }), field('Signed by', s, 'signName'), field('Title', s, 'signTitle'));
    if (s.rows) d.append(rows('Contact lines', s.rows, 'label', 'value', ['Who it is for', 'Email, phone, address or https:// link']));
    else if (!s.notes) d.append(rows('Services', s.items || (s.items = []), 'label', 'text', ['Service', 'What it covers']));
    d.append(el('div', { style: 'height:14px' }), field('Button text', s, 'button'));
    body.append(d);
  });
}

async function save(btn) {
  if (!state.db) { say('Saving is only available when this page is open inside Claude. Use Download instead.'); return; }
  btn.disabled = true; say('Saving…');
  try {
    await state.db.doc('site/content').set({ json: JSON.stringify(draft), savedAt: new Date().toISOString() });
    dirty = false; say('Saved. Everyone who opens the page now sees this.');
  } catch (e) { say('Could not save: ' + (e && e.message ? e.message : 'you may not have permission to edit this page') + '. Your text is still here; use Download to keep a copy.'); }
  btn.disabled = false;
}

function download() {
  const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' })), download: 'content.json' });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function upload() {
  const inp = el('input', { type: 'file', accept: 'application/json,.json' });
  inp.onchange = async () => {
    try { const c = JSON.parse(await inp.files[0].text()); if (!Array.isArray(c.stops)) throw new Error(); draft = c; build(); changed(); say('Loaded from file. Not saved yet.'); }
    catch { say('That file is not a content file from this site.'); }
  };
  inp.click();
}

export function openAdmin() {
  if (root) { root.hidden = false; return; }
  if (!state.content) return;
  draft = JSON.parse(JSON.stringify(state.content));
  document.head.append(el('style', { textContent: CSS }));
  const close = el('button', { type: 'button', textContent: 'Close' });
  const saveBtn = el('button', { type: 'button', className: 'primary', textContent: 'Save' });
  const dl = el('button', { type: 'button', textContent: 'Download' }), ul = el('button', { type: 'button', textContent: 'Load a file' });
  statusEl = el('div', { className: 'status' });
  root = el('div', { id: 'admin' }, el('div', { className: 'sheet' },
    el('header', {}, el('h2', {}, 'Edit content'), close),
    el('div', { className: 'body' }),
    el('footer', {}, statusEl, saveBtn, dl, ul)));
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Edit content');
  // keys typed here must not drive the 3D journey behind
  ['keydown', 'keyup', 'wheel', 'pointerdown', 'touchstart', 'touchmove'].forEach((t) => root.addEventListener(t, (e) => e.stopPropagation()));
  close.onclick = () => { root.hidden = true; if (dirty) say('Not saved yet.'); };
  saveBtn.onclick = () => save(saveBtn); dl.onclick = download; ul.onclick = upload;
  document.body.append(root); build();
  say(state.source === 'saved' ? 'Showing the saved content.' : 'Showing the content that ships with the site. Nothing has been saved yet.');
}
