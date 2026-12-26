
/* Business rules: calculations, order reading, sample data. No screen code here. */
const Core = (() => {
  const num = v => { const n = parseFloat(String(v ?? '').replace(/,/g, '')); return isFinite(n) ? n : 0; };
  const r2 = x => Math.round(+(x * 100).toFixed(4)) / 100;
  const qty = l => num(l.bags) * num(l.pack);
  const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
  const slug = s => String(s).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x' + [...String(s)].map(c => c.codePointAt(0).toString(36)).join('');
  const same = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();

  /* bags sent, delivered and returned for one order */
  const back = (d, i) => (d.returns || []).reduce((s, r) => s + r.lines.filter(x => x.i === i).reduce((a, x) => a + num(x.bags), 0), 0);
  const lineNo = (id, i, many) => many ? `${id}-${String(i + 1).padStart(2, '0')}` : id;
  /* DO010-01 sent in parts becomes DO010-01A, DO010-01B; a product sent whole keeps its number. Cancelled dispatches keep their letter. */
  const letter = n => (n > 25 ? letter(Math.floor(n / 26) - 1) : '') + String.fromCharCode(65 + n % 26);
  function dispatchNos(order, dispatches) {
    const out = {}, seen = {}, L = dispatches.filter(d => d.orderId === order.id).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)), n = {}; L.forEach(d => d.lines.forEach(l => { n[l.i] = (n[l.i] || 0) + 1; }));
    L.forEach(d => d.lines.forEach(l => { const o = order.lines[l.i], k = seen[l.i] = (seen[l.i] ?? -1) + 1; out[d.id + '#' + l.i] = lineNo(order.id, l.i, order.lines.length > 1) + (n[l.i] > 1 || num(l.bags) < num(o?.bags) ? letter(k) : ''); })); return out;
  }
  function progress(order, dispatches) {
    const ds = dispatches.filter(d => d.orderId === order.id && !d.cancelled), many = order.lines.length > 1;
    const lines = order.lines.map((l, i) => {
      const bags = num(l.bags), done = ds.reduce((s, d) => s + d.lines.filter(x => x.i === i).reduce((a, x) => a + num(x.bags), 0), 0), ret = ds.reduce((s, d) => s + back(d, i), 0);
      const cx = order.cancelled ? Math.max(0, bags - done) : Math.min(num(l.cx), Math.max(0, bags - done)), left = Math.max(0, bags - done - cx);
      return { ...l, i, no: lineNo(order.id, i, many), qty: qty(l), done, ret, cx, left, st: order.draft ? 'Draft' : left ? (done ? 'Partial' : 'Pending') : done ? 'Dispatched' : 'Cancelled' };
    });
    const sum = k => lines.reduce((s, l) => s + l[k], 0), done = sum('done'), left = sum('left');
    return { lines, done, left, ret: sum('ret'), cx: sum('cx'), status: order.draft ? 'Draft' : left ? (done ? 'Partial' : 'Pending') : done ? 'Dispatched' : 'Cancelled' };
  }
  /* the final bill: amounts from the actual rate, GST on the full subtotal */
  function finalCalc(lines, f, unit) {
    const L = lines.map((l, k) => ({ ...l, qty: qty(l), rate: num(f.rates[k]), amount: r2(qty(l) * num(f.rates[k]) / (num(unit) || 1)) })), sub = r2(L.reduce((s, l) => s + l.amount, 0)), ins = num(f.ins), pt = num(f.pt), gst = r2(sub * num(f.gstPct) / 100), exp = r2(ins + gst + pt);
    return { L, sub, ins, gst, pt, exp, total: r2(sub + exp) };
  }
  function checkDispatch(order, dispatches, want) {
    const p = progress(order, dispatches); let any = 0;
    for (const w of want) {
      const l = p.lines[w.i], b = num(w.bags); if (!b) continue; any = 1;
      if (b < 0 || b % 1) return `${l.product} ${l.mark}: bags must be a whole number.`;
      if (b > l.left) return `${l.product} ${l.mark}: only ${l.left} bags remain, you entered ${b}.`;
    }
    return any ? '' : 'Enter bags to dispatch for at least one product.';
  }

  const STOP = /^(bag|bags|bori|katta|pack|pkt|packing|ka|ki|ke|ko|ek|the|and|aur|please|pls|bhejo|bhej|dena|dedo|chahiye|order|new|naya|hai|bhai|ji|mark|brand|product|party|of|kg|x|qty|quantity|no|namaste|hello|hi|aaj|kal|today)$/i;
  /* Reads "AMR RJ DL 20 bag pack 30, SF MH 10 bag pack 30" into an order draft. Never guesses a number. */
  function parseOrder(text, m = { parties: [], products: [], marks: [] }) {
    const notes = []; let t = String(text).replace(/[×*]/g, 'x');
    if (/(\brate\b|\bbhav\b|@|₹|\brs\.?)\s*[:=]?\s*\d+/i.test(t)) { t = t.replace(/(\brate\b|\bbhav\b|@|₹|\brs\.?)\s*[:=]?\s*\d+(\.\d+)?/ig, ' '); notes.push('A rate was written in the message. It was left out of the order.'); }
    let date = iso();
    const dm = t.match(/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})\b/);
    if (dm) { const y = +dm[3] < 100 ? 2000 + +dm[3] : +dm[3], d = new Date(y, dm[2] - 1, +dm[1]); if (d.getMonth() === dm[2] - 1) date = iso(d); else notes.push('The date could not be read.'); t = t.replace(dm[0], ' '); }
    t = t.replace(/\bquantity\s*[:=]?\s*\d+|\bqty\s*[:=]?\s*\d+/ig, ' ');
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const take = (s, list) => { for (const n of [...list].sort((a, b) => b.length - a.length)) { const re = new RegExp(`(^|[^\\p{L}\\p{N}])${esc(n)}(?=$|[^\\p{L}\\p{N}])`, 'iu'); if (re.test(s)) return [n, s.replace(re, '$1 ')]; } return ['', s]; };
    let [party, rest] = take(t, m.parties);
    const lb = rest.match(/party\s*(?:name)?\s*[:=-]\s*([^\n,]+)/i);
    if (!party && lb) { party = lb[1].trim(); rest = rest.replace(lb[0], ' '); }
    /* labelled lists (Product: / Mark: / Bags: / Pack:) become one segment per product */
    if (/product\s*[:=]/i.test(rest)) rest = rest.replace(/\n/g, ' ').replace(/product\s*[:=]/ig, ',');
    const segs = rest.split(/[,;\n]+|\s\+\s|\baur\b|\band\b/i).map(s => s.trim()).filter(Boolean);
    const lines = []; let first = true;
    for (let s of segs) {
      let bags = '', pack = '', x;
      if ((x = s.match(/(\d+)\s*(?:bags?|bg|bori|katta)?\s*x\s*(\d+)/i))) { bags = +x[1]; pack = +x[2]; s = s.replace(x[0], ' '); }
      else {
        if ((x = s.match(/(\d+)\s*(?:bags?|bg|bori|katta)\b/i)) || (x = s.match(/\b(?:bags?|bori|katta)\s*[:=-]?\s*(\d+)/i))) { bags = +x[1]; s = s.replace(x[0], ' '); }
        if ((x = s.match(/\b(?:pack(?:ing)?|pkt)(?:\s*size)?\s*[:=-]?\s*(\d+)/i)) || (x = s.match(/(\d+)\s*(?:pack(?:ing)?|pkt)\b/i))) { pack = +x[1]; s = s.replace(x[0], ' '); }
      }
      let product, mark; [product, s] = take(s, m.products); [mark, s] = take(s, m.marks);
      let words = s.replace(/[^\p{L}\p{N}\s&.-]/gu, ' ').split(/\s+/).filter(w => w && !STOP.test(w) && !/^\d+$/.test(w) && /\p{L}/u.test(w));
      if (bags === '' && pack === '' && !product) { if (first && !party && words.length && segs.length > 1) party = words.join(' '); first = false; continue; }
      if (first && !party && words.length) { const n = words.length - (product ? 0 : 1) - (mark ? 0 : 1); if (n > 0) party = words.splice(0, n).join(' '); }
      first = false;
      if (!product && words.length) product = words.shift();
      if (!mark && words.length) mark = words.shift();
      lines.push({ product: product || '', mark: mark || '', bags, pack });
    }
    const missing = [];
    if (!party) missing.push('Party name');
    if (!lines.length) missing.push('Products');
    lines.forEach((l, i) => { for (const [k, n] of [['product', 'product'], ['mark', 'brand'], ['bags', 'bags'], ['pack', 'pack size']]) if (l[k] === '') missing.push(`${n} for item ${i + 1}`); });
    return { party, date, lines, missing, notes };
  }

  const CONFIG = { id: 'app', company: 'AMPS Mayur Masale', billHead: 'MS', address: '', gstin: '', unit: 100, gstPct: 5, ins: 0, pt: 0, showLogin: true, sendOrder: true, sendDispatch: true, sendFinal: true, perMin: 60, quick: ['Namaste, aapka order mil gaya hai.', 'Maal aaj dispatch ho jayega.', 'Bill bhej diya hai, kripya dekh lein.', 'Dhanyavaad.'], country: '91' };
  const TEMPLATES = [
    { name: 'order_received', type: 'Order Received', header: 'text', headerText: 'Order received', body: 'Namaste {{1}},\n\nYour order *{{2}}* dated {{3}} has been received.\n\n{{4}}\n\nTotal quantity: *{{5}}*\n\nThank you for your order.', vars: ['Party name', 'Order number', 'Order date', 'Product details', 'Total quantity'], samples: ['AMR', 'DO001', '26-12-2026', '*DO001-01* RJ DL, 20 bags x 30 = 600', '600'] },
    { name: 'dispatch_invoice', type: 'Dispatch and Invoice', header: 'document', body: 'Namaste {{1}},\n\nYour goods for order *{{2}}* were dispatched on {{3}}.\n\n{{4}}\n\nInvoice number: *{{5}}*\n{{6}}\n\nThe invoice copy is attached. Thank you.', vars: ['Party name', 'Order number', 'Dispatch date', 'Product details', 'Invoice number', 'Transport details'], samples: ['AMR', 'DO001', '26-12-2026', '*DO001-01* RJ DL, 20 bags x 30 = 600', '1154', 'Bilty number: 48210'] },
    { name: 'final_bill', type: 'Final Bill', header: 'document', body: 'Namaste {{1}},\n\nYour bill *{{2}}* dated {{3}} is attached.\n\nThank you.', vars: ['Party name', 'Invoice number', 'Bill date'], samples: ['AMR', '1154', '26-12-2026'] },
    { name: 'payment_reminder', type: 'Payment Reminder', header: 'none', body: 'Namaste {{1}},\n\nThis is a reminder that payment for bill {{2}} of Rs. {{3}} is due. Please ignore this if already paid.', vars: ['Party name', 'Invoice number', 'Bill amount'], samples: ['AMR', '1154', '4,266.00'] },
    { name: 'business_update', type: 'General Business Update', category: 'Marketing', header: 'none', body: 'Namaste {{1}}, fresh stock is ready at Mayur Masale. Tap a button or reply to this message to place your order.', vars: ['Party name'], samples: ['AMR'], footer: 'Reply STOP to opt out', buttons: [{ t: 'reply', text: 'Order now', val: '' }, { t: 'reply', text: 'Call me', val: '' }] },
  ].map(t => ({ id: t.name, category: 'Utility', lang: 'en', status: 'Draft', reason: '', headerText: '', footer: 'AMPS Mayur Masale', buttons: [], ...t }));
  const RATES = { RJ: 270, SF: 270, Haldi: 410, Mirchi: 640, Dhaniya: 290, 'Garam Masala': 980 };

  function demo() {
    const D = { parties: [], products: [], marks: [], packs: [], cities: [], orders: [], dispatches: [], invoices: [], recon: [], messages: [], templates: [], campaigns: [], users: [], audit: [], config: [{ ...CONFIG }] };
    const at = (n, h = 11, m = 0) => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(h, m, 0, 0); return Math.min(+d, Date.now() - 6e4 * (60 - m)); };
    const P = [['AMR', 'Surat', '01', 'Wholesale', 1], ['Jain Kirana', 'Ahmedabad', '02', 'Wholesale', 1], ['Patel Traders', 'Rajkot', '03', 'Wholesale', 1], ['Shree Ganesh Stores', 'Indore', '04', 'Retail', 1], ['Krishna Masala Mart', 'Jaipur', '05', 'Retail', 1], ['Mahavir Provision', 'Udaipur', '06', 'Retail', 0], ['New Bharat Stores', 'Mumbai', '07', 'Wholesale', 1], ['Annapurna Agency', 'Pune', '08', 'Wholesale', 1]];
    D.parties = P.map(p => ({ id: slug(p[0]), name: p[0], city: p[1], phone: '98250555' + p[2], group: p[3], optIn: !!p[4], isParty: true, assigned: '' }));
    for (const [k, l] of [['products', ['RJ', 'SF', 'Haldi', 'Mirchi', 'Dhaniya', 'Garam Masala']], ['marks', ['DL', 'MH', 'GJ', 'MP', 'TUL']], ['packs', ['10', '20', '25', '30', '50']], ['cities', P.map(p => p[1])]]) D[k] = l.map(name => ({ id: slug(name), name }));
    /* days ago, party, items [product, brand, bags, pack, cancelled], share sent, part returned, 1 = uploaded with rates, 2 = uploaded only */
    const O = [
      [9, 0, [['RJ', 'DL', 20, 30], ['SF', 'TUL', 10, 30], ['SF', 'MH', 10, 30]], 1, 0, 1], [8, 1, [['Haldi', 'GJ', 15, 50], ['Dhaniya', 'GJ', 10, 30]], 1, 0, 1], [7, 2, [['Mirchi', 'GJ', 25, 20]], 1, 1, 1], [6, 3, [['SF', 'MP', 12, 30], ['Garam Masala', 'MP', 8, 20]], 1, 0, 1],
      [5, 4, [['Haldi', 'DL', 20, 50]], 1, 0, 2], [4, 5, [['RJ', 'MH', 10, 30]], 'x'], [3, 6, [['Mirchi', 'MH', 40, 20], ['SF', 'MH', 20, 30]], .5, 0, 0, .25], [3, 7, [['Dhaniya', 'MH', 30, 30]], 1, 0, 0],
      [2, 1, [['Garam Masala', 'GJ', 18, 20]], .5, 0, 0], [1, 0, [['SF', 'MH', 24, 30], ['RJ', 'DL', 16, 30]], .5, 0, 0], [1, 2, [['Haldi', 'GJ', 30, 50, 5]], 0],
      [0, 3, [['RJ', 'MP', 14, 30]], 0], [0, 4, [['Mirchi', 'DL', 10, 20], ['Dhaniya', 'DL', 12, 30]], 0], [0, 7, [['SF', 'MH', 22, 30]], 0]];
    const TR = [['Shree Balaji Transport', 'Ramesh Yadav', '9825055531'], ['Gujarat Roadlines', 'Imran Shaikh', '9825055532'], ['Maruti Cargo', 'Suresh Patil', '9825055533']];
    let no = 1153;
    const msg = o => D.messages.push({ id: 'm' + String(D.messages.length + 1).padStart(4, '0'), dir: 'out', status: 'read', tries: 1, by: 'Admin', ...o }), T = n => TEMPLATES.find(t => t.id === n);
    O.forEach((o, k) => {
      const p = D.parties[o[1]], id = 'DO' + String(k + 1).padStart(3, '0'), bad = p.phone.endsWith('07');
      const ord = { id, partyId: p.id, party: p.name, phone: p.phone, city: p.city, date: daysAgo(o[0]), lines: o[2].map(l => ({ product: l[0], mark: l[1], bags: l[2], pack: l[3], ...(l[4] ? { cx: l[4] } : {}) })), remarks: k === 6 ? 'Send balance by next transport' : '', source: 'Order form', at: at(o[0], 10, k), cancelled: o[3] === 'x' };
      D.orders.push(ord);
      msg({ key: 'order:' + id, kind: 'Order received', phone: p.phone, party: p.name, ...message(T('order_received'), orderVals(ord)), at: at(o[0], 10, k + 5), orderId: id, status: ['read', 'read', 'delivered'][k % 3] });
      if (!(o[3] > 0)) return;
      [o[3], o[6]].filter(Boolean).forEach((share, j) => {
      const n = Math.max(0, o[0] - 1 - j), billNo = String(++no);
      const d = { id: 'DSP-' + (501 + D.dispatches.length), orderId: id, party: p.name, phone: p.phone, city: p.city, date: daysAgo(n), billNo, hasBilty: true, biltyNo: String(48210 + k * 7), transporter: TR[k % 3][0], driver: TR[k % 3][1], driverNo: TR[k % 3][2], transportAmt: k % 2 ? 0 : 850 + k * 60, lines: ord.lines.map((l, i) => ({ i, no: lineNo(id, i, ord.lines.length > 1), product: l.product, mark: l.mark, pack: l.pack, bags: Math.ceil(l.bags * share) })), returns: o[4] ? [{ date: daysAgo(n - 2), reason: 'Bags damaged in transport', by: 'Admin', lines: [{ i: 0, bags: 3 }] }] : [], at: at(n, 13, k) };
      d.file = { id: '', sample: true, name: `Invoice ${billNo}.pdf`, type: 'application/pdf', at: d.at, by: 'Admin' }; d.bilty = { id: '', sample: true, name: `Bilty ${d.biltyNo}.svg`, type: 'image/svg+xml', at: d.at, by: 'Admin' };
      if (o[5]) d.tally = { at: at(n - 1, 11, k), by: 'Accounts' };
      if (o[5] === 1) { const f = { rates: d.lines.map(l => RATES[l.product] || 250), ins: 1.79, gstPct: 5, pt: 7.5, desc: '' }; d.fbill = { sample: true, name: `Bill ${billNo}.pdf`, type: 'application/pdf', at: at(n - 1, 12, k), by: 'Accounts' }; d.final = { ...f, at: at(n - 1, 12, k), by: 'Accounts', total: finalCalc(d.lines, f, 100).total }; }
      D.dispatches.push(d); const N = dispatchNos(ord, D.dispatches); d.lines.forEach(l => { l.no = N[d.id + '#' + l.i]; });
      msg({ key: `bill:${d.id}`, kind: 'Dispatch and invoice', phone: p.phone, party: p.name, ...message(T('dispatch_invoice'), dispatchVals(d)), attach: d.file.name, at: at(n, 13, k + 2), dId: d.id, orderId: id, status: bad ? 'failed' : k > 6 ? 'delivered' : 'read', error: bad ? 'Number not reachable on WhatsApp' : '' });
      if (d.final) msg({ key: `final:${d.id}`, kind: 'Final bill', phone: p.phone, party: p.name, ...message(T('final_bill'), finalVals(d)), attach: `Bill ${billNo}.pdf`, at: d.final.at + 6e4, dId: d.id, final: true, orderId: id });
      });
    });
    const inc = (pi, body, n, h, m, read) => { const p = D.parties[pi]; D.messages.push({ id: 'm' + String(D.messages.length + 1).padStart(4, '0'), dir: 'in', phone: p.phone, party: p.name, body, at: at(n, h, m), read }); };
    inc(3, 'Bill mil gaya, dhanyavaad.', 1, 15, 20, true); inc(2, 'Haldi ka maal kab dispatch hoga?', 0, 11, 32, false); inc(0, 'AMR RJ DL 20 bag pack 30, SF MH 10 bag pack 30', 0, 11, 48, false); inc(1, 'Garam Masala balance bags bhej do please', 0, 11, 54, false);
    D.templates = TEMPLATES.map((t, i) => ({ ...t, status: i === 3 ? 'Pending' : 'Approved' }));
    D.templates.push({ ...TEMPLATES[4], id: 'diwali_offer', name: 'diwali_offer', body: '{{1}}, festive packs are ready.', buttons: [], status: 'Rejected', reason: 'The message starts with a variable. Add words before {{1}}.' });
    D.campaigns.push({ id: 'cmp-1', name: 'Fresh stock update', template: 'business_update', to: D.parties.filter(p => p.optIn).map(p => p.phone), map: ['=name'], status: 'Launched', at: at(4, 12), by: 'Admin' });
    D.parties.filter(p => p.optIn).forEach((p, i) => { const bad = p.phone.endsWith('07'); msg({ key: `campaign:cmp-1:${p.phone}`, kind: 'Campaign', campaign: 'cmp-1', phone: p.phone, party: p.name, ...message(T('business_update'), { 'Party name': p.name }), at: at(4, 12, i), status: bad ? 'failed' : i % 3 ? 'read' : 'delivered', error: bad ? 'Number not reachable on WhatsApp' : '' }); });
    D.messages.push({ id: 'm9001', dir: 'in', phone: D.parties[4].phone, party: D.parties[4].name, body: 'Naya maal kab aayega?', at: at(4, 13, 10), read: true, campaign: 'cmp-1' });
    D.users = [['Admin', 'Admin'], ['Order desk', 'Order Entry'], ['Godown', 'Dispatch'], ['Accounts', 'Billing'], ['Customer care', 'CRM Staff']].map((u, i) => ({ id: slug(u[0]), name: u[0], role: u[1], phone: '982505559' + i, active: true }));
    D.audit = [{ id: 'sample', items: [{ at: at(4, 12), by: 'Admin', what: 'Order cancelled', ref: 'DO006', note: 'Party did not need it' }, { at: at(0, 11), by: 'Admin', what: 'Quantity cancelled', ref: 'DO011', note: '5 bags of Haldi GJ' }] }];
    return D;
  }
  const dmy = s => { const [y, m, d] = String(s).split('-'); return `${d}-${m}-${y}`; };
  const items = ls => ls.map(l => `${l.product} ${l.mark} ${l.bags} bags x ${l.pack} = ${qty(l)}`).join('; ');
  /* values that go into the WhatsApp templates; the order message has no rate because none is read here */
  const money = n => num(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const detail = (L, no) => L.map((l, k) => `*${no(l, k)}*\n${l.product} ${l.mark}: ${l.bags} bags x ${l.pack} = *${qty(l)}*`).join('\n\n');
  const orderVals = o => ({ 'Party name': o.party, 'Order number': o.id, 'Order date': dmy(o.date), 'Product details': detail(o.lines, (l, k) => lineNo(o.id, k, o.lines.length > 1)), 'Total quantity': String(o.lines.reduce((s, l) => s + qty(l), 0)) });
  const dispatchVals = d => ({ 'Party name': d.party, 'Order number': d.orderId, 'Dispatch date': dmy(d.date), 'Product details': detail(d.lines, l => l.no || d.orderId), 'Invoice number': d.billNo || 'Not given', 'Transport details': [['Bilty number', d.biltyNo], ['Transporter', d.transporter], ['Driver', [d.driver, d.driverNo].filter(Boolean).join(', ')]].filter(x => x[1]).map(x => `${x[0]}: ${x[1]}`).join('\n') || 'Transport: not given' });
  const finalVals = d => ({ 'Party name': d.party, 'Invoice number': d.billNo, 'Bill date': dmy(d.date) });
  const ALIAS = { 'Items and quantity': 'Product details', 'Bill number': 'Invoice number', 'Bill total': 'Bill amount' };
  const message = (t, v) => ({ template: t.id, headerText: t.header === 'text' ? t.headerText : '', body: fill(t.body, t.vars.map(n => v[n] ?? v[ALIAS[n]] ?? '-')), footer: t.footer || '', buttons: t.buttons || [] });
  const fill = (body, vals) => body.replace(/\{\{(\d+)\}\}/g, (m, n) => vals[n - 1] || m);

  function selfTest() {
    const T = [], t = (n, got, want) => T.push({ n, ok: JSON.stringify(got) === JSON.stringify(want), got, want });
    t('20 bags x 30 = 600', qty({ bags: 20, pack: 30 }), 600);
    const o = { id: 'O', lines: [{ product: 'RJ', mark: 'DL', bags: 20, pack: 30 }] }, d = [{ orderId: 'O', lines: [{ i: 0, bags: 12 }] }];
    t('Part dispatch leaves 8 bags', [progress(o, d).left, progress(o, d).status], [8, 'Partial']);
    t('Excess dispatch is blocked', !!checkDispatch(o, d, [{ i: 0, bags: 9 }]), true);
    t('Exact balance is allowed', checkDispatch(o, d, [{ i: 0, bags: 8 }]), '');
    t('Cancelling the balance closes the order', (p => [p.left, p.cx, p.status])(progress({ ...o, lines: [{ ...o.lines[0], cx: 8 }] }, d)), [0, 8, 'Dispatched']);
    t('Part dispatches get A and B', Object.values(dispatchNos({ id: 'DO010', lines: [{ bags: 24 }, { bags: 16 }] }, [{ id: 'x', at: 1, orderId: 'DO010', lines: [{ i: 0, bags: 12 }, { i: 1, bags: 16 }] }, { id: 'y', at: 2, orderId: 'DO010', lines: [{ i: 0, bags: 12 }] }])), ['DO010-01A', 'DO010-02', 'DO010-01B']);
    t('Two products get 01 and 02', progress({ id: 'DO001', lines: [o.lines[0], o.lines[0]] }, []).lines.map(l => l.no), ['DO001-01', 'DO001-02']);
    const bill = finalCalc([[20, 30], [10, 30], [10, 30], [12, 25]].map(b => ({ bags: b[0], pack: b[1] })), { rates: [270, 270, 300, 265], ins: 1.79, gstPct: 5, pt: 7.5 }, 100);
    t('Bill lines at rate per 100', bill.L.map(l => l.amount), [1620, 810, 900, 795]); t('Bill subtotal', bill.sub, 4125); t('Bill total = subtotal + INS + GST + P.T.', bill.total, r2(4125 + 1.79 + 206.25 + 7.5));
    const m = { parties: ['AMR'], products: ['RJ', 'SF'], marks: ['DL', 'MH'] }, S = 'AMR RJ DL 20 bag pack 30, SF MH 10 bag pack 30';
    const want = [{ product: 'RJ', mark: 'DL', bags: 20, pack: 30 }, { product: 'SF', mark: 'MH', bags: 10, pack: 30 }];
    t('Message is read into two products', [parseOrder(S, m).party, parseOrder(S, m).lines], ['AMR', want]);
    t('Same message with no saved names', [parseOrder(S).party, parseOrder(S).lines], ['AMR', want]);
    t('Missing pack is asked, not guessed', parseOrder('AMR RJ DL 20 bag', m).missing, ['pack size for item 1']);
    t('Rate in a message is left out', JSON.stringify(parseOrder('AMR RJ DL 20 bag pack 30 rate 233', m).lines).includes('233'), false);
    t('Order message carries no rate', /rate|amount|rs\.|₹/i.test(message(TEMPLATES[0], orderVals({ ...o, party: 'AMR', date: '2026-01-05', rate: 233 })).body), false);
    t('Returned bags are counted', progress(o, [{ orderId: 'O', lines: [{ i: 0, bags: 20 }], returns: [{ lines: [{ i: 0, bags: 3 }] }] }]).ret, 3);
    return T;
  }
  return { letter, dispatchNos, num, r2, qty, iso, daysAgo, slug, same, back, lineNo, progress, finalCalc, checkDispatch, parseOrder, CONFIG, TEMPLATES, RATES, demo, dmy, items, money, orderVals, dispatchVals, finalVals, message, fill, selfTest };
})();
if (typeof module !== 'undefined') module.exports = Core;
