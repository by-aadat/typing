/* Attendance app only: hides money while "Show Amounts" (Monthly Income) is OFF */
(() => {
  const RE = /₹\s*-?\d|\d\.\d{2}(?!\d)/;
  document.head.insertAdjacentHTML('beforeend', `<style>
  body:not(.show) .pv{position:relative;-webkit-text-fill-color:transparent;user-select:none}
  body:not(.show) .pv::after{content:'••••••';position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);padding:inherit;text-align:inherit;white-space:nowrap;-webkit-text-fill-color:currentColor}
  body:not(.show) .sal input[type=number]:not(:focus){-webkit-text-fill-color:transparent;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='70' height='16'%3E%3Ctext x='0' y='13' font-size='18'%3E%E2%80%A2%E2%80%A2%E2%80%A2%E2%80%A2%E2%80%A2%E2%80%A2%3C/text%3E%3C/svg%3E") no-repeat 10px center}
  #amt{flex:none;position:relative;width:52px;height:28px;padding:0;border:0;border-radius:14px;background:#c5d0dc;font-size:0;cursor:pointer}
  #amt::after{content:'';position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:left .2s}
  body.show #amt{background:#1c4e80}
  body.show #amt::after{left:27px}
  @media print{body:not(.show) .pv{-webkit-text-fill-color:currentColor}body:not(.show) .pv::after{content:none}}
  </style>`);
  window.applyPrivacy = () => {
    let on = false;
    try { on = (JSON.parse(localStorage.acc || '[]').find(x => x.id === 'set~showmoney') || {}).cr === 'ON'; } catch (e) {}
    document.body.classList.toggle('show', on);
    const b = document.getElementById('amt');
    if (b) { b.textContent = on ? 'ON' : 'OFF'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', on); b.setAttribute('aria-label', 'Show amounts'); }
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
