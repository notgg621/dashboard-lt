/* Widgets do Resumo (GridStack), só nas duas laterais da tela; o meio é o feed (resumo.js). Pedido do Rhuan, 29/12, igual ao iPhone:
   segurar 1,5 s numa widget entra no modo de mexer; arrasta por qualquer parte, inclusive de um lado para o outro; − remove; clicar abre as opções; clicar fora guarda.
   Guarda só a preferência de layout (painel-grid-v1, em "lados::oferta" = {l, r}). O desenho antigo de 12 colunas fica guardado e vira laterais na primeira vez. Não toca em dados. */
(() => {
  const KEY = 'painel-grid-v1', CDN = 'https://cdn.jsdelivr.net/npm/gridstack@10.3.1/dist/';
  const rz = document.getElementById('rzG'), LADO = {l:document.getElementById('wgL'), r:document.getElementById('wgR')}; if (!rz || !LADO.l || !LADO.r) return;
  const COL = 6, SEGURA = 1500;
  const RZ = () => window.RZ;
  let G = null, lastD = null, perCache = {}, editing = false, snap = null, hist = [], hi = -1, seq = 0;

  const gd = el => el.gridstackNode?.grid, todos = () => G ? [...G.l.getGridItems(), ...G.r.getGridItems()] : [];
  const dev = () => innerWidth < 820 ? 'mobile' : 'desktop';
  const readAll = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && Array.isArray(v.items)) return {desktop:v.items}; return v || {}; } catch(_){ return {}; } };
  const curOffer = () => { try { return JSON.parse(localStorage.getItem('painel-lt-v1') || '{}')?.ui?.offer || 'all'; } catch(_){ return 'all'; } };
  const offersSt = () => { try { return JSON.parse(localStorage.getItem('painel-lt-v1') || '{}').offers || []; } catch(_){ return []; } };
  const isDirectOffer = (id = curOffer()) => { const o = offersSt().find(x => x.id === id); return !!(o && /latam|direct/i.test(o.name || '')); };
  const directify = items => !items ? null : items.map(it => {
    const mapT = { funil:'funilDirect', estados:'paises' };
    const mapP = { vendasX1:'vendasDirect', x1:'direct' };
    const n = { ...it };
    if (mapT[n.t]) n.t = mapT[n.t];
    if (n.o?.p && mapP[n.o.p]) n.o = { ...n.o, p:mapP[n.o.p] };
    if (n.pack && mapP[n.pack]) n.pack = mapP[n.pack];
    if (Array.isArray(n.items)) n.items = n.items.map(sub => ({ ...sub, ...(mapT[sub.t] ? {t:mapT[sub.t]} : {}), ...(sub.o?.p && mapP[sub.o.p] ? {o:{...sub.o, p:mapP[sub.o.p]}} : {}) }));
    if (Array.isArray(n.o?.items)) n.o = { ...n.o, items:n.o.items.map(sub => ({ ...sub, ...(mapT[sub.t] ? {t:mapT[sub.t]} : {}), ...(sub.o?.p && mapP[sub.o.p] ? {o:{...sub.o, p:mapP[sub.o.p]}} : {}) })) };
    return n;
  });
  /* laterais: metade (3) ou a lateral inteira (6). Só entram tamanhos que cabem */
  const tam = it => { const s = (RZ().CAT[it.t]?.sizes || [[3, 2]]).filter(q => q[0] <= COL); return s.length ? s : [[3, 2]]; };
  /* desenho antigo → laterais: o que agora é do feed sai, e cada widget fica do lado em que já estava */
  const NOFEED = it => it.t === 'chart' || it.t === 'semana' || it.t === 'criativos' || it.t === 'placar' || it.t === 'pulso' /* só repetia CPC, CPA, vendas, leads e ROAS; continua na lista de widgets */ || (it.t === 'group' && it.o?.p === 'resultado');
  /* pilha com uma coisa só vira a própria widget; o que não existe mais sai */
  const solto = it => { if (it.t !== 'stack' || !it.o?.items) return it; const q = it.o.items.filter(s => RZ().CAT[s.t]); return q.length === 1 ? {...it, t:q[0].t, o:q[0].o || {}} : q.length ? {...it, o:{...it.o, items:q}} : {...it, t:''}; };
  const paraLados = velho => {
    const o = {l:[], r:[]}, sob = [], alt = L => L.reduce((a, x) => a + x.w * x.h, 0), ord = x => x.t === 'group' ? 0 : x.t === 'metric' ? 1 : x.w === 3 ? 2 : 3;
    /* "Melhor Dia" já está no feed: no lugar entra o custo por lead */
    const semRep = it => it.t === 'group' && it.o?.ms?.includes('melhor') && !it.o.ms.includes('cpl') ? {...it, o:{...it.o, ms:it.o.ms.map(k => k === 'melhor' ? 'cpl' : k)}} : it;
    [...velho].map(solto).map(semRep).sort((a, b) => (a.y || 0) - (b.y || 0)).forEach(it => { if (!RZ().CAT[it.t] || NOFEED(it)) return; const n = optsOf(it).ms?.length || 4, [w, h] = it.t === 'group' ? (n > 2 ? [6, 3] : [3, 3]) : tam(it)[0], q = {...it, w, h, x:undefined, y:undefined, st:'plain'};
      (it.x || 0) < 3 ? o.l.push(q) : it.x >= 9 ? o.r.push(q) : sob.push(q); });
    sob.forEach(q => (alt(o.l) <= alt(o.r) ? o.l : o.r).push(q));
    /* metades andam em par, com a mesma altura; a que sobra sozinha ocupa a lateral inteira */
    for (const k in o){ o[k].sort((a, b) => ord(a) - ord(b)); const m = o[k].filter(x => x.w === 3), tem = (x, w, h) => tam(x).some(s => s[0] === w && s[1] === h);
      for (let i = 0; i < m.length; i += 2){ const [a, b] = [m[i], m[i + 1]]; if (b){ const h = [5, 4, 3, 2].find(h => tem(a, 3, h) && tem(b, 3, h)); if (h) a.h = b.h = h; } else { const s = tam(a).find(s => s[0] === 6); if (s) [a.w, a.h] = s; } } }
    return o;
  };
  const layoutOf = id => { const v = readAll(), d = isDirectOffer(id) ? directify : x => x, novo = v['lados::' + id]; if (novo?.l && novo?.r) return {l:d(novo.l.map(solto)), r:d(novo.r.map(solto))};
    const velho = v[`desktop::${id}`] || v.desktop; const q = velho?.length ? paraLados(velho) : RZ().DEFAULT; return {l:d(q.l), r:d(q.r)}; };
  const load = () => layoutOf(curOffer());
  const store = q => { try { const v = readAll(); v['lados::' + curOffer()] = q; v.v = 3; localStorage.setItem(KEY, JSON.stringify(v)); } catch(_){} };
  const sig = x => { const o = x.o || {}; return x.t + '|' + (o.m || o.p || (o.items ? o.items.map(i => i.t + ':' + (i.o?.m || '')).join(',') : '') || (o.ms ? o.ms.join(',') : '')); };
  const has = x => todos().some(el => sig(el._it) === sig(x));
  const uid = () => 'w' + Date.now().toString(36) + (seq++).toString(36);

  /* opções resolvidas (pacote → métricas) */
  const optsOf = it => { const o = {...(it.o || {})}; if (o.p && RZ().PACKS[o.p]){ const P = RZ().PACKS[o.p]; return {...P, ...o, ms:o.ms || P.ms}; } return o; };
  const titleOf = it => { const C = RZ().CAT[it.t]; if (it.t === 'stack') return 'Pilha'; if (it.t === 'metric') return RZ().M[it.o?.m]?.l || 'Métrica'; if (it.t === 'group'){ const o = optsOf(it); return o.t || o.n || 'Grupo'; } return C?.n || it.t; };

  /* ---------- montar ---------- */
  function itemEl(it){
    const el = document.createElement('div');
    el.className = 'grid-stack-item';
    el.setAttribute('gs-id', it.id);
    ['x', 'y', 'w', 'h'].forEach(k => it[k] != null && el.setAttribute('gs-' + k, it[k]));
    if (it.auto || it.x == null) el.setAttribute('gs-auto-position', 'true');
    const s = tam(it);
    el.setAttribute('gs-min-w', Math.min(...s.map(q => q[0]))); el.setAttribute('gs-min-h', Math.min(...s.map(q => q[1])));
    el.setAttribute('gs-max-w', Math.max(...s.map(q => q[0]))); el.setAttribute('gs-max-h', Math.max(...s.map(q => q[1])));
    el.innerHTML = `<div class="grid-stack-item-content wgi plain" data-t="${it.t}"><div class="wg-tl"><b>${RZ().esc(titleOf(it))}</b></div><div class="wg-body" data-id="${it.id}"></div></div>
      <button type="button" class="wg-x" title="Tirar" aria-label="Tirar ${RZ().esc(titleOf(it))}"></button><button type="button" class="wg-menu" title="Opções" aria-label="Opções de ${RZ().esc(titleOf(it))}">⋯</button>`;
    el._it = it;
    return el;
  }
  const items = () => { const f = g => g.getGridItems().map(el => { const n = el.gridstackNode; return {...el._it, x:n.x, y:n.y, w:n.w, h:n.h, auto:undefined}; }).sort((a, b) => a.y - b.y || a.x - b.x); return G ? {l:f(G.l), r:f(G.r)} : {l:[], r:[]}; };

  function build(q){
    const seen = new Set();
    for (const k of ['l', 'r']){ const g = G[k]; g.removeAll(true); g.batchUpdate();
      (q?.[k] || []).filter(it => RZ().CAT[it.t] && it.t !== 'chart').forEach(it => { const s = sig(it); if (seen.has(s)) return; seen.add(s); /* nada repetido entre as laterais */
        const el = itemEl({...it, id:it.id || uid()}); LADO[k].appendChild(el); g.makeWidget(el); });
      g.batchUpdate(false); }
    renderAll(lastD);
  }
  const novos = q => { const f = L => L.map(it => ({...JSON.parse(JSON.stringify(it)), id:uid()})); return {l:f(q.l), r:f(q.r)}; };

  /* ---------- render ---------- */
  function renderOne(el, D){
    if (!D) return;
    const it = el._it, n = el.gridstackNode, C = RZ().CAT[it.t]; if (!C) return;
    const body = el.querySelector('.wg-body'), sz = RZ().sizeName(n?.w || it.w, n?.h || it.h), o = {...optsOf(it), alt:n?.h || it.h};
    const prevHtml = body.innerHTML, prevCls = body.className;
    body.className = 'wg-body sz-' + sz;
    const DD = o.per && o.per !== S.ui.period ? (perCache[o.per] ||= RZ().buildD(o.per)) : D;
    try { C.render(body, DD, sz, o); } catch(e){ console.warn('widget', it.t, e); body.innerHTML = '<p class="w-empty">Erro ao montar este widget.</p>'; }
    body.dataset.w = n?.w || it.w; body.dataset.h = n?.h || it.h;
    try { RZ().fit(body); } catch(_){}
    if (body.innerHTML === prevHtml && body.className === prevCls) return;
  }
  function renderAll(D){
    if (D){ lastD = D; perCache = {}; } if (!G || !lastD) return;
    sobe(); todos().forEach(el => renderOne(el, lastD)); iguala();
    if (lastD.ck) mostra();
  }
  /* todos os números do Resumo no mesmo tamanho: o maior que cabe em todos os blocos ao mesmo tempo */
  function iguala(){
    if (!rz.clientWidth) return; rz.style.removeProperty('--gpn');
    let k = 1; const r = document.createRange();
    rz.querySelectorAll('.gp-m>b').forEach(b => { const c = b.parentElement.clientWidth - 12; if (c <= 0 || !b.firstChild) return;
      const f = [...b.childNodes].filter(x => !x.classList?.contains('nf-chip')); r.setStartBefore(f[0]); r.setEndAfter(f[f.length - 1]);
      const z = b.parentElement.getBoundingClientRect().width / b.parentElement.offsetWidth || 1, w = r.getBoundingClientRect().width / z; if (w > c) k = Math.min(k, c / w); });
    if (k < 1) rz.style.setProperty('--gpn', Math.max(.55, k * .98).toFixed(3));
  }
  /* as laterais começam lá em cima, ao lado das ofertas; o feed começa depois dos períodos */
  function sobe(){
    const h = document.querySelector('.hdr'); if (!h || !rz.clientWidth) return; const z = parseFloat(document.documentElement.style.zoom) || 1;
    rz.style.setProperty('--rz-up', Math.max(0, Math.round((rz.getBoundingClientRect().top - h.getBoundingClientRect().top) / z - 52)) + 'px');
  }
  /* F5 sem tremer: a grade nasce escondida e aparece uma vez só, já no tamanho certo e com os números (até 3 s, se os dados demorarem) */
  function mostra(){
    if (!rz.classList.contains('gs-abrindo') || mostra.ia) return; mostra.ia = 1;
    requestAnimationFrame(() => requestAnimationFrame(() => { rz.classList.remove('gs-abrindo'); setTimeout(() => { G?.l.setAnimation(true); G?.r.setAnimation(true); }, 400); }));
  }

  /* ---------- tamanho com encaixe (estilo iPhone) ---------- */
  function snapSize(el){
    const it = el._it, n = el.gridstackNode, s = tam(it);
    const best = s.reduce((b, q) => { const d = Math.abs(q[0] - n.w) * 1.4 + Math.abs(q[1] - n.h); return d < b.d ? {q, d} : b; }, {q:s[0], d:1e9}).q;
    if (best[0] !== n.w || best[1] !== n.h) gd(el).update(el, {w:best[0], h:best[1]});
  }

  /* ---------- histórico ---------- */
  const pushHist = () => { const s = JSON.stringify(items()); if (hist[hi] === s) return; hist = hist.slice(0, hi + 1); hist.push(s); hi = hist.length - 1; syncBar(); };
  const goHist = d => { const j = hi + d; if (j < 0 || j >= hist.length) return; hi = j; build(JSON.parse(hist[hi])); syncBar(); };

  /* ---------- barra de edição + biblioteca ---------- */
  const bar = document.createElement('div'); bar.className = 'wg-bar-ed';
  bar.innerHTML = `<span class="wg-bt"><i></i>Mexendo nas Widgets</span><div class="wg-ba">
    <button data-a="undo" title="Desfazer">↶</button><button data-a="redo" title="Refazer">↷</button>
    <button data-a="lib">+ Widget</button><button data-a="reset">Voltar ao Padrão</button><select class="wg-copy" title="Copia as widgets de outra oferta para esta (dá para desfazer)"></select>
    <button data-a="cancel">Cancelar</button><button data-a="save" class="pri">Pronto</button></div>`;
  const drawer = document.createElement('aside'); drawer.className = 'wg-lib';
  const menu = document.createElement('div'); menu.className = 'wg-pop';
  document.body.append(bar, drawer, menu);
  const fillCopy = () => { const sel = bar.querySelector('.wg-copy'), cur = curOffer(); const os = offersSt().filter(o => o.id !== cur); sel.hidden = !os.length;
    sel.innerHTML = '<option value="">Copiar Widgets de…</option>' + os.map(o => `<option value="${RZ().esc(o.id)}">${RZ().esc(o.name || 'Oferta')}</option>`).join(''); };
  bar.addEventListener('change', e => {
    const sel = e.target.closest('.wg-copy'); if (!sel || !sel.value) return;
    const name = sel.selectedOptions[0].textContent, src = layoutOf(sel.value); sel.value = '';
    build(novos(src)); pushHist();
    window.toast?.(`Widgets de ${name} copiadas · Pronto para manter`);
  });
  const syncBar = () => { bar.querySelector('[data-a="undo"]').disabled = hi <= 0; bar.querySelector('[data-a="redo"]').disabled = hi >= hist.length - 1; };

  const nomeT = (w, h) => w <= 3 ? (['', '', 'Pequena', 'Média', 'Alta'][h] || 'Comprida') : (['', '', 'Faixa', 'Larga', 'Grande'][h] || 'Enorme');
  function libHTML(q = ''){
    const {M, CAT, PACKS, ic, esc} = RZ(), ql = q.trim().toLowerCase(), ok = s => !ql || s.toLowerCase().includes(ql);
    const groups = {};
    for (const k in M) if (ok(M[k].l)) (groups[M[k].g] ||= []).push({t:'metric', o:{m:k}, n:M[k].l, ic:M[k].ic, d:'Métrica'});
    for (const k in PACKS) if (ok(PACKS[k].n)) (groups['Grupos Prontos'] ||= []).push({t:'group', o:{p:k}, n:PACKS[k].n, ic:'layers', d:PACKS[k].ms.map(m => M[m]?.l).join(' · '), st:PACKS[k].st, w:PACKS[k].w, h:PACKS[k].h});
    for (const k in (RZ().STACKS || {})){ const P = RZ().STACKS[k]; if (ok(P.n)) (groups['Pilhas'] ||= []).push({t:'stack', o:{items:P.items}, n:P.n, ic:'layers', d:P.items.map(x => x.t === 'metric' ? M[x.o.m]?.l : CAT[x.t]?.n).join(' · '), w:P.w || 3, h:P.h || 2}); }
    for (const k in CAT) if (CAT[k].g && ok(CAT[k].n)) (groups[CAT[k].g] ||= []).push({t:k, n:CAT[k].n, ic:CAT[k].ic, d:tam({t:k}).map(([w, h]) => nomeT(w, h)).filter((q, i, a) => a.indexOf(q) === i).join(', ')});
    const order = ['Grupos Prontos', 'Pilhas', 'Resultado', 'X1 WhatsApp', 'Tráfego Meta', 'Gráficos', 'Criativos', 'Operação'];
    return `<div class="wl-h"><h3>Widgets</h3><button data-a="close" title="Fechar">✕</button></div><input class="wl-q" placeholder="Buscar métrica ou widget" value="${esc(q)}">
      <div class="wl-l">${order.filter(g => groups[g]).map(g => `<h4>${g}</h4>${groups[g].map(x => { const on = has(x) || (CAT[x.t]?.uniq && todos().some(el => el._it.t === x.t)); return `<button class="wl-i ${on ? 'in' : ''}" ${on ? 'disabled' : ''} data-add='${esc(JSON.stringify(x))}'>${ic(x.ic || 'grid', 15)}<span><b>${esc(x.n)}</b><small>${on ? 'Já Está no Resumo' : esc(x.d)}</small></span><i>${on ? '✓' : '+'}</i></button>`; }).join('')}`).join('')}</div>`;
  }
  const openLib = () => { drawer.innerHTML = libHTML(); drawer.classList.add('on'); drawer.querySelector('.wl-q').focus(); };
  drawer.addEventListener('input', e => { if (!e.target.classList.contains('wl-q')) return; const q = e.target.value, pos = e.target.selectionStart; drawer.innerHTML = libHTML(q); const i = drawer.querySelector('.wl-q'); i.focus(); i.setSelectionRange(pos, pos); });
  drawer.addEventListener('click', e => {
    if (e.target.closest('[data-a="close"]')) return drawer.classList.remove('on');
    const b = e.target.closest('[data-add]'); if (!b) return;
    const x = JSON.parse(b.dataset.add), C = RZ().CAT[x.t];
    if (has(x) || (C.uniq && todos().some(el => el._it.t === x.t))){ window.toast?.('Esse widget já está no Resumo'); return; }
    const [w, h] = x.w && x.w <= COL ? [x.w, x.h] : tam(x)[0], k = G.l.getRow() <= G.r.getRow() ? 'l' : 'r'; /* vai para a lateral mais curta */
    const el = itemEl({id:uid(), t:x.t, o:x.o, st:'plain', w, h, auto:true});
    LADO[k].appendChild(el); G[k].makeWidget(el); renderOne(el, lastD); pushHist();
    { const q = drawer.querySelector('.wl-q')?.value || '', sc = drawer.querySelector('.wl-l')?.scrollTop || 0; drawer.innerHTML = libHTML(q); drawer.querySelector('.wl-l').scrollTop = sc; }
    el.scrollIntoView({behavior:'smooth', block:'center'}); el.classList.add('wg-new'); setTimeout(() => el.classList.remove('wg-new'), 1200);
  });

  /* menu de cada widget */
  let menuEl = null;
  function openMenu(el, btn){
    menuEl = el; const it = el._it, {CAT, M, esc} = RZ(), C = CAT[it.t], n = el.gridstackNode, o = optsOf(it);
    let h = `<h4>Tamanho</h4><div class="wp-sz">${tam(it).map(([w, hh]) => `<button data-sz="${w},${hh}" class="${n.w === w && n.h === hh ? 'on' : ''}"><i style="--w:${w};--h:${hh}"></i>${nomeT(w, hh)}</button>`).join('')}</div>
      `;
    const PERS = [['', 'Seguir o Filtro'], ['today', 'Hoje'], ['yesterday', 'Ontem'], ['7', '7 Dias'], ['30', '30 Dias']];
    if (['metric', 'group', 'stack'].includes(it.t)) h += `<h4>Período</h4><div class="wp-pe">${PERS.map(([v, l]) => `<button data-pe="${v}" class="${(o.per || '') === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    if (it.t === 'stack'){ const nm = x => x.t === 'metric' ? M[x.o?.m]?.l : CAT[x.t]?.n;
      h += `<h4>Itens da Pilha</h4><div class="wp-si">${(o.items || []).map((x, k) => `<div><span>${esc(nm(x) || x.t)}</span><button data-sx="${k}" title="Tirar da pilha">✕</button></div>`).join('')}</div>
        <select class="wp-sa"><option value="">+ Adicionar à Pilha…</option>${Object.entries(M).map(([k, m]) => `<option value="m:${k}">${esc(m.l)}</option>`).join('')}${Object.entries(CAT).filter(([k, C2]) => C2.g && !C2.uniq).map(([k, C2]) => `<option value="t:${k}">${esc(C2.n)}</option>`).join('')}</select>`; }
    if (it.t === 'metric') h += `<h4>Métrica</h4><select class="wp-m">${Object.entries(M).map(([k, m]) => `<option value="${k}" ${o.m === k ? 'selected' : ''}>${m.g} · ${esc(m.l)}</option>`).join('')}</select>`;
    if (it.t === 'group' && o.ms?.length > 1) h += `<h4>Ordem</h4><div class="wp-si wp-or">${o.ms.map((k, i) => `<div><span>${esc(M[k]?.l || k)}</span>${i ? `<button data-up="${i}" title="Subir" aria-label="Subir ${esc(M[k]?.l || k)}">↑</button>` : ''}</div>`).join('')}</div>`;
    if (it.t === 'group') h += `<h4>Métricas do Grupo <small>(até 6)</small></h4><div class="wp-ms">${Object.entries(M).map(([k, m]) => `<label><input type="checkbox" value="${k}" ${o.ms?.includes(k) ? 'checked' : ''}>${esc(m.l)}</label>`).join('')}</div>`;
    h += `<div class="wp-ac">${it.t !== 'stack' && !C.uniq && it.t !== 'group' ? '<button data-x="stk">Transformar em Pilha</button>' : ''}<button data-x="del" class="neg">Remover</button></div>`;
    menu.innerHTML = h; menu.classList.add('on');
    const r = btn.getBoundingClientRect(), z = parseFloat(document.documentElement.style.zoom) || 1;
    let x = r.right / z - 280, y = r.bottom / z + 6; x = Math.max(8, Math.min(x, innerWidth / z - 290)); if (y + menu.offsetHeight > innerHeight / z - 84) y = Math.max(8, r.top / z - menu.offsetHeight - 6);
    menu.style.left = x + 'px'; menu.style.top = y + 'px';
  }
  const tira = el => { gd(el).removeWidget(el); closeMenu(); pushHist(); };
  const closeMenu = () => { menu.classList.remove('on'); menuEl = null; };
  menu.addEventListener('click', e => {
    const el = menuEl; if (!el) return; const it = el._it;
    const sz = e.target.closest('[data-sz]'); if (sz){ const [w, h] = sz.dataset.sz.split(',').map(Number); gd(el).update(el, {w, h}); renderOne(el, lastD); pushHist(); return openMenu(el, el.querySelector('.wg-menu')); }
    const up = e.target.closest('[data-up]'); if (up){ const ms = [...(optsOf(it).ms || [])], i = +up.dataset.up; [ms[i - 1], ms[i]] = [ms[i], ms[i - 1]]; it.o = {...it.o, ms}; renderOne(el, lastD); pushHist(); return openMenu(el, el.querySelector('.wg-menu')); }
    const pe = e.target.closest('[data-pe]'); if (pe){ it.o = {...(it.o || {}), per:pe.dataset.pe || undefined}; renderOne(el, lastD); pushHist(); return openMenu(el, el.querySelector('.wg-menu')); }
    const sx = e.target.closest('[data-sx]'); if (sx){ const items = [...(optsOf(it).items || [])]; items.splice(+sx.dataset.sx, 1); it.o = {...it.o, items}; el.querySelector('.wg-body').innerHTML = ''; renderOne(el, lastD); pushHist(); return openMenu(el, el.querySelector('.wg-menu')); }
    const x = e.target.closest('[data-x]'); if (!x) return;
    if (x.dataset.x === 'stk'){ const self = {t:it.t, o:JSON.parse(JSON.stringify(it.o || {}))}; it.t = 'stack'; it.o = {items:[self]}; el.querySelector('.wgi').dataset.t = 'stack'; el.querySelector('.wg-tl b').textContent = 'Pilha'; const n = el.gridstackNode, sz2 = tam({t:'stack'}); if (!sz2.some(q => q[0] === n.w && q[1] === n.h)) gd(el).update(el, {w:3, h:2}); el.querySelector('.wg-body').innerHTML = ''; renderOne(el, lastD); pushHist(); return openMenu(el, el.querySelector('.wg-menu')); }
    if (x.dataset.x === 'del') tira(el);
  });
  menu.addEventListener('change', e => {
    const el = menuEl; if (!el) return; const it = el._it;
    if (e.target.classList.contains('wp-sa') && e.target.value){ const [k, v] = e.target.value.split(':'), add = k === 'm' ? {t:'metric', o:{m:v}} : {t:v}; it.o = {...it.o, items:[...(optsOf(it).items || []), add]}; renderOne(el, lastD); pushHist(); return openMenu(el, el.querySelector('.wg-menu')); }
    if (e.target.classList.contains('wp-m')){ if (has({t:'metric', o:{m:e.target.value}})){ window.toast?.('Essa métrica já está no Resumo'); e.target.value = it.o?.m; return; } it.o = {...it.o, m:e.target.value}; el.querySelector('.wg-tl b').textContent = titleOf(it); renderOne(el, lastD); pushHist(); }
    if (e.target.closest('.wp-ms')){ const ms = [...menu.querySelectorAll('.wp-ms input:checked')].map(i => i.value).slice(0, 6); const P = optsOf(it); it.o = {...it.o, ms, cols:P.cols && ms.length > 2 ? P.cols : undefined}; renderOne(el, lastD); pushHist(); }
  });
  document.addEventListener('pointerdown', e => { if (menu.classList.contains('on') && !menu.contains(e.target) && !e.target.closest('.wg-menu')) closeMenu(); });

  /* ---------- modo edição ---------- */
  function setEdit(on){
    editing = on; document.body.classList.toggle('wg-editing', on);
    G.l.setStatic(!on); G.r.setStatic(!on);
    if (on){ snap = JSON.stringify(items()); hist = [snap]; hi = 0; syncBar(); fillCopy(); }
    else { drawer.classList.remove('on'); closeMenu(); renderAll(); }
  }
  const salva = () => { store(items()); setEdit(false); window.toast?.('Widgets salvas'); };
  /* botão do menu: abre a edição; clicar de novo (ou ir para outra tela) guarda e fecha */
  const pode = () => { if (G && G.l.getColumn() === COL) return true; window.toast?.('Aumente a janela para mexer nas widgets'); return false; };
  const toggle = () => { if (!G) return; editing ? salva() : pode() && setEdit(true); };
  new MutationObserver(() => { if (editing && document.body.dataset.screen !== 'sec-resumo') salva(); }).observe(document.body, {attributes:true, attributeFilter:['data-screen']});
  bar.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'undo') goHist(-1); if (a === 'redo') goHist(1); if (a === 'lib') openLib();
    if (a === 'reset'){ build(novos(isDirectOffer() ? {l:directify(RZ().DEFAULT.l), r:directify(RZ().DEFAULT.r)} : RZ().DEFAULT)); pushHist(); }
    if (a === 'cancel'){ build(JSON.parse(snap)); setEdit(false); }
    if (a === 'save') salva();
  });
  /* ---------- igual ao iPhone: segurar 1,5 s numa widget entra no modo; dali já dá para arrastar sem soltar ---------- */
  let sg = null, eat = false, ax = 0, ay = 0;
  const solta = () => { if (!sg) return; clearTimeout(sg.t); sg.el?.classList.remove('wg-seg'); sg = null; };
  for (const k in LADO){ const H = LADO[k];
    H.addEventListener('pointerdown', e => { ax = e.clientX; ay = e.clientY; if (editing || e.button || !G) return; solta(); const el = e.target.closest('.grid-stack-item');
      sg = {el, x:e.clientX, y:e.clientY, t:setTimeout(() => { const q = sg; solta(); if (!q || !pode()) return; eat = true; setEdit(true);
        /* a mesma segurada continua como arrasto */
        el?.querySelector('.wgi').dispatchEvent(new MouseEvent('mousedown', {bubbles:true, cancelable:true, button:0, buttons:1, clientX:q.x, clientY:q.y, view:window})); }, SEGURA)};
      el?.classList.add('wg-seg'); });
    H.addEventListener('click', e => { if (!editing) return; const el = e.target.closest('.grid-stack-item'); if (!el) return salva();
      if (e.target.closest('.wg-x')) return tira(el); if (Math.hypot(e.clientX - ax, e.clientY - ay) < 6) openMenu(el, el.querySelector('.wg-menu')); });
    H.addEventListener('dragstart', e => e.preventDefault());
  }
  addEventListener('pointermove', e => { if (sg && Math.hypot(e.clientX - sg.x, e.clientY - sg.y) > 8) solta(); });
  ['pointerup', 'pointercancel', 'blur', 'wheel'].forEach(n => addEventListener(n, () => { solta(); if (eat) setTimeout(() => { eat = false; }, 60); }, {passive:true}));
  addEventListener('click', e => { if (eat){ eat = false; e.stopPropagation(); e.preventDefault(); } }, true); /* soltar depois de segurar não abre nada */
  /* clicar no feed ou no vazio guarda e sai */
  document.addEventListener('pointerdown', e => { if (editing && !e.target.closest('.wg-l,.wg-bar-ed,.wg-lib,.wg-pop,#dock,.toast') && !menu.classList.contains('on')) salva(); });
  addEventListener('keydown', e => {
    if (!editing) return;
    if (e.key === 'Escape'){ if (menu.classList.contains('on')) return closeMenu(); if (drawer.classList.contains('on')) return drawer.classList.remove('on'); return salva(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z'){ e.preventDefault(); goHist(e.shiftKey ? 1 : -1); }
  });

  /* ---------- iniciar ---------- */
  function init(){
    const op = {column:COL, cellHeight:84, margin:7, float:false, animate:false, staticGrid:true, acceptWidgets:true, minRow:2, /* animação só depois de aparecer, senão as widgets "esticam" no F5 */
      draggable:{handle:'.wgi', appendTo:'body', scroll:true}, resizable:{handles:'se'}, alwaysShowResizeHandle:true, columnOpts:{columnMax:COL, breakpoints:[{w:380, c:1}]}};
    G = {l:GridStack.init(op, LADO.l), r:GridStack.init(op, LADO.r)};
    for (const g of [G.l, G.r]){
      g.on('resizestop', (e, el) => { snapSize(el); renderOne(el, lastD); pushHist(); });
      g.on('dragstop', () => setTimeout(pushHist, 0)); g.on('dropped', (e, a, n) => { if (n?.el) renderOne(n.el, lastD); iguala(); pushHist(); });
      g.on('resize', (e, el) => { const n = el.gridstackNode; el.querySelector('.wg-body').className = 'wg-body sz-' + RZ().sizeName(n.w, n.h); });
    }
    if (window.ResizeObserver){ const ro = new ResizeObserver(() => { sobe(); iguala(); }); ro.observe(rz); ro.observe(document.querySelector('.hdr')); } document.fonts?.ready?.then(iguala);
    let builtOffer = curOffer();
    lastD = lastD || RZ()?.buildD?.();
    build(load());
    setTimeout(mostra, 3000);
    window.WG.renderAll = D => {
      if (G && builtOffer !== curOffer()){
        builtOffer = curOffer();
        lastD = D || lastD || RZ()?.buildD?.();
        build(load());
        return;
      }
      return renderAll(D);
    };
  }
  let rzT; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => renderAll(), 250); });
  window.WG = {renderAll, renderOne:el => renderOne(el, lastD), grid:() => G, items, edit:() => setEdit(true), toggle};

  if (window.GridStack) init();
  else if (document.querySelector('script[src*="gridstack-all"]') && document.readyState === 'loading') addEventListener('DOMContentLoaded', () => window.GridStack ? init() : carrega()); /* a grade já vem na página: espera, sem baixar de novo */
  else carrega();
  function carrega(){
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = CDN + 'gridstack.min.css'; document.head.appendChild(css);
    const s = document.createElement('script'); s.src = CDN + 'gridstack-all.js'; s.onload = init; s.onerror = () => { rz.classList.remove('gs-abrindo'); window.toast?.('Não consegui carregar as widgets. Atualize a página.'); }; document.head.appendChild(s);
  }
})();
