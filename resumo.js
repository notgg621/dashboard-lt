/* Resumo · Made to Mars — layout tipográfico, poucos cartões, tudo reagindo ao período.
   Lê dados: planilha (globais do index) + Meta/Leona (window.CR.ck()). Só leitura. */
(() => {
  const $ = id => document.getElementById(id);
  const fmtN = n => n == null || !isFinite(n) ? '—' : Math.round(n).toLocaleString('pt-BR');
  const fmtM = n => n == null || !isFinite(n) ? '—' : money(n);
  const fmtP = (n, d = 1) => n == null || !isFinite(n) ? '—' : (n * 100).toFixed(d).replace('.', ',') + '%';
  const fmtX = n => n == null || !isFinite(n) ? '—' : n.toFixed(2).replace('.', ',') + 'x';
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const PER = () => ({today:'Hoje', yesterday:'Ontem', all:'Todo o Período'}[S.ui.period] || `Últimos ${S.ui.period} Dias`);
  const offName = () => S.ui.offer === 'all' ? 'Todas as Ofertas' : (S.offers.find(o => o.id === S.ui.offer)?.name || '');

  /* ícones (linha 1.6) */
  const IC = {
    up:'<path d="M7 17 17 7M9 7h8v8"/>', down:'<path d="M7 7l10 10M17 9v8H9"/>',
    user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', tag:'<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    cart:'<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/>',
    target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    coin:'<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .9-3 2s1.3 1.7 3 2 3 .9 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2"/>',
    ticket:'<path d="M3 8a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 1 0-4V4H3z"/><path d="M13 4v16" stroke-dasharray="2 2"/>',
    click:'<path d="M9 9l11 4-5 2-2 5z"/><path d="M5 5l1.5 1.5M3 10h2M10 3v2"/>', eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    chat:'<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/>', bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    pct:'<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>', clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    warn:'<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>', check:'<path d="M20 6 9 17l-5-5"/>',
  };
  const ic = (k, s = 14) => `<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${IC[k] || ''}</svg>`;

  /* balão estruturado: título + linhas [ícone, rótulo, valor, tom] + nota */
  const tip = (title, rows = [], note = '') => esc(`<div class="tp-t">${title}</div>` +
    rows.filter(Boolean).map(([k, l, v, t]) => `<div class="tp-r ${t || ''}">${k ? ic(k, 13) : '<i></i>'}<span>${l}</span><b>${v}</b></div>`).join('') +
    (note ? `<div class="tp-n">${note}</div>` : ''));
  window.TIP = tip;

  const dl = (a, b, good = 'up') => {
    if (a == null || b == null || !isFinite(a) || !isFinite(b) || !b) return '';
    const d = (a - b) / Math.abs(b), up = d >= 0, ok = good === 'up' ? up : !up;
    return `<span class="dl ${Math.abs(d) < .005 ? '' : ok ? 'pos' : 'neg'}">${up ? '↑' : '↓'} ${Math.abs(d * 100).toFixed(Math.abs(d) < .1 ? 1 : 0).replace('.', ',')}%</span>`;
  };
  const PREV = {};
  const moneyBig = (v, key) => { if (v == null || !isFinite(v)) return '—'; const s = money(Math.abs(v)).replace(/^R\$\s?/, ''); const [i, c] = s.split(',');
    const n = parseInt(i.replace(/\./g, ''), 10), from = key ? (PREV[key] ?? 0) : n; if (key) PREV[key] = n;
    return `${v < 0 ? '<em>−</em>' : ''}<i>R$</i><span data-cnt="${n}" data-from="${from}">${i}</span><small>,${c}</small>`; };

  /* ---------- cabeçalho: frase BlurText por hora ---------- */
  let lastGreetKey = '';
  function greet(D, a){
    const h = new Date().getHours(), list = (window.FRASES || {})[h] || ['Bora faturar.'];
    const key = h + '|' + S.ui.period + '|' + S.ui.offer;
    if (key === lastGreetKey) return; lastGreetKey = key;
    let txt = list[Math.floor(Math.random() * list.length)];
    const FD = window.FRASES_DADOS || {}, hj = D?.hoje;
    if (hj && Math.random() < .35){
      const top = D.top?.[0], pick = arr => arr[Math.floor(Math.random() * arr.length)];
      const tpl = hj.lu > 50 ? pick(FD.lucroAlto || []) : hj.lu < -30 ? pick(FD.lucroNeg || []) : hj.vendas ? pick(FD.vendas || []) : null;
      if (tpl) txt = tpl.replace('{lucro}', money(Math.abs(hj.lu))).replace('{roi}', fmtX(hj.inv ? hj.fat / hj.inv : null)).replace('{cr}', top?.label || 'Seu melhor criativo')
        .replace('{vendas}', fmtN(hj.vendas)).replace('{fat}', money(hj.fat));
    }
    const el = $('greet'); if (!el) return;
    const ws = txt.split(' '), nAc = ws.length > 4 ? 2 : 1;
    el.innerHTML = ws.map((w, i) => `<span class="${i >= ws.length - nAc ? 'ac' : ''}" style="animation-delay:${i * 95}ms">${esc(w)}</span>`).join(' ');
    el.classList.remove('blur-in'); void el.offsetWidth; el.classList.add('blur-in');
  }

  /* ---------- sparkline ---------- */
  function spark(vals, tone){
    if (vals.length < 3) return '<div class="spk-x"></div>';
    const W = 120, H = 30, mn = Math.min(0, ...vals), mx = Math.max(...vals, 1e-9), rg = mx - mn || 1;
    const pts = vals.map((v, i) => [vals.length < 2 ? W : i / (vals.length - 1) * W, H - 3 - (v - mn) / rg * (H - 6)]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const id = 'sg' + Math.random().toString(36).slice(2, 7);
    return `<svg class="spk ${tone}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".28"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="${d} L${W} ${H} L0 ${H}Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.4" vector-effect="non-scaling-stroke"/></svg>`;
  }

  /* ---------- Pulso (energy flow) ---------- */
  let pulseOn = false;
  function pulse(X){
    const el = $('rzPulse'); if (!el) return;
    const A = X?.A, T = X?.Ta;
    const nodes = [
      {k:'click', l:'CPC', v:fmtM(X?.cpcL), g:{x:12, y:50}, o:{x:22, y:70}},
      {k:'tag', l:'CPA', v:fmtM(A?.cac), g:{x:30, y:34}, o:{x:26, y:22}},
      {k:'cart', l:'Vendas', v:fmtN(A?.S), g:{x:50, y:22}, o:{x:60, y:16}},
      {k:'user', l:'Leads', v:fmtN(A?.L), g:{x:70, y:34}, o:{x:58, y:74}},
      {k:'bolt', l:'ROAS', v:fmtX(A?.roas), g:{x:88, y:50}, o:{x:82, y:58}},
    ];
    const paths = ['M200 300 C200 230 48 250 48 168', 'M200 300 C200 230 120 220 120 112', 'M200 300 C200 220 200 180 200 72', 'M200 300 C200 230 280 220 280 112', 'M200 300 C200 230 352 250 352 168'];
    if (!el.dataset.built){
      el.dataset.built = 1;
      el.innerHTML = `<div class="pn-h"><h3>Pulso da Operação</h3><small>${''}</small></div>
        <div class="pl ${pulseOn ? 'on' : ''}"><p class="pl-idle">Toque no Núcleo Pra Ver os Números</p><p class="pl-live"><b>Conectado</b> ao Seu Caixa</p>
        <svg class="pl-svg" viewBox="0 0 400 340" preserveAspectRatio="xMidYMid meet">${paths.map((d, i) => `<g class="pl-path" style="--d:${[300,150,0,150,300][i]}ms"><path d="${d}" class="pl-glow"/><path d="${d}" class="pl-line" pathLength="1"/><circle r="2.6" class="pl-dot" style="offset-path:path('${d}');animation-delay:${[300,150,0,150,300][i] + 600}ms"/></g>`).join('')}</svg>
        ${nodes.map((n, i) => `<div class="pl-n pl-n${i}" style="--gx:${n.g.x}%;--gy:${n.g.y}%;--ox:${n.o.x}%;--oy:${n.o.y}%;--dl:${[300,150,0,150,300][i]}ms"><div class="pl-o">${ic(n.k, 18)}</div><div class="pl-v"><b data-pv="${i}">${n.v}</b><span>${n.l}</span></div></div>`).join('')}
        <button class="pl-core" aria-label="Mostrar números principais"><span></span></button></div>`;
      el.querySelector('.pl-core').addEventListener('click', () => { pulseOn = !pulseOn; el.querySelector('.pl').classList.toggle('on', pulseOn); });
    }
    nodes.forEach((n, i) => { const b = el.querySelector(`[data-pv="${i}"]`); if (b) b.textContent = n.v; });
    el.querySelector('.pn-h small').textContent = PER();
  }

  /* ---------- funil ---------- */
  function funnel(T, A){
    const el = $('rzFunnel'); if (!el) return;
    if (!T){ el.innerHTML = '<div class="pn-h"><h3>Funil</h3></div><p class="pn-empty">Carregando dados da Meta…</p>'; return; }
    const st = [['Impressões', T.im, 'eye'], ['Cliques no Link', T.cl, 'click'], ['Conversas', T.cv, 'chat'], ['Vendas', A?.S ?? T.sn, 'cart']];
    const mx = Math.max(10, st[0][1]), L = v => v > 0 ? Math.log10(v + 1) / Math.log10(mx + 1) : 0;
    el.innerHTML = `<div class="pn-h"><h3>Funil</h3><small>${PER()}</small></div>
      <div class="fn">${st.map(([l, v, k], i) => { const rate = i ? (st[i - 1][1] ? v / st[i - 1][1] : null) : null;
        return `<div class="fn-r" data-fp="${tip(l, [[k, 'Total', fmtN(v)], i ? ['pct', 'Da Etapa Anterior', fmtP(rate, 2)] : ['coin', 'CPM', fmtM(T.cpm)]])}">
          <div class="fn-t"><span>${ic(k)}${l}</span><b>${fmtN(v)}</b></div>
          <div class="fn-bar"><i style="width:${(18 + 82 * L(v)).toFixed(1)}%"></i></div>
          ${i ? `<small>${fmtP(rate, i === 1 ? 2 : 1)} da Etapa Anterior</small>` : `<small>CPM ${fmtM(T.cpm)}</small>`}</div>`; }).join('')}</div>
      <div class="pn-foot"><span>Custo por Conversa <b>${fmtM(T.cpc)}</b></span><span>Custo por Venda <b>${fmtM(A?.cac)}</b></span></div>`;
  }

  /* ---------- vendas por hora (radial 24h) ---------- */
  function hours(D){
    const el = $('rzHours'); if (!el) return;
    const H = D?.hours || Array.from({length:24}, () => ({n:0, v:0})), mx = Math.max(1, ...H.map(h => h.n));
    const tot = H.reduce((s, h) => s + h.n, 0), peak = H.map((h, i) => [h.n, i]).sort((a, b) => b[0] - a[0]).filter(x => x[0]).slice(0, 3);
    const cx = 110, cy = 110, r0 = 46, r1 = 98;
    let bars = '';
    H.forEach((h, i) => { const a = (i / 24) * Math.PI * 2 - Math.PI / 2, a2 = a + (Math.PI * 2 / 24) * .7, len = h.n ? r0 + 6 + (h.n / mx) * (r1 - r0 - 6) : r0 + 3;
      const p = (rr, aa) => `${(cx + rr * Math.cos(aa)).toFixed(1)} ${(cy + rr * Math.sin(aa)).toFixed(1)}`;
      const cls = D?.isToday && i === D.nowH ? 'now' : peak.some(x => x[1] === i) ? 'pk' : h.n ? 'on' : '';
      bars += `<path class="hb ${cls}" d="M${p(r0, a)} L${p(len, a)} A${len} ${len} 0 0 1 ${p(len, a2)} L${p(r0, a2)} A${r0} ${r0} 0 0 0 ${p(r0, a)}Z" data-fp="${tip(i + 'h', [['cart', 'Vendas', fmtN(h.n)], ['coin', 'Faturamento', fmtM(h.v)]])}"/>`; });
    const lbl = [0, 6, 12, 18].map(i => { const a = (i / 24) * Math.PI * 2 - Math.PI / 2; return `<text x="${(cx + (r1 + 10) * Math.cos(a)).toFixed(1)}" y="${(cy + (r1 + 10) * Math.sin(a) + 3).toFixed(1)}">${i}h</text>`; }).join('');
    el.innerHTML = `<div class="pn-h"><h3>Vendas por Hora</h3><small>${PER()}</small></div>
      <div class="hr-w"><svg viewBox="-10 -10 240 240" class="hr-svg"><circle cx="${cx}" cy="${cy}" r="${r1}" class="hr-g"/><circle cx="${cx}" cy="${cy}" r="${(r0 + r1) / 2}" class="hr-g"/>${bars}${lbl}<text x="${cx}" y="${cy - 2}" class="hc-v">${fmtN(tot)}</text><text x="${cx}" y="${cy + 14}" class="hc-l">vendas</text></svg></div>
      <div class="pn-foot"><span>Picos <b>${peak.length ? peak.map(x => x[1] + 'h').join(' · ') : '—'}</b></span></div>`;
  }

  /* ---------- hoje ao vivo ---------- */
  function hoje(D){
    const el = $('rzHoje'); if (!el) return;
    if (!D){ el.innerHTML = '<div class="pn-h"><h3>Hoje</h3></div><p class="pn-empty">Carregando…</p>'; return; }
    const h = D.hoje, mv = h.meta?.v || 0, f = mv ? Math.max(0, Math.min(1, h.lu / mv)) : 0, R = 34, C = 2 * Math.PI * R;
    el.innerHTML = `<div class="pn-h"><h3>Hoje</h3><small class="live"><i></i>Ao Vivo · ${String(D.nowH).padStart(2, '0')}h</small></div>
      <div class="hj">
        <div class="hj-v ${sign(h.lu)}">${moneyBig(h.lu)}<p>Lucro do Dia</p></div>
        <div class="hj-ring" data-fp="${tip('Meta do Dia', [['target', 'Meta', fmtM(mv)], ['coin', 'Lucro Agora', fmtM(h.lu), h.lu >= 0 ? 'pos' : 'neg'], ['clock', 'Falta', fmtM(Math.max(0, mv - h.lu))]], h.meta?.auto ? 'Meta = Média de Lucro dos Últimos 14 Dias.' : '')}">
          <svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="${R}" class="bg"/><circle cx="40" cy="40" r="${R}" class="fg" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - f)}"/></svg><b>${Math.round(f * 100)}%</b><span>da Meta</span></div>
      </div>
      <div class="hj-s">
        <div>${ic('coin')}<span>Gasto</span><b>${fmtM(h.inv)}</b></div>
        <div>${ic('cart')}<span>Faturamento</span><b>${fmtM(h.fat)}</b></div>
        <div>${ic('tag')}<span>Vendas</span><b>${fmtN(h.vendas)}</b></div>
        <div>${ic('user')}<span>Leads</span><b>${fmtN(h.leads)}</b></div>
      </div>`;
  }

  /* ---------- criativos + atenção ---------- */
  function criativos(D){
    const el = $('rzCr'); if (!el) return;
    if (!D){ el.innerHTML = '<div class="pn-h"><h3>Criativos</h3></div><p class="pn-empty">Carregando…</p>'; return; }
    const top = D.top.slice(0, 6), mx = Math.max(1, ...top.map(c => Math.abs(c.lu)));
    const ST = {escalar:'Escalar', observar:'Observar', cortar:'Cortar', fadiga:'Fadiga', aquecendo:'Aquecendo'};
    el.innerHTML = `<div class="pn-h"><h3>Criativos</h3><small>Lucro no Período</small></div>
      <div class="cr-l">${top.length ? top.map(c => `<button class="cr-r" data-rsgo="${esc(c.key)}" data-fp="${tip(c.label, [['coin', 'Gasto', fmtM(c.sp)], ['cart', 'Vendas', fmtN(c.sn)], ['bolt', 'ROI', fmtX(c.roi), c.roi >= 1 ? 'pos' : 'neg'], ['coin', 'Lucro', fmtM(c.lu), c.lu >= 0 ? 'pos' : 'neg']], c.why ? `${ST[c.cls] || ''}: ${esc(c.why)}` : '')}">
        <span class="cr-n"><i class="st ${c.cls}"></i>${esc(c.label)}</span><span class="cr-b"><i class="${c.lu < 0 ? 'neg' : ''}" style="width:${Math.max(2, Math.abs(c.lu) / mx * 100)}%"></i></span><span class="cr-x">${fmtX(c.roi)}</span><b class="${sign(c.lu)}">${fmtM(c.lu)}</b></button>`).join('') : '<p class="pn-empty">Sem Criativos no Período</p>'}</div>
      ${D.esc3 ? `<button class="cr-sug" data-rsgo="${esc(D.esc3.key)}">${ic('up', 13)}Escalar <b>${esc(D.esc3.label)}</b> · ROI 3d ${fmtX(D.esc3.roi)} com ${D.esc3.sn} Vendas</button>` : ''}
      <div class="att"><h4>${ic('warn', 13)}Pedindo Atenção</h4>${D.att.length ? D.att.map(c => `<button class="att-r" data-rsgo="${esc(c.key)}"><span><i class="st ${c.cls}"></i>${esc(c.label)}</span><small>${esc(c.why)}</small><b>${fmtM(c.sp3)} em 3d · ${c.sn3} Vendas</b></button>`).join('') : `<p class="ok">${ic('check', 13)}Nenhum Criativo Ativo Pedindo Corte Agora.</p>`}</div>`;
  }

  /* ---------- estados ---------- */
  function estados(D, A){
    const el = $('rzUF'); if (!el) return;
    const rows = (D?.uf || []).slice(0, 9), mx = Math.max(1, ...rows.map(r => r.L)), base = A?.conv || 0;
    el.innerHTML = `<div class="pn-h"><h3>Estados</h3><small>Pelo DDD do WhatsApp</small></div>
      <div class="uf-l">${rows.length ? rows.map(r => { const cv = r.L ? r.S / r.L : null;
        return `<div class="uf-r" data-fp="${tip(r.u, [['user', 'Leads', fmtN(r.L)], ['cart', 'Vendas', fmtN(r.S)], ['coin', 'Faturamento', fmtM(r.v)], ['pct', 'Conversão', fmtP(cv), cv != null && cv >= base ? 'pos' : 'neg']])}"><b>${r.u}</b><span class="uf-b"><i style="width:${r.L / mx * 100}%"></i></span><span class="uf-n">${fmtN(r.L)} <small>Leads</small></span><span class="uf-n">${fmtN(r.S)} <small>Vendas</small></span><span class="uf-c ${cv != null && cv >= base ? 'pos' : ''}">${cv == null ? '—' : fmtP(cv)}</span></div>`; }).join('') : '<p class="pn-empty">Sem Leads no Período</p>'}</div>`;
  }

  /* ---------- placar ---------- */
  function placar(list, r, a){
    const el = $('rzDias'); if (!el) return;
    const end = r.end, short = S.ui.period === 'today' || S.ui.period === 'yesterday';
    const from = short ? addDays(end, -6) : (r.start < addDays(end, -9) ? addDays(end, -9) : r.start);
    const cols = []; for (let d = from; d <= end; d = addDays(d, 1)) cols.push(d);
    const bd = Object.fromEntries(byDay(inRange(list, {start:from, end})).map(d => [d.date, d])), t = today();
    const n = v => { const s = Math.round(Math.abs(v)).toLocaleString('pt-BR'); return (v < 0 ? '−' : '') + s; };
    const cell = (d, f) => bd[d] ? f(bd[d]) : '<span class="mut">—</span>';
    const row = (l, f, tot) => `<tr><th>${l}</th>${cols.map(d => `<td class="${d === t ? 'now' : ''}">${cell(d, f)}</td>`).join('')}<td class="tot">${tot}</td></tr>`;
    const cur = inRange(list, r), nd = new Set(cur.map(e => e.date)).size, pos = byDay(cur).filter(d => d.l > 0).length;
    el.innerHTML = `<div class="pn-h"><h3>Placar</h3><small>${cols.length} Dias · Valores em R$</small></div>
      <div class="pc"><table><tr class="hd"><th></th>${cols.map(d => `<td class="${d === t ? 'now' : ''}">${brShort(d)}<small>${WD[parseISO(d).getDay()]}</small></td>`).join('')}<td class="tot">${PER()}</td></tr>
      ${row('Investido', v => n(v.inv), n(a.inv))}${row('Faturamento', v => n(v.fat), n(a.fat))}
      ${row('Lucro', v => `<b class="${sign(v.l)}">${n(v.l)}</b>`, `<b class="${sign(a.l)}">${n(a.l)}</b>`)}${row('ROI', v => fmtX(v.roi), fmtX(a.roi))}</table></div>
      <p class="pn-foot"><span>Total <b class="${sign(a.l)}">${money(a.l)}</b></span><span>ROI <b>${fmtX(a.roi)}</b></span><span>Dias no Lucro <b>${nd ? `${pos} de ${nd}` : '—'}</b></span></p>`;
  }

  /* ---------- render principal ---------- */
  function render(){
    if (!$('rz')) return;
    const D = window.CR?.ck?.() || null, X = D?.x1, A = X?.A, B = X?.B, T = X?.Ta, Tb = X?.Tb;
    const r = range(S.ui.period), list = scopedLive(), cur = inRange(list, r), a = agg(cur);
    const pList = r.prev ? inRange(list, r.prev) : [], pa = pList.length ? agg(pList) : null;
    const oc = S.ui.offer === 'all' ? '#82B5BF' : (S.offers.find(o => o.id === S.ui.offer)?.color || '#82B5BF');
    $('rzTag').innerHTML = `<i style="background:${oc};box-shadow:0 0 8px ${oc}"></i>${esc(offName())} · ${PER()}`;
    const dt = new Date(), wd = dt.toLocaleDateString('pt-BR', {weekday:'long'}), dd = dt.toLocaleDateString('pt-BR', {day:'numeric', month:'long'});
    $('greetSub').textContent = `${wd.charAt(0).toUpperCase() + wd.slice(1)}, ${dd}`;

    // KPIs sem card
    const days = byDay(cur).sort((x, y) => x.date < y.date ? -1 : 1);
    const nd = days.length, pos = days.filter(d => d.l > 0).length;
    const K = [
      ['Lucro', moneyBig(a.l, 'l'), dl(a.l, pa?.l), spark(days.map(d => d.l), a.l >= 0 ? 'pos' : 'neg'), sign(a.l), tip('Lucro', [['coin', 'Faturamento', fmtM(a.fat)], ['coin', 'Investido', fmtM(a.inv)], ['pct', 'Margem', a.fat ? fmtP(a.mg) : '—', a.mg >= 0 ? 'pos' : 'neg'], ['check', 'Dias no Lucro', nd ? `${pos} de ${nd}` : '—'], pa ? ['clock', 'Período Anterior', fmtM(pa.l)] : null])],
      ['Faturamento', moneyBig(a.fat, 'f'), dl(a.fat, pa?.fat), spark(days.map(d => d.fat), 'neu'), '', tip('Faturamento', [['cart', 'Média por Dia', fmtM(nd ? a.fat / nd : null)], pa ? ['clock', 'Período Anterior', fmtM(pa.fat)] : null])],
      ['Investido', moneyBig(a.inv, 'i'), dl(a.inv, pa?.inv, 'down'), spark(days.map(d => d.inv), 'neu'), '', tip('Investido', [['coin', 'Média por Dia', fmtM(nd ? a.inv / nd : null)], ['pct', 'Do Faturamento', a.fat ? fmtP(a.inv / a.fat) : '—'], pa ? ['clock', 'Período Anterior', fmtM(pa.inv)] : null])],
      ['ROI', a.inv ? `${a.roi.toFixed(2).replace('.', ',')}<i class="sx">x</i>` : '—', dl(a.roi, pa?.roi), spark(days.map(d => d.roi), a.roi >= 1 ? 'pos' : 'neg'), a.roi >= 1 ? 'pos' : a.inv ? 'neg' : '', tip('ROI', [['bolt', 'Agora', fmtX(a.roi), a.roi >= 1 ? 'pos' : 'neg'], ['target', 'Empate', '1,00x'], ['coin', 'Folga Até o Empate', fmtM(a.fat - a.inv), a.fat >= a.inv ? 'pos' : 'neg']])],
    ];
    $('rzKpi').innerHTML = K.map(([l, v, d, sp, cls, fp]) => `<div class="kp" data-fp="${fp}"><span class="kp-l">${l}</span><div class="kp-v ${cls}">${v}</div><div class="kp-d">${d || '<span class="dl">Sem Período Anterior</span>'}</div>${sp}</div>`).join('');
    window.mtmCount?.($("rzKpi"));

    // faixa X1
    const be = A?.tk && A?.cpl ? A.cpl / A.tk : null;
    const M = [
      ['user', 'Leads', fmtN(A?.L), dl(A?.L, B?.L), tip('Leads', [['user', 'Novos no Período', fmtN(A?.L)], ['clock', 'Média por Dia', fmtN(A && nd ? A.L / Math.max(1, nd) : null)], B ? ['clock', 'Período Anterior', fmtN(B.L)] : null])],
      ['coin', 'Custo por Lead', fmtM(A?.cpl), dl(A?.cpl, B?.cpl, 'down'), tip('Custo por Lead', [['coin', 'Agora', fmtM(A?.cpl)], A?.tk ? ['target', 'Máximo no Empate', fmtM(A.tk * (A.conv || 0))] : null], 'Ticket × Conversão = Quanto o Lead Pode Custar Sem Prejuízo.')],
      ['pct', 'Conversão', fmtP(A?.conv), dl(A?.conv, B?.conv), tip('Conversão', [['pct', 'Leads → Vendas', fmtP(A?.conv), be != null && A?.conv != null ? (A.conv >= be ? 'pos' : 'neg') : ''], ['target', 'Mínima Pro Empate', fmtP(be)]])],
      ['cart', 'Vendas', fmtN(A?.S), dl(A?.S, B?.S), tip('Vendas', [['cart', 'No Período', fmtN(A?.S)], ['coin', 'Faturamento Rastreado', fmtM(A?.fat)]])],
      ['tag', 'CPA', fmtM(A?.cac), dl(A?.cac, B?.cac, 'down'), tip('Custo por Venda', [['tag', 'CPA', fmtM(A?.cac)], ['ticket', 'Ticket', fmtM(A?.tk)], ['coin', 'Sobra por Venda', fmtM(A?.tk && A?.cac ? A.tk - A.cac : null), A?.tk >= A?.cac ? 'pos' : 'neg']])],
      ['ticket', 'Ticket Médio', fmtM(A?.tk), dl(A?.tk, B?.tk), tip('Ticket Médio', [['ticket', 'Por Venda', fmtM(A?.tk)]])],
      ['click', 'CPC', fmtM(X?.cpcL), dl(X?.cpcL, Tb && Tb.cl ? Tb.sp / Tb.cl : null, 'down'), tip('Custo por Clique', [['click', 'Cliques no Link', fmtN(T?.cl)], ['coin', 'Gasto', fmtM(T?.sp)]])],
      ['eye', 'CTR', fmtP(T?.ctr, 2), dl(T?.ctr, Tb?.ctr), tip('Taxa de Clique', [['eye', 'Impressões', fmtN(T?.im)], ['click', 'Cliques', fmtN(T?.cl)], ['coin', 'CPM', fmtM(T?.cpm)], ['bolt', 'Hook', fmtP(T?.hook)]])],
    ];
    $('rzX1').innerHTML = `<div class="x1-h"><h3>Métricas X1</h3><small>${PER()} · Leads → Vendas no WhatsApp</small></div>
      <div class="x1-g">${M.map(([k, l, v, d, fp]) => `<div class="x1-m" data-fp="${fp}"><span class="x1-l">${ic(k, 15)}${l}</span><b>${v}</b><span class="x1-d">${d || '&nbsp;'}</span></div>`).join('')}</div>`;

    try { renderChart(list, r, true); } catch(_){}
    pulse(X); funnel(T, A); hours(D); hoje(D); criativos(D); estados(D, A); placar(list, r, a);
  }
  window.renderCockpit = render;

  /* atualiza frase a cada hora cheia */
  setInterval(() => { const h = new Date().getHours(); if (!lastGreetKey.startsWith(h + '|')) { lastGreetKey = ''; render(); } }, 60e3);
})();
setTimeout(() => window.renderCockpit?.(), 0);
