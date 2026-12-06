// Token Radar dashboard: renders window.RADAR (written by main.ts from the
// sealed snapshot). No network, no fetch: the whole dataset is data.js.
//
// Views: a sortable, filterable pre-token board with a detail panel per
// protocol, and a separate Live view for protocols whose token already trades.

const D = window.RADAR;

function money(n) {
  if (n === null || n === undefined) return '—';
  const abs = Math.abs(n);
  if (abs >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
  if (abs >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
  if (abs >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
  return '$' + String(Math.round(n));
}

function pct(n) {
  if (n === null || n === undefined) return '—';
  const s = (n > 0 ? '+' : '') + n.toFixed(1) + '%';
  return n > 0 ? s : s;
}

function ageText(days) {
  if (days === null || days === undefined) return '—';
  if (days < 30) return days + 'd';
  if (days < 365) return Math.round(days / 30) + 'mo';
  return (days / 365).toFixed(1) + 'y';
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ---- header ----
document.getElementById('asof').textContent = 'as of ' + D.as_of;
document.getElementById('counts').textContent =
  D.board_size + ' pre-token protocols ranked · ' + D.watchlist_size + ' on the watchlist · ' + D.early_size + ' early finds below the floor';
document.getElementById('modelnote').innerHTML =
  '<b>Model ' + esc(D.model_version) + '.</b> Implied value = TVL × category multiple × growth × maturity × chain breadth. ' +
  'Category multiples run 0.12 (bridges) to 0.45 (dexs, derivatives). Growth is the 7-day TVL change, clamped −50% to +150%.';
document.getElementById('modeltext').textContent =
  'Implied value = TVL × a multiple for the protocol\u2019s category (0.12 for bridges up to 0.45 for dexs and derivatives, because a token\u2019s value tracks the fees its protocol can capture) ' +
  '× a growth multiplier from the 7-day TVL change, clamped from −50% to +150% so one hot week cannot crown a protocol ' +
  '× a maturity multiplier from how long the protocol has run with no token yet (0.65 for a new listing up to 1.00 after three years) ' +
  '× a breadth multiplier of 1% per extra chain, capped at 10%. ' +
  'The same formula scores every protocol; no name is ever special-cased. Protocols whose token already trades are kept apart in the Live view and shown at the market\u2019s own capitalisation.';

// ---- category filter options ----
const cats = [...new Set(D.rows.map((r) => r.category).filter(Boolean))].sort();
const catSel = document.getElementById('cat');
for (const c of cats) {
  const o = document.createElement('option');
  o.value = c;
  o.textContent = c + ' (' + D.rows.filter((r) => r.category === c).length + ')';
  catSel.appendChild(o);
}

// ---- board ----
const rowsEl = document.getElementById('rows');
const shownEl = document.getElementById('shown');
const detailEl = document.getElementById('detail');
let selected = null;

function filtered() {
  const q = document.getElementById('q').value.trim().toLowerCase();
  const cat = catSel.value;
  const minTvl = Number(document.getElementById('mintvl').value);
  const watchOnly = document.getElementById('watchonly').checked;
  const sort = document.getElementById('sort').value;
  let list = D.rows.filter((r) => {
    if (q && !(r.name.toLowerCase().includes(q) || r.slug.toLowerCase().includes(q))) return false;
    if (cat && r.category !== cat) return false;
    if (r.tvl_usd < minTvl) return false;
    if (watchOnly && !r.on_watchlist) return false;
    return true;
  });
  if (sort === 'tvl') list = [...list].sort((a, b) => b.tvl_usd - a.tvl_usd);
  else if (sort === 'growth') list = [...list].sort((a, b) => (b.change_7d ?? -1e9) - (a.change_7d ?? -1e9));
  else if (sort === 'age') list = [...list].sort((a, b) => (b.age_days ?? -1) - (a.age_days ?? -1));
  else list = [...list].sort((a, b) => a.rank - b.rank);
  return list;
}

function renderBoard() {
  const list = filtered();
  shownEl.textContent = list.length + ' of ' + D.rows.length + ' shown';
  rowsEl.innerHTML = list.map((r) => {
    const g = r.change_7d;
    const cls = g === null ? '' : g > 0 ? 'up' : g < 0 ? 'down' : '';
    const chains = r.chains.slice(0, 3).join(', ') + (r.chains.length > 3 ? ' +' + (r.chains.length - 3) : '');
    return '<tr data-slug="' + esc(r.slug) + '"' + (selected === r.slug ? ' class="sel"' : '') + '>' +
      '<td class="num rank">#' + r.rank + '</td>' +
      '<td><span class="name">' + esc(r.name) + '</span>' + (r.on_watchlist ? ' <span class="watch">WATCHLIST</span>' : '') +
      '<span class="slug">' + esc(r.slug) + '</span></td>' +
      '<td>' + esc(r.category || '—') + '</td>' +
      '<td>' + esc(chains || '—') + '</td>' +
      '<td class="num">' + money(r.tvl_usd) + '</td>' +
      '<td class="num ' + cls + '">' + pct(g) + '</td>' +
      '<td class="num">' + ageText(r.age_days) + '</td>' +
      '<td class="num"><b>' + money(r.implied_value_usd) + '</b></td></tr>';
  }).join('');
}

function showDetail(slug) {
  const r = D.rows.find((x) => x.slug === slug);
  if (!r) return;
  selected = slug;
  const base = Math.round(r.tvl_usd * r.category_multiple);
  const chains = r.chains.join(', ') || '—';
  detailEl.hidden = false;
  detailEl.innerHTML =
    '<h2>' + esc(r.name) + ' <span class="slug">#' + r.rank + ' · ' + esc(r.slug) + '</span></h2>' +
    '<p class="meta">' + esc(r.category || 'Uncategorised') + ' · ' + esc(chains) + ' · TVL ' + money(r.tvl_usd) +
    ' · listed ' + esc(r.listed_at || 'unknown') + ' · ' + (r.on_watchlist ? 'on the watchlist' : 'early find below the watchlist floor') +
    ' · this snapshot records no token for this protocol.</p>' +
    '<h3>Implied value — how the model gets ' + money(r.implied_value_usd) + '</h3>' +
    '<div class="breakdown">' +
    '<div class="factor"><div class="k">TVL × category</div><div class="v">' + money(base) + '</div><div class="d">' + money(r.tvl_usd) + ' × ' + r.category_multiple + ' (' + esc(r.category || 'default') + ')</div></div>' +
    '<div class="factor"><div class="k">Growth</div><div class="v">×' + r.growth_multiplier.toFixed(2) + '</div><div class="d">7-day TVL change ' + pct(r.change_7d) + '</div></div>' +
    '<div class="factor"><div class="k">Maturity</div><div class="v">×' + r.maturity_multiplier.toFixed(2) + '</div><div class="d">' + ageText(r.age_days) + ' with no token yet</div></div>' +
    '<div class="factor"><div class="k">Chain breadth</div><div class="v">×' + r.breadth_multiplier.toFixed(2) + '</div><div class="d">' + r.chains.length + ' chain' + (r.chains.length === 1 ? '' : 's') + '</div></div>' +
    '<div class="factor"><div class="k">Implied value</div><div class="v">' + money(r.implied_value_usd) + '</div><div class="d">rank #' + r.rank + ' of ' + D.rows.length + '</div></div>' +
    '</div>' +
    '<h3>Farm plan — 6 steps</h3>' +
    '<ol class="steps">' + r.farm_steps.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ol>';
  renderBoard();
  detailEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

rowsEl.addEventListener('click', (e) => {
  const tr = e.target.closest('tr[data-slug]');
  if (tr) showDetail(tr.getAttribute('data-slug'));
});

for (const id of ['q', 'cat', 'mintvl', 'watchonly', 'sort']) {
  document.getElementById(id).addEventListener('input', () => {
    // A new filter is a new question: the old protocol's detail no longer belongs on screen.
    selected = null;
    detailEl.hidden = true;
    detailEl.innerHTML = '';
    renderBoard();
  });
}

// ---- live view ----
const liveEl = document.getElementById('liverows');
liveEl.innerHTML = D.live.map((r) => {
  const ratio = r.mcap_usd && r.tvl_usd ? (r.mcap_usd / r.tvl_usd).toFixed(2) + '×' : '—';
  return '<tr><td><span class="name">' + esc(r.name) + '</span><span class="slug">' + esc(r.slug) + '</span></td>' +
    '<td>' + esc(r.category || '—') + '</td>' +
    '<td>' + esc(r.chains.slice(0, 3).join(', ')) + '</td>' +
    '<td class="num">' + money(r.tvl_usd) + '</td>' +
    '<td class="num"><b>' + money(r.mcap_usd) + '</b></td>' +
    '<td class="num">' + ratio + '</td>' +
    '<td class="num">' + pct(r.change_7d) + '</td></tr>';
}).join('');

// ---- set-aside view ----
document.getElementById('setaside-count').textContent = D.set_aside.length + ' of ' + D.set_aside_size;
const setAsideEl = document.getElementById('setasiderows');
setAsideEl.innerHTML = D.set_aside.map((r) => {
  return '<tr><td><span class="name">' + esc(r.name) + '</span><span class="slug">' + esc(r.slug) + '</span></td>' +
    '<td>' + esc(r.category || '—') + '</td>' +
    '<td>' + esc(r.chains.slice(0, 3).join(', ')) + '</td>' +
    '<td class="num">' + money(r.tvl_usd) + '</td>' +
    '<td class="num">' + pct(r.change_7d) + '</td>' +
    '<td>' + esc(r.reason) + '</td></tr>';
}).join('');

// ---- tabs ----
const tabBoard = document.getElementById('tab-board');
const tabLive = document.getElementById('tab-live');
const boardView = document.getElementById('board-view');
const liveView = document.getElementById('live-view');
tabBoard.addEventListener('click', () => {
  tabBoard.classList.add('active');
  tabLive.classList.remove('active');
  boardView.hidden = false;
  liveView.hidden = true;
});
tabLive.addEventListener('click', () => {
  tabLive.classList.add('active');
  tabBoard.classList.remove('active');
  liveView.hidden = false;
  boardView.hidden = true;
});

renderBoard();
