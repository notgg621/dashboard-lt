/* Marcas no <html> para o que está aberto: tem-ov (janela), tem-qs (registrar venda) e tem-nt (sino). O CSS usa estas classes no lugar de :has(), que obrigava o navegador
   a reler a página inteira a cada mudança (55 ms por widget contra 2 ms, medido em 29/12). Regra: nada de :has() no CSS (qa/veloz2.test.js confere). */
(function(){
  const H = document.documentElement, V = new WeakSet(), poe = (c, on) => { if (H.classList.contains(c) !== on) H.classList.toggle(c, on); };
  const ve = () => { poe('tem-ov', !!document.querySelector('.ov.on')); poe('tem-qs', !!document.getElementById('qs')); poe('tem-nt', !!document.getElementById('ntPanel')?.classList.contains('on')); };
  const mo = new MutationObserver(ve), olha = e => { if (e && !V.has(e)){ V.add(e); mo.observe(e, {attributes:true, attributeFilter:['class']}); } }, todos = () => { document.querySelectorAll('.ov').forEach(olha); olha(document.getElementById('ntPanel')); ve(); };
  new MutationObserver(todos).observe(document.body, {childList:true}); todos();
})();
