/* Efeitos leves: ponteiro, barra de rolagem, entrada com blur. (Fundos animados removidos por desempenho.) */


/* ponteiro: anel que segue o mouse (rAF só enquanto se move) */
(function cursorFx(){
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  const dot = document.createElement('div'); dot.id = 'cursor-dot'; document.body.append(dot);
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, K = RM ? 1 : .45;
  let dx = 0, dy = 0, tx = 0, ty = 0, raf = 0, on = false, lastT = null;
  const z = () => parseFloat(document.documentElement.style.zoom) || 1;
  const tick = () => { dx += (tx - dx) * K; dy += (ty - dy) * K; dot.style.transform = `translate3d(${dx}px,${dy}px,0)`;
    raf = (Math.abs(tx - dx) + Math.abs(ty - dy) > .3) ? requestAnimationFrame(tick) : 0; };
  document.addEventListener('mousemove', e => { const k = z(); tx = e.clientX / k; ty = e.clientY / k;
    if (!on){ on = true; dx = tx; dy = ty; dot.style.display = 'block'; }
    if (!raf) raf = requestAnimationFrame(tick);
    if (e.target !== lastT){ lastT = e.target; dot.classList.toggle('hov', !!e.target.closest?.('button,a,[data-fp],[data-rsgo],input,select,.chip,.dk-i')); } }, {passive:true});
  document.addEventListener('mouseleave', () => { on = false; dot.style.display = 'none'; cancelAnimationFrame(raf); raf = 0; });
  document.addEventListener('mousedown', () => dot.classList.add('down')); document.addEventListener('mouseup', () => dot.classList.remove('down'));
})();

/* barra de progresso de rolagem (gradiente Mars) */
(function scrollBar(){
  const b = document.createElement('div'); b.className = 'scroll-progress'; document.body.appendChild(b);
  const up = () => { const h = document.documentElement.scrollHeight - innerHeight; b.style.width = (h > 0 ? scrollY / h * 100 : 0) + '%'; };
  addEventListener('scroll', up, {passive:true}); addEventListener('resize', up); up();
})();

/* entrada com blur ao aparecer na tela (scroll reveal do site) */
(function reveal(){
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const SEL = '#rzKpi .kp, .rz-x1, .pn, #sec-criativos .ut, #sec-lanc .card, #sec-conf .card';
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add('is-visible'); io.unobserve(e.target); } }), {threshold:.08, rootMargin:'0px 0px -6% 0px'});
  const scan = () => document.querySelectorAll(SEL).forEach((el, i) => { if (el.dataset.reveal != null) return; el.dataset.reveal = el.classList.contains('pn') ? 'card' : ''; el.style.setProperty('--rd', (i % 4) * 90 + 'ms'); io.observe(el); });
  scan(); let sq = 0; new MutationObserver(ms => {
    if (!ms.some(m => [...m.addedNodes].some(n => n.nodeType === 1 && !n.classList?.contains('nf-d') && !n.classList?.contains('nf-chip')))) return;
    if (!sq) sq = setTimeout(() => { sq = 0; scan(); }, 250);
  }).observe(document.body, {childList:true, subtree:true});
  /* ao trocar de tela, reanima o que está visível */
  new MutationObserver(() => document.querySelectorAll('.sec-b.on [data-reveal]').forEach(el => { el.classList.remove('is-visible'); void el.offsetWidth; const r = el.getBoundingClientRect(); if (r.top < innerHeight) requestAnimationFrame(() => el.classList.add('is-visible')); else io.observe(el); }))
    .observe(document.body, {attributes:true, attributeFilter:['data-screen']});
})();

/* números sobem até o valor (easeOutExpo, como o contador do site) */
window.mtmCount = (root) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.querySelectorAll('[data-cnt]').forEach(el => {
    const to = +el.dataset.cnt, from = +(el.dataset.from || 0), dec = +(el.dataset.dec || 0); if (!isFinite(to) || from === to) return;
    const t0 = performance.now(), D = 1100, fmt = v => v.toLocaleString('pt-BR', {minimumFractionDigits:dec, maximumFractionDigits:dec});
    const st = now => { const p = Math.min(1, (now - t0) / D), e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p); el.textContent = fmt(from + (to - from) * e); if (p < 1) requestAnimationFrame(st); };
    requestAnimationFrame(st);
  });
};
