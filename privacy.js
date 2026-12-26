/* hides money on screen until View is tapped; hides again after 20 seconds */
(() => {
  const RE = /₹\s*-?\d|\d\.\d{2}(?!\d)/;
  document.head.insertAdjacentHTML('beforeend', `<style>
  body:not(.show) .pv,body:not(.show) .pv *,body:not(.show) .sal input[type=number]{color:transparent!important;background:#c9d6e6!important;border-radius:4px;user-select:none}
  #eye{position:fixed;right:14px;bottom:14px;z-index:99;padding:10px 16px;border-radius:24px;border:0;background:#1c4e80;color:#fff;font:600 14px system-ui}
  body.pc #eye{right:180px;bottom:36px}
  @media print{#eye{display:none}body:not(.show) .pv,body:not(.show) .pv *{color:#000!important;background:none!important}}
  </style>`);
  document.body.insertAdjacentHTML('beforeend', '<button id="eye" type="button">👁 View</button>');
  const eye = document.getElementById('eye');
  let timer;
  const set = on => {
    document.body.classList.toggle('show', on);
    eye.textContent = on ? '🙈 Hide' : '👁 View';
    clearTimeout(timer);
    if (on) timer = setTimeout(() => set(false), 20000);
  };
  const mark = () => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), hit = new Set();
    let n;
    while ((n = w.nextNode())) if (RE.test(n.nodeValue) && !n.parentElement.closest('script,style,select,.hint,#eye')) hit.add(n.parentElement);
    document.querySelectorAll('.pv').forEach(e => { if (!hit.has(e)) e.classList.remove('pv'); });
    hit.forEach(e => e.classList.add('pv'));
  };
  new MutationObserver(mark).observe(document.body, { childList: true, subtree: true, characterData: true });
  mark();
  eye.onclick = e => { e.stopPropagation(); set(!document.body.classList.contains('show')); };
  document.addEventListener('visibilitychange', () => set(false));
  document.addEventListener('click', e => { if (e.target.closest('.nav,#nav')) set(false); }, true);
})();
