/* Resumo · camada de dados + registro de métricas + widgets (renderizadores).
   Um cálculo por render (buildD) → todos os widgets leem o mesmo objeto D → mesmo número em todo lugar.
   Fontes: planilha/lançamentos (globais do index) + Meta/Leona via window.CR.ck(). Só leitura. */
(() => {
  /* ---------- formatos ---------- */
  const fN = n => n == null || !isFinite(n) ? '—' : Math.round(n).toLocaleString('pt-BR');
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
  const tip = (title, rows = [], note = '') => esc(`<div class="tp-t">${title}</div>` +
    rows.filter(Boolean).map(([k, l, v, t]) => `<div class="tp-r ${t || ''}">${k ? ic(k, 13) : '<i></i>'}<span>${l}</span><b>${v}</b></div>`).join('') + (note ? `<div class="tp-n">${note}</div>` : ''));
  /* anterior zerado existe, só não dá para calcular a variação */
  const semAnt = p => `<span class="dl">${p === 0 ? 'Antes Era Zero' : 'Sem Período Anterior'}</span>`;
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
    const m0 = t.slice(0, 8) + '01', md = byDay(inRange(list, {start:m0, end:t})), dim = new Date(+t.slice(0, 4), +t.slice(5, 7), 0).getDate();
    const off = S.ui.offer === 'all' ? null : S.offers.find(o => o.id === S.ui.offer);
    return {
      r, list, cur, a, pa, days, nd:days.length, pos:days.filter(d => d.l > 0).length, ck, X, A:X?.A || null, B:X?.B || null, T:X?.Ta && X.Ta.im ? X.Ta : null, Tb:X?.Tb && X.Tb.im ? X.Tb : null, cpcL:X?.cpcL ?? null,
      prevLabel: st && !st.loading ? st.label : 'Período Anterior',
      best:days.length ? days.reduce((m, d) => d.l > m.l ? d : m) : null, worst:days.length ? days.reduce((m, d) => d.l < m.l ? d : m) : null,
      proj:md.length ? md.reduce((s, d) => s + d.l, 0) / md.length * dim : null,
      per:({today:'Hoje', yesterday:'Ontem', all:'Todo o Período'}[P] || perName(P) || `Últimos ${P} Dias`), fixedPer:!!(per && per !== S.ui.period),
      offName:off ? off.name : 'Todas as Ofertas', offColor:off?.color || '#D4D4D8',
    };
  }

  /* ---------- registro de métricas ---------- */
  const SER = k => D => D.days.map(d => d[k]);
  const M = {
    lucro:{l:'Lucro', ic:'coin', g:'Resultado', f:'m', v:D => D.a.l, p:D => D.pa?.l, s:SER('l'), tone:D => D.a.l >= 0 ? 'pos' : 'neg', cls:D => sg(D.a.l),
      tip:D => [['coin', 'Faturamento', fM(D.a.fat)], ['coin', 'Investido', fM(D.a.inv)], ['pct', 'Margem', D.a.fat ? fP(D.a.mg) : '—', D.a.mg >= 0 ? 'pos' : 'neg'], ['check', 'Dias no Lucro', D.nd ? `${D.pos} de ${D.nd}` : '—'], D.pa && ['clock', D.prevLabel, fM(D.pa.l)]]},
    fat:{l:'Faturamento', ic:'cart', g:'Resultado', f:'m', v:D => D.a.fat, p:D => D.pa?.fat, s:SER('fat'), tip:D => [['cart', 'Média por Dia', fM(D.nd ? D.a.fat / D.nd : null)], D.pa && ['clock', D.prevLabel, fM(D.pa.fat)]]},
    inv:{l:'Investido', ic:'coin', g:'Resultado', f:'m', v:D => D.a.inv, p:D => D.pa?.inv, good:'down', s:SER('inv'), tip:D => [['coin', 'Média por Dia', fM(D.nd ? D.a.inv / D.nd : null)], ['pct', 'Do Faturamento', D.a.fat ? fP(D.a.inv / D.a.fat) : '—'], D.pa && ['clock', D.prevLabel, fM(D.pa.inv)]]},
    roi:{l:'ROI', ic:'bolt', g:'Resultado', f:'x', v:D => D.a.inv ? D.a.roi : null, p:D => D.pa?.roi, s:SER('roi'), tone:D => D.a.roi >= 1 ? 'pos' : 'neg', cls:D => D.a.inv ? (D.a.roi >= 1 ? '' : 'neg') : '',
      tip:D => [['bolt', 'Agora', fX(D.a.roi), D.a.roi >= 1 ? 'pos' : 'neg'], ['target', 'Empate', '1,00x'], ['coin', 'Folga Até o Empate', fM(D.a.fat - D.a.inv), D.a.fat >= D.a.inv ? 'pos' : 'neg']]},
    margem:{l:'Margem', ic:'pct', g:'Resultado', f:'p', v:D => D.a.fat ? D.a.mg : null, p:D => D.pa?.mg, cls:D => sg(D.a.mg), tip:D => [['coin', 'Lucro', fM(D.a.l)], ['cart', 'Faturamento', fM(D.a.fat)]], note:'Lucro ÷ Faturamento.'},
    roas:{l:'ROAS Rastreado', ic:'trend', g:'Resultado', f:'x', v:D => D.A?.roas, p:D => D.B?.roas, tip:D => [['cart', 'Faturamento Sem Disparo', fM(D.A?.fatA)], ['coin', 'Gasto Meta', fM(D.A?.sp)]], note:'Venda de disparo não entra: não custou anúncio.'},
    hojeLucro:{l:'Lucro Hoje', ic:'clock', g:'Resultado', f:'m', fixed:'Hoje', v:D => D.ck?.hoje.lu, cls:D => sg(D.ck?.hoje.lu), tip:D => D.ck ? [['coin', 'Gasto', fM(D.ck.hoje.inv)], ['cart', 'Faturamento', fM(D.ck.hoje.fat)], ['tag', 'Vendas', fN(D.ck.hoje.vendas)]] : []},
    proj:{l:'Projeção do Mês', ic:'cal', g:'Resultado', f:'m', fixed:'Mês', v:D => D.proj, cls:D => sg(D.proj), tip:() => [], note:'Lucro médio por dia do mês × dias do mês.'},
    dias:{l:'Dias no Lucro', ic:'check', g:'Resultado', f:'n', v:D => D.pos, txt:D => D.nd ? `${D.pos}<i class="sx"> de ${D.nd}</i>` : '—', tip:D => [['check', 'No Lucro', fN(D.pos)], ['warn', 'No Prejuízo', fN(D.nd - D.pos)]]},
    melhor:{l:'Melhor Dia', ic:'up', g:'Resultado', f:'m', v:D => D.nd > 1 ? D.best.l : null, cls:D => D.nd > 1 ? sg(D.best.l) : '', sub:D => D.nd === 1 ? 'Com 2 Dias ou Mais' : D.best ? brShort(D.best.date) + ' · ' + fX(D.best.roi) : '', tip:() => []},
    pior:{l:'Pior Dia', ic:'warn', g:'Resultado', f:'m', v:D => D.nd > 1 ? D.worst.l : null, cls:D => D.nd > 1 ? sg(D.worst.l) : '', sub:D => D.nd === 1 ? 'Com 2 Dias ou Mais' : D.worst ? brShort(D.worst.date) + ' · ' + fX(D.worst.roi) : '', tip:() => []},
    leads:{l:'Leads', ic:'user', g:'X1 WhatsApp', f:'n', v:D => D.A?.L, p:D => D.B?.L, tip:D => [['user', 'Novos no Período', fN(D.A?.L)], ['clock', 'Média por Dia', fN(D.A && D.nd ? D.A.L / Math.max(1, D.nd) : null)], D.B && ['clock', D.prevLabel, fN(D.B.L)]]},
    conversas:{l:'Conversas', ic:'chat', g:'X1 WhatsApp', f:'n', v:D => D.T?.cv, p:D => D.Tb?.cv, tip:D => [['click', 'Cliques no Link', fN(D.T?.cl)], ['pct', 'Clique → Conversa', D.T?.cl ? fP(D.T.cv / D.T.cl) : '—']]},
    cpl:{l:'Custo por Lead', ic:'coin', g:'X1 WhatsApp', f:'m', v:D => D.A?.cpl, p:D => D.B?.cpl, good:'down', tip:D => [['coin', 'Agora', fM(D.A?.cpl)], D.A?.tk && ['target', 'Máximo no Empate', fM(D.A.tk * (D.A.conv || 0))]], note:'Ticket × Conversão = quanto o lead pode custar sem prejuízo.'},
    cpconv:{l:'Custo por Conversa', ic:'chat', g:'X1 WhatsApp', f:'m', v:D => D.T?.cpc, p:D => D.Tb?.cpc, good:'down', tip:D => [['coin', 'Gasto', fM(D.T?.sp)], ['chat', 'Conversas', fN(D.T?.cv)]]},
    conv:{l:'Conversão', ic:'pct', g:'X1 WhatsApp', f:'p', v:D => D.A?.conv, p:D => D.B?.conv, cls:D => { const be = D.A?.tk && D.A?.cpl ? D.A.cpl / D.A.tk : null; return be != null && D.A?.conv != null ? (D.A.conv >= be ? 'pos' : 'neg') : ''; },
      tip:D => { const be = D.A?.tk && D.A?.cpl ? D.A.cpl / D.A.tk : null; return [['pct', 'Leads → Vendas', fP(D.A?.conv)], ['target', 'Mínima pro Empate', fP(be)]]; }},
    convMin:{l:'Conversão Mínima', ic:'target', g:'X1 WhatsApp', f:'p', v:D => D.A?.tk && D.A?.cpl ? D.A.cpl / D.A.tk : null, tip:D => [['coin', 'Custo por Lead', fM(D.A?.cpl)], ['ticket', 'Ticket', fM(D.A?.tk)]], note:'Abaixo disso a operação dá prejuízo.'},
    vendas:{l:'Vendas', ic:'cart', g:'X1 WhatsApp', f:'n', v:D => D.A?.S, p:D => D.B?.S, tip:D => [['cart', 'No Período', fN(D.A?.S)], D.A && D.A.S > D.A.Sa && ['chat', 'De Disparo', fN(D.A.S - D.A.Sa)], ['coin', 'Faturamento Rastreado', fM(D.A?.fat)]]},
    cpa:{l:'CPA', ic:'tag', g:'X1 WhatsApp', f:'m', v:D => D.A?.cac, p:D => D.B?.cac, good:'down', tip:D => [['tag', 'Custo por Venda', fM(D.A?.cac)], ['ticket', 'Ticket', fM(D.A?.tk)], ['coin', 'Sobra por Venda', fM(D.A?.tk && D.A?.cac ? D.A.tk - D.A.cac : null), D.A?.tk >= D.A?.cac ? 'pos' : 'neg'], D.A && D.A.S > D.A.Sa && ['chat', 'Fora da Conta (Disparo)', fN(D.A.S - D.A.Sa)]]},
    ticket:{l:'Ticket Médio', ic:'ticket', g:'X1 WhatsApp', f:'m', v:D => D.A?.tk, p:D => D.B?.tk, tip:D => [['ticket', 'Por Venda', fM(D.A?.tk)]]},
    leadsVenda:{l:'Leads por Venda', ic:'user', g:'X1 WhatsApp', f:'x', v:D => D.A?.Sa ? D.A.L / D.A.Sa : null, txt:D => D.A?.Sa ? (D.A.L / D.A.Sa).toFixed(1).replace('.', ',') : '—', good:'down', tip:D => [['target', 'Máximo Tolerável', D.A?.tk && D.A?.cpl ? (D.A.tk / D.A.cpl).toFixed(1).replace('.', ',') : '—']], note:'Ticket ÷ Custo por Lead.'},
    gasto:{l:'Gasto Meta', ic:'coin', g:'Tráfego Meta', f:'m', v:D => D.T?.sp, p:D => D.Tb?.sp, good:'down', tip:D => [['eye', 'Impressões', fN(D.T?.im)], ['click', 'Cliques', fN(D.T?.cl)]]},
    cpm:{l:'CPM', ic:'eye', g:'Tráfego Meta', f:'m', v:D => D.T?.cpm, p:D => D.Tb?.cpm, good:'down', tip:D => [['eye', 'Impressões', fN(D.T?.im)], ['coin', 'Gasto', fM(D.T?.sp)]]},
    cpc:{l:'CPC', ic:'click', g:'Tráfego Meta', f:'m', v:D => D.cpcL, p:D => D.Tb && D.Tb.cl ? D.Tb.sp / D.Tb.cl : null, good:'down', tip:D => [['click', 'Cliques no Link', fN(D.T?.cl)], ['coin', 'Gasto', fM(D.T?.sp)]]},
    ctr:{l:'CTR', ic:'eye', g:'Tráfego Meta', f:'p2', v:D => D.T?.ctr, p:D => D.Tb?.ctr, tip:D => [['eye', 'Impressões', fN(D.T?.im)], ['click', 'Cliques', fN(D.T?.cl)]]},
    hook:{l:'Hook', ic:'bolt', g:'Tráfego Meta', f:'p', v:D => D.T?.hook, p:D => D.Tb?.hook, tip:() => [], note:'Views de 3s ÷ impressões.'},
    hold:{l:'Hold', ic:'clock', g:'Tráfego Meta', f:'p', v:D => D.T?.hold, p:D => D.Tb?.hold, tip:() => [], note:'Views longas ÷ impressões.'},
    freq:{l:'Frequência', ic:'layers', g:'Tráfego Meta', f:'x', v:D => D.T?.freq, txt:D => D.T?.freq ? D.T.freq.toFixed(2).replace('.', ',') : '—', tip:() => []},
    imp:{l:'Impressões', ic:'eye', g:'Tráfego Meta', f:'n', v:D => D.T?.im, p:D => D.Tb?.im, tip:() => []},
    cliques:{l:'Cliques no Link', ic:'click', g:'Tráfego Meta', f:'n', v:D => D.T?.cl, p:D => D.Tb?.cl, tip:() => []},
    lpv:{l:'Vis. de Página', ic:'eye', g:'Direct / LP', f:'n', v:D => D.T?.lpv, p:D => D.Tb?.lpv, tip:D => [['click', 'Cliques no Link', fN(D.T?.cl)], ['pct', 'Connect Rate', fP(D.T?.c2lpv, 1)]]},
    ic:{l:'Initiate Checkout', ic:'tag', g:'Direct / LP', f:'n', v:D => D.T?.ic, p:D => D.Tb?.ic, tip:D => [['coin', 'Custo / IC', fM(D.T?.cpic)]]},
    cpic:{l:'Custo / IC', ic:'coin', g:'Direct / LP', f:'m', v:D => D.T?.cpic, p:D => D.Tb?.cpic, good:'down', tip:D => [['tag', 'Initiate Checkout', fN(D.T?.ic)]]},
    c2lpv:{l:'Connect Rate', ic:'pct', g:'Direct / LP', f:'p', v:D => D.T?.c2lpv, p:D => D.Tb?.c2lpv, tip:D => [['eye', 'Vis. de Página', fN(D.T?.lpv)], ['click', 'Cliques no Link', fN(D.T?.cl)]]},
  };

  /* ---------- widgets ---------- */
  const head = (title, small, icon) => `<div class="w-h">${icon ? ic(icon, 14) : ''}<h3>${title}</h3>${small ? `<small>${small}</small>` : ''}</div>`;
  const W = {};

  W.metric = (el, D, sz, o) => {
    const m = M[o.m] || M.lucro, v = m.v(D), p = m.p?.(D), cls = m.cls?.(D) || '';
    const val = m.txt ? m.txt(D) : big(v, m.f, o.m + el.dataset.id);
    const rows = (m.tip?.(D) || []).filter(Boolean);
    el.innerHTML = `<div class="mt-w" data-fp="${tip(m.l, rows, m.note || '')}">
      <div class="mt-l">${ic(m.ic, 14)}<span>${m.l}</span>${m.fixed ? `<em>${m.fixed}</em>` : D.fixedPer ? `<em>${D.per}</em>` : ''}</div>
      <div class="mt-v ${cls}">${val}</div>
      <div class="mt-d">${dl(v, p, m.good) || (m.sub ? `<span class="dl">${m.sub(D)}</span>` : m.p ? semAnt(p) : '')}</div>
      ${sz !== 'P' && m.s ? spark(m.s(D), m.tone?.(D) || 'neu') : ''}
      ${sz === 'G' ? `<div class="mt-rows">${rows.map(([k, l, val2, t]) => `<div class="${t || ''}">${ic(k, 13)}<span>${l}</span><b>${val2}</b></div>`).join('')}</div>` : ''}
    </div>`;
  };

  W.group = (el, D, sz, o) => {
    const ms = (o.ms || []).filter(k => M[k]);
    const pf = D.A?.partialFrom && ms.some(k => ['leads', 'cpl', 'conv', 'convMin', 'leadsVenda'].includes(k)) ? ` · Leads desde ${brShort(D.A.partialFrom)}` : '';
    el.innerHTML = (o.t ? head(o.t, D.per + pf) : '') + `<div class="gp" style="--gc:${o.cols || ms.length}">${ms.map(k => { const m = M[k], v = m.v(D), p = m.p?.(D);
      return `<div class="gp-m" data-k="${k}" data-fp="${tip(m.l, (m.tip?.(D) || []).filter(Boolean), m.note || '')}"><span class="gp-l">${ic(m.ic, 14)}${m.l}</span><b class="${m.cls?.(D) || ''}">${m.txt ? m.txt(D) : big(v, m.f, k + el.dataset.id)}</b><span class="gp-d">${dl(v, p, m.good) || (m.p ? semAnt(p) : '&nbsp;')}</span>${o.spark && m.s ? spark(m.s(D), m.tone?.(D) || 'neu') : ''}</div>`; }).join('')}</div>`;
  };

  W.chart = (el, D) => {
    if (!el.querySelector('#chart')) el.innerHTML = `<div class="w-h"><h3>Lucro por Dia</h3><small class="ch-acc" id="chAcc"></small><div class="legend" id="chLeg"></div></div><div id="chart" class="w-chart"><div class="tip" id="tip"></div></div>`;
    try { renderChart(D.list, D.r, true); } catch(_){}
  };

  W.hoje = (el, D) => {
    if (!D.ck){ el.innerHTML = head('Hoje', 'Carregando…'); return; }
    const h = D.ck.hoje, mv = h.meta?.v || 0, f = mv ? Math.max(0, Math.min(1, h.lu / mv)) : 0, R = 30, C = 2 * Math.PI * R;
    el.innerHTML = `<div class="w-h"><h3>Hoje</h3><small class="live"><i></i>Ao Vivo · ${String(D.ck.nowH).padStart(2, '0')}h</small></div>
      <div class="hj"><div class="hj-v ${sg(h.lu)}">${big(h.lu, 'm')}<p>Lucro do Dia</p></div>
        <div class="hj-ring" data-fp="${tip('Meta do Dia', [['target', 'Meta', fM(mv)], ['coin', 'Lucro Agora', fM(h.lu), h.lu >= 0 ? 'pos' : 'neg'], ['clock', 'Falta', fM(Math.max(0, mv - h.lu))]], h.meta?.auto ? 'Meta = média de lucro dos últimos 14 dias.' : '')}">
        <svg viewBox="0 0 72 72"><circle cx="36" cy="36" r="${R}" class="bg"/><circle cx="36" cy="36" r="${R}" class="fg" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - f)}"/></svg><b>${Math.round(f * 100)}%</b><span>da Meta</span></div></div>
      <div class="hj-s"><div>${ic('coin')}<span>Gasto</span><b>${fM(h.inv)}</b></div><div>${ic('cart')}<span>Faturamento</span><b>${fM(h.fat)}</b></div>
        <div>${ic('tag')}<span>Vendas</span><b>${fN(h.vendas)}</b></div><div>${ic('user')}<span>Leads</span><b>${fN(h.leads)}</b></div></div>`;
  };

  const renderFunnel = (el, D, title, st, foot) => {
    const T = D.T;
    if (!T){ el.innerHTML = head(title, 'Carregando…'); return; }
    const mx = Math.max(10, st[0][1]), L = v => v > 0 ? Math.log10(v + 1) / Math.log10(mx + 1) : 0;
    el.innerHTML = head(title, D.per) + `<div class="fn">${st.map(([l, v, k], i) => { const rate = i ? (st[i - 1][1] ? v / st[i - 1][1] : null) : null;
      return `<div class="fn-r"><div class="fn-t"><span>${ic(k)}${l}</span><b>${fN(v)}</b></div><div class="fn-bar"><i style="width:${(18 + 82 * L(v)).toFixed(1)}%"></i></div><small>${i ? fP(rate, i === 1 ? 2 : 1) + ' da Etapa Anterior' : 'CPM ' + fM(T.cpm)}</small></div>`; }).join('')}</div>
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
      bars += `<path class="hb ${cls}" d="M${pt(r0, a)} L${pt(len, a)} A${len} ${len} 0 0 1 ${pt(len, a2)} L${pt(r0, a2)} A${r0} ${r0} 0 0 0 ${pt(r0, a)}Z" data-fp="${tip(i + 'h', [['cart', 'Vendas', fN(h.n)], ['coin', 'Faturamento', fM(h.v)]])}"/>`; });
    const lbl = [0, 6, 12, 18].map(i => { const a = (i / 24) * Math.PI * 2 - Math.PI / 2; return `<text x="${(cx + (r1 + 10) * Math.cos(a)).toFixed(1)}" y="${(cy + (r1 + 10) * Math.sin(a) + 3).toFixed(1)}">${i}h</text>`; }).join('');
    el.innerHTML = head('Vendas por Hora', D.per) + `<div class="hr-w"><svg viewBox="-10 -10 240 240" class="hr-svg"><circle cx="${cx}" cy="${cy}" r="${r1}" class="hr-g"/>${bars}${lbl}<text x="${cx}" y="${cy - 2}" class="hc-v">${fN(tot)}</text><text x="${cx}" y="${cy + 14}" class="hc-l">vendas</text></svg></div>
      <div class="w-foot"><span>Picos <b>${peak.length ? peak.map(q => q[1] + 'h').join(' · ') : '—'}</b></span></div>`;
  };

  W.semana = (el, D) => {
    const wk = D.ck?.wk || Array.from({length:7}, () => ({n:0, v:0})), ord = [1, 2, 3, 4, 5, 6, 0], N = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'], mx = Math.max(1, ...wk.map(w => w.n)), best = ord.reduce((b, i) => wk[i].n > wk[b].n ? i : b, 1);
    el.innerHTML = head('Vendas por Dia da Semana', 'Últimos 60d') + `<div class="wk">${ord.map((i, k) => `<div class="wk-c ${i === best && wk[i].n ? 'pk' : ''}" data-fp="${tip(N[k], [['cart', 'Vendas', fN(wk[i].n)], ['coin', 'Faturamento', fM(wk[i].v)]])}"><b>${fN(wk[i].n)}</b><div class="wk-b"><i style="height:${Math.max(3, wk[i].n / mx * 100)}%"></i></div><span>${N[k]}</span></div>`).join('')}</div>`;
  };

  W.estados = (el, D) => {
    const rows = (D.ck?.uf || []).slice(0, 9), mx = Math.max(1, ...rows.map(r => r.L)), base = D.A?.conv || 0;
    el.innerHTML = head('Estados', 'Pelo DDD do WhatsApp') + `<div class="uf-l">${rows.length ? rows.map(r => { const cv = r.L ? (r.S - (r.D || 0)) / r.L : null;
      return `<div class="uf-r" data-fp="${tip(r.u, [['user', 'Leads', fN(r.L)], ['cart', 'Vendas', fN(r.S)], ['coin', 'Faturamento', fM(r.v)], ['pct', 'Conversão', fP(cv), cv != null && cv >= base ? 'pos' : 'neg']])}"><b>${r.u}</b><span class="uf-b"><i style="width:${r.L / mx * 100}%"></i></span><span class="uf-n">${fN(r.L)}</span><span class="uf-c ${cv != null && cv >= base ? 'pos' : ''}">${cv == null ? '—' : fP(cv)}</span></div>`; }).join('') : '<p class="w-empty">Sem Leads no Período</p>'}</div>`;
  };

  W.paises = (el, D) => {
    const rows = (D.ck?.countries || []).slice(0, 9), mx = Math.max(1, ...rows.map(r => r.L)), base = D.A?.conv || 0;
    el.innerHTML = head('Países', 'Pelo DDI do WhatsApp') + `<div class="uf-l">${rows.length ? rows.map(r => { const cv = r.L ? (r.S - (r.D || 0)) / r.L : null;
      return `<div class="uf-r" data-fp="${tip(r.u, [['user', 'Leads', fN(r.L)], ['cart', 'Vendas', fN(r.S)], ['coin', 'Faturamento', fM(r.v)], ['pct', 'Conversão', fP(cv), cv != null && cv >= base ? 'pos' : 'neg']])}"><b>${r.u}</b><span class="uf-b"><i style="width:${r.L / mx * 100}%"></i></span><span class="uf-n">${fN(r.L)}</span><span class="uf-c ${cv != null && cv >= base ? 'pos' : ''}">${cv == null ? '—' : fP(cv)}</span></div>`; }).join('') : '<p class="w-empty">Sem Leads no Período</p>'}</div>`;
  };

  /* Cartão de Anúncios: saldo estimado (cartao.js) */
  W.cartao = (el) => {
    const C = window.CARD; if (!C){ el.innerHTML = head('Cartão de Anúncios', 'Carregando…'); return; }
    const s = C.state(), us = v => v == null ? '—' : 'US$ ' + v.toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2});
    const form = `<div class="cd-f"><input class="cd-in" inputmode="decimal" placeholder="US$ 0,00"><button data-cardact="rec">+ Recarga</button><button data-cardact="saldo">Ajustar Saldo</button></div>`;
    if (!s.configurado){ el.innerHTML = head('Cartão de Anúncios', 'Configurar') + `<p class="cd-hint">Informe o saldo atual do cartão uma vez. Depois o painel desconta as cobranças reais da Meta sozinho.</p>` + form; return; }
    const brl = s.fx && s.livre != null ? ` · ≈ ${fM(s.livre * s.fx)}` : '';
    el.innerHTML = head('Cartão de Anúncios', s.err ? 'Sem conexão com a Meta' : 'Estimado') + `
      <div class="cd-v ${s.baixo ? 'neg' : ''}"><b>${us(s.livre)}</b><span>disponível${brl}</span></div>
      <div class="cd-r"><span>Dura no ritmo atual</span><b class="${s.baixo ? 'neg' : ''}">${s.duracao == null ? '—' : '~' + s.duracao.toFixed(1).replace('.', ',') + ' dia(s)'}</b></div>
      <div class="cd-r"><span>A cobrar na Meta</span><b>${us(s.pend)}</b></div>
      <div class="cd-r"><span>Ritmo de cobrança</span><b>${s.ritmo ? us(s.ritmo) + '/dia' : '—'}</b></div>` + form;
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-cardact]'); if (!b || !window.CARD) return;
    const inp = b.closest('.wg-body, .wgi, body').querySelector('.cd-in'), v = inp?.value;
    const ok = b.dataset.cardact === 'rec' ? CARD.addRecarga(v) : CARD.setSaldo(v);
    const say = m => window.NT?.info ? NT.info(m, ok ? 'ok' : 'info') : window.toast?.(m);
    say(ok ? (b.dataset.cardact === 'rec' ? 'Recarga registrada no cartão' : 'Saldo do cartão ajustado') : 'Digite o valor em US$');
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList?.contains('cd-in')) e.target.parentElement.querySelector('[data-cardact="rec"]').click(); });

  W.dinheiro = (el, D) => {
    const mx = D.ck?.mix; if (!mx){ el.innerHTML = head('Para Onde Foi o Dinheiro', 'Carregando…'); return; }
    const tot = mx.ok + mx.bad + mx.none || 1, w = v => (v / tot * 100).toFixed(1);
    el.innerHTML = head('Para Onde Foi o Dinheiro', D.per) + `<div class="mxb"><i class="g" style="width:${w(mx.ok)}%"></i><i class="y" style="width:${w(mx.bad)}%"></i><i class="r" style="width:${w(mx.none)}%"></i></div>
      <div class="mxl"><span><i class="g"></i>No Lucro <b>${fM(mx.ok)}</b></span><span><i class="y"></i>No Prejuízo <b>${fM(mx.bad)}</b></span><span><i class="r"></i>Sem Venda <b>${fM(mx.none)}</b></span></div>`;
  };

  const ST = {escalar:'Escalar', observar:'Observar', cortar:'Cortar', fadiga:'Fadiga', aquecendo:'Aquecendo'};
  W.criativos = (el, D, sz) => {
    if (!D.ck){ el.innerHTML = head('Criativos', 'Carregando…'); return; }
    const n = Math.max(4, Math.floor((el.clientHeight - 90) / 36)), top = D.ck.top.slice(0, n), mx = Math.max(1, ...top.map(c => Math.abs(c.lu)));
    el.innerHTML = head('Criativos', 'Lucro no Período') + `<div class="cr-l">${top.length ? top.map(c => `<button class="cr-r" data-rsgo="${esc(c.key)}" data-fp="${tip(c.label, [['coin', 'Gasto', fM(c.sp)], ['cart', 'Vendas', fN(c.sn)], ['bolt', 'ROI', fX(c.roi), c.roi >= 1 ? 'pos' : 'neg'], ['coin', 'Lucro', fM(c.lu), c.lu >= 0 ? 'pos' : 'neg']], c.why ? `${ST[c.cls] || ''}: ${esc(c.why)}` : '')}">
      <span class="cr-n"><i class="st ${c.cls}"></i>${esc(c.label)}</span><span class="cr-b"><i class="${c.lu < 0 ? 'neg' : ''}" style="width:${Math.max(2, Math.abs(c.lu) / mx * 100)}%"></i></span><b class="${sg(c.lu)}">${fM(c.lu)}</b></button>`).join('') : '<p class="w-empty">Sem Criativos no Período</p>'}</div>
      ${D.ck.esc3 ? `<button class="cr-sug" data-rsgo="${esc(D.ck.esc3.key)}">${ic('up', 13)}Escalar <b>${esc(D.ck.esc3.label)}</b> · ROI 3d ${fX(D.ck.esc3.roi)}</button>` : ''}`;
  };

  W.atencao = (el, D) => {
    if (!D.ck){ el.innerHTML = head('Pedindo Atenção', 'Carregando…'); return; }
    el.innerHTML = head('Pedindo Atenção', 'Últimos 3 Dias') + (D.ck.att.length ? `<div class="att">${D.ck.att.map(c => `<button class="att-r" data-rsgo="${esc(c.key)}"><span><i class="st ${c.cls}"></i>${esc(c.label)}<em>${ST[c.cls] || ''}</em></span><small>${esc(c.why)}</small><b>${fM(c.sp3)} · ${c.sn3} Vendas em 3d</b></button>`).join('')}</div>`
      : `<p class="ok">${ic('check', 14)}Nenhum Criativo Ativo Pedindo Corte Agora.</p>`);
  };

  W.vendas = (el, D) => {
    const f = D.ck?.feed || [];
    el.innerHTML = head('Últimas Vendas', D.per) + (f.length ? `<div class="fd">${f.map(q => `<div class="fd-r"><i></i><div><b>${esc(q.nm)}</b><small>${q.cr ? esc(q.cr) : 'Sem Criativo'} · ${brShort(q.d)} ${String(q.h).padStart(2, '0')}h</small></div><b class="pos">${fM(q.v)}</b></div>`).join('')}</div>` : '<p class="w-empty">Nenhuma Venda no Período</p>');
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
    const row = (l, f, tot) => `<tr><th>${l}</th>${cols.map(d => `<td class="${d === t ? 'now' : ''}">${cell(d, f)}</td>`).join('')}<td class="tot">${tot}</td></tr>`;
    el.innerHTML = head('Placar', `${cols.length} Dias`) + `<div class="pc"><table><tr class="hd"><th></th>${cols.map(d => `<td class="${d === t ? 'now' : ''}">${brShort(d)}<small>${WD[parseISO(d).getDay()]}</small></td>`).join('')}<td class="tot">${D.per}</td></tr>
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
        ${nodes.map((n, i) => `<div class="pl-n pl-n${i}" style="--gx:${n.g[0]}%;--gy:${n.g[1]}%;--ox:${n.o[0]}%;--oy:${n.o[1]}%;--dl:${dl0[i]}ms"><div class="pl-o">${ic(n.k, 18)}</div><div class="pl-v"><b data-pv="${i}"></b><span>${n.l}</span></div></div>`).join('')}
        <button class="pl-core" aria-label="Mostrar números principais"><span></span></button></div>`;
      el.querySelector('.pl-core').addEventListener('click', () => { pulseOn = !pulseOn; el.querySelector('.pl').classList.toggle('on', pulseOn); });
    }
    el.querySelector('.w-h small').textContent = D.per;
    nodes.forEach((n, i) => { const b = el.querySelector(`[data-pv="${i}"]`); if (b) b.textContent = n.v; });
  };

  /* pilha (Smart Stack): vários widgets no mesmo espaço, troca com pontinhos/rolagem/sozinha */
  const STK = {};
  W.stack = (el, D, sz, o) => {
    const items = (o.items || []).filter(x => CAT[x.t] && x.t !== 'stack'); if (!items.length){ el.innerHTML = '<p class="w-empty">Pilha vazia. Use ⋯ para adicionar widgets.</p>'; return; }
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
    clearInterval(s.t); s.t = setInterval(() => { if (!s.hov && !document.body.classList.contains('wg-editing') && document.body.contains(el)) { s.i = (s.i + 1) % s.n; s.draw(true); } else if (!document.body.contains(el)) clearInterval(s.t); }, 8000);
  };

  /* ---------- catálogo (tipos, tamanhos permitidos em células 12 col × linha 84px) ---------- */
  const CAT = {
    metric:{n:'Métrica', sizes:[[3, 2], [6, 2], [3, 4], [6, 4]], render:W.metric},
    group:{n:'Grupo de Métricas', sizes:[[6, 2], [9, 2], [12, 2], [3, 3], [3, 4], [6, 3]], render:W.group},
    chart:{n:'Gráfico de Lucro', ic:'chart', g:'Gráficos', sizes:[[6, 5], [6, 4], [9, 5], [12, 5], [12, 4]], render:W.chart, uniq:true},
    pulso:{n:'Pulso da Operação', ic:'zap', g:'Gráficos', sizes:[[3, 5], [4, 5], [6, 5]], render:W.pulso, uniq:true},
    horas:{n:'Vendas por Hora', ic:'clock', g:'Gráficos', sizes:[[3, 4], [3, 5], [6, 4]], render:W.horas},
    semana:{n:'Vendas por Dia da Semana', ic:'cal', g:'Gráficos', sizes:[[3, 3], [6, 3], [3, 4]], render:W.semana},
    funil:{n:'Funil X1', ic:'funnel', g:'Gráficos', sizes:[[3, 5], [3, 4], [6, 4]], render:W.funil},
    funilDirect:{n:'Funil Direct (Latam)', ic:'funnel', g:'Gráficos', sizes:[[3, 5], [3, 6], [6, 4]], render:W.funilDirect},
    estados:{n:'Estados', ic:'map', g:'Gráficos', sizes:[[3, 4], [3, 5], [6, 4], [3, 6]], render:W.estados},
    paises:{n:'Países (Latam)', ic:'map', g:'Gráficos', sizes:[[3, 4], [3, 5], [6, 4], [3, 6]], render:W.paises},
    cartao:{n:'Cartão de Anúncios', ic:'coin', g:'Operação', sizes:[[3, 4], [6, 3], [3, 5]], render:W.cartao, uniq:true},
    dinheiro:{n:'Para Onde Foi o Dinheiro', ic:'layers', g:'Gráficos', sizes:[[3, 2], [6, 2], [3, 3]], render:W.dinheiro},
    hoje:{n:'Hoje ao Vivo', ic:'clock', g:'Resultado', sizes:[[3, 4], [3, 5], [6, 3]], render:W.hoje},
    criativos:{n:'Ranking de Criativos', ic:'list', g:'Criativos', sizes:[[3, 5], [3, 6], [6, 5], [6, 6]], render:W.criativos},
    atencao:{n:'Pedindo Atenção', ic:'warn', g:'Criativos', sizes:[[3, 3], [3, 4], [6, 3]], render:W.atencao},
    vendas:{n:'Últimas Vendas', ic:'cart', g:'Operação', sizes:[[3, 4], [3, 6], [6, 4]], render:W.vendas},
    placar:{n:'Placar Dia a Dia', ic:'cal', g:'Operação', sizes:[[6, 4], [9, 4], [12, 4]], render:W.placar},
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
  const DEFAULT = [
    {t:'hoje', x:0, y:0, w:3, h:4}, {t:'funil', x:0, y:4, w:3, h:5}, {t:'estados', x:0, y:9, w:3, h:5},
    {t:'group', x:3, y:0, w:6, h:2, st:'plain', o:{p:'resultado'}},
    {t:'group', x:3, y:2, w:6, h:2, st:'plain', o:{p:'x1'}},
    {t:'chart', x:3, y:4, w:6, h:5, st:'plain'},
    {t:'placar', x:3, y:9, w:6, h:4, st:'plain'},
    {t:'atencao', x:9, y:0, w:3, h:3}, {t:'criativos', x:9, y:3, w:3, h:6}, {t:'group', x:9, y:9, w:3, h:4, o:{p:'trafego'}}, {t:'horas', x:9, y:13, w:3, h:5},
  ];
  const sizeName = (w, h) => w >= 12 ? 'XG' : (w >= 6 && h >= 4) ? 'G' : w >= 6 ? 'M' : h >= 4 ? 'G' : 'P';

  /* encaixe: o conteúdo se adapta ao tamanho do widget (nunca transborda) */
  const ROWS = '.uf-r,.fd-r,.cr-r,.att-r,.tp-r';
  function fit(body){
    body.classList.remove('fit1', 'fit2', 'fit3');
    if (body.closest('.wgi.plain')) return;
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
  window.RZ = {fit, buildD, W, M, CAT, PACKS, STACKS, DEFAULT, sizeName, ic, esc};

  function render(){
    if (window.NF?.isPlaying?.()){ clearTimeout(window._rzDefer); window._rzDefer = setTimeout(render, 2100); return; }
    const D = buildD();
    const tag = document.getElementById('rzTag');
    if (tag) tag.innerHTML = `<i style="background:${D.offColor};box-shadow:0 0 8px ${D.offColor}"></i>${esc(D.offName)} · ${D.per}`;
    window.WG?.renderAll?.(D);
    try { window.NT?.check(D); } catch(_){}
  }
  /* desempenho: vários pedidos no mesmo clique (antes 5x) viram 1 redesenho antes do próximo quadro */
  let q = 0;
  window.renderCockpit = () => { if (q) return; const run = () => { q = 0; render(); }; q = document.hidden ? setTimeout(run, 0) : requestAnimationFrame(run); };
  setTimeout(render, 0);
})();
