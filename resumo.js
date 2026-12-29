/* Resumo · camada de dados + registro de métricas + widgets (renderizadores).
   Um cálculo por render (buildD) → todos os widgets leem o mesmo objeto D → mesmo número em todo lugar.
   Fontes: planilha/lançamentos (globais do index) + Meta/Leona via window.CR.ck(). Só leitura. */
(() => {
  /* ---------- formatos ---------- */
  const _n = new Intl.NumberFormat('pt-BR');
  const fN = n => n == null || !isFinite(n) ? '—' : _n.format(Math.round(n));
  const fM = n => n == null || !isFinite(n) ? '—' : money(n);
  const fP = (n, d = 1) => n == null || !isFinite(n) ? '—' : (n * 100).toFixed(d).replace('.', ',') + '%';
  const fX = n => n == null || !isFinite(n) ? '—' : n.toFixed(2).replace('.', ',') + 'x';
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const sg = v => v > 0 ? 'pos' : v < 0 ? 'neg' : '';

  /* ---------- ícones ---------- */
  const IC = {
    up:'<path d="M7 17 17 7M9 7h8v8"/>', user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    tag:'<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    cart:'<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/>',
    target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    coin:'<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .9-3 2s1.3 1.7 3 2 3 .9 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2"/>',
    ticket:'<path d="M3 8a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 1 0-4V4H3z"/>', click:'<path d="M9 9l11 4-5 2-2 5z"/><path d="M5 5l1.5 1.5M3 10h2M10 3v2"/>',
    eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>', chat:'<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/>',
    bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>', pct:'<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', warn:'<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
    check:'<path d="M20 6 9 17l-5-5"/>', cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    trend:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>', layers:'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    chart:'<path d="M3 3v18h18"/><path d="M7 15v3M11 11v7M15 8v10M19 5v13"/>', map:'<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    funnel:'<path d="M3 4h18l-7 9v6l-4 2v-8z"/>', list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', zap:'<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  };
  const ic = (k, s = 14) => `<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${IC[k] || ''}</svg>`;
  /* anterior zerado existe, só não dá para calcular a variação */
  const semAnt = p => p === 0 ? '<span class="dl">Antes Era Zero</span>' : '&nbsp;';
  const dl = (a, b, good = 'up') => {
    if (a == null || b == null || !isFinite(a) || !isFinite(b) || !b) return '';
    const d = (a - b) / Math.abs(b), up = d >= 0, ok = good === 'up' ? up : !up;
    return `<span class="dl ${Math.abs(d) < .005 ? '' : ok ? 'pos' : 'neg'}">${up ? '↑' : '↓'} ${Math.abs(d * 100).toFixed(Math.abs(d) < .1 ? 1 : 0).replace('.', ',')}%</span>`;
  };
  const PREV = {};
  const big = (v, f, key) => {
    if (v == null || !isFinite(v)) return '—';
    if (f === 'x') return `${v.toFixed(2).replace('.', ',')}<i class="sx">x</i>`;
    if (f === 'p' || f === 'p2') return `${(v * 100).toFixed(f === 'p2' ? 2 : 1).replace('.', ',')}<i class="sx">%</i>`;
    if (f === 'n'){ const n = Math.round(v), from = key ? PREV[key] ?? 0 : n; if (key) PREV[key] = n; return `<span data-cnt="${n}" data-from="${from}">${fN(v)}</span>`; }
    const s = money(Math.abs(v)).replace(/^R\$\s?/, ''), [i, c] = s.split(','), n = parseInt(i.replace(/\./g, ''), 10), from = key ? (PREV[key] ?? 0) : n; if (key) PREV[key] = n;
    return `${v < 0 ? '<em>−</em>' : ''}<i>R$</i><span data-cnt="${n}" data-from="${from}">${i}</span><small>,${c}</small>`;
  };
  const spark = (vals, tone, elKey) => {
    if (!vals || vals.length < 3) return '';
    const Wd = 120, H = 30, mn = Math.min(0, ...vals), mx = Math.max(...vals, 1e-9), rg = mx - mn || 1;
    const d = vals.map((v, i) => (i ? 'L' : 'M') + (i / (vals.length - 1) * Wd).toFixed(1) + ' ' + (H - 3 - (v - mn) / rg * (H - 6)).toFixed(1)).join(' ');
    const id = 'sg' + (elKey || vals.length);
    return `<svg class="spk ${tone || ''}" viewBox="0 0 ${Wd} ${H}" preserveAspectRatio="none"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".28"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="${d} L${Wd} ${H} L0 ${H}Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.4" vector-effect="non-scaling-stroke"/></svg>`;
  };

  /* ---------- camada de dados ---------- */
  function buildD(per){
    const P = per || S.ui.period, r = range(P), list = scopedLive(), cur = inRange(list, r), a = agg(cur);
    const t = today(), isToday = r.start === t && r.end === t;
    const CRx = window.CR, ck = CRx?.ck?.(r) || null, cov = CRx?.cov?.() || {leads:'9999', meta:'9999'};
    const st = isToday ? CRx?.sameTimePrev?.(S.ui.offer) : null;
    let pa = null;
    if (st){ pa = st.loading ? null : st.pa; }
    else { const pl = r.prev ? inRange(list, r.prev) : []; pa = pl.length ? agg(pl) : null; }
    const days = byDay(cur).sort((x, y) => x.date < y.date ? -1 : 1);
    /* X1 e tráfego calculados na hora para o período pedido (não espera a busca da Meta) */
    let X = CRx?.x1For?.(r.start, r.end) || null;
    if (X && r.prev && !per){
      if (st){ X = {...X, B: st.loading ? null : st.B, Tb: st.loading ? null : st.Tb}; }
      else { const pb = r.prev.start >= cov.leads ? CRx.x1For(r.prev.start, r.prev.end) : null; X = {...X, B:pb ? pb.A : null, Tb:r.prev.start >= cov.meta && pb ? pb.Ta : null}; }
    }
    const m0 = t.slice(0, 8) + '01', hd = per ? null : CRx?.dias?.(S.ui.offer), md = hd && !hd.falta.some(d => d >= m0) ? Array.from({length:+t.slice(8)}, (_, i) => { const date = m0.slice(0, 8) + String(i + 1).padStart(2, '0'); return {date, l:(hd.F[date] || 0) - (hd.G[date] || 0)}; }) : byDay(inRange(list, {start:m0, end:t})), dim = new Date(+t.slice(0, 4), +t.slice(5, 7), 0).getDate();
    /* mês até agora + média dos dias fechados no que falta. O dia de hoje, ainda pela metade, não entra na média */
    const dd = +t.slice(8), fech = md.filter(d => d.date !== t), hj = md.find(d => d.date === t)?.l || 0, ate = md.reduce((q, d) => q + d.l, 0), med = dd > 1 && fech.length ? fech.reduce((q, d) => q + d.l, 0) / (dd - 1) : hj;
    const pj = md.length ? {ate, med, falta:dim - dd, v:ate - hj + Math.max(hj, med) + med * (dim - dd)} : null;
    const off = S.ui.offer === 'all' ? null : S.offers.find(o => o.id === S.ui.offer);
    return {
      r, list, cur, a, pa, days, nd:days.length, pos:days.filter(d => d.l > 0).length, ck, X, A:X?.A || null, B:X?.B || null, T:X?.Ta && X.Ta.im ? X.Ta : null, Tb:X?.Tb && X.Tb.im ? X.Tb : null, cpcL:X?.cpcL ?? null,
      prevLabel: st && !st.loading ? st.label : 'Período Anterior',
      best:days.length ? days.reduce((m, d) => d.l > m.l ? d : m) : null, worst:days.length ? days.reduce((m, d) => d.l < m.l ? d : m) : null,
      proj:pj?.v ?? null, pj,
      per:({today:'Hoje', yesterday:'Ontem', all:'Todo o Período'}[P] || perName(P) || `Últimos ${P} Dias`), fixedPer:!!(per && per !== S.ui.period),
      offName:off ? off.name : 'Todas as Ofertas', offColor:off?.color || '#D4D4D8',
    };
  }

  /* ---------- registro de métricas ---------- */
  const SER = k => D => D.days.map(d => d[k]);
  const M = {
    lucro:{l:'Lucro', ic:'coin', g:'Resultado', f:'m', v:D => D.a.l, p:D => D.pa?.l, s:SER('l'), tone:D => D.a.l >= 0 ? 'pos' : 'neg', cls:D => sg(D.a.l), tot:1, tip:D => [['Faturamento', fM(D.a.fat)], ['Investido', fM(D.a.inv)], ['Margem', D.a.fat ? fP(D.a.mg) : ''], D.nd > 1 && ['Dias no Lucro', `${D.pos} de ${D.nd}`], D.nd > 1 && ['Por Dia', fM(D.a.l / D.nd)]]},
    fat:{l:'Faturamento', ic:'cart', g:'Resultado', f:'m', v:D => D.a.fat, p:D => D.pa?.fat, s:SER('fat'), tot:1, tip:D => [['Vendas', fN(D.A?.S)], ['Ticket Médio', fM(D.A?.tk)], D.nd > 1 && ['Por Dia', fM(D.a.fat / D.nd)]]},
    inv:{l:'Investido', ic:'coin', g:'Resultado', f:'m', v:D => D.a.inv, p:D => D.pa?.inv, good:'down', s:SER('inv'), tot:1, tip:D => [['Do Faturamento', D.a.fat ? fP(D.a.inv / D.a.fat) : ''], ['Custo por Venda', fM(D.A?.cac)], D.nd > 1 && ['Por Dia', fM(D.a.inv / D.nd)]]},
    roi:{l:'ROI', ic:'bolt', g:'Resultado', f:'x', v:D => D.a.inv ? D.a.roi : null, p:D => D.pa?.roi, s:SER('roi'), tone:D => D.a.roi >= 1 ? 'pos' : 'neg', cls:D => D.a.inv ? (D.a.roi >= 1 ? '' : 'neg') : '', tip:D => D.a.inv ? [['Empate', '1,00x'], ['Folga Até o Empate', fM(D.a.l), sg(D.a.l)]] : []},
    margem:{l:'Margem', ic:'pct', g:'Resultado', f:'p', v:D => D.a.fat ? D.a.mg : null, p:D => D.pa?.mg, cls:D => sg(D.a.mg), tip:D => [['Lucro', fM(D.a.l), sg(D.a.l)], ['Faturamento', fM(D.a.fat)]], note:'De cada R$ 100 vendidos, quanto sobra depois dos anúncios.'},
    roas:{l:'ROAS Rastreado', ic:'trend', g:'Resultado', f:'x', v:D => D.A?.roas, p:D => D.B?.roas, tip:D => [['Faturamento dos Anúncios', fM(D.A?.fatA)], ['Gasto na Meta', fM(D.A?.sp)]], note:'Só venda de anúncio. A de disparo fica fora, porque não custou anúncio.'},
    hojeLucro:{l:'Lucro Hoje', ic:'clock', g:'Resultado', f:'m', fixed:'Hoje', v:D => D.ck?.hoje.lu, cls:D => sg(D.ck?.hoje.lu), tip:D => D.ck ? [['Faturamento', fM(D.ck.hoje.fat)], ['Investido', fM(D.ck.hoje.inv)], ['Vendas', fN(D.ck.hoje.vendas)]] : []},
    proj:{l:'Projeção do Mês', ic:'cal', g:'Resultado', f:'m', fixed:'Mês', v:D => D.proj, cls:D => sg(D.proj), sem:1, tip:D => D.pj ? [['Até Agora', fM(D.pj.ate), sg(D.pj.ate)], ['Média por Dia', fM(D.pj.med), sg(D.pj.med)], ['Dias que Faltam', fN(D.pj.falta)]] : [], note:'O que já entrou mais a média por dia até o fim do mês.'},
    dias:{l:'Dias no Lucro', ic:'check', g:'Resultado', f:'n', v:D => D.pos, txt:D => D.nd ? `${D.pos}<i class="sx"> de ${D.nd}</i>` : '—', sem:1, tip:D => [['No Lucro', fN(D.pos), 'pos'], ['No Prejuízo', fN(D.nd - D.pos), D.nd - D.pos ? 'neg' : '']]},
    melhor:{l:'Melhor Dia', ic:'up', g:'Resultado', f:'m', v:D => D.nd > 1 ? D.best.l : null, cls:D => D.nd > 1 ? sg(D.best.l) : '', sub:D => D.nd === 1 ? 'Com 2 Dias ou Mais' : D.best ? brShort(D.best.date) + ' · ' + fX(D.best.roi) : '', dia:D => D.nd > 1 ? D.best.date : '', tip:() => []},
    pior:{l:'Pior Dia', ic:'warn', g:'Resultado', f:'m', v:D => D.nd > 1 ? D.worst.l : null, cls:D => D.nd > 1 ? sg(D.worst.l) : '', sub:D => D.nd === 1 ? 'Com 2 Dias ou Mais' : D.worst ? brShort(D.worst.date) + ' · ' + fX(D.worst.roi) : '', dia:D => D.nd > 1 ? D.worst.date : '', tip:() => []},
    leads:{l:'Leads', ic:'user', g:'X1 WhatsApp', f:'n', v:D => D.A?.L, p:D => D.B?.L, tot:1, tip:D => [['Viraram Venda', D.A?.Sa ? `${fN(D.A.Sa)} · ${fP(D.A.conv)}` : ''], ['Custo por Lead', fM(D.A?.cpl)], D.nd > 1 && ['Por Dia', fN(D.A ? D.A.L / D.nd : null)]]},
    conversas:{l:'Conversas', ic:'chat', g:'X1 WhatsApp', f:'n', v:D => D.T?.cv, p:D => D.Tb?.cv, tot:1, tip:D => [['Cliques no Link', fN(D.T?.cl)], ['Cliques que Viraram Conversa', D.T?.cl ? fP(D.T.cv / D.T.cl) : ''], ['Custo por Conversa', fM(D.T?.cpc)]]},
    cpl:{l:'Custo por Lead', ic:'coin', g:'X1 WhatsApp', f:'m', v:D => D.A?.cpl, p:D => D.B?.cpl, good:'down', tip:D => [['Leads', fN(D.A?.L)], ['Pode Custar Até', D.A?.tk && D.A?.conv ? fM(D.A.tk * D.A.conv) : '']], note:'Acima desse limite, o lead custa mais do que traz de venda.'},
    cpconv:{l:'Custo por Conversa', ic:'chat', g:'X1 WhatsApp', f:'m', v:D => D.T?.cpc, p:D => D.Tb?.cpc, good:'down', tip:D => [['Gasto', fM(D.T?.sp)], ['Conversas', fN(D.T?.cv)]]},
    conv:{l:'Conversão', ic:'pct', g:'X1 WhatsApp', f:'p', v:D => D.A?.conv, p:D => D.B?.conv, cls:D => { const be = D.A?.tk && D.A?.cpl ? D.A.cpl / D.A.tk : null; return be != null && D.A?.conv != null ? (D.A.conv >= be ? 'pos' : 'neg') : ''; }, tip:D => { const be = D.A?.tk && D.A?.cpl ? D.A.cpl / D.A.tk : null; return [['Leads', fN(D.A?.L)], ['Vendas', fN(D.A?.Sa)], ['Mínima para Empatar', fP(be)]]; }},
    convMin:{l:'Conversão Mínima', ic:'target', g:'X1 WhatsApp', f:'p', v:D => D.A?.tk && D.A?.cpl ? D.A.cpl / D.A.tk : null, tip:D => [['Conversão Agora', fP(D.A?.conv), D.A?.conv >= D.A?.cpl / D.A?.tk ? 'pos' : 'neg'], ['Custo por Lead', fM(D.A?.cpl)], ['Ticket Médio', fM(D.A?.tk)]], note:'Convertendo menos que isso, dá prejuízo.'},
    vendas:{l:'Vendas', ic:'cart', g:'X1 WhatsApp', f:'n', v:D => D.A?.S, p:D => D.B?.S, tot:1, tip:D => [['Faturamento', fM(D.A?.fat)], ['Ticket Médio', fM(D.A?.tk)], D.A && D.A.S > D.A.Sa && ['De Disparo', fN(D.A.S - D.A.Sa)], D.nd > 1 && ['Por Dia', (D.A ? (D.A.S / D.nd).toFixed(1).replace('.', ',') : '')]]},
    cpa:{l:'CPA', ic:'tag', g:'X1 WhatsApp', f:'m', v:D => D.A?.cac, p:D => D.B?.cac, good:'down', tip:D => [['Ticket Médio', fM(D.A?.tk)], ['Sobra por Venda', fM(D.A?.tk && D.A?.cac ? D.A.tk - D.A.cac : null), D.A?.tk >= D.A?.cac ? 'pos' : 'neg'], D.A && D.A.S > D.A.Sa && ['Fora da Conta (Disparo)', fN(D.A.S - D.A.Sa)]]},
    ticket:{l:'Ticket Médio', ic:'ticket', g:'X1 WhatsApp', f:'m', v:D => D.A?.tk, p:D => D.B?.tk, tip:D => { const l = window.CR?.salesList?.(D.r.start, D.r.end, S.ui.offer) || [], q = {}; if (!l.length) return []; l.forEach(x => q[x.v] = (q[x.v] || 0) + 1); const [v, n] = Object.entries(q).sort((a, b) => b[1] - a[1])[0]; return [n > 1 && ['Valor Mais Comum', `${fM(+v)} · ${n} vendas`], ['Maior Venda', fM(Math.max(...l.map(x => x.v)))], ['Menor Venda', fM(Math.min(...l.map(x => x.v)))]]; }},
    leadsVenda:{l:'Leads por Venda', ic:'user', g:'X1 WhatsApp', f:'x', v:D => D.A?.Sa ? D.A.L / D.A.Sa : null, txt:D => D.A?.Sa ? (D.A.L / D.A.Sa).toFixed(1).replace('.', ',') : '—', good:'down', tip:D => [['Leads', fN(D.A?.L)], ['Vendas', fN(D.A?.Sa)], ['Máximo para Empatar', D.A?.tk && D.A?.cpl ? (D.A.tk / D.A.cpl).toFixed(1).replace('.', ',') : '']], note:'Quantos contatos precisam chegar para sair uma venda.'},
    gasto:{l:'Gasto Meta', ic:'coin', g:'Tráfego Meta', f:'m', v:D => D.T?.sp, p:D => D.Tb?.sp, good:'down', tot:1, tip:D => [['Impressões', fN(D.T?.im)], ['Cliques no Link', fN(D.T?.cl)]]},
    cpm:{l:'CPM', ic:'eye', g:'Tráfego Meta', f:'m', v:D => D.T?.cpm, p:D => D.Tb?.cpm, good:'down', tip:D => [['Impressões', fN(D.T?.im)], ['Gasto', fM(D.T?.sp)]]},
    cpc:{l:'CPC', ic:'click', g:'Tráfego Meta', f:'m', v:D => D.cpcL, p:D => D.Tb && D.Tb.cl ? D.Tb.sp / D.Tb.cl : null, good:'down', tip:D => [['Cliques no Link', fN(D.T?.cl)], ['Gasto', fM(D.T?.sp)]]},
    ctr:{l:'CTR', ic:'eye', g:'Tráfego Meta', f:'p2', v:D => D.T?.ctr, p:D => D.Tb?.ctr, tip:D => [['Impressões', fN(D.T?.im)], ['Cliques no Link', fN(D.T?.cl)]]},
    hook:{l:'Hook', ic:'bolt', g:'Tráfego Meta', f:'p', v:D => D.T?.hook, p:D => D.Tb?.hook, tip:D => [['Passaram dos 3 Segundos', fN(D.T?.v3)], ['Impressões', fN(D.T?.im)]], note:'De cada 100 vezes que o vídeo aparece, quantas passam dos 3 segundos.'},
    hold:{l:'Hold', ic:'clock', g:'Tráfego Meta', f:'p', v:D => D.T?.hold, p:D => D.Tb?.hold, tip:D => [['Viram 15s ou Até o Fim', fN(D.T?.th)], ['Impressões', fN(D.T?.im)]], note:'De cada 100 vezes que o vídeo aparece, quantas ficam 15 segundos ou vão até o fim.'},
    freq:{l:'Frequência', ic:'layers', g:'Tráfego Meta', f:'x', v:D => D.T?.freq, txt:D => D.T?.freq ? D.T.freq.toFixed(2).replace('.', ',') + '<i class="sx">x</i>' : '—', tip:() => [], note:'Quantas vezes a mesma pessoa viu o anúncio. Alta demais cansa o público.'},
    imp:{l:'Impressões', ic:'eye', g:'Tráfego Meta', f:'n', v:D => D.T?.im, p:D => D.Tb?.im, tot:1, tip:D => [['CPM', fM(D.T?.cpm)], ['Cliques no Link', fN(D.T?.cl)]]},
    cliques:{l:'Cliques no Link', ic:'click', g:'Tráfego Meta', f:'n', v:D => D.T?.cl, p:D => D.Tb?.cl, tot:1, tip:D => [['CTR', fP(D.T?.ctr, 2)], ['CPC', fM(D.cpcL)], ['Viraram Conversa', D.T?.cl && D.T.cv ? `${fN(D.T.cv)} · ${fP(D.T.cv / D.T.cl)}` : '']]},
    lpv:{l:'Vis. de Página', ic:'eye', g:'Direct / LP', f:'n', v:D => D.T?.lpv, p:D => D.Tb?.lpv, tot:1, tip:D => [['Cliques no Link', fN(D.T?.cl)], ['Connect Rate', fP(D.T?.c2lpv, 1)]]},
    ic:{l:'Initiate Checkout', ic:'tag', g:'Direct / LP', f:'n', v:D => D.T?.ic, p:D => D.Tb?.ic, tot:1, tip:D => [['Custo por Checkout', fM(D.T?.cpic)]]},
    cpic:{l:'Custo / IC', ic:'coin', g:'Direct / LP', f:'m', v:D => D.T?.cpic, p:D => D.Tb?.cpic, good:'down', tip:D => [['Checkouts Iniciados', fN(D.T?.ic)], ['Gasto', fM(D.T?.sp)]]},
    c2lpv:{l:'Connect Rate', ic:'pct', g:'Direct / LP', f:'p', v:D => D.T?.c2lpv, p:D => D.Tb?.c2lpv, tip:D => [['Páginas Abertas', fN(D.T?.lpv)], ['Cliques no Link', fN(D.T?.cl)]], note:'De cada 100 cliques, quantos chegam a abrir a página. Baixo costuma ser site lento.'},
  };

  /* ---------- widgets ---------- */
  const head = (title, small, icon) => `<div class="w-h">${icon ? ic(icon, 14) : ''}<h3>${title}</h3>${small ? `<small>${small}</small>` : ''}</div>`;
  const W = {};

  W.metric = (el, D, sz, o) => {
    if (sz !== 'G') return W.group(el, D, sz, {ms:[o.m in M ? o.m : 'lucro']}); /* número sozinho sai igual aos dos grupos (29/12) */
    const m = M[o.m] || M.lucro, v = m.v(D), p = m.p?.(D), cls = m.cls?.(D) || '';
    const val = m.txt ? m.txt(D) : big(v, m.f, o.m + el.dataset.id);
    const rows = (m.tip?.(D) || []).filter(Boolean);
    el.innerHTML = `<div class="mt-w" data-dc="rm:${o.m in M ? o.m : 'lucro'}">
      <div class="mt-l">${ic(m.ic, 14)}<span>${m.l}</span>${m.fixed ? `<em>${m.fixed}</em>` : D.fixedPer ? `<em>${D.per}</em>` : ''}</div>
      <div class="mt-v ${cls}">${val}</div>
      <div class="mt-d">${dl(v, p, m.good) || (m.sub ? `<span class="dl">${m.sub(D)}</span>` : m.p ? semAnt(p) : '')}</div>
      ${sz !== 'P' && m.s ? spark(m.s(D), m.tone?.(D) || 'neu') : ''}
      ${sz === 'G' ? `<div class="mt-rows">${rows.map(([l, val2, t]) => `<div class="${t || ''}"><i></i><span>${l}</span><b>${val2}</b></div>`).join('')}</div>` : ''}
    </div>`;
  };

  W.group = (el, D, sz, o) => {
    const ms = (o.ms || []).filter(k => M[k]);
    const pf = D.A?.partialFrom && ms.some(k => ['leads', 'cpl', 'conv', 'convMin', 'leadsVenda'].includes(k)) ? ` · Leads desde ${brShort(D.A.partialFrom)}` : '';
    el.innerHTML = (o.t ? head(o.t, D.per + pf) : '') + `<div class="gp" style="--gc:${o.alt >= 3 && ms.length > 2 ? Math.ceil(ms.length / 2) : ms.length}">${ms.map(k => { const m = M[k], v = m.v(D), p = m.p?.(D);
      return `<div class="gp-m" data-k="${k}" data-dc="rm:${k}"><span class="gp-l">${ic(m.ic, 14)}${m.l}</span><b class="${m.cls?.(D) || ''}">${m.txt ? m.txt(D) : big(v, m.f, k + el.dataset.id)}</b><span class="gp-d">${dl(v, p, m.good) || (m.p ? semAnt(p) : '&nbsp;')}</span>${o.spark && m.s ? spark(m.s(D), m.tone?.(D) || 'neu') : ''}</div>`; }).join('')}</div>`;
  };

  W.chart = (el, D) => {
    if (!el.querySelector('#chart')) el.innerHTML = `<div class="w-h w-hc"><small class="ch-acc" id="chAcc"></small><div class="legend" id="chLeg"></div></div><div id="chart" class="w-chart"></div>`;
    try { renderChart(D.list, D.r, true); } catch(_){}
  };

  W.hoje = (el, D) => {
    if (!D.ck){ el.innerHTML = head('Hoje', 'Carregando…'); return; }
    const h = D.ck.hoje, mv = h.meta?.v || 0, f = mv ? Math.max(0, Math.min(1, h.lu / mv)) : 0, R = 30, C = 2 * Math.PI * R;
    el.innerHTML = `<div class="w-h"><h3>Hoje</h3><small class="live"><i></i>Ao Vivo · ${String(D.ck.nowH).padStart(2, '0')}h</small></div>
      <div class="hj"><div class="hj-v ${sg(h.lu)}" data-dc="hj:lu">${big(h.lu, 'm')}<p>Lucro do Dia</p></div>
        <div class="hj-ring" data-dc="hj:meta">
        <svg viewBox="0 0 72 72"><circle cx="36" cy="36" r="${R}" class="bg"/><circle cx="36" cy="36" r="${R}" class="fg" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - f)}"/></svg><b>${Math.round(f * 100)}%</b><span>da Meta</span></div></div>
      <div class="hj-s"><div data-dc="hj:inv">${ic('coin')}<span>Gasto</span><b>${fM(h.inv)}</b></div><div data-dc="hj:fat">${ic('cart')}<span>Faturamento</span><b>${fM(h.fat)}</b></div>
        <div data-dc="hj:vendas">${ic('tag')}<span>Vendas</span><b>${fN(h.vendas)}</b></div><div data-dc="hj:leads">${ic('user')}<span>Leads</span><b>${fN(h.leads)}</b></div></div>`;
  };

  const renderFunnel = (el, D, title, st, foot) => {
    const T = D.T;
    if (!T){ el.innerHTML = head(title, 'Carregando…'); return; }
    el.__st = st;
    const mx = Math.max(10, st[0][1]), L = v => v > 0 ? Math.log10(v + 1) / Math.log10(mx + 1) : 0;
    el.innerHTML = head(title, D.per) + `<div class="fn">${st.map(([l, v, k], i) => { const rate = i ? (st[i - 1][1] ? v / st[i - 1][1] : null) : null;
      return `<div class="fn-r" data-dc="fn:${i}"><div class="fn-t"><span>${ic(k)}${l}</span><b>${fN(v)}</b></div><div class="fn-bar"><i style="width:${(18 + 82 * L(v)).toFixed(1)}%"></i></div><small>${i ? fP(rate, i === 1 ? 2 : 1) + ' da Etapa Anterior' : 'CPM ' + fM(T.cpm)}</small></div>`; }).join('')}</div>
      <div class="w-foot">${foot}</div>`;
  };
  W.funil = (el, D) => {
    const T = D.T, A = D.A;
    if (!T) return renderFunnel(el, D, 'Funil X1', []);
    renderFunnel(el, D, 'Funil X1',
      [['Impressões', T.im, 'eye'], ['Cliques no Link', T.cl, 'click'], ['Conversas', T.cv, 'chat'], ['Vendas', A?.Sa ?? T.sn, 'cart']],
      `<span>Custo por Conversa <b>${fM(T.cpc)}</b></span><span>CPA <b>${fM(A?.cac)}</b></span>`);
  };
  W.funilDirect = (el, D) => {
    const T = D.T, A = D.A;
    if (!T) return renderFunnel(el, D, 'Funil Direct', []);
    renderFunnel(el, D, 'Funil Direct',
      [['Impressões', T.im, 'eye'], ['Cliques no Link', T.cl, 'click'], ['Vis. de Página', T.lpv || 0, 'eye'], ['Initiate Checkout', T.ic || 0, 'tag'], ['Vendas', A?.Sa ?? T.sn, 'cart']],
      `<span>Custo / IC <b>${fM(T.cpic)}</b></span><span>CPA <b>${fM(A?.cac)}</b></span>`);
  };

  W.horas = (el, D) => {
    const H = D.ck?.hours || Array.from({length:24}, () => ({n:0, v:0})), mx = Math.max(1, ...H.map(h => h.n));
    const tot = H.reduce((s, h) => s + h.n, 0), peak = H.map((h, i) => [h.n, i]).sort((a, b) => b[0] - a[0]).filter(q => q[0]).slice(0, 3);
    const cx = 110, cy = 110, r0 = 46, r1 = 98; let bars = '';
    H.forEach((h, i) => { const a = (i / 24) * Math.PI * 2 - Math.PI / 2, a2 = a + (Math.PI * 2 / 24) * .7, len = h.n ? r0 + 6 + (h.n / mx) * (r1 - r0 - 6) : r0 + 3;
      const pt = (rr, aa) => `${(cx + rr * Math.cos(aa)).toFixed(1)} ${(cy + rr * Math.sin(aa)).toFixed(1)}`;
      const cls = D.ck?.isToday && i === D.ck.nowH ? 'now' : peak.some(q => q[1] === i) ? 'pk' : h.n ? 'on' : '';
      const fatia = (cl, ate, x) => `<path class="${cl}" d="M${pt(r0, a)} L${pt(ate, a)} A${ate} ${ate} 0 0 1 ${pt(ate, x)} L${pt(r0, x)} A${r0} ${r0} 0 0 0 ${pt(r0, a)}Z"/>`;
      bars += `<g class="hg" data-dc="hr:${i}" data-dc-lado>${fatia('hx', r1 + 6, a + Math.PI / 12)}${fatia('hb ' + cls, len, a2)}</g>`; });
    const lbl = [0, 6, 12, 18].map(i => { const a = (i / 24) * Math.PI * 2 - Math.PI / 2; return `<text x="${(cx + (r1 + 10) * Math.cos(a)).toFixed(1)}" y="${(cy + (r1 + 10) * Math.sin(a) + 3).toFixed(1)}">${i}h</text>`; }).join('');
    el.innerHTML = head('Vendas por Hora', D.per) + `<div class="hr-w"><svg viewBox="-10 -10 240 240" class="hr-svg"><circle cx="${cx}" cy="${cy}" r="${r1}" class="hr-g"/>${bars}${lbl}<text x="${cx}" y="${cy - 2}" class="hc-v">${fN(tot)}</text><text x="${cx}" y="${cy + 14}" class="hc-l">vendas</text></svg></div>
      <div class="w-foot"><span>Picos <b>${peak.length ? peak.map(q => q[1] + 'h').join(' · ') : '—'}</b></span></div>`;
  };

  /* Melhores Dias: lucro de um dia comum (o do meio) em cada dia da semana. A conta fica em semana.js e CR.semana */
  const Dc = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  W.semana = el => {
    const Q = window.CR?.semana?.(S.ui.offer); el.__sem = Q; el.dataset.sem = '';
    if (!Q?.ok){ el.innerHTML = head('Melhores Dias da Semana') + `<p class="w-empty">${Q ? 'Aparece Depois de 3 Semanas de Anúncio' : 'Carregando…'}</p>`; return; }
    const w = Q.w, ord = [1, 2, 3, 4, 5, 6, 0], mx = Math.max(1, ...w.map(x => Math.abs(x.l))), hj = parseISO(today()).getDay(), rs = w.some(x => Math.abs(x.l) >= 999.5) ? '' : 'R$ ', n0 = v => (v < 0 ? '−' : '') + rs + Math.round(Math.abs(v)).toLocaleString('pt-BR');
    const dest = (i, t) => `<div class="sm-d" data-dc="sm:${i}"><b>${DIAS[i]}</b><span>${t}${w[i].roi != null ? `, ROI ${fX(w[i].roi)}` : ''}</span></div>`;
    el.innerHTML = head('Melhores Dias da Semana', 'Lucro num Dia Comum') + `<div class="sm-t">${dest(Q.b, 'Melhor Dia')}${dest(Q.p, 'Pior Dia')}</div>
      <div class="sm-g">${ord.map(i => `<div class="sm-c ${i === Q.b ? 'sm-mx' : i === Q.p ? 'sm-mn' : ''} ${w[i].l < 0 ? 'sm-ng' : ''} ${i === hj ? 'sm-hj' : ''}" data-dc="sm:${i}"><div><em>${n0(w[i].l)}</em><i style="height:calc((100% - 18px) * ${Math.max(.04, Math.abs(w[i].l) / mx).toFixed(3)})"></i></div><span>${Dc[i]}</span></div>`).join('')}</div>`;
  };

  W.estados = (el, D) => {
    const rows = (D.ck?.uf || []).slice(0, 9), mx = Math.max(1, ...rows.map(r => r.L)), base = D.A?.conv || 0;
    el.innerHTML = head('Estados', 'Pelo DDD do WhatsApp') + `<div class="uf-l">${rows.length ? rows.map(r => { const cv = r.L ? (r.S - (r.D || 0)) / r.L : null;
      return `<div class="uf-r" data-dc="uf:${r.u}"><b>${r.u}</b><span class="uf-b"><i style="width:${r.L / mx * 100}%"></i></span><span class="uf-n">${fN(r.L)}</span><span class="uf-c ${cv != null && cv >= base ? 'pos' : ''}">${cv == null ? '—' : fP(cv)}</span></div>`; }).join('') : '<p class="w-empty">Sem Leads no Período</p>'}</div>`;
  };

  W.paises = (el, D) => {
    const rows = (D.ck?.countries || []).slice(0, 9), mx = Math.max(1, ...rows.map(r => r.L)), base = D.A?.conv || 0;
    el.innerHTML = head('Países', 'Pelo DDI do WhatsApp') + `<div class="uf-l">${rows.length ? rows.map(r => { const cv = r.L ? (r.S - (r.D || 0)) / r.L : null;
      return `<div class="uf-r" data-dc="pa:${r.u}"><b>${r.u}</b><span class="uf-b"><i style="width:${r.L / mx * 100}%"></i></span><span class="uf-n">${fN(r.L)}</span><span class="uf-c ${cv != null && cv >= base ? 'pos' : ''}">${cv == null ? '—' : fP(cv)}</span></div>`; }).join('') : '<p class="w-empty">Sem Leads no Período</p>'}</div>`;
  };

  W.dinheiro = (el, D) => {
    const mx = D.ck?.mix; if (!mx){ el.innerHTML = head('Para Onde Foi o Dinheiro', 'Carregando…'); return; }
    const tot = mx.ok + mx.bad + mx.none || 1, w = v => (v / tot * 100).toFixed(1);
    el.innerHTML = head('Para Onde Foi o Dinheiro', D.per) + `<div class="mxb"><i class="g" data-dc="mx:ok" style="width:${w(mx.ok)}%"></i><i class="y" data-dc="mx:bad" style="width:${w(mx.bad)}%"></i><i class="r" data-dc="mx:none" style="width:${w(mx.none)}%"></i></div>
      <div class="mxl"><span data-dc="mx:ok"><i class="g"></i>No Lucro <b>${fM(mx.ok)}</b></span><span data-dc="mx:bad"><i class="y"></i>No Prejuízo <b>${fM(mx.bad)}</b></span><span data-dc="mx:none"><i class="r"></i>Sem Venda <b>${fM(mx.none)}</b></span></div>`;
  };

  W.criativos = (el, D, sz) => {
    if (!D.ck){ el.innerHTML = head('Criativos', 'Carregando…'); return; }
    const n = Math.max(4, Math.floor((el.clientHeight - 90) / 36)), top = D.ck.top.slice(0, n), mx = Math.max(1, ...top.map(c => Math.abs(c.lu)));
    el.innerHTML = head('Criativos', 'Lucro no Período') + `<div class="cr-l">${top.length ? top.map(c => `<button class="cr-r" data-rsgo="${esc(c.key)}" data-dc="cre:${esc(c.key)}">
      <span class="cr-n">${esc(c.label)}</span><span class="cr-b"><i class="${c.lu < 0 ? 'neg' : ''}" style="width:${Math.max(2, Math.abs(c.lu) / mx * 100)}%"></i></span><b class="${sg(c.lu)}">${fM(c.lu)}</b></button>`).join('') : '<p class="w-empty">Sem Criativos no Período</p>'}</div>`;
  };

  W.vendas = (el, D) => {
    const f = D.ck?.feed || [];
    el.innerHTML = head('Últimas Vendas', D.per) + (f.length ? `<div class="fd">${f.map(q => `<div class="fd-r" data-dc="venda:${esc(q.id)}"><i></i><div><b>${esc(q.nm)}</b><small>${q.cr ? esc(q.cr) : 'Sem Criativo'} · ${brShort(q.d)} ${String(q.h).padStart(2, '0')}h</small></div><b class="pos">${fM(q.v)}</b></div>`).join('')}</div>` : '<p class="w-empty">Nenhuma Venda no Período</p>');
  };

  W.placar = (el, D) => {
    const end = D.r.end, short = D.r.start === D.r.end;
    const w = el.clientWidth || 720, maxCols = w < 540 ? 5 : w < 680 ? 6 : w < 820 ? 7 : 9;
    const minFrom = addDays(end, -(maxCols - 1));
    const from = short ? addDays(end, -Math.min(6, maxCols - 1)) : (D.r.start < minFrom ? minFrom : D.r.start);
    const cols = []; for (let d = from; d <= end; d = addDays(d, 1)) cols.push(d);
    const bd = Object.fromEntries(byDay(inRange(D.list, {start:from, end})).map(d => [d.date, d])), t = today(), a = D.a;
    const n = v => { const s = Math.round(Math.abs(v)).toLocaleString('pt-BR'); return (v < 0 ? '−' : '') + '<small class="rs">R$</small>' + s; };
    const cell = (d, f) => bd[d] ? f(bd[d]) : '<span class="mut">—</span>';
    const row = (l, f, tot) => `<tr><th>${l}</th>${cols.map(d => `<td class="${d === t ? 'now' : ''}" ${bd[d] ? `data-dc="dia:${d}"` : ''}>${cell(d, f)}</td>`).join('')}${short ? '' : `<td class="tot">${tot}</td>`}</tr>`; /* num dia só, o total repetia a coluna do dia */
    el.innerHTML = head('Placar', `${cols.length} Dias`) + `<div class="pc"><table><tr class="hd"><th></th>${cols.map(d => `<td class="${d === t ? 'now' : ''}">${brShort(d)}<small>${WD[parseISO(d).getDay()]}</small></td>`).join('')}${short ? '' : `<td class="tot">${D.per}</td>`}</tr>
      ${row('Investido', v => n(v.inv), n(a.inv))}${row('Faturamento', v => n(v.fat), n(a.fat))}${row('Lucro', v => `<b class="${sg(v.l)}">${n(v.l)}</b>`, `<b class="${sg(a.l)}">${n(a.l)}</b>`)}${row('ROI', v => fX(v.roi), fX(a.roi))}</table></div>`;
  };

  let pulseOn = false;
  W.pulso = (el, D) => {
    const A = D.A, nodes = [
      {k:'click', l:'CPC', v:fM(D.cpcL), g:[12, 50], o:[22, 70]}, {k:'tag', l:'CPA', v:fM(A?.cac), g:[30, 34], o:[26, 22]}, {k:'cart', l:'Vendas', v:fN(A?.S), g:[50, 22], o:[60, 16]},
      {k:'user', l:'Leads', v:fN(A?.L), g:[70, 34], o:[58, 74]}, {k:'bolt', l:'ROAS', v:fX(A?.roas), g:[88, 50], o:[82, 58]}];
    const paths = ['M200 300 C200 230 48 250 48 168', 'M200 300 C200 230 120 220 120 112', 'M200 300 C200 220 200 180 200 72', 'M200 300 C200 230 280 220 280 112', 'M200 300 C200 230 352 250 352 168'], dl0 = [300, 150, 0, 150, 300];
    if (!el.querySelector('.pl')){
      el.innerHTML = head('Pulso da Operação', D.per) + `<div class="pl ${pulseOn ? 'on' : ''}"><p class="pl-idle">Toque no Núcleo Pra Ver os Números</p><p class="pl-live"><b>Conectado</b> ao Seu Caixa</p>
        <svg class="pl-svg" viewBox="0 0 400 340" preserveAspectRatio="xMidYMid meet">${paths.map((d, i) => `<g style="--d:${dl0[i]}ms"><path d="${d}" class="pl-glow"/><path d="${d}" class="pl-line" pathLength="1"/><circle r="2.6" class="pl-dot" style="offset-path:path('${d}');animation-delay:${dl0[i] + 600}ms"/></g>`).join('')}</svg>
        ${nodes.map((n, i) => `<div class="pl-n pl-n${i}" data-dc="rm:${['cpc', 'cpa', 'vendas', 'leads', 'roas'][i]}" style="--gx:${n.g[0]}%;--gy:${n.g[1]}%;--ox:${n.o[0]}%;--oy:${n.o[1]}%;--dl:${dl0[i]}ms"><div class="pl-o">${ic(n.k, 18)}</div><div class="pl-v"><b data-pv="${i}"></b><span>${n.l}</span></div></div>`).join('')}
        <button class="pl-core" aria-label="Mostrar números principais"><span></span></button></div>`;
      el.querySelector('.pl-core').addEventListener('click', () => { pulseOn = !pulseOn; el.querySelector('.pl').classList.toggle('on', pulseOn); });
    }
    el.querySelector('.w-h small').textContent = D.per;
    nodes.forEach((n, i) => { const b = el.querySelector(`[data-pv="${i}"]`); if (b) b.textContent = n.v; });
  };

  /* pilha (Smart Stack): vários widgets no mesmo espaço, troca com pontinhos/rolagem/sozinha */
  const STK = {};
  W.stack = (el, D, sz, o) => {
    const items = (o.items || []).filter(x => CAT[x.t] && x.t !== 'stack'); if (!items.length){ el.closest('.wgi')?.classList.add('vazio'); el.innerHTML = '<p class="w-empty">Pilha vazia. Use ⋯ para adicionar widgets.</p>'; return; }
    el.closest('.wgi')?.classList.remove('vazio');
    const id = el.dataset.id; let i = (STK[id]?.i || 0) % items.length;
    if (!el.querySelector('.stk')){
      el.innerHTML = `<div class="stk"><div class="stk-v"></div><div class="stk-d"></div></div>`;
      el.addEventListener('click', e => { const b = e.target.closest('[data-si]'); if (!b) return; STK[id].i = +b.dataset.si; STK[id].draw(true); });
      el.addEventListener('mouseenter', () => STK[id] && (STK[id].hov = 1)); el.addEventListener('mouseleave', () => STK[id] && (STK[id].hov = 0));
    }
    const s = STK[id] ||= {i, hov:0};
    s.n = items.length; s.D = D; s.items = items; s.sz = sz;
    s.draw = anim => { const v = el.querySelector('.stk-v'), it = s.items[s.i];
      if (anim){ v.classList.remove('in'); void v.offsetWidth; v.classList.add('in'); }
      CAT[it.t].render(v, s.D, s.sz, {...(it.o || {})});
      el.querySelector('.stk-d').innerHTML = s.items.map((_, k) => `<button data-si="${k}" class="${k === s.i ? 'on' : ''}" aria-label="Item ${k + 1}"></button>`).join(''); };
    s.draw(false);
    clearInterval(s.t); if (s.n > 1) s.t = setInterval(() => { if (!s.hov && !document.body.classList.contains('wg-editing') && document.body.contains(el)) { s.i = (s.i + 1) % s.n; s.draw(true); } else if (!document.body.contains(el)) clearInterval(s.t); }, 8000);
  };

  /* ---------- balões do mouse (dica.js): calculados só quando ele passa o mouse, com o mesmo D do bloco ---------- */
  for (const k in W){ const f = W[k]; W[k] = (el, D, ...z) => { el.__D = D; return f(el, D, ...z); }; }
  const dDe = el => { for (let e = el; e; e = e.parentElement) if (e.__D) return e.__D; return null; }, junto = f => window.CR?.lendo ? CR.lendo(f) : f();
  const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], sem = d => DIAS[parseISO(d).getDay()], vaz = f => { const v = f(); return v === '—' ? '' : v; };
  /* mesmo D, só que de outros dias: qualquer métrica sai pela mesma conta da tela */
  const mini = (D, a, b) => { const X = window.CR?.x1For?.(a, b), l = inRange(D.list, {start:a, end:b}), days = byDay(l); return {r:{start:a, end:b}, a:agg(l), days, nd:days.length, A:X?.A || null, T:X?.Ta?.im ? X.Ta : null, cpcL:X?.cpcL ?? null, vivo:l.length > 0 || X?.A?.S > 0}; };
  const num = (m, v) => v == null || !isFinite(v) ? '' : m.f === 'x' ? (m === M.leadsVenda ? v.toFixed(1).replace('.', ',') : fX(v)) : m.f === 'p' ? fP(v) : m.f === 'p2' ? fP(v, 2) : m.f === 'n' ? fN(v) : fM(v);
  /* cada métrica tem as perguntas dela, e nada que já esteja escrito na tela (pedido dele, 28/12). a = ontem ou período anterior, s = 7 dias antes, x = CR.fatos */
  const FT = {k:'', at:0, x:null}, fatos = D => { const k = D.r.start + D.r.end + S.ui.offer; if (FT.k !== k || Date.now() - FT.at > 5000 || !FT.x) Object.assign(FT, {k, at:Date.now(), x:window.CR?.fatos?.(D.r.start, D.r.end) || null}); return FT.x || {vendas:[], leads:[], cre:[], horas:null, verba:null}; };
  const pl = (n, a, b) => `${fN(n)} ${n === 1 ? a : b}`, soma = (L, f) => L.reduce((a, x) => a + (f(x) || 0), 0), seNum = (v, f) => v == null || !isFinite(v) ? '' : f(v);
  /* melhor e pior criativo numa taxa: só quem tem volume (3% do total e o mínimo), para não premiar acaso */
  const pontas = (x, f, peso, min, fmt, alto, tA, tB) => { const tot = soma(x.cre, peso), L = x.cre.filter(c => peso(c) >= Math.max(min, tot * .03) && f(c) != null && isFinite(f(c))).sort((a, b) => alto ? f(b) - f(a) : f(a) - f(b)); if (L.length < 2) return []; const a = L[0], b = L[L.length - 1]; return [[tA, `${esc(a.l)} · ${fmt(f(a))}`], [tB, `${esc(b.l)} · ${fmt(f(b))}`]]; };
  const lider = (x, f, fmt, t, pct) => { const L = x.cre.filter(c => f(c) > 0).sort((a, b) => f(b) - f(a)), tot = soma(x.cre, f); return L.length > 1 ? [t, `${esc(L[0].l)} · ${fmt(f(L[0]))}${pct && tot ? ` · ${fP(f(L[0]) / tot, 0)}` : ''}`] : null; };
  const pico = (v, fmt, t, menor) => { const L = v.map((q, h) => ({q, h})).filter(q => q.q > 0 && isFinite(q.q)); if (L.length < 3) return null; const b = L.reduce((a, q) => (menor ? q.q < a.q : q.q > a.q) ? q : a); return [t, `${b.h}h · ${fmt(b.q)}`]; };
  const porHora = L => { const H = Array(24).fill(0); L.forEach(q => H[q.h]++); return H; }, agoraMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
  const ate60 = L => L.filter(q => { const d = agoraMin() - q.m; return d >= 0 && d < 60; }), tempo = h => h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} dias`, meio = L => { const q = [...L].sort((a, b) => a - b); return q.length ? q[q.length >> 1] : null; };
  const nasc = (D, f, t, fmt) => { if (D.nd < 3) return null; const b = D.days.reduce((a, q) => f(q) > f(a) ? q : a); return [t, `${brShort(b.date)} · ${fmt(f(b))}`]; }, mesmoDia = x => x.vendas.filter(q => q.levou != null && q.levou < 24).length, conhec = x => x.vendas.filter(q => q.levou != null).length;
  /* dias seguidos até hoje que estão mesmo carregados: em "Hoje" a tela só tem 14, e "do mês" com 14 dias seria mentira. Mês inteiro só quando todos estão aí */
  const seguidos = D => { const T = today(), m = T.slice(0, 8) + '01'; if (S.ui.offer === 'all'){ const q = window.CR?.totais?.(); if (q && !q.falta) return {l:q.dias.map(x => ({date:x.d, l:x.l, roi:x.i ? x.f / x.i : 0, inv:x.i})), t:'Neste Mês', p:'no Mês'}; }
    const M0 = new Map(byDay(D.list).map(q => [q.date, q])), l = []; for (let q = T; q >= m && M0.has(q); q = addDays(q, -1)) l.push(M0.get(q)); const cheio = l.length >= +T.slice(8); return {l, t:cheio ? 'Neste Mês' : `Últimos ${l.length} Dias`, p:cheio ? 'no Mês' : `em ${l.length} Dias`}; };
  const FATO = {
    lucro:(D, x, h) => { const ruim = x.cre.filter(c => c.lu < 0), T = today(), g = h ? seguidos(D) : null, pos = h ? g.l.filter(q => q.l > D.a.l && q.date !== T).length + 1 : 0;
      return [h && D.ont && ['Ontem Fechou em', fM(D.ont.a.l), sg(D.ont.a.l)], h && g.l.length > 2 && ['Posição ' + g.p, pos === 1 ? 'Melhor dia' : `${pos}º melhor dia`], !h && D.nd > 1 && ['Média por Dia', fM(D.a.l / D.nd)], !h && D.nd > 1 && ['Dias no Lucro', `${D.pos} de ${D.nd}`], !h && D.nd > 2 && ['Pior Dia', `${brShort(D.worst.date)} · ${fM(D.worst.l)}`, sg(D.worst.l)],
        D.A?.S && ['Lucro por Venda', fM(D.a.l / D.A.S), sg(D.a.l)], ruim.length && ['Perdido em ' + pl(ruim.length, 'Criativo', 'Criativos'), fM(soma(ruim, c => c.lu)), 'neg']]; },
    fat:(D, x, h) => { const v = x.vendas.filter(q => q.volta), s = x.vendas.filter(q => !q.cr && !q.disp), u = ate60(x.vendas), md = soma(window.CR?.medList?.(D.r.start, D.r.end, S.ui.offer) || [], q => q.v); return [h && D.ont && ['Ontem Fechou em', fM(D.ont.a.fat)], md > 0 && ['Devolvido pelo Banco (MED)', '−' + fM(md), 'neg'], !h && D.nd > 1 && ['Média por Dia', fM(D.a.fat / D.nd)], !h && nasc(D, q => q.fat, 'Dia que Mais Vendeu', fM), h && ['Na Última Hora', fM(soma(u, q => q.v))], v.length && ['De Quem Já Tinha Comprado', `${fM(soma(v, q => q.v))} · ${pl(v.length, 'venda', 'vendas')}`], s.length && ['Sem Criativo Ligado', fM(soma(s, q => q.v))]]; },
    inv:(D, x, h) => { const z = x.cre.filter(c => c.sp > 0 && !c.sn); return [h && x.verba && ['Verba Ligada Hoje', `${fM(x.verba.v)} · ${pl(x.verba.n, 'campanha', 'campanhas')}`], h && x.verba && ['Ainda Pode Gastar', fM(x.verba.sobra)], !h && D.nd > 1 && ['Média por Dia', fM(D.a.inv / D.nd)], !h && nasc(D, q => q.inv, 'Dia que Mais Gastou', fM), z.length && ['Gasto sem Vender', `${fM(soma(z, c => c.sp))} · ${pl(z.length, 'criativo', 'criativos')}`], lider(x, c => c.sp, fM, 'Quem Mais Gastou', 1)]; },
    roi:(D, x) => { const L = x.cre.filter(c => c.sp > 0), g = L.filter(c => c.lu > 0).length; return [D.s7, ...pontas(x, c => c.roi, c => c.sp, 8, fX, 1, 'Maior ROI', 'Menor ROI'), L.length > 1 && ['Criativos no Lucro', `${g} de ${L.length}`]]; },
    ctr:(D, x) => [D.s7, ...pontas(x, c => c.ctr, c => c.im, 500, v => fP(v, 2), 1, 'Maior CTR', 'Menor CTR'), x.horas && pico(x.horas.map(q => q.im >= 300 ? q.cl / q.im : 0), v => fP(v, 2), 'Hora com Mais Cliques')],
    cpm:(D, x) => [D.s7, ...pontas(x, c => c.cpm, c => c.im, 500, fM, 0, 'Mais Barato', 'Mais Caro'), x.horas && pico(x.horas.map(q => q.im >= 300 ? q.sp / q.im * 1000 : 0), fM, 'Hora Mais Barata', 1)],
    cpc:(D, x) => [D.s7, ['Pode Custar Até', D.T?.cl && D.A?.fatA ? fM(D.A.fatA / D.T.cl) : ''], ...pontas(x, c => c.cpcl, c => c.cl, 10, fM, 0, 'Mais Barato', 'Mais Caro'), x.horas && pico(x.horas.map(q => q.cl >= 5 ? q.sp / q.cl : 0), fM, 'Hora Mais Barata', 1)],
    cpconv:(D, x) => [D.s7, ['Pode Custar Até', D.T?.cv && D.A?.fatA ? fM(D.A.fatA / D.T.cv) : ''], ...pontas(x, c => c.cpc, c => c.cv, 5, fM, 0, 'Mais Barato', 'Mais Caro')],
    cpl:(D, x) => [D.s7, ['Pode Custar Até', D.A?.tk && D.A?.conv ? fM(D.A.tk * D.A.conv) : ''], ...pontas(x, c => c.cpc, c => c.cv, 5, fM, 0, 'Mais Barato', 'Mais Caro')],
    leads:(D, x, h) => [h && D.ont && ['Ontem Fechou em', fN(D.ont.A?.L)], !h && D.nd > 1 && ['Média por Dia', fN(D.A?.L / D.nd)], h && ['Na Última Hora', fN(ate60(x.leads).length)], pico(porHora(x.leads), fN, 'Hora que Mais Chega'), D.A?.L && x.semCompra != null && ['Ainda Não Compraram', fN(x.semCompra)], lider(x, c => c.cv, v => pl(v, 'conversa', 'conversas'), 'Quem Mais Trouxe')],
    conversas:(D, x, h) => [h && D.ont && ['Ontem Fechou em', fN(D.ont.T?.cv)], !h && D.nd > 1 && ['Média por Dia', fN(D.T?.cv / D.nd)], x.horas && pico(x.horas.map(q => q.cv), fN, 'Hora que Mais Chega'), lider(x, c => c.cv, fN, 'Quem Mais Trouxe', 1)],
    vendas:(D, x, h) => { const u = x.vendas.length && h ? Math.max(...x.vendas.map(q => q.m)) : null, v = x.vendas.filter(q => q.volta).length, c = conhec(x); return [h && D.ont && ['Ontem Fechou em', fN(D.ont.A?.S)], !h && D.nd > 1 && ['Média por Dia', (D.A?.S / D.nd).toFixed(1).replace('.', ',')], u != null && ['Última Venda', `há ${tempo(Math.max(0, agoraMin() - u) / 60)}`], h && x.vendas.length > 1 && ['Uma Venda a Cada', tempo(agoraMin() / 60 / x.vendas.length)], c > 2 && ['Compraram em Até 24 h', `${fN(mesmoDia(x))} de ${fN(c)}`], v && ['Clientes que Voltaram', fN(v)]]; },
    ticket:(D, x) => { const q = {}, V = x.vendas; V.forEach(s => q[s.v] = (q[s.v] || 0) + 1); const m = Object.entries(q).sort((a, b) => b[1] - a[1])[0], n = V.filter(s => s.v >= 30).length; return [D.s7, m && m[1] > 1 && ['Valor Mais Comum', `${fM(+m[0])} · ${pl(m[1], 'venda', 'vendas')}`], V.length && ['Maior Venda', fM(Math.max(...V.map(s => s.v)))], V.length > 2 && ['Vendas de R$ 30 ou Mais', `${fN(n)} · ${fP(n / V.length, 0)}`], pontas(x, c => c.tk, c => c.sn, 3, fM, 1, 'Maior Ticket', '')[0]]; },
    cliques:(D, x, h) => [h && D.ont && ['Ontem Fechou em', fN(D.ont.T?.cl)], !h && D.nd > 1 && ['Média por Dia', fN(D.T?.cl / D.nd)], D.T?.cl > D.T?.cv && D.T?.cv && ['Não Viraram Conversa', fN(D.T.cl - D.T.cv)], x.horas && pico(x.horas.map(q => q.cl), fN, 'Hora com Mais Cliques'), lider(x, c => c.cl, fN, 'Quem Mais Trouxe', 1)],
    conv:(D, x) => [D.s7, ['Mínima para Empatar', D.A?.tk && D.A?.cpl ? fP(D.A.cpl / D.A.tk) : ''], ...pontas(x, c => c.c2s, c => c.cv, 8, v => fP(v), 1, 'Converte Mais', 'Converte Menos')],
    cpa:(D, x) => [D.s7, ['Sobra por Venda', D.A?.tk && D.A?.cac ? fM(D.A.tk - D.A.cac) : '', D.A?.tk >= D.A?.cac ? 'pos' : 'neg'], ...pontas(x, c => c.cpv, c => c.sn ? c.sp : 0, 8, fM, 0, 'Mais Barato', 'Mais Caro')],
    leadsVenda:(D, x) => { const L = x.vendas.map(q => q.levou).filter(q => q != null); return [D.B?.Sa && [D.nAnt, (D.B.L / D.B.Sa).toFixed(1).replace('.', ',')], D.s7, ['Máximo para Empatar', D.A?.tk && D.A?.cpl ? (D.A.tk / D.A.cpl).toFixed(1).replace('.', ',') : ''], L.length > 2 && ['Metade Compra em Até', tempo(meio(L))], L.length > 2 && ['Compraram em Até 24 h', fP(mesmoDia(x) / L.length, 0)]]; },
    margem:(D, x) => [D.s7, ['De Cada R$ 100 Vendidos', D.a.fat ? `sobram ${fM(D.a.mg * 100)}` : '']],
  };
  FATO.gasto = FATO.inv;
  DC.on('rm', (k, el) => { const m = M[k], D = dDe(el); if (!m || !D) return '';
    if (m.dia) return melhorPior(k, m, D);
    const um = D.r.start === D.r.end, h = um && D.r.end === today(), p = m.p?.(D), e = D.r.end, y = addDays(e, -1); let r;
    const nAnt = um && D.prevLabel === 'Período Anterior' ? 'Dia Anterior' : (k === 'lucro' && /^Ontem/.test(D.prevLabel) ? 'Lucro ' : '') + D.prevLabel, a = p != null && isFinite(p) && (p || m.tot) /* custo ou taxa zerada antes é falta de dado */ ? [nAnt, num(m, p), k === 'lucro' ? sg(p) : ''] : null;
    if (FATO[k]){ const q = um && !m.tot ? m.v(junto(() => mini(D, addDays(e, -7), y))) : !um && !m.tot && D.nd > 7 && e === today() ? m.v(junto(() => mini(D, addDays(e, -6), e))) : null, D2 = {...D, nAnt, ont:h ? junto(() => mini(D, y, y)) : null, s7:q != null && isFinite(q) && q ? [um ? 'Nos 7 Dias Antes' : 'Últimos 7 Dias', num(m, q)] : null}; r = [a, ...FATO[k](D2, fatos(D), h)]; }
    else r = [a, ...(m.tip?.(D) || [])];
    return DC.card({t:m.l, s:m.fixed || D.per, r:r.filter(Boolean), n:FATO[k] ? '' : m.note || ''}); });
  /* a data, o lucro e o ROI do dia já estão no bloco. Num dia só, mostra o melhor (ou pior) do mês */
  function melhorPior(k, m, D){ let d = m.dia(D), s = '', mais = []; if (!d){ const g = seguidos(D), L = g.l; if (L.length < 2) return ''; const b = L.reduce((a, q) => (k === 'pior' ? q.l < a.l : q.l > a.l) ? q : a); d = b.date; mais = [['Lucro', fM(b.l), sg(b.l)], ['ROI', b.inv ? fX(b.roi) : '']]; s = g.t; }
    const x = junto(() => mini(D, d, d)), A = x.A || {}, c = window.CR?.creDia?.(d); return DC.card({t:m.l, s:s || D.per, r:[['Dia', `${sem(d)}, ${brShort(d)}`], ...mais, ['Faturamento', fM(x.a.fat)], ['Investido', fM(x.a.inv)], ['Vendas', A.S ? fN(A.S) : ''], ['Leads', A.L ? fN(A.L) : ''], c && ['Criativo que Puxou', `${esc(c.l)} · ${pl(c.n, 'venda', 'vendas')}`]]}); }
  /* um dia inteiro: gráfico de lucro, placar, melhor e pior dia */
  function cardDia(d, D, t, mais = []){ const x = junto(() => mini(D, d, d)), A = x.A || {}; if (!x.vivo) return DC.card({t:t || br(d), s:sem(d), n:d > today() ? 'Ainda não chegou.' : 'Sem gasto e sem venda neste dia.'});
    return DC.card({t:t || (d === today() ? 'Hoje' : brShort(d)), s:t ? `${sem(d)}, ${brShort(d)}` : sem(d),
      r:[['Lucro', fM(x.a.l), sg(x.a.l)], ['Faturamento', fM(x.a.fat)], ['Investido', fM(x.a.inv)], ['ROI', x.a.inv ? fX(x.a.roi) : ''], ['Vendas', A.S ? fN(A.S) : ''], ['Custo por Venda', x.a.inv && A.Sa ? fM(A.cac) : ''], (c => c && ['Criativo que Puxou', `${esc(c.l)} · ${pl(c.n, 'venda', 'vendas')}`])(window.CR?.creDia?.(d)), ...mais], n:d === today() ? 'Dia em andamento.' : ''}); }
  DC.on('dia', (d, el) => { const D = dDe(el); return D ? cardDia(d, D) : ''; });
  DC.on('hj', (k, el) => { const h = dDe(el)?.ck?.hoje; if (!h) return '';
    if (k === 'meta'){ const mv = h.meta?.v || 0; if (!(mv > 0)) return DC.card({t:'Meta do Dia', n:'Aparece quando houver lucro médio nos últimos 14 dias.'}); return DC.card({t:'Meta do Dia', s:'Hoje', r:[['Meta', fM(mv)], ['Lucro Agora', fM(h.lu), sg(h.lu)], h.lu < mv ? ['Falta', fM(mv - h.lu)] : ['Passou', fM(h.lu - mv), 'pos']], n:h.meta?.auto ? 'A meta é a média de lucro dos últimos 14 dias.' : ''}); }
    const st = window.CR?.sameTimePrev?.(S.ui.offer), o = st && !st.loading ? st : null, T = today(), D = dDe(el), y = junto(() => mini(D, addDays(T, -1), addDays(T, -1))), w = junto(() => mini(D, addDays(T, -7), addDays(T, -1)));
    const q = {lu:['Lucro do Dia', x => x.pa.l, x => x.a.l, fM], inv:['Investido', x => x.pa.inv, x => x.a.inv, fM], fat:['Faturamento', x => x.pa.fat, x => x.a.fat, fM], vendas:['Vendas', x => x.B.S, x => x.A?.S, fN], leads:['Leads', x => x.B.L, x => x.A?.L, fN]}[k];
    return q ? DC.card({t:q[0], s:'Hoje', r:[o && [o.label, q[3](q[1](o))], ['Ontem Fechou em', q[3](q[2](y))], ['Média por Dia, 7 Dias Antes', q[3](q[2](w) / 7)]]}) : ''; });
  DC.on('fn', (i, el) => { i = +i; const D = dDe(el); let st = null; for (let e = el; e && !st; e = e.parentElement) st = e.__st; if (!D?.T || !st) return ''; const [l, v] = st[i], sp = D.T.sp;
    const e = D.r.end, um = D.r.start === e, x = fatos(D), K = {'Impressões':'im', 'Cliques no Link':'cl', 'Conversas':'cv', 'Vis. de Página':'lpv', 'Initiate Checkout':'ic', 'Vendas':'sn'}, val = (m, n) => n === 'Vendas' ? m.A?.Sa : m.T?.[K[n]], m7 = um ? junto(() => mini(D, addDays(e, -7), addDays(e, -1))) : null, antes = l === 'Vendas' ? D.B?.Sa : D.Tb?.[K[l]], pr = [um && D.prevLabel === 'Período Anterior' ? 'Dia Anterior' : D.prevLabel, seNum(antes, fN)];
    if (!i) return DC.card({t:l, s:D.per, r:[pr, m7 && ['Média por Dia, 7 Dias Antes', seNum(val(m7, l) / 7, fN)], !um && D.nd > 1 && ['Média por Dia', fN(v / D.nd)], x.horas && pico(x.horas.map(q => q.im), fN, 'Hora que Mais Apareceu'), lider(x, c => c.im, fN, 'Quem Mais Apareceu', 1)]});
    const [la, va] = st[i - 1], a7 = m7 && val(m7, la), t7 = a7 ? val(m7, l) / a7 : null, casas = i === 1 ? 2 : 1, min = {im:500, cl:20, cv:8}[K[la]] || 10;
    return DC.card({t:l, s:D.per, r:[pr, ['Passagem nos 7 Dias Antes', t7 == null ? '' : fP(t7, casas)], ['Pararam Antes', va > v ? `${fN(va - v)} · ${fP(1 - v / va, i === 1 ? 1 : 0)}` : ''], ...pontas(x, c => c[K[l]] / c[K[la]], c => c[K[la]] || 0, min, q => fP(q, casas), 1, 'Passa Mais', 'Passa Menos')]}); });
  const h2 = i => i + 'h';
  DC.on('hr', (i, el) => { i = +i; const D = dDe(el), H = D?.ck?.hours; if (!H) return ''; const h = H[i], n = daysBetween(D.r.start, D.r.end) + 1, t = `${h2(i)} às ${h2((i + 1) % 24)}`;
    if (D.r.start === today() && i > D.ck.nowH) return DC.card({t, s:'Hoje', n:'Ainda não chegou.'});
    const e = D.r.start, conta = (a, b) => (window.CR?.salesList?.(a, b, S.ui.offer) || []).filter(x => x.h === i).length;
    return DC.card({t, s:D.per, r:[['Vendas', fN(h.n)], ['Faturamento', h.n ? fM(h.v) : ''], n > 1 && h.n && ['Por Dia', (h.n / n).toFixed(1).replace('.', ',')], n === 1 && [e === today() ? 'Ontem Nesta Hora' : 'Dia Anterior Nesta Hora', fN(conta(addDays(e, -1), addDays(e, -1)))], n === 1 && ['Média Nesta Hora, 14 Dias', (conta(addDays(e, -14), addDays(e, -1)) / 14).toFixed(1).replace('.', ',')], h.n && (q => { const c = {}; q.forEach(v => { if (v.cr) c[v.cr] = (c[v.cr] || 0) + 1; }); const b = Object.entries(c).sort((a, z) => z[1] - a[1])[0]; return b && ['Quem Mais Vendeu', `${esc(b[0])} · ${b[1]}`]; })(fatos(D).vendas.filter(v => v.h === i))], n:D.r.start === today() && i === D.ck.nowH ? 'Hora em andamento.' : ''}); });
  DC.on('sm', (i, el) => { let e = el; while (e && !e.__sem) e = e.parentElement; const Q = e?.__sem; if (!Q?.ok) return ''; i = +i;
    const x = Q.w[i], V = (window.CR?.salesList?.(Q.de, Q.ate, S.ui.offer) || []).filter(q => parseISO(q.d).getDay() === i), top = x.dias.reduce((m, q) => q.l > m.l ? q : m);
    return DC.card({t:DIAS[i], s:`Últimas ${x.n} Semanas`, r:[['Fechou no Lucro', `${x.pos} de ${x.n}`], ['Vendas por Dia', x.v.toFixed(1).replace('.', ',')], ['Gasto por Dia', fM(x.i)], ['ROI', x.roi != null ? fX(x.roi) : ''], ['Na Última Semana', fM(x.ult.l), sg(x.ult.l)], pico(porHora(V), q => pl(q, 'venda', 'vendas'), 'Hora que Mais Vende'), ['Recorde', `${fM(top.l)} · ${brShort(top.d)}`, sg(top.l)]]}); });
  const UFN = {AC:'Acre', AL:'Alagoas', AP:'Amapá', AM:'Amazonas', BA:'Bahia', CE:'Ceará', DF:'Distrito Federal', ES:'Espírito Santo', GO:'Goiás', MA:'Maranhão', MT:'Mato Grosso', MS:'Mato Grosso do Sul', MG:'Minas Gerais', PA:'Pará', PB:'Paraíba', PR:'Paraná', PE:'Pernambuco', PI:'Piauí', RJ:'Rio de Janeiro', RN:'Rio Grande do Norte', RS:'Rio Grande do Sul', RO:'Rondônia', RR:'Roraima', SC:'Santa Catarina', SP:'São Paulo', SE:'Sergipe', TO:'Tocantins'};
  const PAN = {EC:'Equador', BO:'Bolívia', PY:'Paraguai', UY:'Uruguai', CR:'Costa Rica', PA:'Panamá', GT:'Guatemala', SV:'El Salvador', HN:'Honduras', NI:'Nicarágua', PT:'Portugal', MX:'México', CO:'Colômbia', AR:'Argentina', CL:'Chile', PE:'Peru', VE:'Venezuela', BR:'Brasil', ES:'Espanha', US:'Estados Unidos', DO:'República Dominicana'};
  const cardUf = (L, NM) => (u, el) => { const D = dDe(el), l = D?.ck?.[L] || [], r = l.find(x => x.u === u); if (!r) return ''; const S1 = r.S - (r.D || 0), cv = r.L ? S1 / r.L : null, base = D.A?.conv, tot = l.reduce((a, x) => a + x.L, 0);
    return DC.card({t:NM[u] || u, s:D.per, r:[['Leads', `${fN(r.L)}${tot ? ` · ${fP(r.L / tot, 0)} do total` : ''}`], ['Vendas', fN(r.S)], ['Faturamento', fM(r.v)], ['Conversão', fP(cv), cv == null || base == null ? '' : cv >= base ? 'pos' : 'neg'], ['Conversão da Oferta', fP(base)]]}); };
  DC.on('uf', cardUf('uf', UFN)); DC.on('pa', cardUf('countries', PAN));
  DC.on('mx', (k, el) => { const D = dDe(el), q = D?.ck?.mix; if (!q) return ''; const l = q.l?.[k] || [], tot = q.ok + q.bad + q.none;
    return DC.card({t:{ok:'No Lucro', bad:'No Prejuízo', none:'Sem Venda'}[k], s:D.per, r:[['Gasto', `${fM(q[k])}${tot ? ` · ${fP(q[k] / tot, 0)}` : ''}`]].concat(l.slice(0, 5).map(c => [esc(c.l), fM(c.sp)])), n:l.length > 5 ? `E mais ${l.length - 5} criativos.` : ''}); });
  /* gráfico de lucro (index.html) */
  window.diaCard = (d, mais) => { const D = dDe(document.getElementById('chart')); return D ? cardDia(d, D, '', mais) : ''; };

  /* ---------- catálogo das laterais: cada lateral tem 6 colunas (3 = metade, 6 = a lateral inteira) e linha de 84px. O gráfico de lucro mora no feed ---------- */
  const CAT = {
    metric:{n:'Métrica', sizes:[[3, 2], [6, 2], [3, 4], [6, 4]], render:W.metric},
    group:{n:'Grupo de Métricas', sizes:[[6, 2], [6, 3], [3, 3], [3, 4], [3, 5]], render:W.group},
    pulso:{n:'Pulso da Operação', ic:'zap', g:'Gráficos', sizes:[[3, 4], [3, 5], [6, 5]], render:W.pulso, uniq:true},
    horas:{n:'Vendas por Hora', ic:'clock', g:'Gráficos', sizes:[[3, 4], [3, 5], [6, 4]], render:W.horas},
    semana:{n:'Melhores Dias da Semana', ic:'cal', g:'Gráficos', sizes:[[3, 3], [6, 3], [3, 4]], render:W.semana},
    funil:{n:'Funil X1', ic:'funnel', g:'Gráficos', sizes:[[6, 4], [3, 5], [3, 4]], render:W.funil},
    funilDirect:{n:'Funil Direct (Latam)', ic:'funnel', g:'Gráficos', sizes:[[6, 4], [3, 5], [3, 6]], render:W.funilDirect},
    estados:{n:'Estados', ic:'map', g:'Gráficos', sizes:[[3, 4], [3, 5], [6, 4], [3, 6]], render:W.estados},
    paises:{n:'Países (Latam)', ic:'map', g:'Gráficos', sizes:[[3, 4], [3, 5], [6, 4], [3, 6]], render:W.paises},
    dinheiro:{n:'Para Onde Foi o Dinheiro', ic:'layers', g:'Gráficos', sizes:[[3, 2], [6, 2], [3, 3]], render:W.dinheiro},
    hoje:{n:'Hoje ao Vivo', ic:'clock', g:'Resultado', sizes:[[3, 4], [3, 5], [6, 3]], render:W.hoje},
    criativos:{n:'Ranking de Criativos', ic:'list', g:'Criativos', sizes:[[3, 5], [3, 6], [6, 5], [6, 6]], render:W.criativos},
    vendas:{n:'Últimas Vendas', ic:'cart', g:'Operação', sizes:[[3, 5], [3, 4], [3, 6], [6, 4]], render:W.vendas},
    placar:{n:'Placar Dia a Dia', ic:'cal', g:'Operação', sizes:[[6, 4]], render:W.placar},
    stack:{n:'Pilha', ic:'layers', sizes:[[3, 2], [3, 3], [3, 4], [6, 2], [6, 4]], render:W.stack},
  };
  const PACKS = {
    resultado:{n:'Resultado', ms:['lucro', 'fat', 'inv', 'roi'], t:'', big:true, spark:true, st:'plain', w:6, h:2},
    x1:{n:'X1 WhatsApp', ms:['leads', 'cpl', 'conv', 'cpa'], t:'Métricas X1', st:'plain', w:6, h:2},
    vendasX1:{n:'Vendas X1', ms:['vendas', 'ticket', 'convMin', 'leadsVenda'], t:'Vendas X1', st:'plain', w:6, h:2},
    vendasDirect:{n:'Vendas Direct', ms:['lpv', 'ic', 'vendas', 'ticket'], t:'Vendas Direct', st:'plain', w:6, h:2},
    direct:{n:'Métricas Direct', ms:['c2lpv', 'cpic', 'cpa', 'roi'], t:'Métricas Direct', st:'plain', w:6, h:2},
    trafego:{n:'Tráfego Meta', ms:['ctr', 'cpm', 'cpc', 'cpconv'], t:'Tráfego Meta', cols:2, st:'card', w:3, h:4},
    meta:{n:'Meta Avançado', ms:['hook', 'hold', 'freq', 'gasto'], t:'Criativos na Meta', cols:2, st:'card', w:3, h:4},
  };
  const STACKS = {
    resultado:{n:'Pilha · Resultado', items:[{t:'metric', o:{m:'lucro'}}, {t:'metric', o:{m:'roi'}}, {t:'metric', o:{m:'margem'}}, {t:'metric', o:{m:'proj'}}]},
    x1:{n:'Pilha · X1', items:[{t:'metric', o:{m:'leads'}}, {t:'metric', o:{m:'conv'}}, {t:'metric', o:{m:'cpa'}}, {t:'metric', o:{m:'ticket'}}]},
    graficos:{n:'Pilha · Gráficos', items:[{t:'horas'}, {t:'semana'}, {t:'funil'}], w:3, h:4},
  };
  const DEFAULT = {
    l:[{t:'group', w:6, h:3, o:{p:'trafego'}}, {t:'funil', w:6, h:4}, {t:'horas', w:6, h:4}],
    r:[{t:'group', w:6, h:3, o:{p:'vendasX1'}}, {t:'group', w:6, h:3, o:{p:'x1'}}, {t:'estados', w:3, h:5}, {t:'vendas', w:3, h:5}],
  };
  const sizeName = (w, h) => w >= 12 ? 'XG' : (w >= 6 && h >= 4) ? 'G' : w >= 6 ? 'M' : h >= 4 ? 'G' : 'P';

  /* encaixe: o conteúdo se adapta ao tamanho do widget (nunca transborda) */
  const ROWS = '.uf-r,.fd-r,.cr-r,.att-r,.tp-r';
  function fit(body){
    body.classList.remove('fit1', 'fit2', 'fit3');
    if (body.closest('.wgi.plain')){ /* bloco comum: só não deixa a última linha da lista cortada no meio */
      if (!body.__ro && window.ResizeObserver) (body.__ro = new ResizeObserver(() => fit(body))).observe(body); /* aberto por outra aba: mede de novo quando o Resumo aparece */
      const l = [...body.querySelectorAll(ROWS)]; l.forEach(x => { x.style.display = ''; }); if (!body.clientHeight) return; /* tela fechada não tem medida */ const lim = body.getBoundingClientRect().bottom - 12;
      for (let i = l.length - 1; i > 0 && l[i].getBoundingClientRect().bottom > lim; i--) l[i].style.display = 'none'; return; }
    const over = () => body.clientHeight > 0 && (body.scrollHeight > body.clientHeight + 6 || body.scrollWidth > body.clientWidth + 6);
    if (!over()) return;
    /* grupos: reorganiza colunas antes de esconder conteúdo (1 linha se couber; senão 2×2) */
    const gp = body.querySelector('.gp');
    if (gp){ const n = gp.children.length, cur = +getComputedStyle(gp).getPropertyValue('--gc') || n;
      gp.style.removeProperty('--gc');
      const opts = [n, Math.ceil(n / 2)].filter(c => body.clientWidth / c >= 118);
      for (const c of opts){ if (c === cur) continue; gp.style.setProperty('--gc', c); if (!over()) return; }
      if (opts.length) gp.style.setProperty('--gc', opts[0]); /* nenhuma coube: fica com a mais baixa e segue nos níveis */
    }
    body.classList.add('fit1'); if (!over()) return;
    let rows = [...body.querySelectorAll(ROWS)];
    while (rows.length > 3 && over()){ rows.pop().remove(); }
    if (!over()) return;
    for (const c of ['fit2', 'fit3']){ body.classList.add(c); if (!over()) return; }
    while (rows.length > 1 && over()){ rows.pop().remove(); }
  }
  /* ---------- feed do meio (29/12): números, gráfico e relatórios, sem nenhum card. Card é só das laterais (wg.js) ---------- */
  let Q = null; const PAR = {}; /* Q: dias da oferta aberta, contas em feed.js */
  const poe = (id, h) => { const e = document.getElementById(id); if (e && PAR[id] !== h){ PAR[id] = h; e.innerHTML = h; } };
  const fT = (t, s = '') => `<div class="fe-h"><h3>${t}</h3>${s ? `<span>${s}</span>` : ''}</div>`;
  const v0 = (v, sin) => v == null || !isFinite(v) ? '—' : (v < 0 ? '−' : sin && v > 0 ? '+' : '') + 'R$ ' + Math.round(Math.abs(v)).toLocaleString('pt-BR');
  const valor = v => v == null ? '<b>—</b>' : `<b class="${sg(v)}">${fM(v)}</b>`;
  function feed(D){
    const host = document.getElementById('feed'); if (!host) return; host.__D = D;
    if (!host.firstChild) host.innerHTML = '<div id="feN"></div><div id="feG"></div><section id="feD"></section><section id="feC"></section><section id="feP"></section><section id="feM"></section><section id="feU"></section><section id="feS"></section>';
    W.group(document.getElementById('feN'), D, 'M', {ms:['lucro', 'fat', 'inv', 'roi']}); W.chart(document.getElementById('feG'), D);
    destaques(D); criativosF(D); dias();
  }
  /* o que aconteceu no período escolhido: só fato, com o criativo e o horário certos */
  function destaques(D){
    const x = D.ck && fatos(D), hj = D.r.start === today() && D.r.end === today(); if (!x){ poe('feD', fT('Destaques', D.per) + '<p class="fe-w">Carregando…</p>'); return; }
    const L = x.cre.filter(c => c.sp > 0 || c.sn), O = [...L].sort((a, b) => b.lu - a.lu), top = O[0], pes = O[O.length - 1], sv = L.filter(c => c.sp > 0 && !c.sn), u = hj && x.vendas.length ? x.vendas.reduce((a, q) => q.m > a.m ? q : a) : null, vt = x.vendas.filter(q => q.volta), h1 = hj ? ate60(x.vendas) : [], dif = D.pa ? D.a.l - D.pa.l : null;
    const l = [dif != null && [hj ? 'Contra Ontem Nesta Hora' : 'Contra o Período Anterior', fM(dif), sg(dif), 'rm:lucro'], u && ['Última Venda', `${(t => t ? `há ${tempo(t / 60)}` : 'agora')(Math.max(0, agoraMin() - u.m))}${u.cr ? ` · ${esc(u.cr)}` : ''}`],
      hj && ['Vendido na Última Hora', fM(soma(h1, q => q.v))], !hj && D.nd > 1 && ['Dias no Lucro', `${D.pos} de ${D.nd}`], !hj && D.nd > 1 && ['Melhor Dia', `${brShort(D.best.date)} · ${fM(D.best.l)}`, sg(D.best.l)], !hj && D.nd > 1 && ['Pior Dia', `${brShort(D.worst.date)} · ${fM(D.worst.l)}`, sg(D.worst.l)],
      top && top.lu > 0 && ['Criativo que Mais Lucrou', `${esc(top.l)} · ${fM(top.lu)}`, 'pos'], pes && pes.lu < 0 && ['Criativo que Mais Perdeu', `${esc(pes.l)} · ${fM(pes.lu)}`, 'neg'],
      sv.length && ['Gasto em Criativo sem Venda', `${fM(soma(sv, c => c.sp))} · ${pl(sv.length, 'criativo', 'criativos')}`], vt.length && ['De Quem Já Tinha Comprado', `${fM(soma(vt, q => q.v))} · ${pl(vt.length, 'venda', 'vendas')}`],
      hj && x.verba && ['Verba Ligada Hoje', `${fM(x.verba.v)} · ${pl(x.verba.n, 'campanha', 'campanhas')}`], hj && x.verba && ['Ainda Pode Gastar', fM(x.verba.sobra)]].filter(Boolean);
    poe('feD', fT('Destaques', D.per) + (l.length ? `<div class="fe-f">${l.map(([a, b, c, dc]) => `<div${dc ? ` data-dc="${dc}"` : ''}><span>${a}</span><b class="${c || ''}">${b}</b></div>`).join('')}</div>` : '<p class="fe-w">Nada no Período</p>'));
  }
  function criativosF(D){
    const x = D.ck && fatos(D); if (!x){ poe('feC', ''); return; }
    const L = x.cre.filter(c => c.sp > 0 || c.sn), bom = L.filter(c => c.lu > 0).sort((a, b) => b.lu - a.lu), ruim = L.filter(c => c.lu < 0).sort((a, b) => a.lu - b.lu), mx = Math.max(1, ...L.map(c => Math.abs(c.lu)));
    const col = (t, q, c) => `<div><h4>${t}<span>${q.length}</span></h4>${q.slice(0, 6).map(k => `<button type="button" class="fe-c" data-rsgo="${esc(k.key)}" data-dc="cre:${esc(k.key)}"><span>${esc(k.l)}</span><i><u class="${c}" style="width:${Math.max(3, Math.abs(k.lu) / mx * 100).toFixed(1)}%"></u></i><b class="${c}">${fM(k.lu)}</b></button>`).join('') || '<p class="fe-w">Nenhum</p>'}</div>`;
    poe('feC', L.length ? fT('Criativos', D.per) + `<div class="fe-2">${col('No Lucro', bom, 'pos')}${col('No Prejuízo', ruim, 'neg')}</div>` : '');
  }
  /* partes que não seguem o filtro de período: vêm do histórico de dias */
  function dias(){
    if (!document.getElementById('feP') || !window.FEED) return;
    const q = window.CR?.dias?.(S.ui.offer), t = today(), st = q && window.CR?.sameTimePrev?.(S.ui.offer); Q = q ? FEED.conta(q, t, st && !st.loading ? st.pa?.l ?? null : null) : null;
    if (!Q){ poe('feP', fT('Hoje, Semana e Mês') + '<p class="fe-w">Carregando…</p>'); ['feM', 'feU', 'feS'].forEach(i => poe(i, '')); return; }
    const C3 = [Q.hoje, Q.sem, Q.mes], ln = (r, f, k = '') => `<tr class="${k}"><th>${r}</th>${C3.map((c, i) => `<td>${f(c, i)}</td>`).join('')}</tr>`, MES = d => { const s = parseISO(d).toLocaleDateString('pt-BR', {month:'long'}); return s[0].toUpperCase() + s.slice(1); };
    poe('feP', fT('Hoje, Semana e Mês') + `<table class="fe-t"><thead><tr><th></th><th>Hoje<small>${brShort(t)}</small></th><th>Esta Semana<small>desde ${brShort(Q.sem.de)}</small></th><th>${MES(t)}<small>dia ${+t.slice(8)} de ${Q.mes.dim}</small></th></tr></thead><tbody>
      ${ln('Lucro', c => valor(c.l), 'fe-l')}${ln('Faturamento', c => fM(c.f))}${ln('Investido', c => fM(c.i))}${ln('ROI', c => c.roi == null ? '—' : fX(c.roi))}${ln('Vendas', c => fN(c.n))}
      ${ln('Deve Fechar em', c => valor(c.proj), 'fe-p')}${ln('O Anterior Fechou em', (c, i) => `${valor(c.ant)}<small>${['ontem', 'semana passada', MES(Q.antes[0].d).toLowerCase()][i]}</small>`)}</tbody></table>
      <p class="fe-n">Hoje: se o resto do dia repetir ontem. Semana e mês: a média por dia no que falta.${Q.mes.falta ? ` ${Q.mes.falta === 1 ? 'Falta 1 dia' : `Faltam ${Q.mes.falta} dias`} de gasto para ler.` : ''}</p>`);
    mesG(MES);
    poe('feU', fT('Últimos 7 Dias') + `<table class="fe-t fe-u"><thead><tr><th>Dia</th><th>Investido</th><th>Faturamento</th><th>Lucro</th><th>ROI</th><th>Vendas</th></tr></thead><tbody>${Q.ult.map(d => `<tr data-dc="fd:${d.d}"><th>${d.d === t ? 'Hoje' : Dc[parseISO(d.d).getDay()]}<small>${brShort(d.d)}</small></th>${d.falta ? '<td colspan="5">Ainda não lido</td>' : `<td>${fM(d.i)}</td><td>${fM(d.f)}</td><td>${valor(d.l)}</td><td>${d.roi == null ? '—' : fX(d.roi)}</td><td>${fN(d.n)}</td>`}</tr>`).join('')}</tbody></table>`);
    const s = document.getElementById('feS'); if (!s.querySelector('.fe-sm')){ s.innerHTML = fT('Melhores Dias da Semana', 'Lucro de um Dia Comum') + '<div class="fe-sm"></div>'; delete PAR.feS; } W.semana(s.querySelector('.fe-sm'), {});
  }
  /* mês somado dia a dia, com o caminho até o fim e o mês passado de fundo */
  function mesG(MES){
    const el = document.getElementById('feM'); if (!el || !Q) return; const m = Q.mes, w = Math.round(document.getElementById('feed').clientWidth), t = today(); if (!w) return; /* tela fechada não tem medida; ao abrir o Resumo desenha de novo */
    const H = 210, l = 64, r = 8, top = 12, b = 26, n = Math.max(m.dim, Q.antes.length), a = Q.mes.ant == null ? [] : Q.antes, fim = m.proj, k = Q.cur.length, vs = [0, ...Q.cur.map(q => q.ac), ...a.map(q => q.ac), ...(fim == null ? [] : [fim])], mx = Math.max(...vs), mn = Math.min(...vs), rg = mx - mn || 1;
    const X = d => +(l + (d - 1) / (n - 1) * (w - l - r)).toFixed(1), Y = v => +(top + (mx - v) / rg * (H - top - b)).toFixed(1), ln = L => L.map((q, i) => (i ? 'L' : 'M') + X(i + 1) + ' ' + Y(q.ac)).join('');
    const ult = Q.cur[k - 1], dl0 = [1, 5, 10, 15, 20, 25, m.dim], lg = (w - l - r) / (n - 1);
    poe('feM', fT(`${MES(t)} Somado Dia a Dia`, `<i class="fe-k"></i>${MES(t)}${fim != null && k < m.dim ? '<i class="fe-k fe-kp"></i>Projeção' : ''}${a.length ? `<i class="fe-k fe-ka"></i>${MES(a[0].d)}` : ''}`) + `<svg class="fe-g" width="${w}" height="${H}" viewBox="0 0 ${w} ${H}">
      ${[mx, (mx + mn) / 2, mn].map(v => `<line x1="${l}" x2="${w - r}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${l - 12}" y="${Y(v) + 4}" text-anchor="end">${v0(v)}</text>`).join('')}
      ${dl0.map(d => `<text x="${X(d)}" y="${H - 5}" text-anchor="middle">${d}</text>`).join('')}
      ${a.length ? `<path class="fe-pa" d="${ln(a)}"/>` : ''}<path class="fe-pc" d="${ln(Q.cur)}"/>${fim != null && k < m.dim ? `<path class="fe-pp" d="M${X(k)} ${Y(ult.ac)}L${X(m.dim)} ${Y(fim)}"/><circle class="fe-po" cx="${X(m.dim)}" cy="${Y(fim)}" r="3.5"/>` : ''}<circle class="fe-pd" cx="${X(k)}" cy="${Y(ult.ac)}" r="3.5"/>
      ${Q.cur.map((q, i) => `<rect data-dc="fd:${q.d}" x="${(X(i + 1) - lg / 2).toFixed(1)}" y="0" width="${lg.toFixed(1)}" height="${H - b}"/>`).join('')}</svg>`);
  }
  let fzT; addEventListener('resize', () => { clearTimeout(fzT); fzT = setTimeout(() => { if (Q) dias(); }, 200); });
  DC.on('fd', d => { const q = Q && [...Q.cur, ...Q.ult].find(x => x.d === d); if (!q) return ''; const c = window.CR?.creDia?.(d), ac = Q.cur.find(x => x.d === d);
    return DC.card({t:d === today() ? 'Hoje' : brShort(d), s:sem(d), r:q.falta ? [] : [['Lucro', fM(q.l), sg(q.l)], ['Faturamento', fM(q.f)], ['Investido', fM(q.i)], ['ROI', q.roi == null ? '' : fX(q.roi)], ['Vendas', fN(q.n)], ac && ['Somado no Mês', fM(ac.ac), sg(ac.ac)], c && ['Criativo que Puxou', `${esc(c.l)} · ${pl(c.n, 'venda', 'vendas')}`]], n:q.falta ? 'O gasto deste dia ainda não foi lido.' : d === today() ? 'Dia em andamento.' : ''}); });

  window.RZ = {semana:() => { document.querySelectorAll('[data-sem]').forEach(e => { if (!e.__sem) W.semana(e, e.__D); }); dias(); }, dias, fit, buildD, W, M, CAT, PACKS, STACKS, DEFAULT, sizeName, ic, esc};

  const render = () => window.CR?.lendo ? CR.lendo(render1) : render1();
  function render1(){
    const D = buildD();
    const tag = document.getElementById('rzTag');
    if (tag) tag.innerHTML = `<i style="background:${D.offColor};box-shadow:0 0 8px ${D.offColor}"></i>${esc(D.offName)} · ${D.per}`;
    feed(D); window.WG?.renderAll?.(D);
    try { window.NT?.check(D); } catch(_){}
  }
  /* desempenho: vários pedidos no mesmo clique (antes 5x) viram 1 redesenho antes do próximo quadro */
  let q = 0;
  window.renderCockpit = () => { if (q) return; const run = () => { q = 0; render(); }; q = document.hidden ? setTimeout(run, 0) : requestAnimationFrame(run); };
  window.renderCockpit.now = () => { cancelAnimationFrame(q); clearTimeout(q); q = 0; render(); };
  setTimeout(render, 0);
})();
