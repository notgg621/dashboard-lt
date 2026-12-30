/* Lucro este mês (28/12): uma barra só no topo, à direita e só no Resumo (pedido dele, 28/12), no estilo das metas que ele gostou. De todas as ofertas, do dia 1 até agora.
   Desenho escolhido por ele entre 6 opções (29/12): nome, valor e a curva do lucro somado dia a dia. A meta fica no balão (padrão: bater o mês passado; S.ui.metaMes, 0 = automática) e clicar aqui abre a troca dela.
   Passar o mouse abre o balão comum (dica.js, tipo "mes"), que some ao tirar o mouse; a janela própria travava aberta (29/12). Só a troca da meta abre #prPop.
   Não recriar a barra de Faturamento nem o total de sempre: ele não gostou (28/12).
   Ao vivo: vendas a cada minuto e gasto a cada 2, por CR.vivoLe(); o resto da tela segue mudando só no Atualizar.
   Só leitura: a conta sai de CR.totais(), com os mesmos gastos, vendas e lançamentos da tela. */
(function(g){
  const MIN = 100, MAX = 1e8, dois = n => String(n).padStart(2, '0');
  const cheio = v => (v < 0 ? '−' : '') + 'R$ ' + Math.floor(Math.abs(v) + 1e-6).toLocaleString('pt-BR');
  /* "15 mil", "15k", "1,5 mi", "15.000" → número */
  const leMeta = t => { const s = String(t ?? '').toLowerCase().replace(/r\$|\s/g, ''), q = /^([\d.,]+)(k|mil|m|mi|milhao|milhão|milhoes|milhões)?$/.exec(s); if (!q) return 0;
    let n = q[1]; n = n.includes(',') ? n.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(n) ? n.replace(/\./g, '') : n;
    const v = Math.round(+n * (!q[2] ? 1 : q[2] === 'k' || q[2] === 'mil' ? 1e3 : 1e6)); return v >= MIN && v <= MAX ? v : 0; };
  /* dia 1 deste mês e do passado, dia de hoje e quantos dias o mês tem */
  const mes = hoje => { const [a, m, d] = hoje.split('-').map(Number); return {ini:`${a}-${dois(m)}-01`, ant:m === 1 ? `${a - 1}-12-01` : `${a}-${dois(m - 1)}-01`, dia:d, dim:new Date(a, m, 0).getDate()}; };
  /* G e F: gasto e faturamento por dia, já com o lançamento manual no lugar do automático */
  /* lucro médio dos últimos 14 dias fechados, sem os parados e os não lidos: é a média do mês enquanto ele tem menos de 7 dias fechados */
  const media14 = (G, F, hoje, falta = []) => { const [a, m, d] = hoje.split('-').map(Number); let s = 0, n = 0;
    for (let k = 1; k <= 14; k++){ const x = new Date(a, m - 1, d - k), q = `${x.getFullYear()}-${dois(x.getMonth() + 1)}-${dois(x.getDate())}`, i = G[q] || 0, f = F[q] || 0; if (falta.includes(q) || (!i && !f)) continue; s += f - i; n++; }
    return n ? s / n : null; };
  const soma = (G, F, hoje, falta = []) => {
    const {ini, ant, dia, dim} = mes(hoje), o = {fat:0, inv:0, lu:0, ant:0, antAte:0, ini, hl:(F[hoje] || 0) - (G[hoje] || 0), dias:[]};
    for (const d of new Set([...Object.keys(G), ...Object.keys(F)])){ const l = (F[d] || 0) - (G[d] || 0); if (d >= ant && d < ini){ o.ant += l; if (+d.slice(8) <= dia) o.antAte += l; } }
    for (let k = 1; k <= dia; k++){ const d = ini.slice(0, 8) + dois(k), f = F[d] || 0, i = G[d] || 0; o.fat += f; o.inv += i; o.dias.push({d, f, i, l:f - i}); }
    o.lu = o.fat - o.inv;
    /* média só dos dias fechados: o de hoje, pela metade, puxaria para baixo */
    o.med = dia > 7 ? (o.lu - o.hl) / (dia - 1) : media14(G, F, hoje, falta) ?? (dia > 1 ? (o.lu - o.hl) / (dia - 1) : o.hl); o.proj = o.lu - o.hl + Math.max(o.hl, o.med) + o.med * (dim - dia);
    return o;
  };
  /* lucro somado dia a dia, em caixa de 100 x 100. A curva passa por todos os pontos sem inventar subida nem queda entre eles */
  const curva = dias => { let s = 0; const v = [0, ...dias.map(x => s += x.l)], n = v.length - 1, mx = Math.max(...v), mn = Math.min(...v), rg = mx - mn || 1, y = v.map(q => 96 - (q - mn) / rg * 88), px = 100 / n;
    const d = y.slice(1).map((q, i) => (q - y[i]) / px), t = y.map((_, i) => i === 0 ? d[0] : i === n ? d[n - 1] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])), f = q => +q.toFixed(2);
    let c = `M0 ${f(y[0])}`; for (let i = 1; i <= n; i++) c += `C${f((i - 2 / 3) * px)} ${f(y[i - 1] + t[i - 1] * px / 3)} ${f((i - 1 / 3) * px)} ${f(y[i] - t[i] * px / 3)} ${f(i * px)} ${f(y[i])}`;
    return {c, y:f(y[n])}; };
  const meta = (m, t) => m >= MIN && m <= MAX ? {v:m, auto:false} : !t.faltaAnt && t.ant >= MIN ? {v:Math.round(t.ant), auto:true} : {v:1e4, auto:true, fixa:true};
  g.PR = {cheio, leMeta, mes, media14, soma, meta, curva};
  if (typeof document === 'undefined') return;

  const cor = v => v < 0 ? 'neg' : v > 0 ? 'pos' : '';
  const nomeMes = d => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', {month:'long'}), SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'], sem = d => SEMANA[new Date(d + 'T12:00:00').getDay()], dm = d => d.slice(8) + '/' + d.slice(5, 7);
  const bar = document.createElement('button'); bar.id = 'prBar'; bar.type = 'button'; bar.hidden = true; bar.dataset.dc = 'mes'; bar.setAttribute('aria-haspopup', 'dialog'); bar.setAttribute('aria-expanded', 'false');
  bar.innerHTML = '<span class="pr-t">Lucro este mês, todas</span><b></b><span class="pr-l"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="prA" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-opacity=".3"/><stop offset="1" stop-opacity="0"/></linearGradient><linearGradient id="prB" gradientUnits="userSpaceOnUse" x1="0" x2="100" y1="0" y2="0"><stop offset="0" stop-opacity=".22"/><stop offset=".6"/></linearGradient></defs><path fill="url(#prA)"/><path fill="none" stroke="url(#prB)" vector-effect="non-scaling-stroke"/></svg><u></u></span>';
  const pop = document.createElement('aside'); pop.id = 'prPop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Meta do mês');
  const hdr = document.querySelector('.hdr'), of = document.querySelector('#offers'); hdr.append(bar); document.body.append(pop);
  let T = null, ab = false, tem = null, anda = 0;
  const lugar = () => { const z = parseFloat(document.documentElement.style.zoom) || 1, r = bar.getBoundingClientRect(); pop.style.left = Math.max(12, r.right / z + 13 - pop.offsetWidth) + 'px'; pop.style.top = (r.bottom + scrollY) / z + 13 + 'px'; };
  /* a barra tem a largura da coluna de baixo; com muitas ofertas ela encolhe e, sem espaço, desce para a linha de baixo */
  const noResumo = () => document.body.dataset.screen === 'sec-resumo';
  const cabe = () => { const z = parseFloat(document.documentElement.style.zoom) || 1, s = document.querySelector('#ntBell')?.getBoundingClientRect(), r = Math.max(3, s?.width ? (hdr.getBoundingClientRect().right - s.left) / z + 22 : 3) /* janela estreita: desvia do sino */;
    const H = hdr.getBoundingClientRect(), dt = document.querySelector('#greetSub')?.getBoundingClientRect(), l = Math.min(hdr.clientWidth - of.offsetLeft - of.offsetWidth, dt?.width ? (H.right - dt.right) / z : 1e4) /* desvia das ofertas e da data */ - 37 - r, b = l < 210; hdr.classList.toggle('pr-b', b && !bar.hidden && noResumo()); bar.style.setProperty('--pr-r', r + 'px'); bar.style.setProperty('--pr-w', (b ? 320 : Math.min(264, l)) + 'px'); if (ab) lugar(); };
  const M = () => meta(+S.ui.metaMes || 0, T);

  function grafico(){
    const {dim} = PR.mes(T.dias[T.dias.length - 1].d), mx = Math.max(1, ...T.dias.map(x => x.l)), mn = Math.min(0, ...T.dias.map(x => x.l)), rg = mx - mn, z = -mn / rg * 100;
    return `<div class="pr-g" style="--z:${z.toFixed(1)}%">${Array.from({length:dim}, (_, k) => { const x = T.dias[k]; if (!x) return '<span class="o"><i></i></span>'; const h = Math.max(3, Math.abs(x.l) / rg * 100);
      return `<span class="${k === T.dias.length - 1 ? 'h' : ''}"><i class="${x.l < 0 ? 'n' : ''}" style="height:${h.toFixed(1)}%;bottom:${(x.l >= 0 ? z : Math.max(0, z - h)).toFixed(1)}%"></i></span>`; }).join('')}</div>`;
  }
  /* o lucro já está na tela e não se repete aqui */
  g.DC?.on('mes', () => { if (!T || ab) return '';
    const {dia, dim, ant} = PR.mes(T.dias[T.dias.length - 1].d), b = T.dias.reduce((a, x) => x.l > a.l ? x : a), q = T.antAte ? Math.round((T.lu - T.antAte) / Math.abs(T.antAte) * 100) : 0, M1 = s => s[0].toUpperCase() + s.slice(1);
    return DC.card({t:M1(nomeMes(T.ini)), s:`dia ${dia} de ${dim}`, g:grafico(), r:[['Meta', `${cheio(M().v)}${T.lu > 0 ? ` · ${Math.floor(T.lu / M().v * 100)}%` : ''}`], ['Faturamento', cheio(T.fat)], ['Anúncios', cheio(T.inv)], ['ROI', T.inv ? (T.fat / T.inv).toFixed(2).replace('.', ',') + 'x' : ''], ['Média por Dia', cheio(T.med), cor(T.med)], b.l > 0 && ['Melhor Dia', `${cheio(b.l)} · ${sem(b.d).toLowerCase()} ${dm(b.d)}`],
      !T.faltaAnt && T.antAte && [`${M1(nomeMes(ant))} até Dia ${dia}`, `${cheio(T.antAte)}${q ? ` · ${q > 0 ? '↑' : '↓'} ${Math.abs(q)}%` : ''}`], [dim > dia ? 'Deve Fechar em' : 'Mês Fecha em', cheio(T.proj), cor(T.proj)]], n:T.falta ? `${T.falta === 1 ? 'Falta 1 dia' : `Faltam ${T.falta} dias`} de gasto para ler.` : ''}); });
  const abre = () => { if (!T || ab) return; ab = true; g.DC?.some();
    pop.innerHTML = '<div class="dc-c"><form class="pr-m" autocomplete="off"><label for="prM">Meta do mês</label><span class="pr-in">R$<input id="prM" inputmode="numeric" maxlength="16"></span><button type="submit">Salvar</button></form></div>';
    lugar(); pop.classList.add('on'); bar.classList.add('on'); bar.setAttribute('aria-expanded', 'true'); const i = pop.querySelector('#prM'); i.value = M().v.toLocaleString('pt-BR'); i.focus(); i.select(); };
  const fecha = () => { ab = false; pop.classList.remove('on'); bar.classList.remove('on'); bar.setAttribute('aria-expanded', 'false'); };

  /* número corre até o valor novo; entrou dinheiro, a barra acende por um instante */
  const parado = matchMedia('(prefers-reduced-motion:reduce)');
  const poe = (el, v) => { el.textContent = cheio(v); };
  function conta(v){
    const el = bar.querySelector('b'), de = tem; tem = v; if (de === v) return; cancelAnimationFrame(anda);
    if (de != null && v - de >= 1){ bar.classList.add('sobe'); clearTimeout(bar.t); bar.t = setTimeout(() => bar.classList.remove('sobe'), 1800); }
    if (de == null || document.hidden || parado.matches){ poe(el, v); return; }
    const t0 = performance.now(), passo = t => { const q = Math.min(1, Math.max(0, (t - t0) / 700)); poe(el, q < 1 ? de + (v - de) * (1 - (1 - q) ** 3) : v); if (q < 1) anda = requestAnimationFrame(passo); }; anda = requestAnimationFrame(passo);
  }
  function pinta(){
    const t = g.CR?.totais?.(); if (t) T = t; if (!T) return;
    /* dia do mês sem gasto lido mostraria lucro maior que o real: espera ler */
    if (T.falta && bar.hidden) return;
    const m = M(); bar.classList.toggle('neg', T.lu < 0); conta(T.lu); const k = curva(T.dias), [a, l] = bar.querySelectorAll('path'); l.setAttribute('d', k.c); a.setAttribute('d', k.c + 'V100H0Z'); bar.querySelector('u').style.top = k.y + '%';
    bar.setAttribute('aria-label', `Lucro este mês, todas as ofertas, ${cheio(T.lu)}, meta ${cheio(m.v)}`);
    if (bar.hidden){ bar.hidden = false; bar.offsetWidth; bar.classList.add('ok'); } cabe();
  }
  g.PR.pinta = pinta;
  /* clicar abre a troca da meta; passar o mouse só mostra o balão */
  bar.addEventListener('click', () => ab ? fecha() : abre());
  pop.addEventListener('input', () => pop.querySelector('form')?.classList.remove('er'));
  pop.addEventListener('submit', e => { e.preventDefault(); const t = pop.querySelector('#prM').value.trim(), v = leMeta(t); if (t && !v){ pop.querySelector('form').classList.add('er'); return; } S.ui.metaMes = v; save(); fecha(); pinta(); }); /* vazio = volta para a automática */
  document.addEventListener('pointerdown', e => { if (ab && !pop.contains(e.target) && !bar.contains(e.target)) fecha(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && ab){ e.stopPropagation(); fecha(); } }, true);
  new MutationObserver(() => { if (ab && !noResumo()) fecha(); cabe(); }).observe(document.body, {attributes:true, attributeFilter:['data-screen']});
  new ResizeObserver(cabe).observe(of); new ResizeObserver(cabe).observe(hdr);
  pinta();
})(typeof window === 'undefined' ? globalThis : window);
