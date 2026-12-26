
/* Login, page access (no access / read / write) and the account dialog. */
const STARTER = { Admin: ['admin', 'admin123'], 'Order Entry': ['order', 'order123'], Dispatch: ['dispatch', 'dispatch123'], Billing: ['billing', 'billing123'], 'CRM Staff': ['crm', 'crm123'] };
/* login ID and, until it is changed, the starting password */
const creds = u => { const first = all('users').find(x => x.role === u.role), d = first?.id === u.id && STARTER[u.role]; return { login: u.login || (d ? d[0] : slug(u.name)), pass: u.hash ? '' : u.starter || (d ? d[1] : 'mayur123') }; };
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function hashOf(pass, salt) {
  if (!window.crypto?.subtle) throw Error('Passwords need a secure page. Open the app over https or as a file.');
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 150000 }, k, 256));
}
const withHash = async (u, pass) => { const salt = hex(crypto.getRandomValues(new Uint8Array(12))), o = { ...u, salt, hash: await hashOf(pass, salt) }; delete o.starter; return o; };
const session = { key: () => 'mayur-in-' + S.src, get() { try { return sessionStorage.getItem(this.key()) || localStorage.getItem(this.key()); } catch { return null; } }, set(id, keep) { try { (keep ? localStorage : sessionStorage).setItem(this.key(), id); } catch { } }, clear() { for (const k of ['demo', 'device', 'shared']) try { sessionStorage.removeItem('mayur-in-' + k); localStorage.removeItem('mayur-in-' + k); } catch { } } };
const signedIn = () => { const u = D.users?.[UI.me]; return !!u && u.active !== false; };
let wrong = 0, lockTill = 0;
async function login(id, pass, keep) {
  if (Date.now() < lockTill) throw Error(`Too many wrong tries. Wait ${Math.ceil((lockTill - Date.now()) / 1000)} seconds.`);
  const u = all('users').find(u => u.active !== false && same(creds(u).login, id)), ok = u && (u.hash ? await hashOf(pass, u.salt) === u.hash : pass === creds(u).pass);
  if (!ok) { if (++wrong >= 5) { wrong = 0; lockTill = Date.now() + 30000; } throw Error('ID or password is not correct.'); }
  wrong = 0; UI.me = u.id; session.set(u.id, keep); UI.chat = []; render(); scrollTo(0, 0); toast(`Welcome, ${u.name}`); log('Logged in', u.name).catch(() => { });
}
function logout() { session.clear(); UI.me = ''; UI.od = UI.dp = UI.ac = null; UI.chat = []; UI.tp = UI.cp = UI.cr = UI.ib = null; UI.wt = 'inbox'; UI.us = null; $('#aiPanel').hidden = true; if ($('#dlg').open) $('#dlg').close(); render(); scrollTo(0, 0); }
/* a fan of peacock feathers behind the logo, since mayur means peacock */
const plume = `<svg class="plm" viewBox="0 0 460 250" aria-hidden="true">${[-72, -54, -36, -18, 0, 18, 36, 54, 72].map((a, i) => { const y = 250 - (i % 2 ? 175 : 205); return `<g transform="rotate(${a} 230 250)"><path d="M230 140V${y + 20}" stroke="#d9a441" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="230" cy="${y}" rx="20" ry="30" fill="#f2b632"/><ellipse cx="230" cy="${y + 3}" rx="13.500" ry="21" fill="#17896a"/><circle cx="230" cy="${y + 7}" r="8" fill="#1c4f96"/></g>`; }).join('')}</svg>`;
function drawLogin() {
  const L = all('users').filter(u => u.active !== false), show = cfg().showLogin !== false, demo = S.src === 'demo';
  $('#login').innerHTML = `<div class="lbox"><div class="lbr"><div class="lgo">${plume}<img src="${h($('#logo').src)}" alt="AMPS Mayur Masale" width="230" height="161"></div><h2>From order to final bill, in one place</h2><ol>${[['orders', 'Order'], ['dispatch', 'Dispatch'], ['tally', 'Tally'], ['inbox', 'WhatsApp']].map(x => `<li><i>${ic(x[0])}</i>${x[1]}</li>`).join('')}</ol></div>
  <div class="lform"><form id="lf"><h1>Log in</h1><p class="muted">${demo ? 'You are opening the sample data.' : 'You are opening your own data.'}</p><label>Login ID<input id="l-id" autocomplete="username" autocapitalize="none" required></label><label>Password<span class="pw"><input id="l-pw" type="password" autocomplete="current-password" required><button type="button" class="lnk" id="l-eye" aria-label="Show password">Show</button></span></label><label class="ck"><input type="checkbox" id="l-keep">Stay logged in on this device</label><p class="err" id="l-err" role="alert"></p><button class="btn p" id="l-go">Log in</button></form>
  ${show ? `<div class="idp"><p><b>IDs and passwords</b> <span class="muted">Tap one to fill it in.</span></p>${L.map(u => { const c = creds(u); return `<button type="button" data-lid="${h(c.login)}" data-lpw="${h(c.pass)}"><b>${h(u.role)}</b><span>${h(c.login)}</span><span>${c.pass ? h(c.pass) : 'Changed by user'}</span></button>`; }).join('')}</div>` : ''}
  ${demo ? (UI.hasOwn ? '<button class="lnk" id="l-own">Open my own data</button>' : '') : '<button class="lnk" id="l-demo">Open sample data</button>'}</div></div>`;
}
document.addEventListener('submit', async e => { if (e.target.id !== 'lf') return; e.preventDefault(); const b = $('#l-go'); b.disabled = true; $('#l-err').textContent = ''; try { await login($('#l-id').value, $('#l-pw').value, $('#l-keep').checked); } catch (x) { const m = $('#l-err'); if (m) m.textContent = x.message || 'Could not log in. Try again.'; } finally { b.disabled = false; } });
document.addEventListener('click', e => {
  const c = e.target.closest('[data-lid]'); if (c) { $('#l-id').value = c.dataset.lid; $('#l-pw').value = c.dataset.lpw; (c.dataset.lpw ? $('#l-go') : $('#l-pw')).focus(); }
  if (e.target.id === 'l-eye') { const i = $('#l-pw'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; e.target.textContent = on ? 'Hide' : 'Show'; }
  if (e.target.id === 'l-own') run(async () => { await useSource(UI.hasOwn); LS.set('mode', UI.hasOwn); UI.me = session.get() || ''; render(); }); if (e.target.id === 'l-demo') run(async () => { UI.hasOwn = S.src; await useSource('demo'); LS.set('mode', 'demo'); UI.me = session.get() || ''; render(); });
});

