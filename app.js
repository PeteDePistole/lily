'use strict';
/* Lily – lapsen hoidon arki. Kaikki tiedot tallentuvat vain tälle laitteelle (localStorage). */

const STORE_KEY = 'lily.v1';

// ---------- Apurit ----------
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const pad = (n) => String(n).padStart(2, '0');
const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const daysBetween = (a, b) => Math.round((parseKey(dateKey(b)) - parseKey(dateKey(a))) / 86400000);
const todayKey = () => dateKey(new Date());
const nowHM = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const fmtDate = (k, opts = { weekday: 'short', day: 'numeric', month: 'numeric' }) => parseKey(k).toLocaleDateString('fi-FI', opts);

// Kuvake piirrossarjasta (index.html): ico('aamu') -> <svg><use href="#i-aamu"/></svg>
const ico = (n, cls = 'ico') => `<svg class="${cls}" aria-hidden="true" focusable="false"><use href="#i-${n}"/></svg>`;

const WD = ['su', 'ma', 'ti', 'ke', 'to', 'pe', 'la'];
const WD_ORDER = [1, 2, 3, 4, 5, 6, 0];

const PERIODS = [
  { id: 'aamu', name: 'Aamu', ico: ico('aamu'), from: 5, to: 10, span: '05–10' },
  { id: 'paiva', name: 'Päivä', ico: ico('paiva'), from: 10, to: 16, span: '10–16' },
  { id: 'ilta', name: 'Ilta', ico: ico('ilta'), from: 16, to: 21, span: '16–21' },
  { id: 'yo', name: 'Yö', ico: ico('yo'), from: 21, to: 5, span: '21–05' },
];
const periodOfHour = (h) => (h >= 5 && h < 10 ? 'aamu' : h >= 10 && h < 16 ? 'paiva' : h >= 16 && h < 21 ? 'ilta' : 'yo');
const currentPeriod = () => periodOfHour(new Date().getHours());

const FREQS = [
  { id: 'daily', name: 'Päivittäin' },
  { id: 'weekly', name: 'Viikoittain' },
  { id: 'monthly', name: 'Kuukausittain' },
  { id: 'interval', name: 'Joka N. päivä' },
];

const SHOP_CATS = ['Ruoka', 'Hygienia & vaipat', 'Vaatteet', 'Terveys', 'Lelut & tarvikkeet', 'Muu'];
const SHOP_QUICK = [
  ['Vaipat', 'Hygienia & vaipat'], ['Kosteuspyyhkeet', 'Hygienia & vaipat'], ['Perusvoide', 'Hygienia & vaipat'],
  ['Maitojauhe', 'Ruoka'], ['Soseet', 'Ruoka'], ['Puurohiutaleet', 'Ruoka'],
  ['D-vitamiini', 'Terveys'], ['Kuumemittarin paristot', 'Terveys'],
  ['Bodyt (seuraava koko)', 'Vaatteet'], ['Sukat', 'Vaatteet'], ['Pyykinpesuaine', 'Muu'],
];

// ---------- Tila ----------
function defaultState() {
  const t = todayKey();
  const r = (title, period, time, freq, extra = {}) => ({ id: uid(), title, period, time, freq, note: '', paused: false, ...extra });
  return {
    version: 1,
    settings: { theme: 'auto', nightAuto: true, accent: 'lily', fontScale: 1, childName: '' },
    routines: [
      r('Aamusyöttö', 'aamu', '07:00', 'daily'),
      r('Vaipanvaihto ja aamupesu', 'aamu', '07:30', 'daily'),
      r('D-vitamiini', 'aamu', '08:00', 'daily'),
      r('Ulkoilu / vaunulenkki', 'paiva', '11:00', 'daily'),
      r('Päiväunet', 'paiva', '12:30', 'daily'),
      r('Lasten pyykit', 'paiva', '', 'weekly', { days: [1, 4] }),
      r('Kynsien leikkaus', 'paiva', '', 'interval', { every: 7, start: t }),
      r('Vaatekokojen tarkistus', 'paiva', '', 'monthly', { monthDay: 1 }),
      r('Painon ja pituuden kirjaus', 'paiva', '', 'monthly', { monthDay: 15 }),
      r('Ostoslistan tarkistus', 'aamu', '', 'weekly', { days: [5] }),
      r('Iltasyöttö', 'ilta', '18:00', 'daily'),
      r('Kylpy', 'ilta', '18:30', 'weekly', { days: [3, 0] }),
      r('Iltapesu', 'ilta', '19:00', 'daily'),
      r('Iltasatu ja nukkumaan', 'ilta', '19:30', 'daily'),
      r('Yösyöttö', 'yo', '02:00', 'daily'),
    ],
    completions: {},
    sizes: { clothes: '', shoes: '', diaper: '' },
    notes: [
      { id: uid(), title: 'Varaa neuvola-aika', due: '', note: '', important: true, done: false, created: Date.now() },
    ],
    shopping: [
      { id: uid(), name: 'Vaipat', qty: '', cat: 'Hygienia & vaipat', done: false, created: Date.now() },
    ],
  };
}

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return normalize(JSON.parse(raw));
  } catch (e) { console.warn('Tietojen luku epäonnistui', e); }
  return defaultState();
}
function normalize(s) {
  const d = defaultState();
  return {
    ...d, ...s,
    settings: { ...d.settings, ...(s.settings || {}) },
    routines: Array.isArray(s.routines) ? s.routines : d.routines,
    notes: Array.isArray(s.notes) ? s.notes : [],
    shopping: Array.isArray(s.shopping) ? s.shopping : [],
    completions: s.completions && typeof s.completions === 'object' ? s.completions : {},
    sizes: { ...d.sizes, ...(s.sizes || {}) },
    survey: undefined, // vanhan version kyselyvastaukset jätetään pois
  };
}
let state = load();
const save = () => {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
  catch (e) { toast('Tallennus epäonnistui – laitteen tila voi olla täynnä'); }
};

