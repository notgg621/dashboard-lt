/* Widgets do Resumo: 3 colunas (lateral esq · centro · lateral dir), arrastar, ocultar, salvar layout.
   Só guarda preferência visual (painel-widgets-v1); não toca em dados. */
(() => {
  const KEY = 'painel-widgets-v1';
  const NAMES = {
    rsNow: 'Agora', kpis: 'Indicadores', rsX1: 'Métricas principais', rsMix: 'Para onde foi o dinheiro',
    rsChart: 'Lucro por dia', rsFunnel: 'Funil', rsHours: 'Vendas por hora', rsUF: 'Estados',
    rsTop: 'Top criativos', rsHealth: 'Saúde do rastreio', rsCut: 'Cortar', byOffer: 'Por oferta', rsDays: 'Dia a dia',
  };
  const DEF = {
    L: ['rsFunnel', 'rsHours', 'rsUF'],
    C: ['rsNow', 'kpis', 'rsX1', 'rsMix', 'rsChart', 'byOffer', 'rsDays'],
    R: ['rsCut', 'rsHealth', 'rsTop'],
    off: [],
  };
  const root = document.getElementById('vPainel'), pool = document.getElementById('wgPool');
  if (!root || !pool) return;
  const Z = { L: document.getElementById('wzL'), C: document.getElementById('wzC'), R: document.getElementById('wzR') };
  const btnEdit = document.getElementById('wgEdit'), btnReset = document.getElementById('wgReset');

  let L;
  try { L = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { L = null; }
  const valid = x => x && ['L', 'C', 'R'].every(k => Array.isArray(x[k]));
  if (!valid(L)) L = JSON.parse(JSON.stringify(DEF));
  L.off = Array.isArray(L.off) ? L.off : [];
  // widgets novos que ainda não estão no layout salvo vão para o lugar padrão
  const placed = new Set([...L.L, ...L.C, ...L.R]);
  for (const z of ['L', 'C', 'R']) DEF[z].forEach(id => { if (!placed.has(id)) L[z].push(id); });
  for (const z of ['L', 'C', 'R']) L[z] = L[z].filter(id => NAMES[id]);

  const eye = on => on
    ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>'
    : '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/></svg>';

  const W = {};
  for (const id in NAMES) {
    const el = document.getElementById(id); if (!el) continue;
    const w = document.createElement('div');
    w.className = 'wg'; w.dataset.w = id;
    w.innerHTML = `<div class="wg-bar"><span class="wg-grip"><i></i><i></i><i></i><i></i><i></i><i></i></span><span class="wg-n">${NAMES[id]}</span><button class="wg-eye" title="Mostrar/ocultar">${eye(true)}</button></div>`;
    w.appendChild(el);
    W[id] = w;
  }

  function apply() {
    for (const z of ['L', 'C', 'R']) L[z].forEach(id => W[id] && Z[z].appendChild(W[id]));
    for (const id in W) {
      const off = L.off.includes(id);
      W[id].classList.toggle('off', off);
      W[id].querySelector('.wg-eye').innerHTML = eye(!off);
    }
    cols();
  }
  function cols() {
    const vis = z => [...Z[z].children].some(w => !w.classList.contains('off'));
    const ed = document.body.classList.contains('wg-editing');
    root.classList.toggle('noL', !ed && !vis('L'));
    root.classList.toggle('noR', !ed && !vis('R'));
  }
  function read() {
    for (const z of ['L', 'C', 'R']) L[z] = [...Z[z].children].map(w => w.dataset.w);
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(L)); } catch (_) {} }
  function redraw() {
    try { window.renderMain?.(); } catch (_) {}
    try { window.CR?.updText?.(); } catch (_) {}
    dispatchEvent(new Event('resize'));
  }

  /* modo personalizar */
  function setEdit(on) {
    document.body.classList.toggle('wg-editing', on);
    btnEdit.classList.toggle('on', on);
    btnEdit.querySelector('span').textContent = on ? 'Concluir' : 'Personalizar';
    btnReset.hidden = !on;
    cols();
    if (!on) redraw();
  }
  btnEdit.addEventListener('click', () => setEdit(!document.body.classList.contains('wg-editing')));
  addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('wg-editing')) setEdit(false); });
  btnReset.addEventListener('click', () => { L = JSON.parse(JSON.stringify(DEF)); save(); apply(); redraw(); });

  root.addEventListener('click', e => {
    const b = e.target.closest('.wg-eye'); if (!b) return;
    const id = b.closest('.wg').dataset.w;
    L.off = L.off.includes(id) ? L.off.filter(x => x !== id) : [...L.off, id];
    save(); apply();
  });

  /* arrastar (pointer events: mouse, caneta e toque) */
  let drag = null;
  function flip(fn) {
    const all = Object.values(W), before = new Map(all.map(w => [w, w.getBoundingClientRect()]));
    fn();
    all.forEach(w => {
      if (w === drag) return;
      const a = before.get(w), b = w.getBoundingClientRect();
      const dx = a.left - b.left, dy = a.top - b.top;
      if (!dx && !dy) return;
      w.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
  }
  function zoneAt(x, y) {
    const zs = Object.values(Z).map(z => [z, z.getBoundingClientRect()]).filter(([, r]) => r.width);
    let hit = zs.filter(([, r]) => x >= r.left && x <= r.right);
    if (hit.length > 1) hit = [hit.find(([, r]) => y >= r.top && y <= r.bottom) || hit.sort((a, b) => Math.abs(a[1].top - y) - Math.abs(b[1].top - y))[0]];
    if (!hit.length) hit = [zs.sort((a, b) => Math.min(Math.abs(a[1].left - x), Math.abs(a[1].right - x)) - Math.min(Math.abs(b[1].left - x), Math.abs(b[1].right - x)))[0]];
    return hit[0]?.[0];
  }
  root.addEventListener('pointerdown', e => {
    if (!document.body.classList.contains('wg-editing')) return;
    const bar = e.target.closest('.wg-bar'); if (!bar || e.target.closest('button')) return;
    e.preventDefault();
    drag = bar.closest('.wg'); drag.classList.add('drag');
    bar.setPointerCapture(e.pointerId);
  });
  root.addEventListener('pointermove', e => {
    if (!drag) return;
    const z = zoneAt(e.clientX, e.clientY); if (!z) return;
    const sib = [...z.children].filter(w => w !== drag);
    const next = sib.find(w => { const r = w.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; }) || null;
    if (drag.parentNode === z && (drag.nextElementSibling === next || (next === null && z.lastElementChild === drag))) return;
    flip(() => z.insertBefore(drag, next));
  });
  const end = () => {
    if (!drag) return;
    drag.classList.remove('drag'); drag = null;
    read(); save(); cols();
  };
  root.addEventListener('pointerup', end);
  root.addEventListener('pointercancel', end);

  apply();
  window.WG = { reset: () => btnReset.click() };
})();

/* tema: verde (padrão) ⇄ grafite */
(() => {
  const b = document.getElementById('thBtn'); if (!b) return;
  const lab = () => { b.querySelector('span').textContent = document.documentElement.classList.contains('th-graf') ? 'Grafite' : 'Verde'; };
  b.addEventListener('click', () => {
    const on = document.documentElement.classList.toggle('th-graf');
    try { localStorage.setItem('painel-tema', on ? 'graf' : 'verde'); } catch (_) {}
    lab(); try { window.renderMain?.(); } catch (_) {}
  });
  lab();
})();
