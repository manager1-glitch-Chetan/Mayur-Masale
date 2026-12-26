
/* Helpers, roles, storage, form fields, tables and dialogs. Business rules live in core.js. */
const { num, r2, qty, iso, daysAgo, slug, same, back, progress, dmy } = Core;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const nf = (n, d = 0) => Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: 2 });
const m2 = n => nf(n, 2);
const rs = n => n == null ? '' : '₹' + nf(n, n % 1 ? 2 : 0);
const day = s => s ? new Date(s + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const when = t => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const wait = ms => new Promise(r => setTimeout(r, ms));
const framed = !!window.claude;
const LS = {
  get(k) { try { return JSON.parse(localStorage.getItem('mayur-' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('mayur-' + k, JSON.stringify(v)); } catch { } },
  del(k) { try { localStorage.removeItem('mayur-' + k); } catch { } },
};

/* ---------- icons ---------- */
const ICON = {
  search: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14M15 15l6 6',
  home: 'M3 11 12 3l9 8M5 9.5V21h14V9.5M10 21v-6h4v6', orders: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', dispatch: 'M2 6h12v10H2zM14 10h4l4 3v3h-8M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4M18 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  billing: 'M4 4h16v16H4zM8 8h8M8 12h3M14 12h2M8 16h3M14 16h2', invoices: 'M6 2h9l4 4v16H6zM14 2v5h5M9 12h7M9 16h7', tally: 'M4 4h16v16H4zM4 10h16M4 15h16M10 4v16', recon: 'M12 3v18M5 7h14M5 7l-3 7h6zM19 7l-3 7h6M8 21h8',
  inbox: 'M4 4h16v12H9l-5 5z', chats: 'M3 4h12v8H8l-5 4zM18 9h3v11l-4-3H9v-2', contacts: 'M5 3h14v18H5zM12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4M8.500 17c0-5 7-5 7 0', templates: 'M4 4h16v5H4zM4 13h7v7H4zM15 13h5v7h-5z', campaigns: 'M3 10v4h4l8 5V5L7 10zM18 9a4 4 0 0 1 0 6',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l4 2', check: 'M4 13l5 5L20 6', setup: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5M8 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5',
  reports: 'M4 20V10M10 20V4M16 20v-8M22 20H2', ai: 'M12 3l2 6 6 3-6 3-2 6-2-6-6-3 6-3z', masters: 'M4 6c0-4 16-4 16 0v12c0 4-16 4-16 0zM4 6c0 4 16 4 16 0M4 12c0 4 16 4 16 0', users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21c0-9 14-9 14 0M17 4a4 4 0 0 1 0 7M19 14c2 1 3 4 3 7',
  down: 'M6 9l6 6 6-6', upload: 'M12 16V4M7 9l5-5 5 5M4 16v5h16v-5', dbl: 'M1 13l4 4L14 7M10 16l1 1L22 7', send: 'M3 11 21 3l-7 18-3-7z', reply: 'M9 7 4 12l5 5M4 12h9c5 0 7 3 7 7', link: 'M10 14a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l1-1', play: 'M5 3l16 9-16 9z', plus: 'M12 5v14M5 12h14', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-9 16-9 16 0', phone: 'M6 3h4l2 5-3 2c1 3 2 4 5 5l2-3 5 2v4c-9 3-19-7-15-15z', pin: 'M12 22c9-10 8-19 0-19S3 12 12 22zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5', cal: 'M4 6h16v15H4zM4 11h16M8 3v5M16 3v5', box: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10', tag: 'M3 3h9l9 9-9 9-9-9zM8 8h.01', bag: 'M7 8c-6 13-3 13 5 13s11 0 5-13zM7 8h10M8 3l2 5M16 3l-2 5M8 3h8', layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5', note: 'M5 3h14v12l-6 6H5zM13 21v-6h6M9 8h6M9 12h4', hash: 'M9 3 7 21M17 3l-2 18M4 9h17M3 15h17', copy: 'M8 8h13v13H8zM16 8V3H3v13h5', image: 'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M16 9h.01', rupee: 'M6 4h12M6 9h12M9 4c8 0 8 10-3 10l9 7',  menu: 'M3 6h18M3 12h18M3 18h18', x: 'M5 5l14 14M19 5 5 19', file: 'M6 2h9l4 4v16H6zM14 2v5h5', back: 'M15 5l-7 7 7 7',
};
const ic = (n, w) => `<svg viewBox="0 0 24 24"${w ? ` width="${w}" height="${w}" style="vertical-align:-3px"` : ''} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;

/* ---------- pages and roles ---------- */
const PAGES = [['home', 'Dashboard', 'home'], ['orders', 'Orders', 'orders'], ['dispatch', 'Dispatch', 'dispatch'], ['excel', 'Excel Upload', 'tally'], ['whatsapp', 'WhatsApp', 'inbox'], ['setup', 'Settings', 'setup']];
/* starting access for each role: r = read, w = write. Settings can change it for each person. */
const ROLE = {
  'Order Entry': { home: 'r', orders: 'w', dispatch: 'r', whatsapp: 'w' },
  Dispatch: { home: 'r', orders: 'r', dispatch: 'w', excel: 'r' },
  Billing: { home: 'r', orders: 'r', dispatch: 'w', excel: 'w', whatsapp: 'w' },
  'CRM Staff': { home: 'r', orders: 'w', whatsapp: 'w' },
};
const READONLY = ['home'];
/* an action is allowed when the person can write on any of these pages */
const ACT = { order: ['orders'], dispatch: ['dispatch'], excel: ['excel'], send: ['orders', 'dispatch', 'excel', 'whatsapp'], whatsapp: ['whatsapp'], contacts: ['whatsapp', 'setup'], setup: ['setup'] };
const NEED = {}; for (const [k, v] of Object.entries({
  order: 'newOrder fromMsg fromText orderSave orderDraft orderEdit cvOrder cxOpen cxSave packSave', dispatch: 'dpOpen dpEdit dpSave dpCancel dpCancelOk retOpen retSave', excel: 'fbOpen fbSave fbSample fbAll fbSend upOpen upSave upBack upBackOk', send: 'sdGo retry waOpen orderSend dspSend finSend',
  whatsapp: 'reply quick tplPick tplGo simIn recIn recInOk tpEdit tpSave tpSend tpSubmit tpOk tpNo tpNoOk tpDel tpDelOk tplStd cpNew cpSave cpTest cpRetry cpGo cpDel', contacts: 'ctNew ctEdit ctSave ctImport', setup: 'imOpen imSave msEdit msSave msDel msDelOk usEdit usSave restoreOk goLive goLiveOk demoReset goDemo backup cfSave',
})) v.split(' ').forEach(a => { NEED[a] = k; });
const OLDKEY = { excel: 'tally', whatsapp: 'inbox' };
const accessOf = (u, p) => { if (!u) return ''; if (u.role === 'Admin') return 'w'; if (p === 'home') return 'r'; const v = u.access ? u.access[p] ?? u.access[OLDKEY[p]] : ROLE[u.role]?.[p]; return v === 'n' ? '' : v || ''; };
const role = () => me().role;
const sees = p => p === 'track' ? !!accessOf(me(), 'orders') : p === 'order' ? accessOf(me(), 'orders') === 'w' : !!accessOf(me(), p);
const canU = (u, a) => ACT[a].some(p => accessOf(u, p) === 'w');
const can = a => canU(me(), a);
const need = a => { if (!can(a)) throw Error('You have read-only access here. Ask an Admin for write access.'); };

/* ---------- storage: sample data, shared database, or this browser ---------- */
const COLL = ['parties', 'products', 'marks', 'packs', 'cities', 'transporters', 'drivers', 'orders', 'dispatches', 'invoices', 'recon', 'messages', 'templates', 'campaigns', 'users', 'audit', 'config'];
const S = { src: 'demo' };
const lsKey = s => s === 'demo' ? 'demo4' : s;
let D = {}, db = null, dl = null, ai = null, unsub = [], stale = false, booted = false, saveT;
const chain = {};
const all = c => Object.values(D[c]), get = (c, id) => D[c][id], cfg = () => ({ ...Core.CONFIG, ...(D.config.app || {}) });
const load = o => { D = {}; for (const c of COLL) D[c] = Object.fromEntries((o?.[c] || []).map(x => [x.id, x])); seedLists(); tidy(); };
/* transporters and drivers typed on earlier dispatches fill their lists the first time */
const seedLists = () => { for (const [c, k] of [['transporters', 'transporter'], ['drivers', 'driver']]) if (!all(c).length) for (const x of all('dispatches')) if (x[k] && !all(c).some(y => same(y.name, x[k]))) { const id = slug(x[k]) || uid('n'); D[c][id] = { id, name: x[k], ...(c === 'drivers' ? { phone: x.driverNo || '' } : {}) }; } };
const dump = () => Object.fromEntries(COLL.map(c => [c, all(c)]));
const saveLocal = () => { clearTimeout(saveT); const src = S.src; saveT = setTimeout(() => S.src === src && LS.set(lsKey(src), dump()), 250); };
/* older records: a final bill made from rates keeps its PDF, and amounts are taken out of saved bill messages and wording */
const tidy = () => {
  for (const x of all('dispatches')) if (x.final && !x.fbill) x.fbill = { sample: true, name: `Bill ${x.billNo}.pdf`, type: 'application/pdf', at: x.final.at, by: x.final.by };
  for (const x of all('messages')) if (x.final) x.body = x.body.replace(/Total bill amount:.*\n+/, ''); const t = D.templates.final_bill, s = Core.TEMPLATES.find(y => y.id === 'final_bill'); if (t && /\n\nTotal bill amount: \*Rs\. \{\{4\}\}\*/.test(t.body)) Object.assign(t, { body: s.body, vars: s.vars, samples: s.samples });
};
async function put(c, o) {
  o = clone(o);
  if (S.src === 'shared') {
    const k = c + '/' + o.id, run = (chain[k] || Promise.resolve()).catch(() => { }).then(() => db.doc(k).set(o));
    chain[k] = run;
    try { await run; } catch (e) {
      throw Error(e.code === 'quota_exceeded' ? 'The shared database is full. Take a backup and remove old records.' : e.code === 'invalid_argument' ? 'You have view-only access, so this was not saved.' : 'Could not save. Check the connection and try again.');
    }
  }
  D[c][o.id] = o;
  if (S.src !== 'shared') saveLocal();
  return o;
}
async function del(c, id) { if (S.src === 'shared') await db.doc(c + '/' + id).delete(); delete D[c][id]; if (S.src !== 'shared') saveLocal(); }
const device = LS.get('dev') || uid('d'); LS.set('dev', device);
/* audit: one record per person's device per day, so the history stays small */
async function log(what, ref, note = '') {
  const id = iso() + '-' + device, a = clone(get('audit', id) || { id, items: [] });
  a.items.push({ at: Date.now(), by: me().name, what, ref, note }); await put('audit', a);
}
/* one person at a time on a record when several people share the data */
async function locked(name, fn) {
  if (S.src !== 'shared') return fn();
  for (let i = 0; i < 8; i++) {
    const r = await db.doc('locks/' + slug(name)).acquire({ holder: device, ttlMs: 8000 });
    if (r.acquired) return fn();
    await wait(700 + Math.random() * 500);
  }
  throw Error('Someone else is saving this right now. Try again in a few seconds.');
}
const nextNo = (c, pre, start, pad = 0) => locked('no-' + c, async () => {
  let max = Math.max(start, ...all(c).filter(o => o.id.startsWith(pre)).map(o => num(o.id.slice(pre.length).replace(/\D/g, ''))));
  if (S.src === 'shared') { const r = db.doc('counters/' + c + '-' + slug(pre)), s = await r.get(); max = Math.max(max, s.exists ? s.data().n : 0); await r.set({ n: max + 1 }); }
  return pre + String(max + 1).padStart(pad, '0');
});
function subscribe() {
  load({}); let left = COLL.length;
  const t = setTimeout(() => toast('Shared data is slow to answer. What you see may be out of date.', 1), 10000);
  return new Promise(res => COLL.forEach(c => {
    let first = true; const done = () => { if (first) { first = false; if (!--left) { clearTimeout(t); res(); } } };
    unsub.push(db.collection(c).onSnapshot(s => { D[c] = Object.fromEntries(s.docs.map(x => [x.id, clone(x.data())])); if (!s.metadata.fromCache || s.docs.length) done(); if (booted) refresh(); },
      () => { done(); toast('Lost connection to shared data. Reload the page.', 1); }));
  }));
}
async function useSource(src) {
  unsub.forEach(u => u()); unsub = []; S.src = src; UI.t = {}; UI.od = UI.dp = UI.ib = UI.cf = null;
  if (src === 'demo') load(LS.get('demo4') || Core.demo()); else if (src === 'device') load(LS.get('device') || {}); else { await subscribe(); seedLists(); tidy(); }
}
const me = () => D.users?.[UI.me] || { id: '', name: '', role: '' };

/* ---------- screen state and form fields ---------- */
const UI = { t: {}, chat: [], me: '', st: 'users', xt: 'todo', hp: 'month', hr: 'party', ot: 'all', dt: 'pending', wt: 'inbox', ms: 'parties' };
const getp = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
const setp = (o, p, v) => { const k = p.split('.'), l = k.pop(); k.reduce((a, x) => a[x] ??= {}, o)[l] = v; };
const F = (label, path, o = {}) => {
  const v = getp(UI, path) ?? '', at = `id="${path.replace(/\W/g, '-')}" data-b="${h(path)}"${o.rr ? ' data-rr' : ''}${o.dis ? ' disabled' : ''}${o.ph ? ` placeholder="${h(o.ph)}"` : ''}`;
  const c = o.opts ? `<select ${at}>${o.opts.map(x => { const [a, b] = Array.isArray(x) ? x : [x, x]; return `<option value="${h(a)}"${String(a) === String(v) ? ' selected' : ''}>${h(b)}</option>`; }).join('')}</select>`
    : o.area ? `<textarea ${at}>${h(v)}</textarea>`
    : `<input ${at} type="${o.type || 'text'}"${o.type === 'number' ? ` min="0" step="${o.step || 'any'}" inputmode="decimal"` : ''}${o.list ? ` list="${o.list}"` : ''} value="${h(v)}" autocomplete="off">`;
  return `<label${o.full ? ' class="full"' : ''}>${label}${o.hint ? ` <small>${h(o.hint)}</small>` : ''}${o.ic ? `<span class="fi">${ic(o.ic)}${c}</span>` : c}</label>`;
};
const CK = (label, path, rr) => `<label class="ck"><input type="checkbox" id="${path.replace(/\W/g, '-')}" data-b="${h(path)}"${rr ? ' data-rr' : ''}${getp(UI, path) ? ' checked' : ''}>${label}</label>`;
/* a button for something this person may not do is not drawn */
const B = (label, act, id = '', cls = '', x = '') => NEED[act] && !can(NEED[act]) ? '' : `<button type="button" class="btn ${cls}" data-act="${act}" data-id="${h(id)}" ${x}>${label}</button>`;
const lists = () => ['parties', 'products', 'marks', 'packs', 'cities', 'transporters', 'drivers'].map(c => `<datalist id="l-${c}">${all(c).filter(x => c !== 'parties' || x.isParty).map(x => `<option value="${h(x.name)}">`).join('')}</datalist>`).join('');
const PC = { Pending: 'red', Partial: 'yel', Dispatched: 'grn', Returned: 'gry', Cancelled: 'gry', Draft: 'gry', read: 'grn', delivered: 'grn', sent: 'yel', queued: 'yel', failed: 'red', ready: 'yel', opened: 'grn', Approved: 'grn', Rejected: 'red', Launched: 'grn', Scheduled: 'yel' };
const ST = { read: 'Read', delivered: 'Delivered', sent: 'Sent', queued: 'Queued', failed: 'Failed', ready: 'Ready to send', opened: 'Opened in WhatsApp' };
const tag = (t, c) => `<span class="pill ${c}">${h(t)}</span>`;
const pill = s => tag(ST[s] || s, PC[s] || '');
const empty = (t, b = '') => `<div class="empty">${ic('orders')}<p>${t}</p>${b}</div>`;

/* ---------- tables: search, searchable dropdown filters, dates, pages, selection ---------- */
const TB = {};
/* cols: [heading, row => html, 'n' for numbers]; ss: [[key, label, row => [values]]]; date: row => 'YYYY-MM-DD' */
const RANGE = { today: () => [iso(), iso()], yest: () => [daysAgo(1), daysAgo(1)], week: () => [daysAgo(6), iso()], month: () => [iso().slice(0, 8) + '01', iso()], all: () => ['', ''] };
const ssText = (o, s, k) => { const v = s.ss[k] || [], l = o.ss.find(x => x[0] === k)[1]; return `${h(l)}: <b>${v.length ? (v.length === 1 ? h(v[0]) : v.length + ' chosen') : 'All'}</b>`; };
const narrowed = s => s.q || s.from || s.to || Object.values(s.ss).some(v => v.length);
function T(id, o) {
  TB[id] = o; const s = UI.t[id] ??= {}; s.q ??= ''; s.p ??= 0; s.sel ??= {}; s.ss ??= {}; s.from ??= ''; s.to ??= '';
  const cur = Object.keys(RANGE).find(k => RANGE[k]().join() === [s.from, s.to].join()) || '';
  const filterStart = o.ss ? `<details class="filter-panel"${matchMedia('(min-width: 761px)').matches || narrowed(s) ? ' open' : ''}><summary>Filters &amp; date range</summary>` : '';
  const filterEnd = o.ss ? '</details>' : '';
  return `${o.search === false && !o.tools ? '' : `<div class="tools">${o.search === false ? '' : `<label class="register-search">${ic('search')}<input type="search" id="q-${id}" data-q="${id}" placeholder="${h(o.ph || 'Search records')}" aria-label="${h(o.ph || 'Search records')}" value="${h(s.q)}"></label>`}${o.tools || ''}</div>`}${o.ss ? `${filterStart}<div class="tools flt">${o.ss.map(x => `<button type="button" class="btn ssb${s.ss[x[0]]?.length ? ' on' : ''}" data-ss="${id}|${x[0]}" aria-haspopup="listbox"><span>${ssText(o, s, x[0])}</span>${ic('down')}</button>`).join('')}${o.date ? `<select id="tr-${id}" data-tr="${id}" aria-label="Date range">${[['all', 'Any date'], ['today', 'Today'], ['yest', 'Yesterday'], ['week', 'Last 7 days'], ['month', 'This month'], ['', 'Chosen dates']].filter(x => x[0] || !cur).map(x => `<option value="${x[0]}"${x[0] === cur ? ' selected' : ''}>${x[1]}</option>`).join('')}</select><label class="dt">From<input type="date" id="tf-${id}" data-td="${id}|from" value="${h(s.from)}"></label><label class="dt">To<input type="date" id="tt-${id}" data-td="${id}|to" value="${h(s.to)}"></label>` : ''}<button type="button" class="lnk" data-act="tClear" data-id="${id}" id="tc-${id}"${narrowed(s) ? '' : ' hidden'}>Clear filters</button></div>${filterEnd}` : ''}<div id="tb-${id}">${tbody(id)}</div>`;
}
const passes = (id, r, skip) => { const o = TB[id], s = UI.t[id], q = s.q.trim().toLowerCase(), d = o.date?.(r); return (!q || o.text(r).toLowerCase().includes(q)) && (!s.from || d >= s.from) && (!s.to || d <= s.to) && (o.ss || []).every(x => x[0] === skip || !s.ss[x[0]]?.length || x[2](r).some(v => s.ss[x[0]].includes(String(v)))); };
const visible = id => TB[id].rows.filter(r => passes(id, r));
const redrawTable = id => { $('#tb-' + id).innerHTML = tbody(id); const c = $('#tc-' + id); if (c) c.hidden = !narrowed(UI.t[id]); };
/* the dropdown itself: a search box over a list with ticks and counts */
let ssAt = null;
const ssClose = () => { ssAt = null; $('#ssp').hidden = true; };
function ssList() {
  const [id, k] = ssAt, x = TB[id].ss.find(x => x[0] === k), on = UI.t[id].ss[k] || [], q = $('#ssq').value.trim().toLowerCase(), n = {};
  for (const r of TB[id].rows) if (passes(id, r, k)) for (const v of new Set(x[2](r).map(String))) if (v) n[v] = (n[v] || 0) + 1; on.forEach(v => { n[v] ??= 0; });
  const L = Object.keys(n).filter(v => v.toLowerCase().includes(q)).sort((a, b) => on.includes(b) - on.includes(a) || a.localeCompare(b, undefined, { numeric: true }));
  $('#ssl').innerHTML = L.slice(0, 200).map(v => `<button type="button" role="option" aria-selected="${on.includes(v)}" data-so="${h(v)}"><i>${on.includes(v) ? ic('check') : ''}</i><span>${h(v)}</span><small>${n[v]}</small></button>`).join('') || '<p class="muted" style="padding:10px">Nothing found.</p>';
}
function ssOpen(b) {
  const [id, k] = b.dataset.ss.split('|'); if (ssAt && ssAt.join() === [id, k].join()) return ssClose(); ssAt = [id, k]; const p = $('#ssp'), l = TB[id].ss.find(x => x[0] === k)[1];
  p.innerHTML = `<input type="search" id="ssq" placeholder="Search ${h(l.toLowerCase())}" aria-label="Search ${h(l)}"><div id="ssl" role="listbox" aria-multiselectable="true" aria-label="${h(l)}"></div><div class="row"><button type="button" class="lnk" id="ssx">Clear</button><span class="sp"></span><button type="button" class="btn s p" id="ssd">Done</button></div>`;
  p.hidden = false; ssList(); const r = b.getBoundingClientRect(), w = Math.min(300, innerWidth - 24); p.style.width = w + 'px'; p.style.left = Math.max(12, Math.min(r.left, innerWidth - w - 12)) + 'px'; const below = innerHeight - r.bottom; p.style.top = below > 330 || below > r.top ? r.bottom + 6 + 'px' : 'auto'; p.style.bottom = below > 330 || below > r.top ? 'auto' : innerHeight - r.top + 6 + 'px'; $('#ssq').focus({ preventScroll: true });
}
function ssSet(v) { const [id, k] = ssAt, s = UI.t[id], a = s.ss[k] || []; s.ss[k] = v == null ? [] : a.includes(v) ? a.filter(x => x !== v) : [...a, v]; s.p = 0; redrawTable(id); const b = $(`[data-ss="${id}|${k}"]`); if (b) { b.classList.toggle('on', !!s.ss[k].length); b.firstElementChild.innerHTML = ssText(TB[id], s, k); } ssList(); }
const cells = (r, cols) => cols.map(c => `<td data-l="${h(c[0])}"${c[2] === 'n' ? ' class="n"' : ''}>${c[1](r)}</td>`).join('');
const heads = cols => cols.map(c => `<th${c[2] === 'n' ? ' class="n"' : ''}>${c[0]}</th>`).join('');
const plain = (rows, cols) => `<div class="scroll"><table class="stack"><thead><tr>${heads(cols)}</tr></thead><tbody>${rows.map(r => `<tr>${cells(r, cols)}</tr>`).join('')}</tbody></table></div>`;
function tbody(id) {
  const o = TB[id], s = UI.t[id], size = o.size || 10, R = visible(id), pages = Math.max(1, Math.ceil(R.length / size)); s.p = Math.max(0, Math.min(s.p, pages - 1));
  if (!R.length) return empty(narrowed(s) ? 'Nothing matches these filters.' : o.empty || 'No records yet.', narrowed(s) ? '' : o.emptyBtn || '');
  return `<div class="scroll"><table class="stack"><thead><tr>${o.sel ? `<th><input type="checkbox" data-all="${id}" aria-label="Select all"${R.every(r => s.sel[r.id]) ? ' checked' : ''}></th>` : ''}${heads(o.cols)}</tr></thead><tbody>${R.slice(s.p * size, s.p * size + size).map(r => `<tr${o.open ? ` class="click" data-act="${o.open}" data-id="${h(r.id)}"` : ''}>${o.sel ? `<td data-l="Select"><input type="checkbox" data-sel="${id}" value="${h(r.id)}" aria-label="Select ${h(r.id)}"${s.sel[r.id] ? ' checked' : ''}></td>` : ''}${cells(r, o.cols)}</tr>`).join('')}</tbody></table></div>${o.ss ? `<p class="muted cnt">${R.length === o.rows.length ? `${R.length} record${R.length === 1 ? '' : 's'}` : `${R.length} of ${o.rows.length} records`}${o.sum ? ', ' + o.sum(R) : ''}</p>` : ''}${pages > 1 ? `<div class="pg"><button class="btn s" data-pg="${id}" data-d="-1"${s.p ? '' : ' disabled'}>Previous</button>Page ${s.p + 1} of ${pages}<button class="btn s" data-pg="${id}" data-d="1"${s.p < pages - 1 ? '' : ' disabled'}>Next</button></div>` : ''}`;
}
const picked = id => TB[id].rows.filter(r => UI.t[id].sel[r.id]);

/* ---------- lookups used on many pages ---------- */
const prog = o => progress(o, all('dispatches'));
const isOpen = o => prog(o).left > 0 && !o.draft;
const newest = (a, b) => b.at - a.at;
const ordersNew = () => all('orders').sort(newest);
const dsps = () => all('dispatches').filter(d => !d.cancelled).sort(newest);
/* a bill counts as uploaded once it is marked for Tally; older bills have only the final bill */
const isUp = d => !!(d.tally || d.final);
const retBags = d => d.lines.reduce((s, l) => s + back(d, l.i), 0);
const dStatus = d => d.cancelled ? 'Cancelled' : retBags(d) >= bagsOf(d) ? 'Returned' : 'Dispatched';
const contact = ph => all('parties').find(p => p.phone === ph);
const phone10 = p => String(p || '').replace(/\D/g, '').slice(-10);
const showPhone = p => p ? `+${cfg().country} ${String(p).slice(0, 5)} ${String(p).slice(5)}` : '';
const orderItems = o => o.lines.map(l => `${h(l.product)} ${h(l.mark)}`).join(', ');
const bagsOf = o => o.lines.reduce((s, l) => s + num(l.bags), 0);
const names = () => ({ parties: all('parties').filter(p => p.isParty).map(p => p.name), products: all('products').map(p => p.name), marks: all('marks').map(p => p.name) });
const looksOrder = m => m.dir === 'in' && !m.orderId && Core.parseOrder(m.body, names()).lines.some(l => l.bags !== '');
const convs = () => {
  const m = {};
  for (const x of all('messages').sort((a, b) => a.at - b.at)) {
    const c = m[x.phone] ??= { id: x.phone, phone: x.phone, name: contact(x.phone)?.name || x.party || showPhone(x.phone), msgs: [], unread: 0 };
    c.msgs.push(x); c.last = x; if (x.dir === 'in') { c.lastIn = x.at; if (!x.read) c.unread++; }
  }
  return Object.values(m).sort((a, b) => b.last.at - a.last.at);
};
const tint = s => ['#c02410', '#c04f08', '#2f7d32', '#8d1f52', '#8a5a00', '#5b2d18'][[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % 6];
const group = (rows, k, sums) => { const g = {}; for (const r of rows) { const x = g[r[k]] ??= { k: r[k], n: 0 }; x.n++; for (const s of sums) x[s] = r2((x[s] || 0) + (r[s] || 0)); } return Object.values(g); };

/* ---------- toast and dialog ---------- */
function toast(t, bad) { const d = document.createElement('div'); d.textContent = t; if (bad) d.className = 'bad'; $('#toast').append(d); while ($('#toast').children.length > 3) $('#toast').firstChild.remove(); setTimeout(() => d.remove(), bad ? 6500 : 3800); }
let dlgFn;
const drawDlg = () => { const d = dlgFn(); $('#dlg').className = d.w ? 'wide' : ''; $('#dlg').innerHTML = `<div class="dh"><h2>${d.t}</h2><button class="ico" data-act="close" aria-label="Close">${ic('x')}</button></div><div class="db">${d.b}</div>${d.f ? `<div class="df">${d.f}</div>` : ''}`; pics(); };
const dlg = fn => { dlgFn = fn; drawDlg(); if (!$('#dlg').open) $('#dlg').showModal(); $('#dlg').scrollTop = 0; };
const shut = () => { $('#dlg').close(); render(); };
const confirmDlg = (t, text, act, id, label, reason) => { UI.why = ''; dlg(() => ({ t, b: `<p>${text}</p>${reason ? F('Reason', 'why', { ph: 'Written to the audit history' }) : ''}`, f: B('Go back', 'close') + B(label, act, id, 'p') })); };
