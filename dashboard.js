(() => {
document.head.insertAdjacentHTML('beforeend', `<style>
:root{--g1:#12395f;--g2:#1c4e80;--accent:#3b7dc4;--ink:#12273d;--line:#cfdded}
.brand{background:#1c4e80;margin:-20px -12px 12px;padding:16px}.brand b,.brand small{color:#fff}
.top{background:#1c4e80;color:#fff}.top button{color:#fff}
.nav{font-family:system-ui,sans-serif;font-size:14px;font-weight:500}.nav.active{background:#dbe9f6}
.card h3,th{background:#dbe9f6}.card h3{padding:6px 10px}.dpill{background:#eef5fc;border-color:#cfdded}#dashGrad stop{stop-color:#1c4e80}
</style>`);
const URL_ = SCRIPT_URL, rs = n => '₹' + money(n || 0);
const load = () => { try { return JSON.parse(localStorage.acc || '[]'); } catch (e) { return []; } };
async function pull() {
  const send = load().filter(x => String(x.t) !== String(x.st));
  const r = await (await fetch(URL_, { method: 'POST', body: JSON.stringify({ action: 'accSync', list: send, since: +localStorage.accRev || -1 }) })).json();
  if (!r.list) throw new Error(r.error || 'no data');
  const m = new Map(load().map(x => [x.id, x]));
  send.forEach(x => { const y = m.get(x.id); if (y) y.st = x.t; });
  r.list.forEach(x => { delete x.s; const y = m.get(x.id); if (!y || +x.t > +y.t) m.set(x.id, { ...x, st: x.t }); });
  localStorage.acc = JSON.stringify([...m.values()]);
  localStorage.accRev = r.rev;
}
const live = () => load().filter(x => x.del !== '1' && x.type !== 'Ledger');
const rec = id => live().find(x => x.id === id);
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

function drawDash() {
  if (page !== 'dash') return;
  const ym = $('#ym').value; if (!ym) return;
  const m = month(ym), cat = {};
  m.ex.forEach(e => cat[e[1]] = (cat[e[1]] || 0) + e[2]);
  const top = Object.entries(cat).sort((a, b) => b[1] - a[1]);
  const [y, mo] = ym.split('-').map(Number);
  const year = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(y, mo - 12 + i, 1)).toISOString().slice(0, 7)).map(k => [k, month(k)]);
  const max = Math.max(...year.map(x => x[1].spent));
  $('#rep').innerHTML = `<div class="stats">${[['Salary (actual, else calculated)', m.salary], ['Salary Received', m.got], ['Part-Time', m.pt], ['Expense', m.spent], ['Savings', m.save]].map(([a, b]) => `<div class="stat"><span>${a}</span><b>${rs(b)}</b></div>`).join('')}</div>`
    + table(['Company', 'Present', 'Absent', 'Half Day', 'Leave', 'Late', 'Payable Days', 'Calculated', 'Actual', 'Received'], m.rows.map(x => [esc(x.co), x.r.counts['Present'], x.r.counts['Absent'], x.r.counts['Half Day'], x.r.counts['Paid Leave'], x.r.lateCount, x.r.payableDays, rs(x.r.amount), x.made == null ? '-' : rs(x.made), rs(x.got)]))
    + table(['Expense Category', 'Amount', ''], top.length ? top.map(([k, v]) => [esc(k), rs(v), bar(v, top[0][1])]) : [['No expense', '', '']])
    + table(['Month', 'Salary', 'Part-Time', 'Expense', 'Savings', 'Expense Chart'], year.reverse().map(([k, x]) => [k, rs(x.salary), rs(x.pt), rs(x.spent), rs(x.save), bar(x.spent, max)]));
}
const baseRender = render;
render = function () {
  if (page !== 'dash') return baseRender();
  $('#main').innerHTML = `<div class="bar"><h2>Dashboard</h2></div><div class="card"><label>Month</label><input type="month" id="ym" value="${window._ym || ymNow()}" style="width:180px"></div><div id="rep"></div>`;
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
