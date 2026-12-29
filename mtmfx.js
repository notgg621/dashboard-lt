/* Efeitos leves: barra de rolagem, entrada com blur. (Ponteiro nativo do sistema.) */

/* barra de progresso de rolagem (gradiente Mars) */
(function scrollBar(){
  const b = document.createElement('div'); b.className = 'scroll-progress'; document.body.appendChild(b);
  const up = () => { const h = document.documentElement.scrollHeight - innerHeight; b.style.display = h > 40 ? '' : 'none'; }; /* o traço anda pelo CSS (padrao.css) */
  addEventListener('scroll', up, {passive:true}); addEventListener('resize', up); up();
})();

/* entrada com blur ao aparecer na tela (scroll reveal do site) */
(function reveal(){
  return; /* desligado (desempenho, 10/12): cards entravam com desfoque de 1,6 s a cada troca de tela */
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
