/* Lucro este mês (28/12): uma barra só no topo, à direita e só no Resumo (pedido dele, 28/12), no estilo das metas que ele gostou. De todas as ofertas, do dia 1 até agora.
   A barra anda até a meta do mês: por padrão, bater o mês passado; ele troca no balão (S.ui.metaMes, 0 = automática). O risquinho mostra onde deveria estar hoje.
   Passar o mouse abre o balão com o mês dia a dia. Não recriar a barra de Faturamento nem o total de sempre: ele não gostou (28/12).
   Ao vivo: vendas a cada minuto e gasto a cada 2, por CR.vivoLe(); o resto da tela segue mudando só no Atualizar.
   Só leitura: a conta sai de CR.totais(), com os mesmos gastos, vendas e lançamentos da tela. */
(function(g){
  const MIN = 100, MAX = 1e8, dois = n => String(n).padStart(2, '0');
  const cheio = v => (v < 0 ? '−' : '') + 'R$ ' + Math.floor(Math.abs(v) + 1e-6).toLocaleString('pt-BR');
  /* sempre para baixo: 9.996 não pode aparecer como 10K */
  const curto = v => { const a = Math.abs(v), f = (n, d) => (Math.floor(n * 10 ** d + 1e-6) / 10 ** d).toLocaleString('pt-BR', {maximumFractionDigits:d}); return (v < 0 ? '−' : '') + 'R$ ' + (a >= 1e6 ? f(a / 1e6, 2) + 'M' : a >= 1e4 ? f(a / 1e3, 1) + 'K' : f(a, 0)); };
  /* "15 mil", "15k", "1,5 mi", "15.000" → número */
  const leMeta = t => { const s = String(t ?? '').toLowerCase().replace(/r\$|\s/g, ''), q = /^([\d.,]+)(k|mil|m|mi|milhao|milhão|milhoes|milhões)?$/.exec(s); if (!q) return 0;
    let n = q[1]; n = n.includes(',') ? n.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(n) ? n.replace(/\./g, '') : n;
    const v = Math.round(+n * (!q[2] ? 1 : q[2] === 'k' || q[2] === 'mil' ? 1e3 : 1e6)); return v >= MIN && v <= MAX ? v : 0; };
  /* dia 1 deste mês e do passado, dia de hoje e quantos dias o mês tem */
  const mes = hoje => { const [a, m, d] = hoje.split('-').map(Number); return {ini:`${a}-${dois(m)}-01`, ant:m === 1 ? `${a - 1}-12-01` : `${a}-${dois(m - 1)}-01`, dia:d, dim:new Date(a, m, 0).getDate()}; };
  /* G e F: gasto e faturamento por dia, já com o lançamento manual no lugar do automático */
  const soma = (G, F, hoje) => {
    const {ini, ant, dia, dim} = mes(hoje), o = {fat:0, inv:0, lu:0, ant:0, antAte:0, ini, hl:(F[hoje] || 0) - (G[hoje] || 0), dias:[]};
    for (const d of new Set([...Object.keys(G), ...Object.keys(F)])){ const l = (F[d] || 0) - (G[d] || 0); if (d >= ant && d < ini){ o.ant += l; if (+d.slice(8) <= dia) o.antAte += l; } }
    for (let k = 1; k <= dia; k++){ const d = ini.slice(0, 8) + dois(k), f = F[d] || 0, i = G[d] || 0; o.fat += f; o.inv += i; o.dias.push({d, f, i, l:f - i}); }
    o.lu = o.fat - o.inv;
    /* média só dos dias fechados: o de hoje, pela metade, puxaria para baixo */
    o.med = dia > 1 ? (o.lu - o.hl) / (dia - 1) : o.hl; o.proj = o.lu - o.hl + Math.max(o.hl, o.med) + o.med * (dim - dia);
    return o;
  };
  const meta = (m, t) => m >= MIN && m <= MAX ? {v:m, auto:false} : !t.faltaAnt && t.ant >= MIN ? {v:Math.round(t.ant), auto:true} : {v:1e4, auto:true, fixa:true};
  g.PR = {cheio, curto, leMeta, mes, soma, meta};
  if (typeof document === 'undefined') return;

  const real = v => (v < 0 ? '−' : '') + 'R$ ' + Math.abs(v).toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2}), cor = v => v < 0 ? 'neg' : v > 0 ? 'pos' : '';
  const nomeMes = d => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', {month:'long'}), SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'], sem = d => SEMANA[new Date(d + 'T12:00:00').getDay()], dm = d => d.slice(8) + '/' + d.slice(5, 7);
  const bar = document.createElement('button'); bar.id = 'prBar'; bar.type = 'button'; bar.hidden = true; bar.setAttribute('aria-haspopup', 'dialog'); bar.setAttribute('aria-expanded', 'false');
  bar.innerHTML = '<span class="pr-t"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 16.5l5.6-5.6 3.7 3.7 7.4-7.4"/><path d="M15.4 7.2h4.8V12"/></svg>Lucro este mês</span><span class="pr-v"><b></b><em></em></span><span class="pr-l"><i></i><u></u></span>';
  const pop = document.createElement('aside'); pop.id = 'prPop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Lucro este mês');
  const hdr = document.querySelector('.hdr'), of = document.querySelector('#offers'); hdr.append(bar); document.body.append(pop);
  let T = null, ab = false, preso = false, edita = false, tem = null, anda = 0, tm = 0;
  const lugar = () => { const z = parseFloat(document.documentElement.style.zoom) || 1, r = bar.getBoundingClientRect(); pop.style.left = Math.max(12, r.right / z + 13 - pop.offsetWidth) + 'px'; pop.style.top = (r.bottom + scrollY) / z + 13 + 'px'; };
  /* a barra tem a largura da coluna de baixo; com muitas ofertas ela encolhe e, sem espaço, desce para a linha de baixo */
  const noResumo = () => document.body.dataset.screen === 'sec-resumo';
  const cabe = () => { const z = parseFloat(document.documentElement.style.zoom) || 1, s = document.querySelector('#ntBell')?.getBoundingClientRect(), r = Math.max(3, s?.width ? (hdr.getBoundingClientRect().right - s.left) / z + 22 : 3) /* janela estreita: desvia do sino */;
    const l = hdr.clientWidth - of.offsetLeft - of.offsetWidth - 37 - r, b = l < 210; hdr.classList.toggle('pr-b', b && !bar.hidden && noResumo()); bar.style.setProperty('--pr-r', r + 'px'); bar.style.setProperty('--pr-w', (b ? 320 : Math.min(346, l)) + 'px'); if (ab) lugar(); };
  const M = () => meta(+S.ui.metaMes || 0, T), pct = (v, m) => Math.max(0, Math.min(100, v / m * 100));

  function grafico(){
    const {dim} = PR.mes(T.dias[T.dias.length - 1].d), mx = Math.max(1, ...T.dias.map(x => x.l)), mn = Math.min(0, ...T.dias.map(x => x.l)), rg = mx - mn, z = -mn / rg * 100;
    return `<div class="pr-g" style="--z:${z.toFixed(1)}%">${Array.from({length:dim}, (_, k) => { const x = T.dias[k]; if (!x) return '<span class="o"><i></i></span>'; const h = Math.max(3, Math.abs(x.l) / rg * 100);
      return `<span data-k="${k}" class="${k === T.dias.length - 1 ? 'h' : ''}"><i class="${x.l < 0 ? 'n' : ''}" style="height:${h.toFixed(1)}%;bottom:${(x.l >= 0 ? z : Math.max(0, z - h)).toFixed(1)}%"></i></span>`; }).join('')}</div>`;
  }
  const legenda = k => { if (k == null){ const b = T.dias.reduce((a, x) => x.l > a.l ? x : a); return b.l > 0 ? `<span>Melhor dia: ${sem(b.d)}, ${dm(b.d)}</span><b class="pos">${real(b.l)}</b>` : '<span>Passe o mouse em um dia</span>'; }
    const x = T.dias[k]; return `<span>${k === T.dias.length - 1 ? 'Hoje' : sem(x.d)}, ${dm(x.d)}<i>vendeu ${cheio(x.f)}, gastou ${cheio(x.i)}</i></span><b class="${cor(x.l)}">${real(x.l)}</b>`; };
  function desenha(){
    const m = M(), {dia, dim, ant} = PR.mes(T.dias[T.dias.length - 1].d), resta = dim - dia, falta = m.v - T.lu, nAnt = nomeMes(ant), lin = (t, v, c = '') => v === '' ? '' : `<div><dt>${t}</dt><dd class="${c}">${v}</dd></div>`;
    pop.innerHTML = `<div class="dc-c"><div class="dc-h"><span>Lucro de ${nomeMes(T.ini)}</span><small>dia ${dia} de ${dim}</small></div>
      <div class="dc-v"><b class="${cor(T.lu)}">${real(T.lu)}</b>${T.faltaAnt ? '' : DC.varia(T.lu, T.antAte, 'up', `${nAnt} até o dia ${dia}`)}</div>
      ${grafico()}<div class="pr-c">${legenda()}</div>
      <dl class="pr-d">${lin('Faturamento', real(T.fat))}${lin('Anúncios', real(T.inv))}${lin('ROI', T.inv ? (T.fat / T.inv).toFixed(2).replace('.', ',') + 'x' : '')}${lin('Hoje', real(T.hl), cor(T.hl))}${lin('Média por Dia', real(T.med), cor(T.med))}${lin(resta ? 'Deve Fechar em' : 'Mês Fecha em', cheio(T.proj), cor(T.proj))}</dl>
      <div class="pr-m"><div class="pr-l"><i style="width:${pct(T.lu, m.v)}%"></i></div>
        ${edita ? '<form autocomplete="off"><label for="prM">Meta do mês</label><span class="pr-in">R$<input id="prM" inputmode="numeric" maxlength="16"></span><button type="submit">Salvar</button></form>'
          : `<div class="pr-mt"><span>${Math.max(0, Math.floor(T.lu / m.v * 100))}% da meta de <b>${cheio(m.v)}</b>${m.auto && !m.fixa ? ` (lucro de ${nAnt})` : ''}</span><button type="button" data-ed>Mudar</button></div><p>${falta <= 0 ? `Meta batida, passou ${cheio(-falta)}.` : resta ? `Faltam ${cheio(falta)}: ${cheio(falta / resta)} ${resta === 1 ? 'no último dia' : `por dia nos próximos ${resta} dias`}.` : `Faltam ${cheio(falta)} hoje.`}</p>`}</div>
      <p>Todas as ofertas.${T.falta ? ` ${T.falta === 1 ? 'Falta 1 dia' : `Faltam ${T.falta} dias`} de gasto para ler.` : ''}${T.em ? ` Ao vivo, lido às ${new Date(T.em).toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'})}.` : ''}</p></div>`;
    if (edita){ const i = pop.querySelector('#prM'); i.value = m.v.toLocaleString('pt-BR'); i.focus(); i.select(); }
  }
  const abre = () => { clearTimeout(tm); if (!T || ab) return; ab = true; g.DC?.some(); desenha(); lugar(); pop.classList.add('on'); bar.classList.add('on'); bar.setAttribute('aria-expanded', 'true'); };
  const fecha = () => { clearTimeout(tm); ab = preso = edita = false; pop.classList.remove('on'); bar.classList.remove('on'); bar.setAttribute('aria-expanded', 'false'); };
  const sai = () => { clearTimeout(tm); if (!preso && !edita) tm = setTimeout(fecha, 220); };

  /* número corre até o valor novo; entrou dinheiro, a barra acende por um instante */
  const parado = matchMedia('(prefers-reduced-motion:reduce)');
  function conta(v){
    const el = bar.querySelector('b'), de = tem; tem = v; if (de === v) return; cancelAnimationFrame(anda);
    if (de != null && v - de >= 1){ bar.classList.add('sobe'); clearTimeout(bar.t); bar.t = setTimeout(() => bar.classList.remove('sobe'), 1800); }
    if (de == null || document.hidden || parado.matches){ el.textContent = cheio(v); return; }
    const t0 = performance.now(), passo = t => { const q = Math.min(1, Math.max(0, (t - t0) / 700)); el.textContent = cheio(q < 1 ? de + (v - de) * (1 - (1 - q) ** 3) : v); if (q < 1) anda = requestAnimationFrame(passo); }; anda = requestAnimationFrame(passo);
  }
  function pinta(){
    const t = g.CR?.totais?.(); if (t) T = t; if (!T) return;
    /* dia do mês sem gasto lido mostraria lucro maior que o real: espera ler */
    if (T.falta && bar.hidden) return;
    const m = M(), {dia, dim} = PR.mes(T.dias[T.dias.length - 1].d); bar.classList.toggle('neg', T.lu < 0); conta(T.lu); bar.querySelector('em').textContent = '/ ' + curto(m.v); bar.querySelector('.pr-l i').style.width = pct(T.lu, m.v) + '%'; bar.querySelector('.pr-l u').style.left = dia / dim * 100 + '%'; bar.querySelector('.pr-l u').hidden = dia === dim;
    bar.setAttribute('aria-label', `Lucro este mês ${real(T.lu)}, meta ${cheio(m.v)}`);
    if (bar.hidden){ bar.hidden = false; bar.offsetWidth; bar.classList.add('ok'); } cabe();
    if (ab && !edita && !pop.querySelector('.pr-g span:hover')) desenha();
  }
  g.PR.pinta = pinta;
  bar.addEventListener('pointerenter', () => { clearTimeout(tm); tm = setTimeout(abre, 90); }); bar.addEventListener('pointerleave', sai); pop.addEventListener('pointerenter', () => clearTimeout(tm)); pop.addEventListener('pointerleave', sai);
  bar.addEventListener('click', () => { if (ab && preso) fecha(); else { abre(); preso = true; } });
  bar.addEventListener('focus', () => { if (bar.matches(':focus-visible')) abre(); });
  pop.addEventListener('pointerover', e => { const c = pop.querySelector('.pr-c'), k = e.target.closest('[data-k]')?.dataset.k; if (c) c.innerHTML = legenda(k == null ? null : +k); });
  pop.addEventListener('click', e => { if (e.target.closest('[data-ed]')){ edita = true; desenha(); } });
  pop.addEventListener('input', () => pop.querySelector('form')?.classList.remove('er'));
  pop.addEventListener('submit', e => { e.preventDefault(); const t = pop.querySelector('#prM').value.trim(), v = leMeta(t); if (t && !v){ pop.querySelector('form').classList.add('er'); return; } S.ui.metaMes = v; save(); edita = false; preso = true; desenha(); pinta(); }); /* vazio = volta para a automática */
  document.addEventListener('pointerdown', e => { if (ab && !pop.contains(e.target) && !bar.contains(e.target)) fecha(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && ab){ e.stopPropagation(); if (edita){ edita = false; desenha(); } else fecha(); } }, true);
  new MutationObserver(() => { if (ab && !noResumo()) fecha(); cabe(); }).observe(document.body, {attributes:true, attributeFilter:['data-screen']});
  new ResizeObserver(cabe).observe(of); new ResizeObserver(cabe).observe(hdr);
  pinta();
})(typeof window === 'undefined' ? globalThis : window);
