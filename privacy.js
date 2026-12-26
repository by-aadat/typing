/* Attendance app only: hides money while "Show Amounts" (Monthly Income) is OFF */
(() => {
  const RE = /₹\s*-?\d|\d\.\d{2}(?!\d)/;
  document.head.insertAdjacentHTML('beforeend', `<style>
  body:not(.show) .pv,body:not(.show) .pv *,body:not(.show) .sal input[type=number]:not(:focus){color:transparent!important;background:#c9d6e6!important;border-radius:4px;user-select:none}
  @media print{body:not(.show) .pv,body:not(.show) .pv *{color:#000!important;background:none!important}}
  </style>`);
  window.applyPrivacy = () => {
    let on = false;
    try { on = (JSON.parse(localStorage.acc || '[]').find(x => x.id === 'set~showmoney') || {}).cr === 'ON'; } catch (e) {}
    document.body.classList.toggle('show', on);
    const b = document.getElementById('amt');
    if (b) { b.textContent = on ? 'ON' : 'OFF'; b.className = on ? 'primary' : ''; }
  };
  const mark = () => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), hit = new Set();
    let n;
    while ((n = w.nextNode())) if (RE.test(n.nodeValue) && !n.parentElement.closest('script,style,select')) hit.add(n.parentElement);
    document.querySelectorAll('.pv').forEach(e => { if (!hit.has(e)) e.classList.remove('pv'); });
    hit.forEach(e => e.classList.add('pv'));
  };
  new MutationObserver(mark).observe(document.body, { childList: true, subtree: true, characterData: true });
  applyPrivacy();
  addEventListener('storage', applyPrivacy);
  addEventListener('pageshow', applyPrivacy);
})();