const ui = {
  tab: 'tanaan',
  day: todayKey(),
  routineFilter: 'all',
  notesFilter: 'open',
  lastPeriod: currentPeriod(),
  lastDate: todayKey(),
};

// ---------- Rutiinilogiikka ----------
function isDue(r, d) {
  switch (r.freq) {
    case 'daily': return true;
    case 'weekly': return (r.days || []).includes(d.getDay());
    case 'monthly': {
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      return d.getDate() === Math.min(Number(r.monthDay) || 1, last);
    }
    case 'interval': {
      const n = Math.max(1, Number(r.every) || 1);
      const diff = daysBetween(parseKey(r.start || todayKey()), d);
      return diff >= 0 && diff % n === 0;
    }
    default: return false;
  }
}
function scheduleLabel(r) {
  switch (r.freq) {
    case 'daily': return 'Joka päivä';
    case 'weekly': {
      const days = WD_ORDER.filter((i) => (r.days || []).includes(i)).map((i) => WD[i]);
      return days.length === 7 ? 'Joka päivä' : `Viikoittain: ${days.join(', ')}`;
    }
    case 'monthly': return `Kuukauden ${r.monthDay}. päivä`;
    case 'interval': return `Joka ${r.every}. päivä`;
    default: return '';
  }
}
function nextDue(r, from = new Date()) {
  for (let i = 0; i < 400; i++) { const d = addDays(from, i); if (isDue(r, d)) return d; }
  return null;
}
// Lajittelu kellonajan mukaan; yöjaksossa iltakellonajat (21–23) ennen aamuyötä (00–04).
function sortMinutes(r) {
  if (!r.time) return 9999;
  const [h, m] = r.time.split(':').map(Number);
  let mins = h * 60 + m;
  if (r.period === 'yo' && h < 12) mins += 24 * 60;
  return mins;
}
const byTime = (a, b) => sortMinutes(a) - sortMinutes(b) || a.title.localeCompare(b.title, 'fi');

// ---------- Ulkoasu ----------
function effectiveTheme() {
  const s = state.settings;
  const h = new Date().getHours();
  if (s.nightAuto && (h >= 22 || h < 6)) return 'night';
  if (s.theme === 'auto') return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  return s.theme;
}
function applyTheme() {
  const root = document.documentElement;
  const theme = effectiveTheme();
  root.dataset.theme = theme;
  root.dataset.accent = state.settings.accent;
  root.style.setProperty('--font-scale', state.settings.fontScale);
  const frame = getComputedStyle(root).getPropertyValue('--frame').trim();
  $('meta[name="theme-color"]').setAttribute('content', frame || '#e8ddf5');
}


let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

// ---------- Dialogi ----------
const dlg = $('#dialog');
const dform = $('#dialog-form');
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

function dialogActions(canDelete) {
  return `<div class="dialog-actions">
    ${canDelete ? '<button class="btn danger small" value="delete" formnovalidate>Poista</button>' : ''}
    <div class="right">
      <button class="btn ghost" value="cancel" formnovalidate>Peruuta</button>
      <button class="btn" value="save">Tallenna</button>
    </div></div>`;
}
function openDialog(html, { onSave, onDelete, onOpen } = {}) {
  dform.innerHTML = html;
  dform.onsubmit = (e) => {
    const v = e.submitter?.value;
    if (v === 'save' && onSave) {
      if (onSave(new FormData(dform)) === false) e.preventDefault();
    } else if (v === 'delete' && onDelete) {
      if (!confirm('Poistetaanko pysyvästi?')) { e.preventDefault(); return; }
      onDelete();
    }
  };
  dlg.showModal();
  onOpen?.();
}

