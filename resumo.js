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
    const dd = +t.slice(8), fech = md.filter(d => d.date !== t), hj = md.find(d => d.date === t)?.l || 0, ate = md.reduce((q, d) => q + d.l, 0), m14 = dd <= 7 && hd && window.PR?.media14 ? PR.media14(hd.G, hd.F, t, hd.falta) : null, med = m14 ?? (dd > 1 && fech.length ? fech.reduce((q, d) => q + d.l, 0) / (dd - 1) : hj);
    const pj = md.length ? {ate, med, falta:dim - dd, v:ate - hj + Math.max(hj, med) + med * (dim - dd)} : null;
    const off = S.ui.offer === 'all' ? null : S.offers.find(o => o.id === S.ui.offer);
    return {
      r, list, cur, a, pa, days, nd:days.length, pos:days.filter(d => d.l > 0).length, ck, X, A:X?.A || null, B:X?.B || null, T:X?.Ta && X.Ta.im ? X.Ta : null, Tb:X?.Tb && X.Tb.im ? X.Tb : null, cpcL:X?.cpcL ?? null,
      prevLabel: st && !st.loading ? st.label : 'Período Anterior',
      best:days.length ? days.reduce((m, d) => d.l > m.l ? d : m) : null, worst:days.length ? (days.length > 1 ? days.filter(d => d.date !== t) : days).reduce((m, d) => d.l < m.l ? d : m) : null, /* hoje, pela metade, nunca é o pior dia */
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

  /* Melhores Dias: lucro de um dia comum (o do meio) em cada dia da semana. A conta fica em semana.js e CR.semana */
  const Dc = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  W.semana = el => {
    const Q = window.CR?.semana?.(S.ui.offer); el.__sem = Q; el.dataset.sem = '';
    if (!Q?.ok){ el.innerHTML = head('Melhores Dias da Semana') + `<p class="w-empty">${Q ? 'Aparece Depois de 3 Semanas de Anúncio' : 'Carregando…'}</p>`; return; }
    const w = Q.w, ord = [1, 2, 3, 4, 5, 6, 0], mx = Math.max(1, ...w.map(x => Math.abs(x.l))), hj = parseISO(today()).getDay(), rs = w.some(x => Math.abs(x.l) >= 999.5) ? '' : 'R$ ', n0 = v => (v < 0 ? '−' : '') + rs + Math.round(Math.abs(v)).toLocaleString('pt-BR');
    /* sozinho só quando tem folga; senão mostra os parecidos juntos */
    const dest = (L, um, varios) => `<div class="sm-d" data-dc="sm:${L[0]}"><b>${L.length === 1 ? DIAS[L[0]] : L.map(i => Dc[i]).join(', ').replace(/, ([^,]*)$/, ' e $1')}</b><span>${L.length === 1 ? um : varios}${L.length === 1 && w[L[0]].roi != null ? `, ROI ${fX(w[L[0]].roi)}` : ''}</span></div>`, bs = Q.igual ? [] : Q.bs, ps = Q.igual ? [] : Q.ps;
    el.innerHTML = head('Melhores Dias da Semana', 'Lucro num Dia Comum') + `<div class="sm-t">${Q.igual ? '<div class="sm-d sm-ig"><b>Todos Parecidos</b><span>nenhum dia se destaca</span></div>' : dest(bs, 'Melhor Dia', 'Mais Fortes') + dest(ps, 'Pior Dia', 'Mais Fracos')}</div>
      <div class="sm-g">${ord.map(i => `<div class="sm-c ${bs.includes(i) ? 'sm-mx' : ps.includes(i) ? 'sm-mn' : ''} ${w[i].l < 0 ? 'sm-ng' : ''} ${i === hj ? 'sm-hj' : ''}" data-dc="sm:${i}"><div><em>${n0(w[i].l)}</em><i style="height:calc((100% - 18px) * ${Math.max(.04, Math.abs(w[i].l) / mx).toFixed(3)})"></i></div><span>${Dc[i]}</span></div>`).join('')}</div><p class="sm-q">${Q.n} semanas, ${brShort(Q.de)} a ${brShort(Q.ate)}. Muda na segunda</p>`;
  };

  /* ---------- balões do mouse (dica.js): calculados só quando ele passa o mouse, com o mesmo D do bloco ---------- */
  for (const k in W){ const f = W[k]; W[k] = (el, D, ...z) => { el.__D = D; return f(el, D, ...z); }; }
  const dDe = el => { for (let e = el; e; e = e.parentElement) if (e.__D) return e.__D; return null; }, junto = f => window.CR?.lendo ? CR.lendo(f) : f();
  const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], sem = d => DIAS[parseISO(d).getDay()], vaz = f => { const v = f(); return v === '—' ? '' : v; };
  /* mesmo D, só que de outros dias: qualquer métrica sai pela mesma conta da tela */
  const mini = (D, a, b) => { const X = window.CR?.x1For?.(a, b), l = inRange(D.list, {start:a, end:b}), days = byDay(l); return {r:{start:a, end:b}, a:agg(l), days, nd:days.length, A:X?.A || null, T:X?.Ta?.im ? X.Ta : null, cpcL:X?.cpcL ?? null, vivo:l.length > 0 || X?.A?.S > 0}; };
  const num = (m, v) => v == null || !isFinite(v) ? '' : m.f === 'x' ? (m === M.leadsVenda ? v.toFixed(1).replace('.', ',') : fX(v)) : m.f === 'p' ? fP(v) : m.f === 'p2' ? fP(v, 2) : m.f === 'n' ? fN(v) : fM(v);
  /* cada métrica tem as perguntas dela, e nada que já esteja escrito na tela (pedido dele, 28/12). a = ontem ou período anterior, s = 7 dias antes, x = CR.fatos */
  const FT = {k:'', at:0, x:null}, fatos = D => { const k = D.r.start + D.r.end + S.ui.offer; if (FT.k !== k || Date.now() - FT.at > 5000 || !FT.x || FT.x.espera) Object.assign(FT, {k, at:Date.now(), x:window.CR?.fatos?.(D.r.start, D.r.end) || null}); return FT.x || {vendas:[], leads:[], cre:[], horas:null, verba:null}; };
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
    return DC.card({t:DIAS[i], s:`${brShort(Q.de)} a ${brShort(Q.ate)}`, r:[['Fechou no Lucro', `${x.pos} de ${x.n}`], ['Vendas por Dia', x.v.toFixed(1).replace('.', ',')], ['Gasto por Dia', fM(x.i)], ['ROI', x.roi != null ? fX(x.roi) : ''], ['Na Última Semana', fM(x.ult.l), sg(x.ult.l)], pico(porHora(V), q => pl(q, 'venda', 'vendas'), 'Hora que Mais Vende'), ['Recorde', `${fM(top.l)} · ${brShort(top.d)}`, sg(top.l)]]}); });
  const UFN = {AC:'Acre', AL:'Alagoas', AP:'Amapá', AM:'Amazonas', BA:'Bahia', CE:'Ceará', DF:'Distrito Federal', ES:'Espírito Santo', GO:'Goiás', MA:'Maranhão', MT:'Mato Grosso', MS:'Mato Grosso do Sul', MG:'Minas Gerais', PA:'Pará', PB:'Paraíba', PR:'Paraná', PE:'Pernambuco', PI:'Piauí', RJ:'Rio de Janeiro', RN:'Rio Grande do Norte', RS:'Rio Grande do Sul', RO:'Rondônia', RR:'Roraima', SC:'Santa Catarina', SP:'São Paulo', SE:'Sergipe', TO:'Tocantins'};
  const PAN = {EC:'Equador', BO:'Bolívia', PY:'Paraguai', UY:'Uruguai', CR:'Costa Rica', PA:'Panamá', GT:'Guatemala', SV:'El Salvador', HN:'Honduras', NI:'Nicarágua', PT:'Portugal', MX:'México', CO:'Colômbia', AR:'Argentina', CL:'Chile', PE:'Peru', VE:'Venezuela', BR:'Brasil', ES:'Espanha', US:'Estados Unidos', DO:'República Dominicana'};
  const cardUf = (L, NM) => (u, el) => { const D = dDe(el), l = D?.ck?.[L] || [], r = l.find(x => x.u === u); if (!r) return ''; const S1 = r.S - (r.D || 0), cv = r.L ? S1 / r.L : null, base = D.A?.conv, tot = l.reduce((a, x) => a + x.L, 0);
    return DC.card({t:NM[u] || u, s:D.per, r:[['Leads', `${fN(r.L)}${tot ? ` · ${fP(r.L / tot, 0)} do total` : ''}`], ['Vendas', fN(r.S)], ['Faturamento', fM(r.v)], ['Conversão', fP(cv), cv == null || base == null ? '' : cv >= base ? 'pos' : 'neg'], ['Conversão da Oferta', fP(base)]]}); };
  DC.on('uf', cardUf('uf', UFN)); DC.on('pa', cardUf('countries', PAN));
  DC.on('mx', (k, el) => { const D = dDe(el), q = D?.ck?.mix; if (!q) return ''; const l = q.l?.[k] || [], tot = q.ok + q.bad + q.none;
    return DC.card({t:{ok:'No Lucro', bad:'No Prejuízo', none:'Sem Venda'}[k], s:D.per, r:[['Gasto', `${fM(q[k])}${tot ? ` · ${fP(q[k] / tot, 0)}` : ''}`]].concat(l.slice(0, 5).map(c => [esc(c.l), fM(c.sp)])), n:l.length > 5 ? `E mais ${l.length - 5} criativos.` : ''}); });
  /* gráfico de lucro (index.html) */
  window.diaCard = (d, mais) => { const D = dDe(document.getElementById('chart')); return D ? cardDia(d, D, '', mais) : ''; };

  /* ---------- pacote definitivo das laterais (29/12): cada widget responde uma pergunta só, e nenhum número se repete nas outras nem no feed do meio ---------- */
  const vz = (el, t) => { el.innerHTML = `<p class="w-empty">${t}</p>`; }, cap = (l, v, s = '', c = '') => `<div class="pk-c"><span>${l}</span><b class="${c}">${v}</b>${s ? `<small>${s}</small>` : ''}</div>`;
  const rs = v => fM(v).replace(/,00$/, ''), pc = v => v == null || !isFinite(v) ? '—' : `${Math.round(v * 100)}<i>%</i>`, reais = v => { const [i, c] = fM(Math.abs(v)).replace(/^R\$\s?/, '').split(','); return `${v < 0 ? '−' : ''}<i>R$</i>${i}${c && c !== '00' ? `<i>,${c}</i>` : ''}`; };
  const linha = (dc, n, larg, a, b = '', c = '') => `<div class="pk-l" data-dc="${dc}"><span>${n}</span><em><i class="${c}" style="width:${Math.max(1.5, larg * 100).toFixed(1)}%"></i></em><b>${a}</b>${b !== '' ? `<small>${b}</small>` : ''}</div>`;
  const lado = (el, sz, c, v, k = '') => { el.innerHTML = `<div class="pk ${sz?.w >= 6 ? 'pk-w' : ''} ${k}">${c}<div class="pk-v ${(q => q ? 'v-' + q[1] : '')(/data-dc="(tc|vt):/.exec(v))}">${v}</div></div>`; }, eixo = '<div class="pk-x"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>24h</span></div>';

  /* ritmo: vendido hoje somado hora a hora, contra a média dos 7 dias antes na mesma hora */
  const ritmo = () => { const t = today(), L = window.CR?.salesList?.(addDays(t, -7), t, S.ui.offer); if (!L) return null; const ag = agoraMin(), h0 = Math.floor(ag / 60), dias = new Set(L.filter(q => q.d !== t).map(q => q.d)).size, min = q => q.h * 60 + (q.m || 0);
    const ate = (f, m) => soma(L.filter(q => f(q) && min(q) < m), q => q.v), H = Array.from({length:25}, (_, h) => ({h, n:dias ? ate(q => q.d !== t, h * 60) / dias : null, x:h * 60 <= ag ? ate(q => q.d === t, h * 60) : null}));
    return {H, ag, h0, dias, hoje:ate(q => q.d === t, 1441), normal:dias ? ate(q => q.d !== t, ag + 1) / dias : null}; };
  W.ritmo = (el, D, sz) => { const Q = ritmo(); if (!Q || !D.ck) return vz(el, 'Carregando…'); if (Q.dias < 3) return vz(el, 'Aparece Depois de 3 Dias com Venda'); const dif = Q.hoje - Q.normal, mx = Math.max(1, Q.H[24].n, Q.hoje) * 1.04, X = m => (m / 14.4).toFixed(2), Y = v => (100 - v / mx * 100).toFixed(2);
    const nor = Q.H.map((q, i) => (i ? 'L' : 'M') + X(q.h * 60) + ' ' + Y(q.n)).join(''), hj = Q.H.filter(q => q.x != null).map((q, i) => (i ? 'L' : 'M') + X(q.h * 60) + ' ' + Y(q.x)).join('') + `L${X(Q.ag)} ${Y(Q.hoje)}`;
    lado(el, sz, cap('Ritmo de Hoje', (dif > 0 ? '+' : '') + reais(Math.round(dif)), `${dif < 0 ? 'abaixo' : 'acima'} do normal até agora`, sg(dif)), `<div class="pk-g"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path class="n" d="${nor}"/><path class="h" d="${hj}"/></svg><u style="left:${X(Q.ag)}%;top:${Y(Q.hoje)}%"></u>${Q.H.slice(0, 24).map(q => `<s data-dc="rt:${q.h}" style="left:${X(q.h * 60)}%"></s>`).join('')}</div>${eixo}`); };
  DC.on('rt', h => { const Q = ritmo(), q = Q?.H[+h + 1]; if (!q) return ''; const p = q.x ?? (+h === Q.h0 ? Q.hoje : null); return DC.card({t:`Até ${+h + 1}h`, s:'Vendido Somado', r:[['Hoje', p == null ? '' : fM(p)], ['Média dos 7 Dias Antes', fM(q.n)], p != null && ['Diferença', fM(p - q.n), sg(p - q.n)]], n:p == null ? 'Ainda não chegou.' : +h === Q.h0 ? 'Hora em andamento.' : ''}); });

  /* últimas vendas: quem, de qual criativo, e quanto tempo levou para decidir */
  W.vendas = (el, D) => { const f = D.ck?.feed; if (!f) return vz(el, 'Carregando…'); if (!f.length) return vz(el, 'Nenhuma Venda no Período'); const um = D.r.start === D.r.end;
    el.innerHTML = `<div class="pk"><div class="pk-t"><span>Últimas Vendas</span><span>decidiu em</span></div><div class="fd">${f.map(q => `<div class="fd-r" data-dc="venda:${esc(q.id)}"><div><b>${esc(q.nm)}</b><small>${um ? '' : brShort(q.d) + ' '}${String(q.h).padStart(2, '0')}:${String(q.m ?? 0).padStart(2, '0')} · ${q.cr ? esc(curto(q.cr)) : 'sem criativo'}</small></div><div><b class="pos">${rs(q.v)}</b><small>${q.lv != null ? tempo(q.lv) : '—'}</small></div></div>`).join('')}</div></div>`; };
  const curto = n => String(n).match(/ctv\s*\d+/i)?.[0] || (String(n).length > 20 ? String(n).slice(0, 19) + '…' : n);

  W.horas = (el, D, sz) => { const H = D.ck?.hours; if (!H) return vz(el, 'Carregando…'); const tot = soma(H, h => h.n); if (!tot) return vz(el, 'Nenhuma Venda no Período'); const mx = Math.max(...H.map(h => h.n)), i = H.findIndex(h => h.n === mx), emp = H.filter(h => h.n === mx).length;
    lado(el, sz, cap('Hora que Mais Vende', `${i}<i>h</i>`, emp > 1 ? `empatada com mais ${emp - 1}` : `${pl(mx, 'venda', 'vendas')} de ${fN(tot)}`), `<div class="pk-b">${H.map((h, k) => `<s data-dc="hr:${k}" class="${h.n === mx ? 'tp' : ''} ${D.r.start === today() && k > D.ck.nowH ? 'ft' : ''}"><i style="height:${(h.n / mx * 100).toFixed(1)}%"></i></s>`).join('')}</div>${eixo}`); };

  /* quanto cada pessoa resolve pagar */
  const valores = D => { const V = fatos(D).vendas, q = {}; V.forEach(s => (q[s.v] ||= {v:s.v, n:0, L:[]}, q[s.v].n++, q[s.v].L.push(s))); return {tot:V.length, L:Object.values(q).sort((a, b) => b.n - a.n || b.v - a.v)}; };
  W.valores = (el, D, sz) => { if (!D.ck) return vz(el, 'Carregando…'); const Q = valores(D); if (!Q.tot) return vz(el, 'Nenhuma Venda no Período'); const T = Q.L.slice(0, 6), mx = T[0].n;
    lado(el, sz, cap('Valor que Mais Pagam', reais(T[0].v), `${fP(T[0].n / Q.tot, 0)} das vendas`), [...T].sort((a, b) => a.v - b.v).map(x => linha('vl:' + x.v, rs(x.v), x.n / mx, fN(x.n))).join('')); };
  DC.on('vl', (v, el) => { const D = dDe(el), Q = D && valores(D), x = Q?.L.find(q => q.v === +v); if (!x) return ''; const c = {}; x.L.forEach(s => { if (s.cr) c[s.cr] = (c[s.cr] || 0) + 1; }); const b = Object.entries(c).sort((a, z) => z[1] - a[1])[0], volta = x.L.filter(s => s.volta).length;
    return DC.card({t:fM(x.v), s:D.per, r:[['Vendas', `${fN(x.n)} · ${fP(x.n / Q.tot, 0)}`], ['Faturamento', fM(x.v * x.n)], b && ['Quem Mais Trouxe', `${esc(curto(b[0]))} · ${b[1]}`], volta && ['De Quem Já Tinha Comprado', fN(volta)]]}); });

  /* do primeiro oi até o Pix, só na primeira compra de cada pessoa */
  const FX = [['na 1ª hora', 1], ['em até 6 h', 6], ['em até 24 h', 24], ['em até 3 dias', 72], ['depois', Infinity]];
  const demora = D => { const L = fatos(D).vendas.filter(q => q.levou != null && !q.volta), F = FX.map(() => ({n:0, v:0})); L.forEach(q => { const f = F[FX.findIndex(x => q.levou <= x[1])]; f.n++; f.v += q.v; }); return {L, F, m:meio(L.map(q => q.levou))}; };
  W.tempo = (el, D, sz) => { if (!D.ck) return vz(el, 'Carregando…'); const Q = demora(D), n = Q.L.length; if (n < 3) return vz(el, 'Aparece com 3 Vendas de Gente Nova'); const mx = Math.max(...Q.F.map(f => f.n)), [q, u] = tempo(Q.m).split(' ');
    lado(el, sz, cap('Metade Compra em Até', `${q}<i> ${u}</i>`, `de ${pl(n, 'cliente nova', 'clientes novas')}`), Q.F.map((f, i) => linha('tc:' + i, FX[i][0], f.n / mx, fP(f.n / n, 0))).join('')); };
  DC.on('tc', (i, el) => { const D = dDe(el), Q = D && demora(D), f = Q?.F[i]; return f ? DC.card({t:'Compraram ' + FX[i][0], s:D.per, r:[['Clientes', fN(f.n)], ['Faturamento', fM(f.v)], f.n && ['Valor Médio', fM(f.v / f.n)]], n:'Conta do primeiro contato no WhatsApp até o pagamento.'}) : ''; });

  /* quem volta a comprar: histórico inteiro da oferta */
  const VT = {k:'', at:0}, voltam = () => { const k = S.ui.offer + today(); if (VT.k !== k || !VT.q?.length || Date.now() - VT.at > 6e4){ const V = window.CR?.clientesVendas?.(); if (!V || !window.CLI) return null; Object.assign(VT, {k, at:Date.now(), q:CLI.monta(V, today()).L}); } return VT.q; };
  W.voltam = (el, D, sz) => { const L = D.ck && voltam(); if (!L) return vz(el, 'Carregando…'); if (L.length < 5) return vz(el, 'Aparece com 5 Clientes'); const v = L.filter(c => c.vezes > 1), u = L.filter(c => c.vezes < 2), a = v.length ? soma(v, c => c.v) / v.length : 0, b = u.length ? soma(u, c => c.v) / u.length : 0, mx = Math.max(a, b, 1);
    lado(el, sz, cap('Voltaram a Comprar', pc(v.length / L.length), `${fN(v.length)} de ${fN(L.length)} clientes, desde o início`), `<p class="pk-n">Quanto cada uma já gastou</p>` + linha('vt:2', 'Voltou', a / mx, rs(a)) + linha('vt:1', 'Comprou 1 vez', b / mx, rs(b)), 'pk-m'); };
  DC.on('vt', k => { const L = voltam(); if (!L) return ''; const q = L.filter(c => k === '2' ? c.vezes > 1 : c.vezes < 2), t = soma(L, c => c.v), s = soma(q, c => c.v), m = q.length ? Math.max(...q.map(c => c.vezes)) : 0; return DC.card({t:k === '2' ? 'Voltaram a Comprar' : 'Compraram 1 Vez', s:'Desde o Início', r:[['Clientes', fN(q.length)], ['Já Gastaram', `${fM(s)}${t ? ` · ${fP(s / t, 0)} do total` : ''}`], k === '2' && m > 2 && ['Quem Mais Voltou', `${m} vezes`], ['Paradas Há 30 Dias ou Mais', fN(q.filter(c => c.par >= 30).length)]], n:'Compras no mesmo dia contam como uma vez.'}); });

  const lugar = (k, dc) => (el, D, sz) => { const T = D.ck?.[k]; if (!T) return vz(el, 'Carregando…'); if (!T.length) return vz(el, 'Nenhum Lead no Período'); const R = T.slice(0, sz?.h >= 6 ? 12 : 9), mx = Math.max(1, ...R.map(r => r.L)), base = D.A?.conv || 0;
    el.innerHTML = `<div class="pk"><div class="pk-t pk-u"><span>${k === 'uf' ? 'Estado' : 'País'}</span><span>leads</span><span>compram</span></div><div class="uf-l">${R.map(r => { const cv = r.L ? (r.S - (r.D || 0)) / r.L : null; return `<div class="uf-r" data-dc="${dc}:${r.u}"><b>${r.u}</b><span class="uf-b"><i style="width:${r.L / mx * 100}%"></i></span><span class="uf-n">${fN(r.L)}</span><span class="uf-c ${cv > 0 && cv >= base ? 'pos' : ''}">${cv == null ? '—' : fP(cv, 0)}</span></div>`; }).join('')}</div></div>`; };
  W.estados = lugar('uf', 'uf'); W.paises = lugar('countries', 'pa');

  /* até onde dá para pagar em cada passo sem perder dinheiro */
  const limites = D => { const T = D.T, A = D.A; if (!T || !A?.fatA) return []; return [['Clique', T.cl ? D.cpcL : null, T.cl ? A.fatA / T.cl : null, 'cpc'], T.cv ? ['Conversa', T.cpc, A.fatA / T.cv, 'cpconv'] : ['Página Aberta', T.lpv ? T.sp / T.lpv : null, T.lpv ? A.fatA / T.lpv : null, 'cpc'], ['Venda', A.cac, A.tk, 'cpa']].filter(q => q[1] != null && q[2] != null); };
  W.limite = (el, D, sz) => { if (!D.ck) return vz(el, 'Carregando…'); const L = limites(D), A = D.A; if (!L.length) return vz(el, 'Nenhuma Venda de Anúncio no Período'); const s = A.tk - A.cac;
    lado(el, sz, cap('Sobra por Venda', reais(s), `de ${fM(A.tk)} que cada pessoa paga`, sg(s)), `<table class="pk-tb"><tr><th></th><th>Custa</th><th>Pode Custar</th></tr>${L.map(([n, a, b, k]) => `<tr data-dc="rm:${k}"><td>${n}</td><td class="${a > b ? 'neg' : ''}">${fM(a)}</td><td>${fM(b)}</td></tr>`).join('')}</table>`); };

  W.verba = (el, D, sz) => { const m = D.ck?.mix; if (!m || fatos(D).espera) return vz(el, 'Carregando…'); const t = m.ok + m.bad + m.none; if (!t) return vz(el, 'Nenhum Gasto no Período'); const g = [['ok', 'No Lucro', 'g'], ['bad', 'Vendeu, Não se Pagou', 'y'], ['none', 'Não Vendeu', 'r']];
    lado(el, sz, cap('Verba que Deu Lucro', pc(m.ok / t), `${fM(m.ok)} de ${fM(t)}`), `<div class="mxb">${g.map(([k, , c]) => m[k] ? `<i class="${c}" data-dc="mx:${k}" style="width:${(m[k] / t * 100).toFixed(1)}%"></i>` : '').join('')}</div><div class="pk-k">${g.map(([k, n, c]) => `<div data-dc="mx:${k}"><i class="${c}"></i><span>${n}</span><b>${fP(m[k] / t, 0)}</b></div>`).join('')}</div>`, 'pk-m'); };

  /* quanto a oferta depende de poucos criativos */
  W.puxam = (el, D, sz) => { if (!D.ck || fatos(D).espera) return vz(el, 'Carregando…'); const L = fatos(D).cre.filter(c => c.sv > 0).sort((a, b) => b.sv - a.sv), t = soma(L, c => c.sv); if (!t) return vz(el, 'Nenhuma Venda de Criativo no Período'); const n = sz?.h >= 4 ? 5 : 3, T = L.slice(0, n), r = L.slice(n), q = soma(r, c => c.sv), mx = Math.max(T[0].sv, q);
    lado(el, sz, cap('Quem Puxa as Vendas', esc(T[0].l), `${fP(T[0].sv / t, 0)} do que os criativos venderam`), T.map(c => linha('cre:' + esc(c.key), esc(c.l), c.sv / mx, fP(c.sv / t, 0))).join('') + (r.length ? `<div class="pk-l pk-o"><span>Mais ${r.length}</span><em><i style="width:${(q / mx * 100).toFixed(1)}%"></i></em><b>${fP(q / t, 0)}</b></div>` : '')); };

  /* caminho: de cada 100 que chegam num passo, quantos seguem para o outro */
  const caminho = (st, el, D) => { el.__st = st; const mx = Math.max(10, st[0][1]), L = v => v > 0 ? Math.log10(v + 1) / Math.log10(mx + 1) : 0;
    el.innerHTML = `<div class="fn">${st.map(([l, v, k], i) => { const p = i ? st[i - 1][1] : 0; return `<div class="fn-r" data-dc="fn:${i}"><div class="fn-t"><span>${ic(k)}${l}</span><b>${fN(v)}</b></div><div class="fn-bar"><i style="width:${(18 + 82 * L(v)).toFixed(1)}%"></i></div><small>${i ? (p ? fP(v / p, i === 1 ? 2 : 1) + ' seguem' : '') : ''}</small></div>`; }).join('')}</div>`; };
  W.funil = (el, D) => D.T ? caminho([['Impressões', D.T.im, 'eye'], ['Cliques no Link', D.T.cl, 'click'], ['Conversas', D.T.cv, 'chat'], ['Vendas', D.A?.Sa ?? D.T.sn, 'cart']], el, D) : vz(el, D.ck ? 'Nenhum Anúncio no Período' : 'Carregando…');
  W.funilDirect = (el, D) => D.T ? caminho([['Impressões', D.T.im, 'eye'], ['Cliques no Link', D.T.cl, 'click'], ['Vis. de Página', D.T.lpv || 0, 'eye'], ['Initiate Checkout', D.T.ic || 0, 'tag'], ['Vendas', D.A?.Sa ?? D.T.sn, 'cart']], el, D) : vz(el, D.ck ? 'Nenhum Anúncio no Período' : 'Carregando…');

  /* o vídeo segura? quem passa dos 3 s e quem fica até 15 s, com as melhores aberturas */
  W.video = (el, D, sz) => { if (!D.T) return vz(el, D.ck ? 'Nenhum Anúncio no Período' : 'Carregando…'); if (fatos(D).espera) return vz(el, 'Carregando…'); if (!D.T.v3) return vz(el, 'Nenhum Vídeo no Período'); const L = fatos(D).cre.filter(c => c.im >= 500 && c.hook).sort((a, b) => b.hook - a.hook).slice(0, sz?.h >= 5 ? 6 : 4), mx = L[0]?.hook || 1;
    el.innerHTML = `<div class="pk ${sz?.w >= 6 ? 'pk-w' : ''}"><div class="pk-2">${cap('Passam dos 3 s', pc(D.T.hook))}${cap('Ficam até 15 s', pc(D.T.hold))}</div><div class="pk-v">${L.length ? '<p class="pk-n">Melhores Aberturas</p>' + L.map(c => linha('cre:' + esc(c.key), esc(c.l), c.hook / mx, fP(c.hook, 0))).join('') : '<p class="pk-n">Aberturas aparecem com 500 impressões</p>'}</div></div>`;
    el.querySelectorAll('.pk-2>*').forEach((e, i) => e.dataset.dc = i ? 'rm:hold' : 'rm:hook'); };

  /* o que saiu do normal: contra os 14 dias antes do período */
  const NOR = [['cpm', 'CPM', D => D.T?.cpm, 0, 'mais caro', 'mais barato'], ['ctr', 'CTR', D => D.T?.ctr, 1, 'mais cliques', 'menos cliques'], ['cpconv', 'Conversa', D => D.T?.cpc, 0, 'mais cara', 'mais barata'], ['conv', 'Conversão', D => D.A?.conv, 1, 'vende mais', 'vende menos'], ['ticket', 'Valor Pago', D => D.A?.tk, 1, 'pagam mais', 'pagam menos']];
  const normal = D => { const c = window.CR?.cov?.() || {}, a0 = addDays(D.r.start, -14), a = a0 < c.meta ? c.meta : a0, b = addDays(D.r.start, -1); if (!c.meta || daysBetween(a, b) < 2) return null; const m = junto(() => mini(D, a, b)); return {n:daysBetween(a, b) + 1, L:NOR.map(([k, l, f, up, mais, men]) => { const x = f(D), y = f(m), d = x && y ? x / y - 1 : null; return {k, l, x, y, d, bom:d == null ? '' : Math.abs(d) < .15 ? '' : (d > 0) === !!up ? 'pos' : 'neg', t:d == null ? 'sem dado' : Math.abs(d) < .15 ? 'normal' : d > 0 ? mais : men}; })}; };
  W.saude = (el, D, sz) => { if (!D.ck || !D.T) return vz(el, D.ck ? 'Nenhum Anúncio no Período' : 'Carregando…'); const Q = normal(D); if (!Q) return vz(el, 'Escolha um Período Mais Curto para Comparar'); const f = Q.L.filter(q => q.bom === 'neg').length, g = Q.L.filter(q => q.bom === 'pos').length;
    lado(el, sz, cap('Contra o Seu Normal', f ? `${f} ${f > 1 ? 'pioraram' : 'piorou'}` : g ? `${g} ${g > 1 ? 'melhoraram' : 'melhorou'}` : 'Tudo igual', `média dos ${Q.n} dias antes`, f ? 'neg' : g ? 'pos' : ''), Q.L.map(q => `<div class="pk-s" data-dc="nr:${q.k}"><span>${q.l}</span><em><u class="${q.bom}" style="left:${(50 + Math.max(-1, Math.min(1, (q.d || 0))) * 46).toFixed(1)}%"></u></em><b class="${q.bom}">${q.t}</b></div>`).join(''), 'pk-tx'); };
  DC.on('nr', (k, el) => { const D = dDe(el), Q = D && normal(D), q = Q?.L.find(x => x.k === k), m = M[k]; return q ? DC.card({t:m.l, s:D.per, r:[['Agora', num(m, q.x)], [`Média dos ${Q.n} Dias Antes`, num(m, q.y)], q.d != null && ['Diferença', `${q.d > 0 ? '+' : ''}${fP(q.d, 0)}`, q.bom]], n:'Até 15% de diferença conta como normal.'}) : ''; });

  /* quanto rende um criativo em cada semana de vida */
  W.idade = (el, D, sz) => { const I = D.ck && window.CR?.idades?.(S.ui.offer); if (!I) return vz(el, 'Carregando…'); const C = I.curva.slice(0, 6).filter(c => c.q >= 3 && c.sp >= 30 && c.roi != null); if (C.length < 2) return vz(el, 'Aparece com 3 Criativos de 2 Semanas'); el.__cv = C; const mx = Math.max(1.2, ...C.map(c => c.roi)), b = C.reduce((a, c, i) => c.roi > C[a].roi ? i : a, 0);
    lado(el, sz, cap('Criativo Rende Mais na', `${b + 1}ª<i> semana</i>`, `ROI ${fX(C[b].roi)} por semana de vida`), `<div class="pk-i"><s style="bottom:calc(20px + (100% - 38px) * ${(1 / mx).toFixed(3)})"></s>${C.map((c, i) => `<div data-dc="id:${i}" class="${i === b ? 'tp' : ''} ${c.roi < 1 ? 'ng' : ''}"><em>${c.roi.toFixed(1).replace('.', ',')}</em><i style="height:calc((100% - 38px) * ${(c.roi / mx).toFixed(3)})"></i><span>${i + 1}ª</span></div>`).join('')}</div>`); };
  DC.on('id', (i, el) => { let e = el; while (e && !e.__cv) e = e.parentElement; const c = e?.__cv[i]; return c ? DC.card({t:`${+i + 1}ª Semana de Vida`, s:'Desde o Início', r:[['Lucro', fM(c.lu), sg(c.lu)], ['Gasto', fM(c.sp)], ['Vendas', fN(c.sn)], ['Criativos', fN(c.q)]], n:'Conta só os dias em que o criativo gastou. A linha marca o empate.'}) : ''; });

  /* que tipo de abertura dá lucro */
  W.gancho = (el, D, sz) => { const G = D.ck && window.CR?.ganchos?.(); if (!D.ck || fatos(D).espera) return vz(el, 'Carregando…'); if (!G) return vz(el, 'Escolha uma Oferta'); const L = G.R.filter(r => r.t && r.sp > 0).sort((a, b) => b.lu - a.lu).slice(0, Math.max(3, Math.floor(((sz?.h || 4) * 84 - 70) / 40))); if (!L.length) return vz(el, 'Nenhum Gancho no Período'); const mx = Math.max(1, ...L.map(r => Math.abs(r.lu))); el.__gn = L;
    el.innerHTML = `<div class="pk"><div class="pk-t"><span>Gancho que Mais Vende</span><span>lucro</span></div><div class="pk-h">${L.map((r, i) => `<div data-dc="gn:${i}"><span>${esc(r.t)}</span><b class="${sg(r.lu)}">${rs(Math.round(r.lu))}</b><em><i class="${r.lu < 0 ? 'neg' : ''}" style="width:${Math.max(1.5, Math.abs(r.lu) / mx * 100).toFixed(1)}%"></i></em></div>`).join('')}</div></div>`; };
  DC.on('gn', (i, el) => { let e = el; while (e && !e.__gn) e = e.parentElement; const r = e?.__gn[i], D = dDe(el); return r ? DC.card({t:esc(r.t), s:D?.per || '', r:[['Gasto', fM(r.sp)], ['ROI', r.roi != null ? fX(r.roi) : ''], ['Vendas', fN(r.sn)], ['Criativos no Lucro', `${r.bom} de ${r.test} testados`], ['Quem Mais Vendeu', esc(curto(r.top))]]}) : ''; });

  /* ---------- catálogo: cada lateral tem 6 colunas (3 = metade, 6 = a lateral inteira) e linha de 84px. q = a pergunta que ela responde; so = só nesse tipo de oferta ---------- */
  /* ---------- os de sempre dele, de volta (29/12), e gráficos de tipos diferentes: pouco texto, um desenho por bloco ---------- */
  /* 14 dias de qualquer métrica, pela mesma conta da tela. Guarda 1 minuto: três blocos usam os mesmos dias */
  const QZ = {k:'', at:0, L:null}, quinze = D => { const k = S.ui.offer + today(); if (QZ.k !== k || Date.now() - QZ.at > 6e4 || !QZ.L.some(x => x.vivo)) Object.assign(QZ, {k, at:Date.now(), L:junto(() => Array.from({length:14}, (_, i) => { const d = addDays(today(), i - 13); return mini(D, d, d); }))}); return QZ.L; };
  const traco = V => { const L = V.map(v => v == null || !isFinite(v) ? null : v), T = L.filter(v => v != null); if (T.length < 3) return '<svg class="pk-sp"></svg>'; const a = Math.min(...T), g = Math.max(...T) - a || 1, X = i => (i / (L.length - 1) * 100).toFixed(1), Y = v => (92 - (v - a) / g * 84).toFixed(1); let p = '', on = 0; L.forEach((v, i) => { if (v == null){ on = 0; return; } p += (on ? 'L' : 'M') + X(i) + ' ' + Y(v); on = 1; }); return `<svg class="pk-sp" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${p}"/></svg>`; };
  const quatro = ms => (el, D, sz) => { if (!D.ck) return vz(el, 'Carregando…'); const Z = quinze(D);
    el.innerHTML = `<div class="pk pk-4 ${sz?.w >= 6 ? 'pk-4w' : ''}">${ms.map(k => { const m = M[k], v = m.v(D); return `<div data-dc="rm:${k}"><span>${m.l}</span><b>${m.txt ? m.txt(D) : v == null || !isFinite(v) ? '—' : m.f === 'm' ? reais(v) : num(m, v).replace(/(%|x)$/, '<i>$1</i>')}</b>${dl(v, m.p?.(D), m.good) || '<span class="dl">&nbsp;</span>'}${traco(Z.map(x => m.v(x)))}</div>`; }).join('')}</div>`; };
  W.trafego = quatro(['ctr', 'cpm', 'cpc', 'cpconv']); W.numVendas = quatro(['vendas', 'leads', 'ticket', 'cliques']); W.custo = quatro(['cpa', 'cpl', 'conv', 'leadsVenda']);
  W.trafegoDir = quatro(['ctr', 'cpm', 'cpc', 'c2lpv']); W.numDir = quatro(['vendas', 'ticket', 'lpv', 'ic']); W.custoDir = quatro(['cpa', 'cpic', 'gasto', 'roas']);

  /* relógio: as 24 horas em volta, como ele usava */
  W.relogio = (el, D, sz) => { const H = D.ck?.hours; if (!H) return vz(el, 'Carregando…'); const tot = soma(H, h => h.n); if (!tot) return vz(el, 'Nenhuma Venda no Período'); const mx = Math.max(...H.map(h => h.n)), P = (r, a) => `${(100 + r * Math.cos(a)).toFixed(1)} ${(100 + r * Math.sin(a)).toFixed(1)}`, A = i => i / 24 * Math.PI * 2 - Math.PI / 2;
    const g = `<svg class="pk-r" viewBox="0 0 200 200">${H.map((h, i) => { const a = A(i + .5), r = h.n ? 52 + h.n / mx * 32 : 48; return `<g data-dc="hr:${i}" data-dc-lado><path class="z" d="M${P(44, A(i))} L${P(88, A(i))} A88 88 0 0 1 ${P(88, A(i + 1))} L${P(44, A(i + 1))} A44 44 0 0 0 ${P(44, A(i))}Z"/><path class="${h.n === mx ? 'tp' : h.n ? 'on' : ''}" d="M${P(46, a)} L${P(r, a)}"/></g>`; }).join('')}${[0, 6, 12, 18].map(i => { const [x, y] = P(94, A(i)).split(' '); return `<text x="${x}" y="${+y + 3}">${i}h</text>`; }).join('')}<text class="n" x="100" y="106">${fN(tot)}</text><text x="100" y="121">vendas</text></svg>`, i = H.findIndex(h => h.n === mx);
    if (sz?.w >= 6) lado(el, sz, cap('Melhor Hora', `${i}h`, `${pl(mx, 'venda', 'vendas')} até ${i + 1}h`), g); else el.innerHTML = `<div class="pk">${g}</div>`; };

  /* calendário: 5 semanas, verde no lucro, vermelho no prejuízo, mais forte quanto maior */
  W.calendario = (el, D, sz) => { const t = today(), Q = window.CR?.dias?.(S.ui.offer), B = Q ? null : Object.fromEntries(byDay(D.list).map(d => [d.date, d.l])), ini = addDays(t, -((parseISO(t).getDay() + 6) % 7) - 28), falta = new Set(Q?.falta || []);
    const L = Array.from({length:35}, (_, i) => { const d = addDays(ini, i), v = Q ? (Q.F[d] == null && Q.G[d] == null || falta.has(d) ? null : (Q.F[d] || 0) - (Q.G[d] || 0)) : B[d] ?? null; return {d, v:d > t ? null : v}; }), V = L.filter(x => x.v != null); if (V.length < 2) return vz(el, 'Aparece com 2 Dias de Resultado'); const mx = Math.max(1, ...V.map(x => Math.abs(x.v))), b = V.reduce((a, x) => x.v > a.v ? x : a);
    lado(el, sz, cap('Melhor Dia', reais(b.v), `${sem(b.d)}, ${brShort(b.d)}, em 5 semanas`, sg(b.v)), `<div class="pk-cl">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}${L.map(x => `<i ${x.d <= t ? `data-dc="dia:${x.d}"` : ''} class="${x.d === t ? 'dh' : ''} ${x.d > t ? 'ft' : x.v == null ? '' : x.v < 0 ? 'ng' : 14 + x.v / mx * 74 > 45 ? 'ps cl' : 'ps'}" style="--f:${x.v == null ? 0 : (14 + Math.abs(x.v) / mx * 74).toFixed(0)}%">${+x.d.slice(8)}</i>`).join('')}</div>`); };

  const mesNm = d => (m => m[0].toUpperCase() + m.slice(1))(parseISO(d).toLocaleDateString('pt-BR', {month:'long'}));
  /* arco: quanto já andou de um total */
  const arco = (el, dc, f, l, v, s, c = '', tom = '') => { el.innerHTML = `<div class="pk pk-a" data-dc="${dc}"><svg viewBox="0 0 200 106"><path class="b" d="M12 98 A88 88 0 0 1 188 98" pathLength="100"/>${f > 0 ? `<path class="f ${tom}" d="M12 98 A88 88 0 0 1 188 98" pathLength="100" stroke-dasharray="${(Math.min(1, f) * 100).toFixed(1)} 200"/>` : ''}</svg>${cap(l, v, s, c)}</div>`; };
  W.previsao = (el, D, sz) => { const p = D.pj; if (!p) return vz(el, D.ck ? 'Sem Resultado Neste Mês' : 'Carregando…'); arco(el, 'rm:proj', p.v > 0 ? Math.max(0, p.ate / p.v) : 0, sz?.h < 3 ? 'Deve Fechar em' : `${mesNm(today())} Deve Fechar em`, reais(Math.round(p.v)), `${rs(Math.round(p.ate))} até agora`, sg(p.v)); };
  W.cansaco = (el, D) => { const f = D.T?.freq; if (!f) return vz(el, D.ck ? 'Nenhum Anúncio no Período' : 'Carregando…'); arco(el, 'rm:freq', (f - 1) / 2, 'Cada Pessoa Viu', `${f.toFixed(2).replace('.', ',')}<i> ${f < 2 ? 'vez' : 'vezes'}</i>`, f < 1.5 ? 'público descansado' : f < 2.2 ? 'começando a repetir' : 'público cansado', '', f < 1.5 ? 'pos' : f < 2.2 ? 'at' : 'neg'); };

  /* cada bolinha é um criativo: para a direita gastou mais, para cima lucrou mais, maior vendeu mais. Raiz na escala, para o gigante não espremer os outros */
  W.mapa = (el, D) => { if (!D.ck || fatos(D).espera) return vz(el, 'Carregando…'); const L = fatos(D).cre.filter(c => c.sp > 0).map(c => ({...c, lu:c.sv - c.sp})); if (L.length < 3) return vz(el, 'Aparece com 3 Criativos no Período'); const R = v => Math.sign(v) * Math.sqrt(Math.abs(v)), mx = Math.max(...L.map(c => c.sp)), hi = Math.max(0, ...L.map(c => R(c.lu))), lo = Math.min(0, ...L.map(c => R(c.lu))), g = hi - lo || 1, Y = v => (R(v) - lo) / g * 100, sn = Math.max(1, ...L.map(c => c.sn || 0)), top = [...L].sort((a, b) => b.lu - a.lu).slice(0, 3), ok = L.filter(c => c.lu > 0).length;
    el.innerHTML = `<div class="pk"><div class="pk-t"><span>Mapa dos Criativos</span><span>${ok} de ${L.length} no lucro</span></div><div class="pk-mp"><s style="bottom:${Y(0).toFixed(1)}%"></s>${L.sort((a, b) => (b.sn || 0) - (a.sn || 0)).map(c => { const z = 7 + Math.sqrt((c.sn || 0) / sn) * 17; return `<button type="button" data-rsgo="${esc(c.key)}" data-dc="cre:${esc(c.key)}" aria-label="${esc(curto(c.l))}" class="${c.lu < 0 ? 'ng' : 'ps'}" style="left:${(Math.sqrt(c.sp / mx) * 100).toFixed(1)}%;bottom:${Y(c.lu).toFixed(1)}%;width:${z.toFixed(0)}px;height:${z.toFixed(0)}px"></button>`; }).join('')}${top[0].lu > 0 ? `<em style="left:${(Math.sqrt(top[0].sp / mx) * 100).toFixed(1)}%;bottom:${Y(top[0].lu).toFixed(1)}%" class="${top[0].sp > mx * .4 ? 'e' : ''}">${esc(curto(top[0].l))}</em>` : ''}</div><div class="pk-x"><span>gastou pouco</span><span>gastou muito</span></div></div>`; };

  /* em que dia e hora o dinheiro entra: as mesmas 8 semanas fechadas dos Melhores Dias, que só mudam na segunda. O destaque é a faixa de 3 horas mais forte da semana toda: uma hora só de um dia só tem poucas vendas e trocava todo dia */
  const calDe = () => { const z = (parseISO(today()).getDay() + 6) % 7; return [addDays(today(), -z - 56), addDays(today(), -z - 1)]; };
  const CAL = {k:'', at:0, Q:null}, calor = () => { const k = S.ui.offer + today(); if (CAL.k !== k || Date.now() - CAL.at > 6e4 || !CAL.Q?.n){ const V = calDe() && window.CR?.salesList?.(...calDe(), S.ui.offer); if (!V) return null; const G = Array.from({length:7}, () => Array.from({length:24}, () => ({n:0, v:0}))); V.forEach(x => { const c = G[(parseISO(x.d).getDay() + 6) % 7][x.h]; if (c){ c.n++; c.v += x.v; } }); Object.assign(CAL, {k, at:Date.now(), Q:{G, n:V.length}}); } return CAL.Q; }, SD = [1, 2, 3, 4, 5, 6, 0];
  W.calor = (el, D, sz) => { const Q = D.ck && calor(); if (!Q) return vz(el, 'Carregando…'); if (Q.n < 20) return vz(el, 'Aparece com 20 Vendas em 8 Semanas'); const mx = Math.max(1, ...Q.G.flat().map(c => c.n)), H = Array.from({length:24}, (_, h) => Q.G.reduce((a, l) => a + l[h].n, 0)), F3 = H.slice(0, 22).map((_, h) => H[h] + H[h + 1] + H[h + 2]), b = F3.indexOf(Math.max(...F3)), [c0, c1] = calDe();
    lado(el, sz, cap('Vende Mais', `${b}h às ${b + 3}h`, `${fP(F3[b] / Q.n, 0)} das vendas, ${brShort(c0)} a ${brShort(c1)}`), `<div class="pk-ca">${Q.G.map((l, i) => `<span>${DIAS[SD[i]].slice(0, 3)}</span>${l.map((c, h) => `<i data-dc="ca:${i}-${h}" style="--f:${c.n ? (12 + c.n / mx * 78).toFixed(0) : 4}%"></i>`).join('')}`).join('')}</div><div class="pk-x pk-xc"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>24h</span></div>`); };
  DC.on('ca', k => { const Q = calor(), [i, h] = k.split('-').map(Number), c = Q?.G[i]?.[h]; return c ? DC.card({t:`${DIAS[SD[i]]}, ${h}h às ${(h + 1) % 24}h`, s:'8 Semanas Fechadas', r:[['Vendas', fN(c.n)], c.n && ['Faturamento', fM(c.v)], c.n && ['Do Total', fP(c.n / Q.n, 1)]], n:c.n ? '' : 'Nenhuma venda neste horário.'}) : ''; });

  const CAT = {
    ritmo:{n:'Ritmo de Hoje', q:'Hoje está vendendo mais ou menos que o normal?', sizes:[[6, 3], [6, 4], [6, 2], [3, 4], [3, 3]], render:W.ritmo},
    limite:{n:'Sobra por Venda', q:'Até quanto dá para pagar sem perder dinheiro?', sizes:[[3, 4], [3, 5], [6, 3], [6, 4]], render:W.limite},
    saude:{n:'Contra o Seu Normal', q:'O que mudou nos anúncios?', sizes:[[3, 4], [3, 5], [6, 3], [6, 4]], render:W.saude},
    funil:{n:'Caminho até a Venda', q:'Em que passo as pessoas param?', sizes:[[6, 4], [6, 5], [3, 5], [3, 6]], render:W.funil, so:'x1'},
    funilDirect:{n:'Caminho até a Venda', q:'Em que passo as pessoas param?', sizes:[[6, 5], [6, 6], [3, 6]], render:W.funilDirect, so:'dir'},
    video:{n:'O Vídeo Segura?', q:'Quem para para ver e quais aberturas funcionam?', sizes:[[3, 4], [3, 5], [6, 3], [6, 4]], render:W.video},
    puxam:{n:'Quem Puxa as Vendas', q:'Quanto você depende de poucos criativos?', sizes:[[3, 4], [3, 5], [6, 3], [6, 4]], render:W.puxam},
    verba:{n:'Verba que Deu Lucro', q:'Quanto do gasto está valendo a pena?', sizes:[[3, 4], [3, 3], [3, 5], [6, 3]], render:W.verba},
    idade:{n:'Vida do Criativo', q:'Em que semana ele rende mais e quando cansa?', sizes:[[3, 4], [3, 3], [3, 5], [6, 3], [6, 4]], render:W.idade},
    gancho:{n:'Gancho que Mais Vende', q:'Que tipo de abertura dá lucro?', sizes:[[6, 4], [6, 5], [3, 5], [3, 6]], render:W.gancho},
    vendas:{n:'Últimas Vendas', q:'Quem acabou de comprar e quanto demorou?', sizes:[[3, 5], [3, 3], [3, 4], [3, 6], [6, 3], [6, 4]], render:W.vendas},
    estados:{n:'Estados', q:'De onde vêm e onde mais compram?', sizes:[[3, 5], [3, 3], [3, 4], [3, 6], [6, 4]], render:W.estados, so:'x1'},
    paises:{n:'Países', q:'De onde vêm e onde mais compram?', sizes:[[3, 5], [3, 3], [3, 4], [6, 4]], render:W.paises, so:'dir'},
    horas:{n:'Hora que Mais Vende', q:'Em que horas do dia o dinheiro entra?', sizes:[[6, 3], [6, 4], [6, 2], [3, 4], [3, 3]], render:W.horas},
    tempo:{n:'Tempo até Comprar', q:'Quanto demora do primeiro oi até pagar?', sizes:[[3, 4], [3, 5], [6, 3]], render:W.tempo},
    valores:{n:'Valor que Mais Pagam', q:'Quanto cada pessoa escolhe pagar?', sizes:[[3, 4], [3, 5], [6, 3]], render:W.valores},
    voltam:{n:'Voltaram a Comprar', q:'Quantas clientes compram de novo e quanto valem?', sizes:[[3, 4], [3, 3], [6, 3]], render:W.voltam},
    trafego:{n:'Tráfego', q:'CTR, CPM, CPC e custo da conversa', sizes:[[3, 4], [3, 3], [3, 5], [6, 2], [6, 3]], render:W.trafego, so:'x1'},
    trafegoDir:{n:'Tráfego', q:'CTR, CPM, CPC e quem abre a página', sizes:[[3, 4], [3, 3], [3, 5], [6, 2], [6, 3]], render:W.trafegoDir, so:'dir'},
    numVendas:{n:'Vendas e Leads', q:'Vendas, leads, ticket e cliques', sizes:[[3, 4], [3, 3], [3, 5], [6, 2], [6, 3]], render:W.numVendas, so:'x1'},
    numDir:{n:'Vendas e Página', q:'Vendas, ticket, páginas e checkouts', sizes:[[3, 4], [3, 3], [3, 5], [6, 2], [6, 3]], render:W.numDir, so:'dir'},
    custo:{n:'Custo e Conversão', q:'CPA, custo por lead e conversão', sizes:[[3, 4], [3, 3], [3, 5], [6, 2], [6, 3]], render:W.custo, so:'x1'},
    custoDir:{n:'Custo e Retorno', q:'CPA, custo do checkout, gasto e ROAS', sizes:[[3, 4], [3, 3], [3, 5], [6, 2], [6, 3]], render:W.custoDir, so:'dir'},
    relogio:{n:'Relógio de Vendas', q:'As 24 horas do dia em volta', sizes:[[3, 4], [3, 3], [3, 5], [6, 3], [6, 4]], render:W.relogio},
    calendario:{n:'Calendário de Lucro', q:'Cada dia no verde ou no vermelho', sizes:[[3, 4], [3, 5], [6, 3], [6, 4]], render:W.calendario},
    previsao:{n:'Previsão do Mês', q:'Quanto já andou do que deve fechar', sizes:[[3, 3], [3, 2], [3, 4], [6, 2], [6, 3], [6, 4]], render:W.previsao},
    calor:{n:'Mapa de Calor', q:'Em que dia e hora mais vende', sizes:[[6, 3], [6, 4], [3, 4], [3, 3]], render:W.calor},
    mapa:{n:'Mapa dos Criativos', q:'Quem gasta e quem lucra, de relance', sizes:[[6, 4], [6, 3], [6, 5], [3, 4], [3, 3]], render:W.mapa},
    cansaco:{n:'Público Cansado?', q:'Quantas vezes a mesma pessoa viu', sizes:[[3, 3], [3, 2], [3, 4], [6, 2], [6, 3], [6, 4]], render:W.cansaco},
  };
  const DEFAULT = {
    l:[{t:'ritmo', w:6, h:3}, {t:'limite', w:3, h:4}, {t:'saude', w:3, h:4}, {t:'funil', w:6, h:4}, {t:'video', w:3, h:4}, {t:'puxam', w:3, h:4}, {t:'gancho', w:6, h:4}],
    r:[{t:'vendas', w:3, h:5}, {t:'estados', w:3, h:5}, {t:'horas', w:6, h:3}, {t:'tempo', w:3, h:4}, {t:'valores', w:3, h:4}, {t:'verba', w:3, h:4}, {t:'idade', w:3, h:4}, {t:'voltam', w:6, h:3}],
  };
  const DEFAULT_DIR = {l:DEFAULT.l.map(i => i.t === 'funil' ? {t:'funilDirect', w:6, h:5} : i), r:DEFAULT.r.map(i => i.t === 'estados' ? {...i, t:'paises'} : i)};
  /* encaixe: o conteúdo se adapta ao tamanho do widget (nunca transborda) */
  const ROWS = '.uf-r,.fd-r,.pk-h>div';
  /* vários de uma vez: primeiro escreve, depois mede todos, depois esconde. Medir um por um refazia a página inteira a cada widget (1 a 2 s na troca de período, 29/12) */
  function fitAll(L){ const R = L.map(b => { if (!b.__ro && window.ResizeObserver) (b.__ro = new ResizeObserver(() => fitAll([b]))).observe(b); const l = [...b.querySelectorAll(ROWS)]; l.forEach(x => { if (x.style.display) x.style.display = ''; }); return [b, l]; });
    const some = []; for (const [b, l] of R){ if (l.length < 2 || !b.clientHeight) continue; const lim = b.getBoundingClientRect().bottom - 12; for (let i = l.length - 1; i > 0 && l[i].getBoundingClientRect().bottom > lim; i--) some.push(l[i]); } some.forEach(x => { x.style.display = 'none'; }); }
  const fit = b => fitAll([b]);
  /* ---------- feed do meio (29/12): números, gráfico e relatórios, sem nenhum card. Card é só das laterais (wg.js) ---------- */
  let Q = null; /* Q: dias da oferta aberta, contas em feed.js */
  const poe = (id, h) => { const e = parte(id); if (e && e.__h !== h){ e.__h = h; e.innerHTML = h; } };
  const fT = (t, s = '') => `<div class="fe-h"><h3>${t}</h3>${s ? `<span>${s}</span>` : ''}</div>`;
  const v0 = (v, sin) => v == null || !isFinite(v) ? '—' : (v < 0 ? '−' : sin && v > 0 ? '+' : '') + 'R$ ' + Math.round(Math.abs(v)).toLocaleString('pt-BR');
  const valor = v => v == null ? '<b>—</b>' : `<b class="${sg(v)}">${fM(v)}</b>`;
  function feed(D){
    const host = document.getElementById('feed'); if (!host) return; host.__D = D;
    if (!host.firstChild) host.innerHTML = '<div id="feN"></div><div id="feG"></div>'; FE.monta(host);
    W.group(document.getElementById('feN'), D, 'M', {ms:['lucro', 'fat', 'inv', 'roi']}); W.chart(document.getElementById('feG'), D);
    destaques(D); criativosF(D); dias();
  }
  /* cada parte do feed (partes.js) e a função que a desenha aqui */
  const PT = {destaques:'feD', criativos:'feC', periodos:'feP', mes:'feM', sete:'feU', semana:'feS'}, parte = id => window.FE?.alvo(Object.keys(PT).find(k => PT[k] === id));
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
    const x = D.ck && fatos(D); if (!x){ poe('feC', fT('Criativos', D.per) + '<p class="fe-w">Carregando…</p>'); return; }
    const L = x.cre.filter(c => c.sp > 0 || c.sn), bom = L.filter(c => c.lu > 0).sort((a, b) => b.lu - a.lu), ruim = L.filter(c => c.lu < 0).sort((a, b) => a.lu - b.lu), mx = Math.max(1, ...L.map(c => Math.abs(c.lu)));
    const col = (t, q, c) => `<div><h4>${t}<span>${q.length}</span></h4>${q.slice(0, 6).map(k => `<button type="button" class="fe-c" data-rsgo="${esc(k.key)}" data-dc="cre:${esc(k.key)}"><span>${esc(k.l)}</span><i><u class="${c}" style="width:${Math.max(3, Math.abs(k.lu) / mx * 100).toFixed(1)}%"></u></i><b class="${c}">${fM(k.lu)}</b></button>`).join('') || '<p class="fe-w">Nenhum</p>'}</div>`;
    poe('feC', L.length ? fT('Criativos', D.per) + `<div class="fe-2">${col('No Lucro', bom, 'pos')}${col('No Prejuízo', ruim, 'neg')}</div>` : fT('Criativos', D.per) + '<p class="fe-w">Nada no Período</p>');
  }
  /* o que costuma entrar e gastar depois desta hora: vendas pela média de 14 dias, gasto pela parte que ontem ainda faltava */
  function restoDia(q, t, pa){
    const a = addDays(t, -14), y = addDays(t, -1), V = window.CR?.salesList?.(a, y, S.ui.offer), fo = new Set(q.falta || []); if (!V) return null;
    const ag = new Date(), m = ag.getHours() * 60 + ag.getMinutes(); let n = 0; for (let d = a; d <= y; d = addDays(d, 1)) if (!fo.has(d) && (q.G[d] || q.F[d])) n++; if (!n) return null;
    const gy = q.G[y] || 0; return {f:V.reduce((s, x) => s + (!fo.has(x.d) && x.h * 60 + x.m > m ? x.v : 0), 0) / n, g:gy && pa.inv != null ? Math.min(1, Math.max(0, 1 - pa.inv / gy)) : 1 - m / 1440};
  }
  /* partes que não seguem o filtro de período: vêm do histórico de dias */
  function dias(){
    const host = document.getElementById('feed'); if (!document.getElementById('feB') || !window.FEED) return;
    const q = window.CR?.dias?.(S.ui.offer), t = today(), st = q && window.CR?.sameTimePrev?.(S.ui.offer); Q = q ? FEED.conta(q, t, st && !st.loading && st.pa ? restoDia(q, t, st.pa) : null) : null;
    if (!Q){ poe('feP', fT('Hoje, Semana e Mês') + '<p class="fe-w">Carregando…</p>'); ['feM', 'feU', 'feS'].forEach(i => poe(i, '')); if (host.__D) FE.desenha(host.__D); return; }
    const C3 = [Q.hoje, Q.sem, Q.mes], ln = (r, f, k = '') => `<tr class="${k}"><th>${r}</th>${C3.map((c, i) => `<td>${f(c, i)}</td>`).join('')}</tr>`, MES = d => { const s = parseISO(d).toLocaleDateString('pt-BR', {month:'long'}); return s[0].toUpperCase() + s.slice(1); };
    poe('feP', fT('Hoje, Semana e Mês') + `<table class="fe-t"><thead><tr><th></th><th>Hoje<small>${brShort(t)}</small></th><th>Esta Semana<small>desde ${brShort(Q.sem.de)}</small></th><th>${MES(t)}<small>dia ${+t.slice(8)} de ${Q.mes.dim}</small></th></tr></thead><tbody>
      ${ln('Lucro', c => valor(c.l), 'fe-l')}${ln('Faturamento', c => fM(c.f))}${ln('Investido', c => fM(c.i))}${ln('ROI', c => c.roi == null ? '—' : fX(c.roi))}${ln('Vendas', c => fN(c.n))}
      ${ln('Deve Fechar em', c => valor(c.proj), 'fe-p')}${ln('O Anterior Fechou em', (c, i) => `${valor(c.ant)}<small>${['ontem', 'semana passada', MES(Q.antes[0].d).toLowerCase()][i]}</small>`)}</tbody></table>
      <p class="fe-n">Hoje: o que já entrou mais o resto de um dia comum, pela média de 14 dias. Semana e mês: a média por dia no que falta.${Q.mes.falta ? ` ${Q.mes.falta === 1 ? 'Falta 1 dia' : `Faltam ${Q.mes.falta} dias`} de gasto para ler.` : ''}</p>`);
    mesG(MES);
    poe('feU', fT('Últimos 7 Dias') + `<table class="fe-t fe-u"><thead><tr><th>Dia</th><th>Investido</th><th>Faturamento</th><th>Lucro</th><th>ROI</th><th>Vendas</th></tr></thead><tbody>${Q.ult.map(d => `<tr data-dc="fd:${d.d}"><th>${d.d === t ? 'Hoje' : Dc[parseISO(d.d).getDay()]}<small>${brShort(d.d)}</small></th>${d.falta ? '<td colspan="5">Ainda não lido</td>' : `<td>${fM(d.i)}</td><td>${fM(d.f)}</td><td>${valor(d.l)}</td><td>${d.roi == null ? '—' : fX(d.roi)}</td><td>${fN(d.n)}</td>`}</tr>`).join('')}</tbody></table>`);
    const s = parte('feS'); if (s){ if (!s.querySelector('.fe-sm')){ s.innerHTML = fT('Melhores Dias da Semana', 'Lucro de um Dia Comum') + '<div class="fe-sm"></div>'; s.__h = null; } W.semana(s.querySelector('.fe-sm'), {}); }
    if (host.__D) FE.desenha(host.__D);
  }
  /* mês somado dia a dia, com o caminho até o fim e o mês passado de fundo */
  function mesG(MES){
    const el = parte('feM'); if (!el || !Q) return; const m = Q.mes, w = Math.round(el.clientWidth), t = today(); if (!w) return; /* tela fechada não tem medida; ao abrir o Resumo desenha de novo */
    const H = 210, l = 64, r = 8, top = 12, b = 26, n = Math.max(m.dim, Q.antes.length), a = Q.mes.ant == null ? [] : Q.antes, fim = m.proj, k = Q.cur.length, vs = [0, ...Q.cur.map(q => q.ac), ...a.map(q => q.ac), ...(fim == null ? [] : [fim])], mx = Math.max(...vs), mn = Math.min(...vs), rg = mx - mn || 1;
    const X = d => +(l + (d - 1) / (n - 1) * (w - l - r)).toFixed(1), Y = v => +(top + (mx - v) / rg * (H - top - b)).toFixed(1), ln = L => L.map((q, i) => (i ? 'L' : 'M') + X(i + 1) + ' ' + Y(q.ac)).join('');
    const ult = Q.cur[k - 1], dl0 = [1, 5, 10, 15, 20, 25, m.dim], lg = (w - l - r) / (n - 1);
    poe('feM', fT(`${MES(t)}<span class="fe-so"> Somado Dia a Dia</span>`, `<i class="fe-k"></i>${MES(t)}${fim != null && k < m.dim ? '<i class="fe-k fe-kp"></i>Projeção' : ''}${a.length ? `<i class="fe-k fe-ka"></i>${MES(a[0].d)}` : ''}`) + `<svg class="fe-g" width="${w}" height="${H}" viewBox="0 0 ${w} ${H}">
      ${[mx, (mx + mn) / 2, mn].map(v => `<line x1="${l}" x2="${w - r}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${l - 12}" y="${Y(v) + 4}" text-anchor="end">${v0(v)}</text>`).join('')}
      ${dl0.map(d => `<text x="${X(d)}" y="${H - 5}" text-anchor="middle">${d}</text>`).join('')}
      ${a.length ? `<path class="fe-pa" d="${ln(a)}"/>` : ''}<path class="fe-pc" d="${ln(Q.cur)}"/>${fim != null && k < m.dim ? `<path class="fe-pp" d="M${X(k)} ${Y(ult.ac)}L${X(m.dim)} ${Y(fim)}"/><circle class="fe-po" cx="${X(m.dim)}" cy="${Y(fim)}" r="3.5"/>` : ''}<circle class="fe-pd" cx="${X(k)}" cy="${Y(ult.ac)}" r="3.5"/>
      ${Q.cur.map((q, i) => `<rect data-dc="fd:${q.d}" x="${(X(i + 1) - lg / 2).toFixed(1)}" y="0" width="${lg.toFixed(1)}" height="${H - b}"/>`).join('')}</svg>`);
  }
  let fzT; addEventListener('resize', () => { clearTimeout(fzT); fzT = setTimeout(() => { if (Q) dias(); }, 200); });
  DC.on('fd', d => { const q = Q && [...Q.cur, ...Q.ult].find(x => x.d === d); if (!q) return ''; const c = window.CR?.creDia?.(d), ac = Q.cur.find(x => x.d === d);
    return DC.card({t:d === today() ? 'Hoje' : brShort(d), s:sem(d), r:q.falta ? [] : [['Lucro', fM(q.l), sg(q.l)], ['Faturamento', fM(q.f)], ['Investido', fM(q.i)], ['ROI', q.roi == null ? '' : fX(q.roi)], ['Vendas', fN(q.n)], ac && ['Somado no Mês', fM(ac.ac), sg(ac.ac)], c && ['Criativo que Puxou', `${esc(c.l)} · ${pl(c.n, 'venda', 'vendas')}`]], n:q.falta ? 'O gasto deste dia ainda não foi lido.' : d === today() ? 'Dia em andamento.' : ''}); });

  window.RZ = {feed, fatos, Q:() => Q, h:{fT, fM, fX, fN, v0, sg, pl}, semana:() => { document.querySelectorAll('[data-sem]').forEach(e => { if (!e.__sem) W.semana(e, e.__D); }); dias(); }, dias, fit, fitAll, buildD, W, M, CAT, DEFAULT, DEFAULT_DIR, ic, esc};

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
