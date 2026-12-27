/* Metas do topo (27/12): duas barras, Faturamento e Lucro somados desde o começo, de todas as ofertas. Clica e abre: valor exato, ritmo, meta e cor.
   Só leitura: a conta sai de CR.totais(), com os mesmos gastos, vendas e lançamentos da tela. Meta e cor moram em S.ui.metas (entram no backup). */
(function(g){
  const PADRAO = {f:{m:1e6, c:'azul'}, l:{m:1e5, c:'verde'}}, MIN = 100, MAX = 1e9;
  const COR = {azul:'#5aa2ff', ciano:'#5fd6e6', lilas:'#b196ff', rosa:'#f58fc0', dourado:'#e6c46a', branco:'#f4f4f5', verde:'#86e3ae'};
  const NOME = {azul:'Azul', ciano:'Ciano', lilas:'Lilás', rosa:'Rosa', dourado:'Dourado', branco:'Branco', verde:'Verde'};
  /* verde é só de lucro na Dashboard inteira */
  const cores = k => Object.keys(COR).filter(c => k === 'l' || c !== 'verde');
  const arruma = x => Object.fromEntries(Object.entries(PADRAO).map(([k, p]) => { const v = x?.[k] || {}, m = +v.m; return [k, {m:m >= MIN && m <= MAX ? m : p.m, c:cores(k).includes(v.c) ? v.c : p.c}]; }));
  /* sempre para baixo: 99,96K não pode aparecer como 100K */
  const curto = v => { const s = v < 0 ? '−' : '', a = Math.abs(v), f = (n, d) => (Math.floor(n * 10 ** d + 1e-6) / 10 ** d).toLocaleString('pt-BR', {maximumFractionDigits:d});
    return s + 'R$ ' + (a >= 1e6 ? f(a / 1e6, 2) + 'M' : a >= 1e3 ? f(a / 1e3, 1) + 'K' : f(a, 0)); };
  /* "150 mil", "150k", "1,5 mi", "1.500.000" → número */
  const leMeta = t => { const s = String(t ?? '').toLowerCase().replace(/r\$|\s/g, ''), q = /^([\d.,]+)(k|mil|m|mi|milhao|milhão|milhoes|milhões)?$/.exec(s); if (!q) return 0;
    let n = q[1]; n = n.includes(',') ? n.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(n) ? n.replace(/\./g, '') : n;
    const v = Math.round(+n * (!q[2] ? 1 : q[2] === 'k' || q[2] === 'mil' ? 1e3 : 1e6)); return v >= MIN && v <= MAX ? v : 0; };
  const tempo = d => { if (!(d > 0) || d > 3650) return ''; if (d <= 45) return `${Math.ceil(d)} ${Math.ceil(d) === 1 ? 'dia' : 'dias'}`; const m = Math.round(d / 30.4); if (m < 12) return `${m} ${m === 1 ? 'mês' : 'meses'}`; const a = Math.floor(m / 12), r = m % 12; return `${a} ${a === 1 ? 'ano' : 'anos'}${r ? ` e ${r} ${r === 1 ? 'mês' : 'meses'}` : ''}`; };
  /* G e F: gasto e faturamento por dia, já com o lançamento manual no lugar do automático. Lucro só conta do primeiro dia com gasto: antes dele há venda sem o custo ao lado */
  const soma = (G, F, hoje, menos) => {
    const dias = [...new Set([...Object.keys(G), ...Object.keys(F)])].filter(d => d <= hoje).sort(), ini = dias.find(d => G[d] > 0) || '', o = {fat:0, inv:0, lu:0, de:dias.find(d => F[d] > 0) || '', ini, hf:F[hoje] || 0, hl:(F[hoje] || 0) - (G[hoje] || 0), rf:0, rl:0};
    const a = menos(hoje, 30), b = menos(hoje, 1); let n = 0;
    for (const d of dias){ const f = F[d] || 0, i = G[d] || 0; o.fat += f; o.inv += i; if (ini && d >= ini) o.lu += f - i; if (d >= a && d <= b){ n++; o.rf += f; o.rl += f - i; } }
    if (n){ o.rf /= 30; o.rl /= 30; }
    return o;
  };
  g.PR = {PADRAO, arruma, curto, leMeta, tempo, soma, cores};
  if (typeof document === 'undefined') return;

  const K = {f:{t:'Faturamento', i:'<circle cx="12" cy="8.6" r="5.4"/><path d="M8.6 12.9 7.2 21l4.8-2.7L16.8 21l-1.4-8.1"/>'}, l:{t:'Lucro', i:'<path d="M3.5 16.5l5.6-5.6 3.7 3.7 7.4-7.4"/><path d="M15.4 7.2h4.8V12"/>'}};
  const real = v => (v < 0 ? '−' : '') + 'R$ ' + Math.abs(v).toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2});
  const dia = d => d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4), esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const svg = p => `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const metas = () => arruma(S.ui.metas), pct = (v, m) => Math.max(0, Math.min(100, v / m * 100));
  const bar = document.createElement('div'); bar.id = 'prBar'; bar.hidden = true;
  bar.innerHTML = Object.entries(K).map(([k, x]) => `<button type="button" class="pr" data-p="${k}" aria-haspopup="dialog" aria-expanded="false"><span class="pr-t">${svg(x.i)}${x.t}</span><span class="pr-v"><b></b><em></em></span><span class="pr-l"><i></i></span></button>`).join('');
  const pop = document.createElement('aside'); pop.id = 'prPop'; pop.setAttribute('role', 'dialog');
  document.body.append(bar, pop);
  let T = null, ab = '';

  function linhas(k){
    const m = metas()[k].m, v = k === 'f' ? T.fat : T.lu, h = k === 'f' ? T.hf : T.hl, r = k === 'f' ? T.rf : T.rl, falta = m - v, q = falta > 0 ? tempo(r > 0 ? falta / r : 0) : '';
    return `<div class="pr-g">${real(v)}</div><div class="pr-l"><i style="width:${pct(v, m)}%"></i></div>
      <dl><div><dt>Da meta</dt><dd>${pct(v, m).toLocaleString('pt-BR', {maximumFractionDigits:1})}%</dd></div><div><dt>${falta > 0 ? 'Falta' : 'Passou'}</dt><dd>${real(Math.abs(falta))}</dd></div><div><dt>Hoje</dt><dd>${real(h)}</dd></div>
      <div><dt>Média por dia (30d)</dt><dd>${real(r)}</dd></div>${falta > 0 ? `<div><dt>Nesse ritmo</dt><dd>${q ? 'em ' + q : '—'}</dd></div>` : '<div><dt>Meta</dt><dd>batida</dd></div>'}</dl>
      <p>${k === 'f' ? `Todas as ofertas, desde ${dia(T.de)}.` : `Faturamento menos anúncios, desde ${dia(T.ini)}, primeiro dia com gasto registrado.`}${T.falta ? ` Faltam ${T.falta} dias de gasto para ler.` : ''}</p>`;
  }
  function abre(k){
    if (!T || !k) return fecha(); const c = metas()[k]; ab = k; pop.style.setProperty('--pc', COR[c.c]); pop.setAttribute('aria-label', K[k].t + ' total');
    pop.innerHTML = `<header>${svg(K[k].i)}<h3>${K[k].t} total</h3></header><div class="pr-d">${linhas(k)}</div>
      <form autocomplete="off"><label for="prM">Meta</label><span class="pr-in">R$<input id="prM" inputmode="numeric" value="${c.m.toLocaleString('pt-BR')}" maxlength="16"></span><button type="submit">Salvar</button></form>
      <div class="pr-c" role="radiogroup" aria-label="Cor">${cores(k).map(x => `<button type="button" role="radio" data-c="${x}" aria-checked="${x === c.c}" aria-label="${NOME[x]}" title="${NOME[x]}" style="--c:${COR[x]}"></button>`).join('')}</div>`;
    const b = bar.querySelector(`[data-p="${k}"]`); pop.style.right = `calc(${getComputedStyle(bar).right} + ${bar.offsetWidth - b.offsetLeft - b.offsetWidth}px)`;
    document.body.style.setProperty('--pr-r', parseFloat(getComputedStyle(pop).right) + pop.offsetWidth + 2 + 'px'); pop.classList.add('on'); bar.querySelectorAll('.pr').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-expanded', x === b); });
  }
  function fecha(){ if (!ab) return; ab = ''; pop.classList.remove('on'); bar.querySelectorAll('.pr').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-expanded', 'false'); }); }
  const guarda = (k, v) => { const m = metas(); Object.assign(m[k], v); S.ui.metas = m; save(); pinta(); };

  function pinta(){
    const t = g.CR?.totais?.(); if (t) T = t; if (!T) return; const m = metas();
    for (const k of ['f', 'l']){ const b = bar.querySelector(`[data-p="${k}"]`), v = k === 'f' ? T.fat : T.lu, p = pct(v, m[k].m);
      b.style.setProperty('--pc', COR[m[k].c]); b.classList.toggle('neg', v < 0); b.querySelector('b').textContent = curto(v); b.querySelector('em').textContent = '/ ' + curto(m[k].m); b.querySelector('.pr-l i').style.width = p + '%';
      b.setAttribute('aria-label', `${K[k].t} total ${real(v)}, meta ${curto(m[k].m)}`); }
    if (bar.hidden){ bar.hidden = false; bar.offsetWidth; bar.classList.add('ok'); }
    if (ab){ pop.style.setProperty('--pc', COR[m[ab].c]); pop.querySelector('.pr-d').innerHTML = linhas(ab); pop.querySelectorAll('[data-c]').forEach(x => x.setAttribute('aria-checked', x.dataset.c === m[ab].c)); }
  }
  g.PR.pinta = pinta;
  bar.addEventListener('click', e => { const k = e.target.closest('.pr')?.dataset.p; if (k) k === ab ? fecha() : abre(k); });
  pop.addEventListener('click', e => { const c = e.target.closest('[data-c]')?.dataset.c; if (c && ab) guarda(ab, {c}); });
  pop.addEventListener('focusin', e => { if (e.target.id === 'prM') e.target.select(); });
  pop.addEventListener('input', () => pop.querySelector('form').classList.remove('er'));
  pop.addEventListener('submit', e => { e.preventDefault(); const i = pop.querySelector('#prM'), v = leMeta(i.value); if (!v){ pop.querySelector('form').classList.add('er'); i.select(); return; } const k = ab; guarda(k, {m:v}); i.value = v.toLocaleString('pt-BR'); i.blur(); });
  document.addEventListener('pointerdown', e => { if (ab && !pop.contains(e.target) && !bar.contains(e.target)) fecha(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && ab){ e.stopPropagation(); const k = ab; fecha(); bar.querySelector(`[data-p="${k}"]`).focus(); } }, true);
  pinta();
})(typeof window === 'undefined' ? globalThis : window);