// ---------- Navigaatio ----------
const TABS = ['tanaan', 'rutiinit', 'muistilista', 'ostokset'];
function setTab(tab) {
  if (!TABS.includes(tab)) tab = 'tanaan';
  ui.tab = tab;
  $$('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  if (location.hash.slice(1) !== tab) history.replaceState(null, '', '#' + tab);
  render();
  window.scrollTo(0, 0);
  // Porrastettu sisääntulo vain välilehteä vaihtaessa, ei jokaisella kuittauksella.
  view.classList.remove('enter');
  void view.offsetWidth;
  view.classList.add('enter');
  clearTimeout(enterTimer);
  enterTimer = setTimeout(() => view.classList.remove('enter'), 1000);
}
let enterTimer;
$$('.tab').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
window.addEventListener('hashchange', () => setTab(location.hash.slice(1)));

const view = $('#view');
function render() {
  $('#topbar-center').innerHTML = '';
  const renderers = { tanaan: renderToday, rutiinit: renderRoutines, muistilista: renderNotes, ostokset: renderShopping };
  view.innerHTML = renderers[ui.tab]();
  afterRender[ui.tab]?.();
}
const afterRender = {};
$('#topbar-center').addEventListener('click', (e) => {
  const t = e.target.closest('[data-act="day"]');
  if (t) changeDay(Number(t.dataset.d));
});
function changeDay(n) {
  ui.day = n === 0 ? todayKey() : dateKey(addDays(parseKey(ui.day), n));
  render();
}

// ---------- Tänään ----------
function renderToday() {
  const d = parseKey(ui.day);
  const isToday = ui.day === todayKey();
  const comp = state.completions[ui.day] || {};
  const due = state.routines.filter((r) => !r.paused && isDue(r, d)).sort(byTime);
  const done = due.filter((r) => comp[r.id]).length;
  const pct = due.length ? Math.round((done / due.length) * 100) : 0;
  const cur = isToday ? currentPeriod() : null;

  const dayTitle = isToday ? 'Tänään' : ui.day === dateKey(addDays(new Date(), 1)) ? 'Huomenna'
    : ui.day === dateKey(addDays(new Date(), -1)) ? 'Eilen' : fmtDate(ui.day, { weekday: 'long' });

  const rhythm = PERIODS.map((p) => {
    const list = due.filter((r) => r.period === p.id);
    const left = list.filter((r) => !comp[r.id]).length;
    return `<button data-act="jump" data-p="${p.id}" class="${p.id === cur ? 'current' : ''}">
      <span class="r-ico" aria-hidden="true">${p.ico}</span>
      <span class="r-text"><span class="r-name">${p.name}</span>
      <span class="r-count">${list.length ? (left ? `${left} jäljellä` : 'valmis ✓') : '–'}</span></span></button>`;
  }).join('');

  const periods = PERIODS.map((p) => {
    const list = due.filter((r) => r.period === p.id);
    if (!list.length) return '';
    return `<section class="card period" data-p="${p.id}" id="p-${p.id}">
      <div class="period-head"><h3><span class="p-badge" aria-hidden="true">${p.ico}</span>${p.name}${p.id === cur ? '<span class="now">nyt</span>' : ''}</h3>
        <span class="muted small">${p.span}</span></div>
      <ul class="list">${list.map((r) => routineCheckItem(r, comp[r.id])).join('')}</ul>
    </section>`;
  }).join('');

  // Päivän valinta näytetään yläpalkissa logon ja asetusnapin välissä.
  $('#topbar-center').innerHTML = `
    <button class="icon-btn nav" data-act="day" data-d="-1" aria-label="Edellinen päivä">‹</button>
    <button type="button" class="day-title" data-act="day" data-d="0" ${isToday ? 'aria-current="date"' : 'title="Palaa tähän päivään"'}><span class="day-name">${esc(dayTitle)}</span><span class="muted small">${state.settings.childName.trim() ? `${esc(state.settings.childName.trim())} · ` : ''}${fmtDate(ui.day, { day: 'numeric', month: 'long', year: 'numeric' })}</span></button>
    <button class="icon-btn nav" data-act="day" data-d="1" aria-label="Seuraava päivä">›</button>`;

  return `


  <section class="card summary">
    <div class="big">${done}<small>/${due.length}</small></div>
    <div style="flex:1">
      <div class="small muted" style="margin-bottom:6px">${due.length ? (done === due.length ? 'Kaikki päivän rutiinit tehty' : 'rutiinia tehty') : 'Ei rutiineja tälle päivälle'}</div>
      <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>
    </div>
  </section>

  <div class="rhythm" aria-label="Vuorokauden rytmi">${rhythm}</div>

  ${periods || `<div class="card empty"><span class="e-ico">${ico('kukka')}</span>Ei rutiineja tälle päivälle.<br><button class="btn small" style="margin-top:10px" data-act="goto" data-tab="rutiinit">Lisää rutiineja</button></div>`}`;
}
function routineCheckItem(r, doneAt) {
  const meta = [r.freq !== 'daily' ? scheduleLabel(r) : '', r.note, doneAt ? `✓ klo ${doneAt}` : ''].filter(Boolean).map(esc).join(' · ');
  return `<li class="item ${doneAt ? 'done' : ''}">
    <input type="checkbox" class="check" data-act="toggle-routine" data-id="${r.id}" ${doneAt ? 'checked' : ''} aria-label="Merkitse tehdyksi: ${esc(r.title)}">
    <div class="item-main"><div class="item-title">${esc(r.title)}</div>${meta ? `<div class="item-meta">${meta}</div>` : ''}</div>
    ${r.time ? `<span class="time-chip">${esc(r.time)}</span>` : ''}
  </li>`;
}

// ---------- Rutiinit ----------
function renderRoutines() {
  const f = ui.routineFilter;
  const list = state.routines.filter((r) => f === 'all' || r.freq === f).sort(byTime);
  const count = (id) => state.routines.filter((r) => id === 'all' || r.freq === id).length;
  const filters = [{ id: 'all', name: 'Kaikki' }, ...FREQS].map((x) =>
    `<button data-act="rfilter" data-f="${x.id}" class="${f === x.id ? 'on' : ''}">${x.name} (${count(x.id)})</button>`).join('');

  const groups = PERIODS.map((p) => {
    const items = list.filter((r) => r.period === p.id);
    if (!items.length) return '';
    return `<section class="card period" data-p="${p.id}">
      <div class="period-head"><h3><span class="p-badge" aria-hidden="true">${p.ico}</span>${p.name}</h3><span class="muted small">${p.span}</span></div>
      <ul class="list">${items.map((r) => {
        const nd = nextDue(r);
        const ndLabel = r.paused ? 'tauolla' : nd ? (dateKey(nd) === todayKey() ? 'tänään' : `seuraavaksi ${fmtDate(dateKey(nd))}`) : '';
        return `<li class="item" style="cursor:pointer" data-act="edit-routine" data-id="${r.id}">
          <div class="item-main"><div class="item-title">${esc(r.title)} ${r.paused ? '<span class="tag">tauolla</span>' : ''}</div>
          <div class="item-meta">${esc(scheduleLabel(r))}${ndLabel && !r.paused ? ' · ' + esc(ndLabel) : ''}${r.note ? ' · ' + esc(r.note) : ''}</div></div>
          ${r.time ? `<span class="time-chip">${esc(r.time)}</span>` : ''}
          <div class="item-actions"><button data-act="edit-routine" data-id="${r.id}" aria-label="Muokkaa">${ico('kyna')}</button></div>
        </li>`;
      }).join('')}</ul></section>`;
  }).join('');

  $('#topbar-center').innerHTML = '<h2 class="topbar-title">Muokkaa rutiineja</h2>';

  return `
  <div class="segmented" style="margin-top:8px">${filters}</div>
  ${groups || `<div class="card empty"><span class="e-ico">${ico('rutiinit')}</span>Ei rutiineja tässä ryhmässä.</div>`}
  <button class="fab" data-act="add-routine" aria-label="Lisää rutiini">+</button>`;
}

function routineForm(r) {
  const isNew = !r;
  const now = new Date();
  r = r || { title: '', period: currentPeriod(), time: '', freq: 'daily', days: [now.getDay()], monthDay: now.getDate(), every: 7, start: todayKey(), note: '', paused: false };
  return `
  <h2>${isNew ? 'Uusi rutiini' : 'Muokkaa rutiinia'}</h2>
  <label class="field"><span>Nimi</span><input type="text" name="title" required maxlength="80" value="${esc(r.title)}" placeholder="esim. D-vitamiini"></label>
  <div class="row">
    <label class="field"><span>Kellonaika (valinnainen)</span><input type="time" name="time" value="${esc(r.time)}"></label>
    <label class="field"><span>Vuorokauden aika</span><select name="period">${PERIODS.map((p) => `<option value="${p.id}" ${p.id === r.period ? 'selected' : ''}>${p.name} ${p.span}</option>`).join('')}</select></label>
  </div>
  <label class="field"><span>Toistuvuus</span><select name="freq">${FREQS.map((x) => `<option value="${x.id}" ${x.id === r.freq ? 'selected' : ''}>${x.name}</option>`).join('')}</select></label>
  <div class="field" data-freq="weekly"><span class="muted small" style="display:block;margin-bottom:4px">Viikonpäivät</span>
    <div class="weekdays">${WD_ORDER.map((i) => `<label><input type="checkbox" name="days" value="${i}" ${(r.days || []).includes(i) ? 'checked' : ''}><span>${WD[i]}</span></label>`).join('')}</div></div>
  <label class="field" data-freq="monthly"><span>Päivä kuukaudesta (1–31)</span><input type="number" name="monthDay" min="1" max="31" value="${esc(r.monthDay || 1)}"></label>
  <div class="row" data-freq="interval">
    <label class="field"><span>Joka … päivä</span><input type="number" name="every" min="2" max="365" value="${esc(r.every || 7)}"></label>
    <label class="field"><span>Alkaen</span><input type="date" name="start" value="${esc(r.start || todayKey())}"></label>
  </div>
  <label class="field"><span>Lisätieto (valinnainen)</span><input type="text" name="note" maxlength="120" value="${esc(r.note)}" placeholder="esim. 1 tippa"></label>
  <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="paused" ${r.paused ? 'checked' : ''}> Tauolla (ei näy Tänään-näkymässä)</label>
  ${dialogActions(!isNew)}`;
}
function editRoutine(id) {
  const r = state.routines.find((x) => x.id === id);
  openDialog(routineForm(r), {
    onOpen: () => {
      const freq = dform.elements.freq;
      const sync = () => $$('[data-freq]', dform).forEach((el) => { el.hidden = el.dataset.freq !== freq.value; });
      freq.addEventListener('change', sync); sync();
      dform.elements.time.addEventListener('change', (e) => {
        if (e.target.value) dform.elements.period.value = periodOfHour(Number(e.target.value.split(':')[0]));
      });
      dform.elements.title.focus();
    },
    onSave: (fd) => {
      const data = {
        title: fd.get('title').trim(), time: fd.get('time'), period: fd.get('period'), freq: fd.get('freq'),
        days: fd.getAll('days').map(Number), monthDay: Math.min(31, Math.max(1, Number(fd.get('monthDay')) || 1)),
        every: Math.max(2, Number(fd.get('every')) || 7), start: fd.get('start') || todayKey(),
        note: fd.get('note').trim(), paused: fd.get('paused') === 'on',
      };
      if (!data.title) { toast('Anna rutiinille nimi'); return false; }
      if (data.freq === 'weekly' && !data.days.length) { toast('Valitse vähintään yksi viikonpäivä'); return false; }
      if (r) Object.assign(r, data); else state.routines.push({ id: uid(), ...data });
      save(); render(); toast(r ? 'Rutiini päivitetty' : 'Rutiini lisätty');
    },
    onDelete: () => {
      state.routines = state.routines.filter((x) => x.id !== id);
      Object.values(state.completions).forEach((c) => delete c[id]);
      save(); render(); toast('Rutiini poistettu');
    },
  });
}

// ---------- Muistilista ----------
function dueLabel(n) {
  if (!n.due) return '';
  const diff = daysBetween(new Date(), parseKey(n.due));
  if (diff === 0) return 'Tänään';
  if (diff === 1) return 'Huomenna';
  if (diff < 0 && !n.done) return `Myöhässä ${-diff} pv`;
  return fmtDate(n.due);
}
function noteItem(n) {
  const late = n.due && !n.done && n.due < todayKey();
  const meta = [dueLabel(n), n.note].filter(Boolean);
  return `<li class="item ${n.done ? 'done' : ''}">
    <input type="checkbox" class="check" data-act="toggle-note" data-id="${n.id}" ${n.done ? 'checked' : ''} aria-label="Merkitse tehdyksi: ${esc(n.title)}">
    <div class="item-main"><div class="item-title">${n.important ? ico('tahti', 'ico ico-inline') : ''}${esc(n.title)}</div>
      ${meta.length ? `<div class="item-meta" ${late ? 'style="color:var(--danger)"' : ''}>${meta.map(esc).join(' · ')}</div>` : ''}</div>
    <div class="item-actions"><button data-act="edit-note" data-id="${n.id}" aria-label="Muokkaa">${ico('kyna')}</button></div>
  </li>`;
}
function renderNotes() {
  const open = state.notes.filter((n) => !n.done).sort((a, b) =>
    (b.important - a.important) || (a.due || '9999').localeCompare(b.due || '9999') || a.created - b.created);
  const done = state.notes.filter((n) => n.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  const showOpen = ui.notesFilter === 'open';
  const list = showOpen ? open : done;
  $('#topbar-center').innerHTML = '<h2 class="topbar-title">Muistilista</h2>';
  return `
  <form class="card quick-add" data-form="note" style="flex-wrap:wrap;margin-top:8px">
    <input type="text" name="title" placeholder="Lisää muistettava asia…" maxlength="120" aria-label="Uusi muistettava asia" required style="min-width:180px">
    <input type="date" name="due" aria-label="Eräpäivä (valinnainen)" style="width:auto;flex:0 0 150px">
    <button class="btn">Lisää</button>
  </form>
  <div class="segmented">
    <button data-act="nfilter" data-f="open" class="${showOpen ? 'on' : ''}">Avoimet (${open.length})</button>
    <button data-act="nfilter" data-f="done" class="${!showOpen ? 'on' : ''}">Tehdyt (${done.length})</button>
  </div>
  <section class="card">
    ${list.length ? `<ul class="list">${list.map(noteItem).join('')}</ul>` : `<div class="empty"><span class="e-ico">${ico(showOpen ? 'kukka' : 'muistilista')}</span>${showOpen ? 'Ei avoimia asioita.' : 'Ei vielä tehtyjä.'}</div>`}
  </section>
  ${!showOpen && done.length ? '<p style="text-align:right"><button class="btn danger small" data-act="clear-notes">Poista tehdyt</button></p>' : ''}`;
}
function editNote(id) {
  const n = state.notes.find((x) => x.id === id);
  if (!n) return;
  openDialog(`
    <h2>Muokkaa</h2>
    <label class="field"><span>Asia</span><input type="text" name="title" required maxlength="120" value="${esc(n.title)}"></label>
    <label class="field"><span>Eräpäivä (valinnainen)</span><input type="date" name="due" value="${esc(n.due)}"></label>
    <label class="field"><span>Lisätieto</span><input type="text" name="note" maxlength="200" value="${esc(n.note)}"></label>
    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="important" ${n.important ? 'checked' : ''}> ${ico('tahti', 'ico ico-inline')} Tärkeä (näkyy listan kärjessä)</label>
    ${dialogActions(true)}`, {
    onSave: (fd) => {
      const title = fd.get('title').trim();
      if (!title) return false;
      Object.assign(n, { title, due: fd.get('due'), note: fd.get('note').trim(), important: fd.get('important') === 'on' });
      save(); render();
    },
    onDelete: () => { state.notes = state.notes.filter((x) => x.id !== id); save(); render(); toast('Poistettu'); },
  });
}

// ---------- Ostokset ----------
function shopItem(s) {
  return `<li class="item ${s.done ? 'done' : ''}">
    <input type="checkbox" class="check" data-act="toggle-shop" data-id="${s.id}" ${s.done ? 'checked' : ''} aria-label="Merkitse hankituksi: ${esc(s.name)}">
    <div class="item-main"><div class="item-title">${esc(s.name)} ${s.qty ? `<span class="tag">${esc(s.qty)}</span>` : ''}</div>
      ${s.note ? `<div class="item-meta">${esc(s.note)}</div>` : ''}</div>
    <div class="item-actions"><button data-act="edit-shop" data-id="${s.id}" aria-label="Muokkaa">${ico('kyna')}</button></div>
  </li>`;
}
function renderShopping() {
  const open = state.shopping.filter((s) => !s.done);
  const done = state.shopping.filter((s) => s.done);
  const openNames = new Set(open.map((s) => s.name.toLowerCase()));
  const groups = SHOP_CATS.map((c) => {
    const items = open.filter((s) => (SHOP_CATS.includes(s.cat) ? s.cat : 'Muu') === c);
    if (!items.length) return '';
    return `<section class="card"><div class="period-head"><h3>${esc(c)}</h3><span class="muted small">${items.length}</span></div>
      <ul class="list">${items.map(shopItem).join('')}</ul></section>`;
  }).join('');
  $('#topbar-center').innerHTML = '<h2 class="topbar-title">Hankinnat ja ostokset</h2>';
  return `
  <form class="card quick-add" data-form="shop" style="flex-wrap:wrap;margin-top:8px">
    <input type="text" name="name" placeholder="Lisää tuote…" maxlength="80" aria-label="Uusi tuote" required style="min-width:160px">
    <select name="cat" aria-label="Kategoria" style="width:auto;flex:1 1 140px">${SHOP_CATS.map((c) => `<option>${esc(c)}</option>`).join('')}</select>
    <button class="btn">Lisää</button>
  </form>
  <div class="card sizes">
    ${SIZES.map((z) => `<label class="size" title="${z.label}"><span class="size-ico" aria-hidden="true">${z.ico}</span>
      <input type="text" data-size="${z.id}" value="${esc(state.sizes[z.id])}" maxlength="12" aria-label="${z.label}" placeholder="–" autocomplete="off"></label>`).join('')}
  </div>
  <div style="margin:0 0 14px">
    <div class="muted small" style="margin-bottom:6px">Usein tarvittavat – napauta lisätäksesi</div>
    <div class="chips">${SHOP_QUICK.map(([n, c]) => `<button class="chip ${openNames.has(n.toLowerCase()) ? 'on' : ''}" data-act="quick-shop" data-n="${esc(n)}" data-c="${esc(c)}">${openNames.has(n.toLowerCase()) ? '✓ ' : '+ '}${esc(n)}</button>`).join('')}</div>
  </div>
  ${groups || `<div class="card empty"><span class="e-ico">${ico('ostokset')}</span>Ostoslista on tyhjä.</div>`}
  ${done.length ? `<section class="card"><div class="period-head"><h3>Hankittu</h3><button class="btn danger small" data-act="clear-shop">Tyhjennä</button></div>
    <ul class="list">${done.map(shopItem).join('')}</ul></section>` : ''}`;
}
// Lapsen tämän hetken koot: näytetään pelkkinä ikoneina, nimi ruudunlukijalle ja vihjeeksi.
const SIZES = [
  { id: 'clothes', ico: ico('vaate'), label: 'Vaatteiden koko' },
  { id: 'shoes', ico: ico('kenka'), label: 'Kengän koko' },
  { id: 'diaper', ico: ico('vaippa'), label: 'Vaipan koko' },
];
function addShop(name, cat) {
  name = name.trim();
  if (!name) return;
  const existing = state.shopping.find((s) => !s.done && s.name.toLowerCase() === name.toLowerCase());
  if (existing) { toast(`${name} on jo listalla`); return; }
  state.shopping.push({ id: uid(), name, qty: '', cat, note: '', done: false, created: Date.now() });
  save(); render(); toast(`Lisätty: ${name}`);
}
function editShop(id) {
  const s = state.shopping.find((x) => x.id === id);
  if (!s) return;
  openDialog(`
    <h2>Muokkaa tuotetta</h2>
    <label class="field"><span>Tuote</span><input type="text" name="name" required maxlength="80" value="${esc(s.name)}"></label>
    <div class="row">
      <label class="field"><span>Määrä</span><input type="text" name="qty" maxlength="20" value="${esc(s.qty)}" placeholder="esim. 2 pkt"></label>
      <label class="field"><span>Kategoria</span><select name="cat">${SHOP_CATS.map((c) => `<option ${c === s.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
    </div>
    <label class="field"><span>Lisätieto</span><input type="text" name="note" maxlength="120" value="${esc(s.note)}" placeholder="esim. koko 4, merkki"></label>
    ${dialogActions(true)}`, {
    onSave: (fd) => {
      const name = fd.get('name').trim();
      if (!name) return false;
      Object.assign(s, { name, qty: fd.get('qty').trim(), cat: fd.get('cat'), note: fd.get('note').trim() });
      save(); render();
    },
    onDelete: () => { state.shopping = state.shopping.filter((x) => x.id !== id); save(); render(); },
  });
}

// ---------- Asetukset ----------
const ACCENTS = [
  { id: 'lily', name: 'Lily', color: '#e07ba8' }, { id: 'salvia', name: 'Salvia', color: '#4e7b63' },
  { id: 'taivas', name: 'Taivas', color: '#3f6f99' }, { id: 'persikka', name: 'Persikka', color: '#b5562f' },
  { id: 'laventeli', name: 'Laventeli', color: '#6e5a9e' },
];
const THEMES = [
  { id: 'light', name: 'Vaalea', ico: ico('paiva', 'ico ico-inline') }, { id: 'dark', name: 'Tumma', ico: ico('yo', 'ico ico-inline') },
  { id: 'auto', name: 'Laitteen mukaan', ico: ico('auto', 'ico ico-inline') }, { id: 'night', name: 'Yötila', ico: ico('tahti', 'ico ico-inline') },
];
function openSettings() {
  const s = state.settings;
  openDialog(`
    <h2>Asetukset</h2>

    <label class="field"><span>Lapsen nimi tai lempinimi (näkyy päivämäärän edessä)</span><input type="text" name="childName" maxlength="40" value="${esc(s.childName)}"></label>
    <div class="field"><span class="muted small" style="display:block;margin-bottom:6px">Teema</span>
      <div class="theme-pick" role="radiogroup" aria-label="Teema">
        ${THEMES.map((t) => `<label class="theme-opt"><input type="radio" name="theme" value="${t.id}" ${s.theme === t.id ? 'checked' : ''}><i class="theme-prev" data-prev="${t.id}" aria-hidden="true"></i><span>${t.ico} ${t.name}</span></label>`).join('')}
      </div></div>
    <label style="display:flex;gap:8px;align-items:center;margin-bottom:14px"><input type="checkbox" name="nightAuto" ${s.nightAuto ? 'checked' : ''}> Yötila automaattisesti klo 22–06 (ohittaa valitun teeman yöllä, ei häikäise yösyötöillä)</label>
    <div class="field"><span class="muted small" style="display:block;margin-bottom:6px">Korostusväri</span>
      <div class="swatches">${ACCENTS.map((a) => `<label class="swatch"><input type="radio" name="accent" value="${a.id}" ${s.accent === a.id ? 'checked' : ''}><i style="background:${a.color}"></i>${a.name}</label>`).join('')}</div></div>
    <label class="field"><span>Tekstin koko</span><select name="fontScale">
      ${[['0.9', 'Pieni'], ['1', 'Normaali'], ['1.12', 'Suuri'], ['1.25', 'Erittäin suuri']].map(([v, l]) => `<option value="${v}" ${String(s.fontScale) === v ? 'selected' : ''}>${l}</option>`).join('')}
    </select></label>
    <div class="card" style="background:var(--surface-2);box-shadow:none">
      <h3 style="margin-bottom:6px">Tiedot</h3>
      <p class="muted small" style="margin-top:0">Tiedot tallentuvat vain tälle laitteelle. Ota varmuuskopio ennen puhelimen vaihtoa tai selaimen tietojen tyhjennystä.</p>
      <div class="chips">
        <button type="button" class="btn ghost small" id="exp-btn">Vie varmuuskopio</button>
        <label class="btn ghost small" style="cursor:pointer">Tuo varmuuskopio<input type="file" id="imp-file" accept="application/json,.json" hidden></label>
        <button type="button" class="btn danger small" id="reset-btn">Palauta alkutila</button>
      </div>
    </div>
    ${dialogActions(false)}`, {
    onOpen: () => {
      // Teeman esikatselu heti valittaessa; suljettaessa palautetaan tallennettu tila.
      $$('input[name="theme"]', dform).forEach((el) => el.addEventListener('change', () => {
        document.documentElement.dataset.theme = el.value === 'auto'
          ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : el.value;
      }));
      dlg.addEventListener('close', applyTheme, { once: true });
      $('#exp-btn').onclick = () => download(`lily-varmuuskopio-${todayKey()}.json`, JSON.stringify(state, null, 2), 'application/json');
      $('#imp-file').onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
          const data = JSON.parse(await file.text());
          if (!Array.isArray(data.routines)) throw new Error('virheellinen');
          if (!confirm('Korvataanko nykyiset tiedot varmuuskopiolla?')) return;
          state = normalize(data); save(); applyTheme(); dlg.close(); render(); toast('Varmuuskopio palautettu');
        } catch { toast('Tiedostoa ei voitu lukea'); }
      };
      $('#reset-btn').onclick = () => {
        if (!confirm('Poistetaanko kaikki tiedot ja palautetaan esimerkkirutiinit? Tätä ei voi perua.')) return;
        state = defaultState(); save(); applyTheme(); dlg.close(); render(); toast('Alkutila palautettu');
      };
    },
    onSave: (fd) => {
      Object.assign(state.settings, {
        childName: fd.get('childName').trim(), theme: fd.get('theme'), nightAuto: fd.get('nightAuto') === 'on',
        accent: fd.get('accent') || 'lily', fontScale: Number(fd.get('fontScale')) || 1,
      });
      save(); applyTheme(); render(); toast('Asetukset tallennettu');
    },
  });
}
$('#settings-btn').addEventListener('click', openSettings);

function download(name, text, type = 'text/plain') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- Tapahtumat ----------
view.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act]');
  if (!t || t.matches('input[type="checkbox"]')) return;
  const { act, id } = t.dataset;
  switch (act) {
    case 'day': changeDay(Number(t.dataset.d)); break;
    case 'jump': $(`#p-${t.dataset.p}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); break;
    case 'goto': setTab(t.dataset.tab); break;
    case 'rfilter': ui.routineFilter = t.dataset.f; render(); break;
    case 'add-routine': editRoutine(null); break;
    case 'edit-routine': e.stopPropagation(); editRoutine(id); break;
    case 'nfilter': ui.notesFilter = t.dataset.f; render(); break;
    case 'edit-note': editNote(id); break;
    case 'clear-notes':
      if (confirm('Poistetaanko kaikki tehdyt asiat?')) { state.notes = state.notes.filter((n) => !n.done); save(); render(); }
      break;
    case 'quick-shop': addShop(t.dataset.n, t.dataset.c); break;
    case 'edit-shop': editShop(id); break;
    case 'clear-shop': state.shopping = state.shopping.filter((s) => !s.done); save(); render(); toast('Hankitut poistettu'); break;
  }
});

view.addEventListener('change', (e) => {
  const t = e.target;
  const { act, id } = t.dataset;
  if (act === 'toggle-routine') {
    const c = (state.completions[ui.day] ||= {});
    if (t.checked) c[id] = ui.day === todayKey() ? nowHM() : '–'; else delete c[id];
    if (!Object.keys(c).length) delete state.completions[ui.day];
    pruneCompletions(); save(); render();
  } else if (act === 'toggle-note') {
    const n = state.notes.find((x) => x.id === id);
    if (n) { n.done = t.checked; n.doneAt = t.checked ? Date.now() : null; save(); render(); if (t.checked) toast('Tehty ✓'); }
  } else if (act === 'toggle-shop') {
    const s = state.shopping.find((x) => x.id === id);
    if (s) { s.done = t.checked; save(); render(); }
  }
});
// Koot tallentuvat kirjoittaessa ilman uudelleenpiirtoa (kohdistus säilyy).
view.addEventListener('input', (e) => {
  const k = e.target.dataset.size;
  if (!k) return;
  state.sizes[k] = e.target.value.trim();
  save();
});

view.addEventListener('submit', (e) => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  const fd = new FormData(f);
  if (f.dataset.form === 'note') {
    const title = fd.get('title').trim();
    if (!title) return;
    state.notes.push({ id: uid(), title, due: fd.get('due') || '', note: '', important: false, done: false, created: Date.now() });
    save(); ui.notesFilter = 'open'; render(); $('input[name="title"]', view)?.focus();
  } else if (f.dataset.form === 'shop') {
    addShop(fd.get('name'), fd.get('cat'));
    $('input[name="name"]', view)?.focus();
  }
});

// Vanhat kuittaukset (yli 120 pv) siivotaan, ettei tallennustila täyty.
function pruneCompletions() {
  const limit = dateKey(addDays(new Date(), -120));
  Object.keys(state.completions).forEach((k) => { if (k < limit) delete state.completions[k]; });
}

// ---------- Ajastettu päivitys (vaihtuva vuorokaudenaika, keskiyö, yötila) ----------
setInterval(() => {
  const p = currentPeriod();
  const d = todayKey();
  applyTheme();
  if (d !== ui.lastDate) { if (ui.day === ui.lastDate) ui.day = d; ui.lastDate = d; ui.lastPeriod = p; if (!dlg.open) render(); }
  else if (p !== ui.lastPeriod) { ui.lastPeriod = p; if (ui.tab === 'tanaan' && !dlg.open) render(); }
}, 60 * 1000);
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);

// ---------- Zoomauksen esto ----------
// iPhonen Safari ohittaa viewportin user-scalable=no -asetuksen, joten nipistyseleet estetään erikseen.
['gesturestart', 'gesturechange', 'gestureend'].forEach((ev) =>
  document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

// ---------- Käynnistys ----------
applyTheme();
setTab(location.hash.slice(1) || 'tanaan');
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
