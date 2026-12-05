/* Deal Finder — a static, privacy-first shopping helper.
   Everything is stored in localStorage; nothing is sent to a server. */
(function () {
  'use strict';

  // ---------- Store directory ----------
  // Each store: name, badge letters, brand color, URL builder (q is the encoded query), optional note.
  const REGIONS = {
    US: {
      label: 'United States', currency: 'USD', locale: 'en-US',
      stores: [
        { name: 'Amazon', abbr: 'a', color: '#ff9900', url: q => `https://www.amazon.com/s?k=${q}` },
        { name: 'Walmart', abbr: 'W', color: '#0071ce', url: q => `https://www.walmart.com/search?q=${q}` },
        { name: 'Best Buy', abbr: 'BB', color: '#0046be', url: q => `https://www.bestbuy.com/site/searchpage.jsp?st=${q}` },
        { name: 'Target', abbr: 'T', color: '#cc0000', url: q => `https://www.target.com/s?searchTerm=${q}` },
        { name: 'eBay', abbr: 'e', color: '#e53238', url: q => `https://www.ebay.com/sch/i.html?_nkw=${q}&LH_BIN=1&_sop=15`, note: 'Buy It Now, lowest first' },
        { name: 'Costco', abbr: 'C', color: '#e31837', url: q => `https://www.costco.com/CatalogSearch?keyword=${q}` },
        { name: 'Newegg', abbr: 'N', color: '#f7941d', url: q => `https://www.newegg.com/p/pl?d=${q}` },
        { name: 'B&H Photo', abbr: 'B&H', color: '#1c1c1c', url: q => `https://www.bhphotovideo.com/c/search?q=${q}`, note: 'Camera & pro video' },
        { name: 'Adorama', abbr: 'Ad', color: '#0b4f9c', url: q => `https://www.adorama.com/l/?searchinfo=${q}`, note: 'Camera & pro video' },
        { name: 'Micro Center', abbr: 'MC', color: '#c8102e', url: q => `https://www.microcenter.com/search/search_results.aspx?Ntt=${q}` },
        { name: 'Home Depot', abbr: 'HD', color: '#f96302', url: q => `https://www.homedepot.com/s/${q}` },
        { name: 'Google Shopping', abbr: 'G', color: '#4285f4', url: q => `https://www.google.com/search?tbm=shop&q=${q}`, note: 'Cross-store comparison' },
      ],
      tools: [
        { name: 'CamelCamelCamel', abbr: '🐪', color: '#6b4f2a', url: q => `https://camelcamelcamel.com/search?sq=${q}`, note: 'Amazon price history' },
        { name: 'Keepa', abbr: 'K', color: '#f08b2a', url: q => `https://keepa.com/#!search/1-${q}`, note: 'Amazon price history' },
        { name: 'Slickdeals', abbr: 'SD', color: '#1f8a3a', url: q => `https://slickdeals.net/newsearch.php?q=${q}&searcharea=deals&searchin=first`, note: 'Community-vetted deals' },
        { name: 'PriceGrabber', abbr: 'PG', color: '#1565c0', url: q => `https://www.pricegrabber.com/search?form_keyword=${q}` },
        { name: 'RetailMeNot', abbr: 'RM', color: '#8a1c7c', url: q => `https://www.retailmenot.com/s/${q}`, note: 'Coupon codes' },
        { name: 'Rakuten', abbr: 'R', color: '#bf0000', url: q => `https://www.rakuten.com/search?q=${q}`, note: 'Cashback' },
      ]
    },
    UK: {
      label: 'United Kingdom', currency: 'GBP', locale: 'en-GB',
      stores: [
        { name: 'Amazon UK', abbr: 'a', color: '#ff9900', url: q => `https://www.amazon.co.uk/s?k=${q}` },
        { name: 'Argos', abbr: 'Ar', color: '#d7161b', url: q => `https://www.argos.co.uk/search/${q}/` },
        { name: 'Currys', abbr: 'Cu', color: '#4c12a1', url: q => `https://www.currys.co.uk/search?q=${q}` },
        { name: 'John Lewis', abbr: 'JL', color: '#1d1d1b', url: q => `https://www.johnlewis.com/search?search-term=${q}` },
        { name: 'eBay UK', abbr: 'e', color: '#e53238', url: q => `https://www.ebay.co.uk/sch/i.html?_nkw=${q}&LH_BIN=1&_sop=15` },
        { name: 'Very', abbr: 'V', color: '#e4007c', url: q => `https://www.very.co.uk/e/q/${q}.end` },
        { name: 'Wex Photo Video', abbr: 'Wx', color: '#e2001a', url: q => `https://www.wexphotovideo.com/search/?q=${q}`, note: 'Camera & video' },
        { name: 'Google Shopping', abbr: 'G', color: '#4285f4', url: q => `https://www.google.co.uk/search?tbm=shop&q=${q}` },
      ],
      tools: [
        { name: 'PriceSpy', abbr: 'PS', color: '#0a7cff', url: q => `https://pricespy.co.uk/search?search=${q}`, note: 'Price history' },
        { name: 'CamelCamelCamel', abbr: '🐪', color: '#6b4f2a', url: q => `https://uk.camelcamelcamel.com/search?sq=${q}`, note: 'Amazon price history' },
        { name: 'HotUKDeals', abbr: 'HUK', color: '#f26122', url: q => `https://www.hotukdeals.com/search?q=${q}` },
        { name: 'TopCashback', abbr: 'TC', color: '#00a6ce', url: q => `https://www.topcashback.co.uk/search/merchants/?s=${q}`, note: 'Cashback' },
      ]
    },
    CA: {
      label: 'Canada', currency: 'CAD', locale: 'en-CA',
      stores: [
        { name: 'Amazon.ca', abbr: 'a', color: '#ff9900', url: q => `https://www.amazon.ca/s?k=${q}` },
        { name: 'Best Buy Canada', abbr: 'BB', color: '#0046be', url: q => `https://www.bestbuy.ca/en-ca/search?search=${q}` },
        { name: 'Walmart Canada', abbr: 'W', color: '#0071ce', url: q => `https://www.walmart.ca/search?q=${q}` },
        { name: 'Canada Computers', abbr: 'CC', color: '#d21f3c', url: q => `https://www.canadacomputers.com/en/search?s=${q}` },
        { name: 'Vistek', abbr: 'Vi', color: '#000', url: q => `https://www.vistek.ca/search?q=${q}`, note: 'Camera & video' },
        { name: 'eBay.ca', abbr: 'e', color: '#e53238', url: q => `https://www.ebay.ca/sch/i.html?_nkw=${q}&LH_BIN=1&_sop=15` },
        { name: 'Google Shopping', abbr: 'G', color: '#4285f4', url: q => `https://www.google.ca/search?tbm=shop&q=${q}` },
      ],
      tools: [
        { name: 'CamelCamelCamel', abbr: '🐪', color: '#6b4f2a', url: q => `https://ca.camelcamelcamel.com/search?sq=${q}`, note: 'Amazon price history' },
        { name: 'RedFlagDeals', abbr: 'RFD', color: '#c8102e', url: q => `https://forums.redflagdeals.com/search/?q=${q}` },
        { name: 'Rakuten.ca', abbr: 'R', color: '#bf0000', url: q => `https://www.rakuten.ca/search?q=${q}`, note: 'Cashback' },
      ]
    },
    IN: {
      label: 'India', currency: 'INR', locale: 'en-IN',
      stores: [
        { name: 'Amazon.in', abbr: 'a', color: '#ff9900', url: q => `https://www.amazon.in/s?k=${q}` },
        { name: 'Flipkart', abbr: 'F', color: '#2874f0', url: q => `https://www.flipkart.com/search?q=${q}` },
        { name: 'Croma', abbr: 'Cr', color: '#12daa8', url: q => `https://www.croma.com/searchB?q=${q}%3Arelevance` },
        { name: 'Reliance Digital', abbr: 'RD', color: '#e42529', url: q => `https://www.reliancedigital.in/search?q=${q}` },
        { name: 'Vijay Sales', abbr: 'VS', color: '#d4202a', url: q => `https://www.vijaysales.com/search/${q}` },
        { name: 'Tata CLiQ', abbr: 'TC', color: '#212121', url: q => `https://www.tatacliq.com/search/?searchCategory=all&text=${q}` },
        { name: 'Google Shopping', abbr: 'G', color: '#4285f4', url: q => `https://www.google.co.in/search?tbm=shop&q=${q}` },
      ],
      tools: [
        { name: 'PriceHistory', abbr: 'PH', color: '#ff6a00', url: q => `https://pricehistory.app/search?q=${q}`, note: 'Amazon & Flipkart history' },
        { name: 'DesiDime', abbr: 'DD', color: '#f26522', url: q => `https://www.desidime.com/search?q=${q}`, note: 'Community deals' },
        { name: 'CashKaro', abbr: 'CK', color: '#ed1c24', url: q => `https://cashkaro.com/search?q=${q}`, note: 'Cashback' },
      ]
    },
  };

  // ---------- Helpers ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
  };

  let region = store.get('df.region', 'US');
  if (!REGIONS[region]) region = 'US';
  const fmt = (n, currency) => {
    const r = REGIONS[region];
    const cur = currency || r.currency;
    const loc = Object.values(REGIONS).find(x => x.currency === cur)?.locale || r.locale;
    try { return new Intl.NumberFormat(loc, { style: 'currency', currency: cur }).format(n); }
    catch { return n.toFixed(2); }
  };
  const fmtDate = iso => { const d = new Date(iso); return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); };
  const pct = (a, b) => b > 0 ? ((b - a) / b) * 100 : 0;

  let toastTimer;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  // ---------- Theme ----------
  function initTheme() {
    const saved = store.get('df.theme', null);
    if (saved) document.documentElement.setAttribute('data-theme', saved);
    $('#theme-toggle').addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme')
        || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      const next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      store.set('df.theme', next);
    });
  }

  // ---------- Tabs ----------
  function showTab(name) {
    $$('.tab').forEach(t => { const on = t.dataset.tab === name; t.classList.toggle('active', on); t.setAttribute('aria-selected', on); });
    $$('.panel').forEach(p => p.classList.toggle('active', p.id === `tab-${name}`));
    history.replaceState(null, '', `#${name}`);
  }
  function initTabs() {
    $$('.tab').forEach(t => t.addEventListener('click', () => showTab(t.dataset.tab)));
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-goto]'); if (b) showTab(b.dataset.goto);
    });
    const h = location.hash.replace('#', '');
    if (h && $(`#tab-${h}`)) showTab(h);
  }

  // ---------- Region ----------
  function initRegion() {
    const sel = $('#region');
    sel.innerHTML = Object.entries(REGIONS).map(([k, r]) => `<option value="${k}">${esc(r.label)}</option>`).join('');
    sel.value = region;
    sel.addEventListener('change', () => {
      region = sel.value; store.set('df.region', region);
      const q = $('#search-input').value.trim(); if (q) renderSearch(q);
      renderWatchlist(); renderCompare();
    });
  }

  // ---------- Search ----------
  function storeCard(s, q) {
    return `<a class="store-card" href="${s.url(encodeURIComponent(q))}" target="_blank" rel="noopener noreferrer">
      <span class="store-logo" style="background:${s.color}">${esc(s.abbr)}</span>
      <span><span class="store-name">${esc(s.name)}</span><br><span class="store-sub">${esc(s.note || 'Search results')}</span></span>
    </a>`;
  }
  function renderSearch(q) {
    const r = REGIONS[region];
    $('#store-grid').innerHTML = r.stores.map(s => storeCard(s, q)).join('');
    $('#tool-grid').innerHTML = r.tools.map(s => storeCard(s, q)).join('');
    $('#search-results').classList.remove('hidden');
    $('#search-empty').classList.add('hidden');
  }
  function renderRecent() {
    const recent = store.get('df.recent', []);
    $('#recent-searches').innerHTML = recent.length
      ? `<span class="muted" style="align-self:center">Recent:</span>` + recent.map(s => `<button type="button" class="chip" data-q="${esc(s)}">${esc(s)}</button>`).join('')
        + `<button type="button" class="chip" data-clear-recent="1" title="Clear recent searches">✕ clear</button>`
      : '';
  }
  function initSearch() {
    $('#search-form').addEventListener('submit', e => {
      e.preventDefault();
      const q = $('#search-input').value.trim(); if (!q) return;
      const recent = store.get('df.recent', []).filter(x => x.toLowerCase() !== q.toLowerCase());
      recent.unshift(q); store.set('df.recent', recent.slice(0, 8));
      renderRecent(); renderSearch(q);
      if (!$('#compare-product').value) { $('#compare-product').value = q; store.set('df.compareProduct', q); }
      if ($('#open-all').checked) {
        REGIONS[region].stores.forEach(s => window.open(s.url(encodeURIComponent(q)), '_blank', 'noopener'));
      }
    });
    $('#recent-searches').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.clearRecent) { store.set('df.recent', []); renderRecent(); return; }
      $('#search-input').value = b.dataset.q; $('#search-form').requestSubmit();
    });
    $('#search-add-watch').addEventListener('click', () => openItemDialog(null));
    renderRecent();
  }

  // ---------- Watchlist ----------
  let items = store.get('df.items', []);
  const saveItems = () => store.set('df.items', items);

  function stats(it) {
    const prices = it.history.map(h => h.price);
    const now = it.history[it.history.length - 1].price;
    const low = Math.min(...prices), high = Math.max(...prices);
    const first = it.history[0].price;
    return { now, low, high, first, dropFromHigh: pct(now, high), atLow: now <= low && high > low, isDeal: it.target > 0 && now <= it.target };
  }

  const fmtMoney = fmt;

  function sparkline(it) {
    const h = it.history; if (h.length < 2) return '';
    const W = 300, H = 44, pad = 4;
    const prices = h.map(p => p.price);
    let min = Math.min(...prices), max = Math.max(...prices);
    if (it.target > 0) { min = Math.min(min, it.target); max = Math.max(max, it.target); }
    if (max === min) { max += 1; min -= 1; }
    const x = i => pad + (i / (h.length - 1)) * (W - pad * 2);
    const y = v => H - pad - ((v - min) / (max - min)) * (H - pad * 2);
    const d = prices.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p).toFixed(1)}`).join(' ');
    const last = prices.length - 1;
    const target = it.target > 0 ? `<line class="target" x1="0" x2="${W}" y1="${y(it.target).toFixed(1)}" y2="${y(it.target).toFixed(1)}"/>` : '';
    return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${target}<path d="${d}"/><circle cx="${x(last).toFixed(1)}" cy="${y(prices[last]).toFixed(1)}" r="3"/></svg>`;
  }

  function itemCard(it) {
    const s = stats(it);
    const fmt = n => fmtMoney(n, it.currency);
    const last = it.history[it.history.length - 1];
    let badge = '';
    if (s.isDeal) badge = `<span class="badge good">🔥 At target</span>`;
    else if (s.atLow && it.history.length > 1) badge = `<span class="badge good">Lowest seen</span>`;
    else if (s.dropFromHigh >= 10) badge = `<span class="badge warn">↓ ${s.dropFromHigh.toFixed(0)}% from high</span>`;
    else if (it.history.length > 1 && s.now > s.first) badge = `<span class="badge bad">↑ Up ${pct(s.first, s.now).toFixed(0)}%</span>`;
    else badge = `<span class="badge neutral">${it.history.length} price${it.history.length === 1 ? '' : 's'} logged</span>`;
    const title = it.url ? `<a href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">${esc(it.name)}</a>` : esc(it.name);
    const toTarget = it.target > 0 && s.now > it.target ? `<span class="price-sub">${fmt(s.now - it.target)} above target ${fmt(it.target)}</span>` : (it.target > 0 ? `<span class="price-sub">target ${fmt(it.target)}</span>` : '');
    const hist = it.history.slice().reverse().map(h => `<tr><td>${fmtDate(h.date)}${h.store ? ' · ' + esc(h.store) : ''}</td><td>${fmt(h.price)}</td></tr>`).join('');
    return `<article class="item ${s.isDeal ? 'deal' : ''}" data-id="${it.id}">
      <div class="item-head">
        <div><div class="item-title">${title}</div>
        <div class="item-meta">${esc(it.store || 'Any store')} · ${esc(it.category || 'Other')} · updated ${fmtDate(last.date)}</div></div>
        ${badge}
      </div>
      <div class="prices"><span class="price-now">${fmt(s.now)}</span>
        <span class="price-sub">low ${fmt(s.low)} · high ${fmt(s.high)}</span>${toTarget}</div>
      ${sparkline(it)}
      ${it.notes ? `<div class="item-meta">📝 ${esc(it.notes)}</div>` : ''}
      <div class="item-actions">
        <button class="primary" data-act="log">Log price</button>
        <button class="ghost" data-act="search">Search stores</button>
        <button class="ghost" data-act="edit">Edit</button>
        <button class="ghost" data-act="history">History</button>
        <button class="danger" data-act="delete">Delete</button>
      </div>
      <div class="history"><table>${hist}</table></div>
    </article>`;
  }

  function renderWatchlist() {
    const filter = $('#watch-filter').value.trim().toLowerCase();
    const sort = $('#watch-sort').value;
    let list = items.filter(it => !filter || [it.name, it.store, it.category, it.notes].join(' ').toLowerCase().includes(filter));
    const key = {
      deal: it => { const s = stats(it); return (s.isDeal ? -1000 : 0) - s.dropFromHigh; },
      drop: it => -stats(it).dropFromHigh,
      recent: it => -new Date(it.history[it.history.length - 1].date).getTime(),
      name: it => it.name.toLowerCase(),
    }[sort];
    list.sort((a, b) => { const ka = key(a), kb = key(b); return ka < kb ? -1 : ka > kb ? 1 : 0; });

    $('#watch-list').innerHTML = list.map(itemCard).join('');
    $('#watch-empty').classList.toggle('hidden', items.length > 0);
    $('#watch-count').textContent = items.length;

    const deals = items.filter(it => stats(it).isDeal).length;
    const cur = REGIONS[region].currency;
    const same = items.filter(it => (it.currency || cur) === cur);
    const totalNow = same.reduce((a, it) => a + stats(it).now, 0);
    const totalHigh = same.reduce((a, it) => a + stats(it).high, 0);
    $('#watch-summary').innerHTML = items.length ? `
      <div class="stat"><div class="label">Watching</div><div class="value">${items.length}</div></div>
      <div class="stat ${deals ? 'good' : ''}"><div class="label">At target</div><div class="value">${deals}</div></div>
      <div class="stat"><div class="label">Basket now${same.length < items.length ? ` (${cur})` : ''}</div><div class="value">${fmt(totalNow)}</div></div>
      <div class="stat good"><div class="label">Below highs by</div><div class="value">${fmt(totalHigh - totalNow)}</div></div>` : '';
  }

  function openItemDialog(it) {
    $('#item-dialog-title').textContent = it ? 'Edit item' : 'Add item';
    $('#item-id').value = it ? it.id : '';
    $('#item-name').value = it ? it.name : ($('#search-input').value.trim() || '');
    $('#item-store').value = it ? it.store || '' : '';
    $('#item-category').value = it ? it.category || 'Other' : 'Electronics';
    $('#item-url').value = it ? it.url || '' : '';
    $('#item-price').value = it ? stats(it).now : '';
    $('#item-price').disabled = !!it;
    $('#item-price').title = it ? 'Use "Log price" to record a new price' : '';
    $('#item-target').value = it && it.target ? it.target : '';
    $('#item-notes').value = it ? it.notes || '' : '';
    $('#item-dialog').showModal();
  }

  function initWatchlist() {
    $('#add-item-btn').addEventListener('click', () => openItemDialog(null));
    $('#item-cancel').addEventListener('click', () => $('#item-dialog').close());
    $('#price-cancel').addEventListener('click', () => $('#price-dialog').close());
    $('#watch-filter').addEventListener('input', renderWatchlist);
    $('#watch-sort').addEventListener('change', renderWatchlist);

    $('#item-form').addEventListener('submit', e => {
      e.preventDefault();
      const id = $('#item-id').value;
      const data = {
        name: $('#item-name').value.trim(), store: $('#item-store').value.trim(), category: $('#item-category').value,
        url: $('#item-url').value.trim(), target: num($('#item-target').value), notes: $('#item-notes').value.trim(),
      };
      if (id) {
        const it = items.find(x => x.id === id); Object.assign(it, data);
      } else {
        items.push({ id: uid(), ...data, currency: REGIONS[region].currency, history: [{ date: new Date().toISOString(), price: num($('#item-price').value), store: data.store }] });
      }
      saveItems(); renderWatchlist(); $('#item-dialog').close(); toast(id ? 'Item updated' : 'Added to watchlist');
    });

    $('#price-form').addEventListener('submit', e => {
      e.preventDefault();
      const it = items.find(x => x.id === $('#price-item-id').value); if (!it) return;
      const price = num($('#price-value').value);
      it.history.push({ date: new Date().toISOString(), price, store: $('#price-store').value.trim() });
      saveItems(); renderWatchlist(); $('#price-dialog').close();
      const s = stats(it);
      toast(s.isDeal ? `🔥 ${it.name} hit your target!` : s.atLow ? `Lowest price yet for ${it.name}` : 'Price logged');
    });

    $('#watch-list').addEventListener('click', e => {
      const b = e.target.closest('button[data-act]'); if (!b) return;
      const card = b.closest('.item'); const it = items.find(x => x.id === card.dataset.id); if (!it) return;
      switch (b.dataset.act) {
        case 'log':
          $('#price-item-id').value = it.id; $('#price-dialog-name').textContent = it.name;
          $('#price-value').value = ''; $('#price-store').value = it.store || '';
          $('#price-dialog').showModal(); break;
        case 'edit': openItemDialog(it); break;
        case 'history': card.querySelector('.history').classList.toggle('open'); break;
        case 'search': $('#search-input').value = it.name; showTab('search'); $('#search-form').requestSubmit(); break;
        case 'delete':
          if (confirm(`Remove "${it.name}" from your watchlist?`)) { items = items.filter(x => x.id !== it.id); saveItems(); renderWatchlist(); toast('Removed'); }
          break;
      }
    });

    $('#export-btn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify({ version: 1, exported: new Date().toISOString(), region, items }, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = `deal-finder-${new Date().toISOString().slice(0, 10)}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    $('#import-file').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const data = JSON.parse(await f.text());
        const incoming = Array.isArray(data) ? data : data.items;
        if (!Array.isArray(incoming)) throw new Error('bad');
        const valid = incoming
          .filter(it => it && typeof it.name === 'string' && Array.isArray(it.history))
          .map(it => ({
            id: typeof it.id === 'string' ? it.id : uid(), name: it.name.slice(0, 200), store: String(it.store || ''), category: String(it.category || 'Other'),
            url: /^https?:\/\//.test(String(it.url || '')) ? String(it.url) : '', target: num(it.target), notes: String(it.notes || '').slice(0, 500),
            currency: typeof it.currency === 'string' && /^[A-Z]{3}$/.test(it.currency) ? it.currency : undefined,
            history: it.history.filter(h => h && Number.isFinite(parseFloat(h.price))).map(h => ({ date: isNaN(Date.parse(h.date)) ? new Date().toISOString() : h.date, price: num(h.price), store: String(h.store || '') })),
          }))
          .filter(it => it.history.length);
        let added = 0;
        valid.forEach(it => { if (!items.some(x => x.id === it.id)) { items.push(it); added++; } });
        saveItems(); renderWatchlist(); toast(`Imported ${added} item${added === 1 ? '' : 's'}`);
      } catch { toast('Could not read that file'); }
      e.target.value = '';
    });

    renderWatchlist();
  }

  // ---------- Compare ----------
  let rows = store.get('df.compare', null);
  if (!rows) rows = [{ store: '', price: '', ship: '', tax: '', coupon: '', cashback: '' }, { store: '', price: '', ship: '', tax: '', coupon: '', cashback: '' }];
  const saveRows = () => { store.set('df.compare', rows); store.set('df.compareProduct', $('#compare-product').value); };

  function rowTotal(r) {
    const price = num(r.price), ship = num(r.ship), tax = num(r.tax), coupon = num(r.coupon), cb = num(r.cashback);
    const afterCoupon = Math.max(0, price - coupon);
    const taxed = afterCoupon * (1 + tax / 100);
    const cashback = afterCoupon * (cb / 100);
    return taxed + ship - cashback;
  }

  function renderCompare() {
    const tbody = $('#compare-table tbody');
    const totals = rows.map(r => (num(r.price) > 0 ? rowTotal(r) : Infinity));
    const best = Math.min(...totals);
    tbody.innerHTML = rows.map((r, i) => `<tr class="${totals[i] === best && Number.isFinite(best) ? 'best' : ''}" data-i="${i}">
      <td class="store-cell" data-label="Store"><input type="text" data-k="store" value="${esc(r.store)}" placeholder="Store ${i + 1}"></td>
      <td data-label="Price"><input type="number" inputmode="decimal" min="0" step="0.01" data-k="price" value="${esc(r.price)}" placeholder="0.00"></td>
      <td data-label="Shipping"><input type="number" inputmode="decimal" min="0" step="0.01" data-k="ship" value="${esc(r.ship)}" placeholder="0.00"></td>
      <td data-label="Tax %"><input type="number" inputmode="decimal" min="0" step="0.01" data-k="tax" value="${esc(r.tax)}" placeholder="0"></td>
      <td data-label="Coupon"><input type="number" inputmode="decimal" min="0" step="0.01" data-k="coupon" value="${esc(r.coupon)}" placeholder="0.00"></td>
      <td data-label="Cashback %"><input type="number" inputmode="decimal" min="0" step="0.01" data-k="cashback" value="${esc(r.cashback)}" placeholder="0"></td>
      <td class="total" data-label="Total">${Number.isFinite(totals[i]) ? fmt(totals[i]) : '—'}</td>
      <td class="rm-cell"><button class="rm" data-rm="${i}" title="Remove row" aria-label="Remove row">✕ Remove</button></td>
    </tr>`).join('');

    renderCompareSummary(totals);
  }

  function renderCompareSummary(totals) {
    const filled = rows.map((r, i) => ({ ...r, total: totals[i], i })).filter(r => Number.isFinite(r.total)).sort((a, b) => a.total - b.total);
    const box = $('#compare-result');
    if (filled.length < 2) { box.classList.add('hidden'); return; }
    const [w, second] = filled;
    const worst = filled[filled.length - 1];
    const lowestSticker = Math.min(...filled.map(r => num(r.price)));
    const stickerNote = num(w.price) > lowestSticker
      ? ' Note: another store has a lower sticker price but costs more once shipping, tax and cashback are counted.' : '';
    box.className = 'result-box good';
    box.innerHTML = `<div class="headline">Best: ${esc(w.store || `Store ${w.i + 1}`)} at ${fmt(w.total)} landed</div>
      <div class="muted">Saves ${fmt(second.total - w.total)} vs ${esc(second.store || `Store ${second.i + 1}`)}${filled.length > 2 ? ` and ${fmt(worst.total - w.total)} vs the most expensive option` : ''}.${stickerNote}</div>`;
    box.classList.remove('hidden');
  }

  function initCompare() {
    $('#compare-product').value = store.get('df.compareProduct', '') || '';
    $('#compare-product').addEventListener('input', saveRows);
    $('#compare-add').addEventListener('click', () => { rows.push({ store: '', price: '', ship: '', tax: '', coupon: '', cashback: '' }); saveRows(); renderCompare(); });
    $('#compare-clear').addEventListener('click', () => {
      rows = [{ store: '', price: '', ship: '', tax: '', coupon: '', cashback: '' }, { store: '', price: '', ship: '', tax: '', coupon: '', cashback: '' }];
      $('#compare-product').value = ''; saveRows(); renderCompare();
    });
    $('#compare-table').addEventListener('input', e => {
      const inp = e.target; const tr = inp.closest('tr'); if (!tr) return;
      rows[+tr.dataset.i][inp.dataset.k] = inp.value; saveRows();
      // Update totals without re-rendering inputs (keeps focus).
      const totals = rows.map(r => (num(r.price) > 0 ? rowTotal(r) : Infinity));
      const best = Math.min(...totals);
      $$('#compare-table tbody tr').forEach((row, i) => {
        row.querySelector('.total').textContent = Number.isFinite(totals[i]) ? fmt(totals[i]) : '—';
        row.classList.toggle('best', totals[i] === best && Number.isFinite(best));
      });
      renderCompareSummary(totals);
    });
    $('#compare-table').addEventListener('click', e => {
      const b = e.target.closest('button[data-rm]'); if (!b) return;
      rows.splice(+b.dataset.rm, 1); if (!rows.length) rows.push({ store: '', price: '', ship: '', tax: '', coupon: '', cashback: '' });
      saveRows(); renderCompare();
    });
    renderCompare();
  }
  // ---------- Deal check ----------
  function initDealCheck() {
    $('#deal-check-btn').addEventListener('click', () => {
      const sale = num($('#deal-sale').value), list = num($('#deal-list').value);
      const low = num($('#deal-low').value), typical = num($('#deal-typical').value);
      const box = $('#deal-result');
      if (!(sale > 0)) { box.className = 'result-box warn'; box.innerHTML = '<div class="headline">Enter a sale price to check.</div>'; box.classList.remove('hidden'); return; }
      const notes = []; let score = 0;
      if (list > 0 && sale >= list) {
        notes.push(`The sale price is not below the list price of ${fmt(list)}, so there is no discount at all.`);
        score -= 1;
      } else if (list > 0) {
        const off = pct(sale, list);
        notes.push(`Advertised discount: <strong>${off.toFixed(0)}% off</strong> (${fmt(list - sale)} below list).`);
        if (off >= 30) score += 2; else if (off >= 15) score += 1;
        if (off >= 60) notes.push('A discount this large often means the list price was inflated. Verify against history before trusting it.');
      }
      if (typical > 0) {
        const off = pct(sale, typical);
        if (off > 0) { notes.push(`<strong>${off.toFixed(0)}% below</strong> the typical price of ${fmt(typical)}. This is the number that matters.`); score += off >= 20 ? 2 : 1; }
        else notes.push(`Not below its typical price of ${fmt(typical)}. The "sale" is marketing.`);
        if (list > 0 && typical < list) notes.push(`List price is ${pct(typical, list).toFixed(0)}% above what it usually sells for, so the advertised discount overstates the saving by that much.`);
      }
      if (low > 0) {
        if (sale <= low) { notes.push(`<strong>Matches or beats the lowest price you've seen</strong> (${fmt(low)}). Good time to buy.`); score += 2; }
        else { notes.push(`Still ${fmt(sale - low)} (${pct(low, sale).toFixed(0)}%) above the lowest you've seen, ${fmt(low)}.`); if (pct(low, sale) > 15) score -= 1; }
      }
      if (!list && !typical && !low) notes.push('Add a list price, typical price or historical low to get a real verdict. On its own, a sale price tells you nothing.');
      let verdict, cls;
      if (score >= 4) { verdict = '🔥 Genuine deal'; cls = 'good'; }
      else if (score >= 2) { verdict = '👍 Decent, worth considering'; cls = 'good'; }
      else if (score >= 1) { verdict = '🤔 Mild discount, not urgent'; cls = 'warn'; }
      else { verdict = '🚫 Not a real deal'; cls = 'bad'; }
      box.className = `result-box ${cls}`;
      box.innerHTML = `<div class="headline verdict-${cls}">${verdict}</div><ul>${notes.map(n => `<li>${n}</li>`).join('')}</ul>`;
      box.classList.remove('hidden');
    });
  }

  // ---------- Boot ----------
  document.addEventListener('DOMContentLoaded', () => {
    initTheme(); initTabs(); initRegion(); initSearch(); initWatchlist(); initCompare(); initDealCheck();
  });
})();
