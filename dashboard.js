(() => {
document.head.insertAdjacentHTML('beforeend', `<style>
:root{--g1:#12395f;--g2:#1c4e80;--accent:#3b7dc4;--ink:#12273d;--line:#cfdded}
.brand{background:#1c4e80;margin:-20px -12px 12px;padding:16px}.brand b,.brand small{color:#fff}
.top{background:#1c4e80;color:#fff}.top button{color:#fff}
.nav{font-family:system-ui,sans-serif;font-size:14px;font-weight:500}.nav.active{background:#dbe9f6}
.card h3,th{background:#dbe9f6}.card h3{padding:6px 10px}.chart{display:flex;align-items:flex-end;gap:3px;overflow-x:auto}.col{flex:1;min-width:13px;cursor:pointer;text-align:center;font-size:10px;border-radius:4px}.col.sel{background:#dbe9f6}.bars{display:flex;align-items:flex-end;justify-content:center;gap:1px;height:130px}.bars i{flex:1;max-width:14px;border-radius:3px 3px 0 0}.pie{width:160px;height:160px;border-radius:50%;-webkit-mask:radial-gradient(circle,transparent 42%,#000 43%);mask:radial-gradient(circle,transparent 42%,#000 43%)}.leg{cursor:pointer;padding:4px 6px;border-radius:6px}.leg.sel{background:#dbe9f6}.dpill{background:#eef5fc;border-color:#cfdded}#dashGrad stop{stop-color:#1c4e80}
</style>`);
const URL_ = SCRIPT_URL, rs = n => '₹' + money(n || 0);
const load = () => { try { return JSON.parse(localStorage.acc || '[]'); } catch (e) { return []; } };
async function pull() {
  const send = load().filter(x => String(x.t) !== String(x.st));
  const r = await (await fetch(URL_, { method: 'POST', body: JSON.stringify({ action: 'accSync', list: send, since: -1 }) })).json();
  if (!r.list) throw new Error(r.error || 'no data');
  const m = new Map(load().map(x => [x.id, x]));
  send.forEach(x => { const y = m.get(x.id); if (y) y.st = x.t; });
  if (r.list.length) {
    const keep = [...m.values()].filter(x => String(x.t) !== String(x.st));
    m.clear();
    r.list.forEach(x => { delete x.s; m.set(x.id, { ...x, st: x.t }); });
    keep.forEach(x => m.set(x.id, x));
  }
  localStorage.acc = JSON.stringify([...m.values()]);
  localStorage.accRev = r.rev;
  applyPrivacy();
  if (r.cos && (localStorage.accCoPend || '{}') === '{}') localStorage.accCos = JSON.stringify(r.cos);
}
const live = () => {
  const ok = new Set(JSON.parse(localStorage.accCos || '[{"id":"main","link":"Yes"}]').filter(c => c.link === 'Yes' && c.del !== 'Yes').map(c => c.id));
  return load().filter(x => x.del !== '1' && x.type !== 'Ledger' && ok.has(x.id.includes('~') ? x.id.split('~')[0] : 'main'));
};
const rec = id => load().find(x => x.id === id && x.del !== '1');
function expenses() {
  const names = new Set(['Travel to Work', 'Food', 'Rent', 'Mobile & Internet', 'Shopping', 'Medical', 'Other Expense', 'Purchase']);
  load().forEach(x => { if (x.type === 'Ledger' && /Expense/.test(x.cr)) names.add(x.dr); });
  const out = [];
  live().forEach(v => { if (names.has(v.dr)) out.push([v.date, v.dr, +v.amt]); if (names.has(v.cr)) out.push([v.date, v.cr, -v.amt]); });
  return out;
}
const total = a => a.reduce((t, n) => t + n, 0);
function month(ym) {
  const rows = CFG.companies.map(co => {
    const r = calcReportClient(co, ym, false), made = rec(`salm-${ym}-${co}`), got = rec(`salr-${ym}-${co}`);
    return { co, r, made: made ? +made.amt : null, got: got ? +got.amt : 0 };
  });
  const salary = total(rows.map(x => x.made ?? x.r.amount)), got = total(rows.map(x => x.got));
  const pt = calcPTClient(ym).total, ex = expenses().filter(e => e[0].startsWith(ym));
  const spent = total(ex.map(e => e[2]));
  return { rows, salary, got, pt, ex, spent, save: salary + pt - spent };
}
const table = (h, rows) => `<div class="card scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const bar = (n, max) => `<div style="height:10px;min-width:2px;background:#3b7dc4;width:${Math.max(0, n) / (max || 1) * 140}px"></div>`;

const F = { co: 'All', cat: '', day: '' };
const COL = ['#1c4e80', '#e3a21a', '#2e9e6b', '#d64545', '#7c5cc4', '#1aa5b8', '#ef7d32', '#64748b'];
const stats = a => `<div class="stats">${a.map(([k, v]) => `<div class="stat"><span>${k}</span><b>${rs(v)}</b></div>`).join('')}</div>`;
function drawDash() {
  if (page !== 'dash') return;
  const ym = $('#ym').value; if (!ym) return;
  const mine = x => x.rows.filter(r => F.co === 'All' || r.co === F.co);
  const sal = x => total(mine(x).map(r => r.made ?? r.r.amount));
  const m = month(ym), [y, mo] = ym.split('-').map(Number), cat = {}, day = {};
  m.ex.forEach(([d, c, a]) => { cat[c] = (cat[c] || 0) + a; day[+d.slice(8)] = (day[+d.slice(8)] || 0) + a; });
  const top = Object.entries(cat).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), sum = total(top.map(x => x[1]));
  let s = 0;
  const pie = top.map(([, v], i) => { const p = s; s += v / sum * 100; return `${COL[i % 8]} ${p}% ${s}%`; }).join();
  const year = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(y, mo - 12 + i, 1)).toISOString().slice(0, 7)).map(k => { const x = month(k); return [k, [sal(x), x.pt, x.spent]]; });
  const col = (attr, sel, vals, max, label, colors) => `<div class="col ${sel ? 'sel' : ''}" ${attr}><div class="bars">${vals.map((v, i) => `<i style="height:${Math.max(0, v) / (max || 1) * 100}%;background:${colors[i]}"></i>`).join('')}</div><small>${label}</small></div>`;
  const ymax = Math.max(...year.flatMap(x => x[1])), dmax = Math.max(0, ...Object.values(day));
  const days = Array.from({ length: new Date(y, mo, 0).getDate() }, (_, i) => i + 1);
  const att = ['Present', 'Absent', 'Half Day', 'Paid Leave'].map(k => [k, total(mine(m).map(r => r.r.counts[k]))]);
  const amax = Math.max(1, ...att.map(x => x[1]));
  const list = m.ex.filter(([d, c]) => (!F.cat || c === F.cat) && (!F.day || +d.slice(8) === +F.day)).sort();
  $('#rep').innerHTML = stats([['Salary', sal(m)], ['Received', total(mine(m).map(r => r.got))], ['Part-Time', m.pt], ['Expense', m.spent], ['Savings', sal(m) + m.pt - m.spent]])
    + `<div class="card"><h3>12 Months (month par click karein)</h3><div><span style="color:#1c4e80">■</span> Salary <span style="color:#2e9e6b">■</span> Part-Time <span style="color:#d64545">■</span> Expense</div><div class="chart">${year.map(([k, v]) => col(`data-ym="${k}"`, k === ym, v, ymax, new Date(k + '-15').toLocaleString('en', { month: 'short' }), ['#1c4e80', '#2e9e6b', '#d64545'])).join('')}</div></div>`
    + `<div class="card"><h3>Expense by Category (click = filter)</h3>${top.length ? `<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center"><div class="pie" style="background:conic-gradient(${pie})"></div><div>${top.map(([k, v], i) => `<div class="leg ${F.cat === k ? 'sel' : ''}" data-cat="${esc(k)}"><span style="color:${COL[i % 8]}">●</span> ${esc(k)} ${Math.round(v / sum * 100)}% <b>${rs(v)}</b></div>`).join('')}</div></div>` : 'Is month mein kharcha nahi hai.'}</div>`
    + `<div class="card"><h3>Daily Expense (din par click karein)</h3><div class="chart">${days.map(d => col(`data-day="${d}"`, +F.day === d, [day[d] || 0], dmax, d, ['#e3a21a'])).join('')}</div></div>`
    + `<div class="card"><h3>Attendance</h3>${att.map(([k, v], i) => `<div style="display:flex;gap:8px;align-items:center;margin:4px 0"><span style="width:80px">${k}</span><div style="height:14px;width:${v / amax * 60}%;background:${COL[(i + 2) % 8]};border-radius:4px"></div><b>${v}</b></div>`).join('')}</div>`
    + `<h3>Transactions ${esc(F.cat)} ${F.day ? 'Day ' + F.day : ''}</h3>` + table(['Date', 'Category', 'Amount'], list.map(([d, c, a]) => [d, esc(c), rs(a)]))
    + table(['Company', 'Calculated', 'Actual', 'Received'], mine(m).map(x => [esc(x.co), rs(x.r.amount), x.made == null ? '-' : rs(x.made), rs(x.got)]));
  $('#rep').onclick = e => {
    const t = e.target.closest('[data-ym],[data-cat],[data-day]'); if (!t) return;
    const d = t.dataset;
    if (d.ym) { window._ym = $('#ym').value = d.ym; F.day = ''; }
    if (d.cat) F.cat = F.cat === d.cat ? '' : d.cat;
    if (d.day) F.day = F.day === d.day ? '' : d.day;
    drawDash();
  };
}
const baseRender = render;
render = function () {
  if (page !== 'dash') return baseRender();
  $('#main').innerHTML = `<div class="bar"><h2>Dashboard</h2></div><div class="card"><label>Month</label><input type="month" id="ym" value="${window._ym || ymNow()}" style="width:180px"><label>Company</label><select id="fco">${['All', ...CFG.companies].map(c => `<option ${c === F.co ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div><div id="rep"></div>`;
  $('#fco').onchange = () => { F.co = $('#fco').value; drawDash(); };
  $('#ym').onchange = () => { window._ym = $('#ym').value; drawDash(); };
  drawDash();
  pull().then(drawDash).catch(e => toast('Accounts sync failed: ' + e.message));
};

/* actual salary box, opens on the last day of the month */
const baseSummary = drawSummary;
drawSummary = function () {
  baseSummary();
  const ym = $('#ym').value; if (!ym) return;
  const [y, m] = ym.split('-').map(Number);
  const end = `${ym}-${new Date(y, m, 0).getDate()}`;
  const x = month(ym), got = total(x.rows.map(r => r.got));
  $('#rep').insertAdjacentHTML('afterbegin', stats([['Actual Salary', x.salary], ['Received', got], ['Pending', x.salary - got], ['Actual Total Income', x.salary + x.pt]]));
  $('#rep').insertAdjacentHTML('afterbegin', '<div class="card" style="display:flex;justify-content:space-between;align-items:center"><b>Show Amounts (paisa dikhayein)</b><button id="amt"></button></div>');
  applyPrivacy();
  $('#amt').onclick = () => {
    const D = load().filter(v => v.id !== 'set~showmoney');
    D.push({ id: 'set~showmoney', date: '', type: 'Ledger', dr: 'Show Amounts', cr: document.body.classList.contains('show') ? 'OFF' : 'ON', amt: '', note: 'app setting', del: '', t: Date.now() });
    localStorage.acc = JSON.stringify(D);
    applyPrivacy();
    pull().then(() => toast('Saved to Sheet')).catch(e => toast('Phone mein saved, Sheet sync baaki: ' + e.message, 5000));
  };
  if (CFG.today < end) return $('#rep').insertAdjacentHTML('beforeend', `<div class="card">Actual salary box ${dmy(end)} ko khulega.</div>`);
  $('#rep').insertAdjacentHTML('beforeend', month(ym).rows.map((x, i) => `<div class="card sal" data-i="${i}"><h3>Actual Salary: ${esc(x.co)}</h3><div class="grid2">
  <div><label>Salary Made (बनी)</label><input type="number" min="0" class="made" value="${x.made ?? x.r.amount}"></div>
  <div><label>Salary Received (मिली)</label><input type="number" min="0" class="got" value="${x.got || ''}"></div>
  <div><label>Received Date</label><input type="date" class="on" value="${rec(`salr-${ym}-${x.co}`)?.date || CFG.today}"></div>
  <div><label>Received In</label><select class="in"><option>Bank</option><option ${rec(`salr-${ym}-${x.co}`)?.dr === 'Cash' ? 'selected' : ''}>Cash</option></select></div></div>
  <div style="margin-top:10px"><button class="primary">Save Salary</button></div></div>`).join(''));
  document.querySelectorAll('.sal').forEach(c => c.querySelector('button').onclick = () => {
    const co = CFG.companies[c.dataset.i], q = s => c.querySelector(s).value, D = load();
    const put = (id, amt, o) => {
      if (amt === '') return;
      const i = D.findIndex(x => x.id === id);
      const v = { id, ...o, amt: +amt, note: `Salary ${ym} | ${co}`, del: +amt > 0 ? '' : '1', t: Date.now() };
      if (i < 0) D.push(v); else D[i] = v;
    };
    put(`salm-${ym}-${co}`, q('.made'), { date: end, type: 'Journal', dr: 'Salary Receivable', cr: 'Salary Income' });
    put(`salr-${ym}-${co}`, q('.got'), { date: q('.on') || CFG.today, type: 'Receipt', dr: q('.in'), cr: 'Salary Receivable' });
    localStorage.acc = JSON.stringify(D);
    toast('Salary saved');
    pull().catch(e => toast('Phone mein saved, Sheet sync baaki: ' + e.message, 5000));
  });
};
pull().catch(() => {});
})();
