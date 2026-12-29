/* Lucro este mês (28/12): um número só no topo, à esquerda das ofertas, somando todas elas do dia 1 até agora. Clica e abre a conta.
   Trocou as duas barras de meta (Faturamento e Lucro de sempre), que ele não gostou: não recriar.
   Ao vivo: vendas a cada minuto e gasto a cada 2, por CR.vivoLe(); o resto da tela segue mudando só no Atualizar.
   Só leitura: a conta sai de CR.totais(), com os mesmos gastos, vendas e lançamentos da tela. */
(function(g){
  const cheio = v => (v < 0 ? '−' : '') + 'R$ ' + Math.floor(Math.abs(v) + 1e-6).toLocaleString('pt-BR');
  /* dia 1 do mês de hoje e dia 1 do mês passado */
  const mes = hoje => { const [a, m] = hoje.split('-').map(Number); return {ini:hoje.slice(0, 8) + '01', ant:m === 1 ? `${a - 1}-12-01` : `${a}-${String(m - 1).padStart(2, '0')}-01`}; };
  /* G e F: gasto e faturamento por dia, já com o lançamento manual no lugar do automático */
  const soma = (G, F, hoje) => {
    const {ini, ant} = mes(hoje), o = {fat:0, inv:0, lu:0, ant:0, ini, hl:(F[hoje] || 0) - (G[hoje] || 0)};
    for (const d of new Set([...Object.keys(G), ...Object.keys(F)])){ const f = F[d] || 0, i = G[d] || 0; if (d > hoje || d < ant) continue; if (d < ini) o.ant += f - i; else { o.fat += f; o.inv += i; o.lu += f - i; } }
    return o;
  };
  g.PR = {cheio, mes, soma};
  if (typeof document === 'undefined') return;

  const real = v => (v < 0 ? '−' : '') + 'R$ ' + Math.abs(v).toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2});
  const nomeMes = d => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', {month:'long'});
  const bar = document.createElement('button'); bar.id = 'prBar'; bar.type = 'button'; bar.hidden = true; bar.setAttribute('aria-haspopup', 'dialog'); bar.setAttribute('aria-expanded', 'false'); bar.innerHTML = '<span>Lucro este mês</span><b></b>';
  const pop = document.createElement('aside'); pop.id = 'prPop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Lucro este mês');
  const hdr = document.querySelector('.hdr'), of = document.querySelector('#offers'); hdr.append(bar); document.body.append(pop);
  let T = null, ab = false, tem = null, anda = 0;
  const lugar = () => { const z = +getComputedStyle(document.documentElement).zoom || 1, r = bar.getBoundingClientRect(); pop.style.left = r.left / z - 12 + 'px'; pop.style.top = (r.bottom + scrollY) / z + 12 + 'px'; };
  /* com muitas ofertas não sobra espaço do lado: desce para a linha de baixo */
  const cabe = () => { hdr.classList.toggle('pr-b', !bar.hidden && of.offsetLeft - 24 < bar.offsetWidth); if (ab) lugar(); };

  function desenha(){
    const cor = v => v < 0 ? ' class="n"' : '', lin = (t, v, c = '') => `<div><dt>${t}</dt><dd${c}>${real(v)}</dd></div>`;
    pop.innerHTML = `<h3>Lucro de ${nomeMes(T.ini)}</h3><div class="pr-g${T.lu < 0 ? ' n' : ''}">${real(T.lu)}</div>
      <dl>${lin('Faturamento', T.fat)}${lin('Anúncios', T.inv)}${lin('Lucro hoje', T.hl, cor(T.hl))}${T.faltaAnt ? '' : lin(`Lucro de ${nomeMes(PR.mes(T.ini).ant)}`, T.ant, cor(T.ant))}</dl>
      <p>Todas as ofertas, do dia 1 até agora.${T.falta ? ` ${T.falta === 1 ? 'Falta 1 dia' : `Faltam ${T.falta} dias`} de gasto para ler.` : ''}${T.em ? ` Ao vivo, lido às ${new Date(T.em).toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'})}.` : ''}</p>`;
  }
  const abre = () => { if (!T) return; ab = true; desenha(); lugar(); pop.classList.add('on'); bar.classList.add('on'); bar.setAttribute('aria-expanded', 'true'); };
  const fecha = () => { ab = false; pop.classList.remove('on'); bar.classList.remove('on'); bar.setAttribute('aria-expanded', 'false'); };

  /* o número corre até o valor novo */
  const parado = matchMedia('(prefers-reduced-motion:reduce)');
  function conta(v){
    const el = bar.querySelector('b'), de = tem; tem = v; if (de === v) return; cancelAnimationFrame(anda);
    if (de == null || document.hidden || parado.matches){ el.textContent = cheio(v); return; }
    const t0 = performance.now(), passo = t => { const q = Math.min(1, Math.max(0, (t - t0) / 700)); el.textContent = cheio(q < 1 ? de + (v - de) * (1 - (1 - q) ** 3) : v); if (q < 1) anda = requestAnimationFrame(passo); }; anda = requestAnimationFrame(passo);
  }
  function pinta(){
    const t = g.CR?.totais?.(); if (t) T = t; if (!T) return;
    /* dia do mês sem gasto lido mostraria lucro maior que o real: espera ler */
    if (T.falta && bar.hidden) return;
    bar.classList.toggle('n', T.lu < 0); conta(T.lu); bar.setAttribute('aria-label', `Lucro este mês ${real(T.lu)}`);
    if (bar.hidden){ bar.hidden = false; bar.offsetWidth; bar.classList.add('ok'); } cabe();
    if (ab) desenha();
  }
  g.PR.pinta = pinta;
  bar.addEventListener('click', () => ab ? fecha() : abre());
  document.addEventListener('pointerdown', e => { if (ab && !pop.contains(e.target) && !bar.contains(e.target)) fecha(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && ab){ e.stopPropagation(); fecha(); bar.focus(); } }, true);
  new ResizeObserver(cabe).observe(of); new ResizeObserver(cabe).observe(hdr);
  pinta();
})(typeof window === 'undefined' ? globalThis : window);
