/* Grade de widgets do Resumo (GridStack): arrastar, redimensionar com encaixe em tamanhos (estilo iPhone),
   biblioteca de widgets, grupos/pacotes, menu por widget, desfazer/refazer, salvar/cancelar.
   Guarda só a preferência de layout (painel-grid-v1). Não toca em dados. */
(() => {
  const KEY = 'painel-grid-v1', CDN = 'https://cdn.jsdelivr.net/npm/gridstack@10.3.1/dist/';
  const host = document.getElementById('gs'); if (!host) return;
  const RZ = () => window.RZ;
  let grid = null, lastD = null, perCache = {}, editing = false, snap = null, hist = [], hi = -1, seq = 0;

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
  const slot = () => `${dev()}::${curOffer()}`;
  const layoutOf = id => { const v = readAll(); const raw = v[`${dev()}::${id}`] || v[dev()] || v.desktop || null; return isDirectOffer(id) ? directify(raw || RZ().DEFAULT) : raw; };
  const load = () => layoutOf(curOffer());
  const store = items => { try { const v = readAll(); v[slot()] = items; v.v = 2; localStorage.setItem(KEY, JSON.stringify(v)); } catch(_){} };
  const sig = x => { const o = x.o || {}; return x.t + '|' + (o.m || o.p || (o.items ? o.items.map(i => i.t + ':' + (i.o?.m || '')).join(',') : '') || (o.ms ? o.ms.join(',') : '')); };
  const has = x => grid && grid.getGridItems().some(el => sig(el._it) === sig(x));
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
    if (it.auto) el.setAttribute('gs-auto-position', 'true');
    const C = RZ().CAT[it.t] || {}, s = C.sizes || [[3, 2]];
    el.setAttribute('gs-min-w', Math.min(...s.map(q => q[0]))); el.setAttribute('gs-min-h', Math.min(...s.map(q => q[1])));
    el.setAttribute('gs-max-w', Math.max(...s.map(q => q[0]))); el.setAttribute('gs-max-h', Math.max(...s.map(q => q[1])));
    el.innerHTML = `<div class="grid-stack-item-content wgi ${it.st === 'plain' ? 'plain' : 'card'}" data-t="${it.t}">
      <div class="wg-tl"><span class="wg-drag" title="Arrastar">${RZ().ic('grid', 13)}<b>${RZ().esc(titleOf(it))}</b></span><button class="wg-menu" title="Opções">⋯</button></div>
      <div class="wg-body" data-id="${it.id}"></div></div>`;
    el._it = it;
    return el;
  }
  const items = () => grid ? grid.getGridItems().map(el => { const n = el.gridstackNode, it = el._it; return {...it, x:n.x, y:n.y, w:n.w, h:n.h, auto:undefined}; }) : [];

  function build(list){ list = (list || []).filter(it => RZ().CAT[it.t]); /* widget que saiu do catálogo não volta do quadro salvo */
    grid.removeAll(true);
    grid.batchUpdate();
    const seen = new Set(); list = list.filter(it => { const k = sig(it); if (seen.has(k)) return false; seen.add(k); return true; });
    list.forEach(it => { const el = itemEl({...it, id:it.id || uid()}); host.appendChild(el); grid.makeWidget(el); });
    grid.batchUpdate(false);
    renderAll(lastD);
  }

  /* ---------- render ---------- */
  function renderOne(el, D){
    if (!D) return;
    const it = el._it, n = el.gridstackNode, C = RZ().CAT[it.t]; if (!C) return;
    const body = el.querySelector('.wg-body'), sz = RZ().sizeName(n?.w || it.w, n?.h || it.h), o = optsOf(it);
    const prevHtml = body.innerHTML, prevCls = body.className;
    body.className = 'wg-body sz-' + sz;
    const DD = o.per && o.per !== S.ui.period ? (perCache[o.per] ||= RZ().buildD(o.per)) : D;
    try { C.render(body, DD, sz, o); } catch(e){ console.warn('widget', it.t, e); body.innerHTML = '<p class="w-empty">Erro ao montar este widget.</p>'; }
    body.dataset.w = n?.w || it.w; body.dataset.h = n?.h || it.h;
    try { RZ().fit(body); } catch(_){}
    if (body.innerHTML === prevHtml && body.className === prevCls) return;
  }
  function renderAll(D){
    if (D){ lastD = D; perCache = {}; } if (!grid || !lastD) return;
    grid.getGridItems().forEach(el => renderOne(el, lastD)); iguala();
    if (lastD.ck) mostra();
  }
  /* todos os números do Resumo no mesmo tamanho: o maior que cabe em todos os blocos ao mesmo tempo */
  function iguala(){
    if (!host?.clientWidth) return; host.style.removeProperty('--gpn');
    let k = 1; const r = document.createRange();
    host.querySelectorAll('.gp-m>b').forEach(b => { const c = b.parentElement.clientWidth - 12; if (c <= 0 || !b.firstChild) return;
      const f = [...b.childNodes].filter(x => !x.classList?.contains('nf-chip')); r.setStartBefore(f[0]); r.setEndAfter(f[f.length - 1]);
      const z = b.parentElement.getBoundingClientRect().width / b.parentElement.offsetWidth || 1, w = r.getBoundingClientRect().width / z; if (w > c) k = Math.min(k, c / w); });
    if (k < 1) host.style.setProperty('--gpn', Math.max(.55, k * .98).toFixed(3));
  }
  /* F5 sem tremer: a grade nasce escondida e aparece uma vez só, já no tamanho certo e com os números (até 3 s, se os dados demorarem) */
  function mostra(){
    if (!host.classList.contains('gs-abrindo') || mostra.ia) return; mostra.ia = 1;
    requestAnimationFrame(() => requestAnimationFrame(() => { host.classList.remove('gs-abrindo'); setTimeout(() => grid?.setAnimation?.(true), 400); }));
  }

  /* ---------- tamanho com encaixe (estilo iPhone) ---------- */
  function snapSize(el){
    const it = el._it, n = el.gridstackNode, s = RZ().CAT[it.t]?.sizes || [[n.w, n.h]];
    const best = s.reduce((b, q) => { const d = Math.abs(q[0] - n.w) * 1.4 + Math.abs(q[1] - n.h); return d < b.d ? {q, d} : b; }, {q:s[0], d:1e9}).q;
    if (best[0] !== n.w || best[1] !== n.h) grid.update(el, {w:best[0], h:best[1]});
  }

  /* ---------- histórico ---------- */
  const pushHist = () => { const s = JSON.stringify(items()); if (hist[hi] === s) return; hist = hist.slice(0, hi + 1); hist.push(s); hi = hist.length - 1; syncBar(); };
  const goHist = d => { const j = hi + d; if (j < 0 || j >= hist.length) return; hi = j; build(JSON.parse(hist[hi])); syncBar(); };

  /* ---------- barra de edição + biblioteca ---------- */
  const bar = document.createElement('div'); bar.className = 'wg-bar-ed';
  bar.innerHTML = `<span class="wg-bt"><i></i>Mexendo nos Widgets</span><div class="wg-ba">
    <button data-a="undo" title="Desfazer">↶</button><button data-a="redo" title="Refazer">↷</button>
    <button data-a="lib">+ Adicionar Widget</button><button data-a="reset">Restaurar Padrão</button><select class="wg-copy" title="Copia as widgets de outra oferta para esta (dá para desfazer)"></select>
    <button data-a="cancel">Cancelar</button><button data-a="save" class="pri">Salvar</button></div>`;
  const drawer = document.createElement('aside'); drawer.className = 'wg-lib';
  const menu = document.createElement('div'); menu.className = 'wg-pop';
  document.body.append(bar, drawer, menu);
  const fillCopy = () => { const sel = bar.querySelector('.wg-copy'), cur = curOffer(); const os = offersSt().filter(o => o.id !== cur); sel.hidden = !os.length;
    sel.innerHTML = '<option value="">Copiar Widgets de…</option>' + os.map(o => `<option value="${RZ().esc(o.id)}">${RZ().esc(o.name || 'Oferta')}</option>`).join(''); };
  bar.addEventListener('change', e => {
    const sel = e.target.closest('.wg-copy'); if (!sel || !sel.value) return;
    const name = sel.selectedOptions[0].textContent, src = layoutOf(sel.value); sel.value = '';
    build(JSON.parse(JSON.stringify(src || RZ().DEFAULT)).map(it => ({...it, id:uid()}))); pushHist();
    window.toast?.(`Widgets de ${name} copiadas · Salvar para manter`);
  });
  const syncBar = () => { bar.querySelector('[data-a="undo"]').disabled = hi <= 0; bar.querySelector('[data-a="redo"]').disabled = hi >= hist.length - 1; };

  function libHTML(q = ''){
    const {M, CAT, PACKS, ic, esc} = RZ(), ql = q.trim().toLowerCase(), ok = s => !ql || s.toLowerCase().includes(ql);
    const groups = {};
    for (const k in M) if (ok(M[k].l)) (groups[M[k].g] ||= []).push({t:'metric', o:{m:k}, n:M[k].l, ic:M[k].ic, d:'Métrica'});
    for (const k in PACKS) if (ok(PACKS[k].n)) (groups['Grupos Prontos'] ||= []).push({t:'group', o:{p:k}, n:PACKS[k].n, ic:'layers', d:PACKS[k].ms.map(m => M[m]?.l).join(' · '), st:PACKS[k].st, w:PACKS[k].w, h:PACKS[k].h});
    for (const k in (RZ().STACKS || {})){ const P = RZ().STACKS[k]; if (ok(P.n)) (groups['Pilhas'] ||= []).push({t:'stack', o:{items:P.items}, n:P.n, ic:'layers', d:P.items.map(x => x.t === 'metric' ? M[x.o.m]?.l : CAT[x.t]?.n).join(' · '), w:P.w || 3, h:P.h || 2}); }
    for (const k in CAT) if (CAT[k].g && ok(CAT[k].n)) (groups[CAT[k].g] ||= []).push({t:k, n:CAT[k].n, ic:CAT[k].ic, d:CAT[k].sizes.map(s => s.join('×')).join(' · ')});
    const order = ['Grupos Prontos', 'Pilhas', 'Resultado', 'X1 WhatsApp', 'Tráfego Meta', 'Gráficos', 'Criativos', 'Operação'];
    return `<div class="wl-h"><h3>Widgets</h3><button data-a="close" title="Fechar">✕</button></div><input class="wl-q" placeholder="Buscar métrica ou widget" value="${esc(q)}">
      <div class="wl-l">${order.filter(g => groups[g]).map(g => `<h4>${g}</h4>${groups[g].map(x => { const on = has(x) || (CAT[x.t]?.uniq && grid.getGridItems().some(el => el._it.t === x.t)); return `<button class="wl-i ${on ? 'in' : ''}" ${on ? 'disabled' : ''} data-add='${esc(JSON.stringify(x))}'>${ic(x.ic || 'grid', 15)}<span><b>${esc(x.n)}</b><small>${on ? 'Já Está no Resumo' : esc(x.d)}</small></span><i>${on ? '✓' : '+'}</i></button>`; }).join('')}`).join('')}</div>`;
  }
  const openLib = () => { drawer.innerHTML = libHTML(); drawer.classList.add('on'); drawer.querySelector('.wl-q').focus(); };
  drawer.addEventListener('input', e => { if (!e.target.classList.contains('wl-q')) return; const q = e.target.value, pos = e.target.selectionStart; drawer.innerHTML = libHTML(q); const i = drawer.querySelector('.wl-q'); i.focus(); i.setSelectionRange(pos, pos); });
  drawer.addEventListener('click', e => {
    if (e.target.closest('[data-a="close"]')) return drawer.classList.remove('on');
    const b = e.target.closest('[data-add]'); if (!b) return;
    const x = JSON.parse(b.dataset.add), C = RZ().CAT[x.t];
    if (has(x) || (C.uniq && grid.getGridItems().some(el => el._it.t === x.t))){ window.toast?.('Esse widget já está no Resumo'); return; }
    const [w, h] = x.w ? [x.w, x.h] : C.sizes[0];
    const el = itemEl({id:uid(), t:x.t, o:x.o, st:x.st || 'card', w, h, auto:true});
    host.appendChild(el); grid.makeWidget(el); renderOne(el, lastD); pushHist();
    { const q = drawer.querySelector('.wl-q')?.value || '', sc = drawer.querySelector('.wl-l')?.scrollTop || 0; drawer.innerHTML = libHTML(q); drawer.querySelector('.wl-l').scrollTop = sc; }
    el.scrollIntoView({behavior:'smooth', block:'center'}); el.classList.add('wg-new'); setTimeout(() => el.classList.remove('wg-new'), 1200);
  });

  /* menu de cada widget */
  let menuEl = null;
  function openMenu(el, btn){
    menuEl = el; const it = el._it, {CAT, M, esc} = RZ(), C = CAT[it.t], n = el.gridstackNode, o = optsOf(it);
    const SN = {P:'Pequeno', M:'Médio', G:'Grande', XG:'Faixa'};
    let h = `<h4>Tamanho</h4><div class="wp-sz">${C.sizes.map(([w, hh]) => `<button data-sz="${w},${hh}" class="${n.w === w && n.h === hh ? 'on' : ''}"><i style="--w:${w};--h:${hh}"></i>${SN[RZ().sizeName(w, hh)]} <small>${w}×${hh}</small></button>`).join('')}</div>
      <h4>Estilo</h4><div class="wp-st"><button data-st="card" class="${it.st !== 'plain' ? 'on' : ''}">Card</button><button data-st="plain" class="${it.st === 'plain' ? 'on' : ''}">Sem Moldura</button></div>`;
    const PERS = [['', 'Seguir o Filtro'], ['today', 'Hoje'], ['yesterday', 'Ontem'], ['7', '7 Dias'], ['30', '30 Dias']];
    if (['metric', 'group', 'stack'].includes(it.t)) h += `<h4>Período</h4><div class="wp-pe">${PERS.map(([v, l]) => `<button data-pe="${v}" class="${(o.per || '') === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    if (it.t === 'stack'){ const nm = x => x.t === 'metric' ? M[x.o?.m]?.l : CAT[x.t]?.n;
      h += `<h4>Itens da Pilha</h4><div class="wp-si">${(o.items || []).map((x, k) => `<div><span>${esc(nm(x) || x.t)}</span><button data-sx="${k}" title="Tirar da pilha">✕</button></div>`).join('')}</div>
        <select class="wp-sa"><option value="">+ Adicionar à Pilha…</option>${Object.entries(M).map(([k, m]) => `<option value="m:${k}">${esc(m.l)}</option>`).join('')}${Object.entries(CAT).filter(([k, C2]) => C2.g && !C2.uniq).map(([k, C2]) => `<option value="t:${k}">${esc(C2.n)}</option>`).join('')}</select>`; }
    if (it.t === 'metric') h += `<h4>Métrica</h4><select class="wp-m">${Object.entries(M).map(([k, m]) => `<option value="${k}" ${o.m === k ? 'selected' : ''}>${m.g} · ${esc(m.l)}</option>`).join('')}</select>`;
    if (it.t === 'group') h += `<h4>Métricas do Grupo <small>(até 6)</small></h4><div class="wp-ms">${Object.entries(M).map(([k, m]) => `<label><input type="checkbox" value="${k}" ${o.ms?.includes(k) ? 'checked' : ''}>${esc(m.l)}</label>`).join('')}</div>`;
    h += `<div class="wp-ac">${it.t !== 'stack' && !C.uniq && it.t !== 'group' ? '<button data-x="stk">Transformar em Pilha</button>' : ''}<button data-x="del" class="neg">Remover</button></div>`;
    menu.innerHTML = h; menu.classList.add('on');
    const r = btn.getBoundingClientRect(), z = parseFloat(document.documentElement.style.zoom) || 1;
    let x = r.right / z - 280, y = r.bottom / z + 6; x = Math.max(8, Math.min(x, innerWidth / z - 290)); if (y + menu.offsetHeight > innerHeight / z - 84) y = Math.max(8, r.top / z - menu.offsetHeight - 6);
    menu.style.left = x + 'px'; menu.style.top = y + 'px';
  }
  const closeMenu = () => { menu.classList.remove('on'); menuEl = null; };
  menu.addEventListener('click', e => {
    const el = menuEl; if (!el) return; const it = el._it;
    const sz = e.target.closest('[data-sz]'); if (sz){ const [w, h] = sz.dataset.sz.split(',').map(Number); grid.update(el, {w, h}); renderOne(el, lastD); pushHist(); return openMenu(el, el.querySelector('.wg-menu')); }
    const st = e.target.closest('[data-st]'); if (st){ it.st = st.dataset.st; const c = el.querySelector('.wgi'); c.classList.toggle('plain', it.st === 'plain'); c.classList.toggle('card', it.st !== 'plain'); pushHist(); return openMenu(el, el.querySelector('.wg-menu')); }
    const pe = e.target.closest('[data-pe]'); if (pe){ it.o = {...(it.o || {}), per:pe.dataset.pe || undefined}; renderOne(el, lastD); pushHist(); return openMenu(el, el.querySelector('.wg-menu')); }
    const sx = e.target.closest('[data-sx]'); if (sx){ const items = [...(optsOf(it).items || [])]; items.splice(+sx.dataset.sx, 1); it.o = {...it.o, items}; el.querySelector('.wg-body').innerHTML = ''; renderOne(el, lastD); pushHist(); return openMenu(el, el.querySelector('.wg-menu')); }
    const x = e.target.closest('[data-x]'); if (!x) return;
    if (x.dataset.x === 'stk'){ const self = {t:it.t, o:JSON.parse(JSON.stringify(it.o || {}))}; it.t = 'stack'; it.o = {items:[self]}; el.querySelector('.wgi').dataset.t = 'stack'; el.querySelector('.wg-tl b').textContent = 'Pilha'; const n = el.gridstackNode, sz2 = RZ().CAT.stack.sizes; if (!sz2.some(q => q[0] === n.w && q[1] === n.h)) grid.update(el, {w:3, h:2}); el.querySelector('.wg-body').innerHTML = ''; renderOne(el, lastD); pushHist(); return openMenu(el, el.querySelector('.wg-menu')); }
    if (x.dataset.x === 'del'){ grid.removeWidget(el); closeMenu(); pushHist(); }
    if (x.dataset.x === 'dup'){ if (RZ().CAT[it.t].uniq) return window.toast?.('Esse widget só pode aparecer uma vez'); const n = el.gridstackNode, c = itemEl({...it, id:uid(), o:JSON.parse(JSON.stringify(it.o || {})), w:n.w, h:n.h, auto:true}); host.appendChild(c); grid.makeWidget(c); renderOne(c, lastD); closeMenu(); pushHist(); }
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
    window.applyZoom?.(); /* a grade arrasta/redimensiona errado com zoom de CSS: edita em 100% */
    grid.setStatic(!on);
    if (on){ snap = JSON.stringify(items()); hist = [snap]; hi = 0; syncBar(); fillCopy(); }
    else { drawer.classList.remove('on'); closeMenu(); }
    renderAll();
  }
  const salva = () => { store(items()); setEdit(false); window.toast?.('Resumo salvo'); };
  /* botão do menu: abre a edição; clicar de novo (ou ir para outra tela) guarda e fecha */
  const toggle = () => { if (!grid) return; editing ? salva() : setEdit(true); };
  new MutationObserver(() => { if (editing && document.body.dataset.screen !== 'sec-resumo') salva(); }).observe(document.body, {attributes:true, attributeFilter:['data-screen']});
  bar.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'undo') goHist(-1); if (a === 'redo') goHist(1); if (a === 'lib') openLib();
    if (a === 'reset'){ build(RZ().DEFAULT.map(it => ({...it, id:uid()}))); pushHist(); }
    if (a === 'cancel'){ build(JSON.parse(snap)); setEdit(false); }
    if (a === 'save') salva();
  });
  host.addEventListener('click', e => { const b = e.target.closest('.wg-menu'); if (b) openMenu(b.closest('.grid-stack-item'), b); });
  addEventListener('keydown', e => {
    if (!editing) return;
    if (e.key === 'Escape'){ if (menu.classList.contains('on')) return closeMenu(); if (drawer.classList.contains('on')) return drawer.classList.remove('on'); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z'){ e.preventDefault(); goHist(e.shiftKey ? 1 : -1); }
  });

  /* ---------- reordenar métricas dentro do grupo (modo Personalizar): arraste uma métrica sobre outra e elas trocam de lugar ---------- */
  let mv = null;
  const mvTo = e => { const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('.gp-m[data-k]'); return t && mv && mv.el.contains(t) && t !== mv.src ? t : null; };
  const mvEnd = () => { if (!mv) return; mv.src.classList.remove('mv-src'); mv.el.querySelectorAll('.mv-to').forEach(x => x.classList.remove('mv-to')); document.body.classList.remove('mv-on'); mv = null; };
  document.addEventListener('pointerdown', e => {
    if (!editing || e.button) return; const m = e.target.closest('.wg-body .gp-m[data-k]'); if (!m) return;
    const el = m.closest('.grid-stack-item'); if (!el || el._it?.t !== 'group') return;
    e.preventDefault(); e.stopPropagation(); mv = {el, k:m.dataset.k, src:m}; m.classList.add('mv-src'); document.body.classList.add('mv-on');
  }, true);
  document.addEventListener('pointermove', e => { if (!mv) return; mv.el.querySelectorAll('.mv-to').forEach(x => x.classList.remove('mv-to')); mvTo(e)?.classList.add('mv-to'); });
  document.addEventListener('pointerup', e => {
    if (!mv) return; const {el, k} = mv, t = mvTo(e); mvEnd(); if (!t) return;
    const it = el._it, ms = [...(optsOf(it).ms || [])], a = ms.indexOf(k), b = ms.indexOf(t.dataset.k); if (a < 0 || b < 0) return;
    [ms[a], ms[b]] = [ms[b], ms[a]]; it.o = {...it.o, ms}; renderOne(el, lastD); pushHist();
  });
  document.addEventListener('pointercancel', mvEnd);

  /* ---------- iniciar ---------- */
  function init(){
    grid = GridStack.init({column:12, cellHeight:84, margin:8, float:false, animate:false, staticGrid:true, /* animação só depois de aparecer (para arrastar), senão os cartões "esticam" no F5 */
      draggable:{handle:'.wg-drag'}, resizable:{handles:'se,e,s'}, alwaysShowResizeHandle:true,
      columnOpts:{breakpointForWindow:true, breakpoints:[{w:820, c:1}]}}, host);
    grid.on('resizestop', (e, el) => { snapSize(el); renderOne(el, lastD); pushHist(); });
    grid.on('dragstop', () => pushHist());
    grid.on('resize', (e, el) => { const n = el.gridstackNode; el.querySelector('.wg-body').className = 'wg-body sz-' + RZ().sizeName(n.w, n.h); });
    if (window.ResizeObserver) new ResizeObserver(iguala).observe(host); document.fonts?.ready?.then(iguala);
    let builtOffer = curOffer();
    const saved = load();
    lastD = lastD || RZ()?.buildD?.();
    build((saved || RZ().DEFAULT).map(it => ({...it, id:it.id || uid()})));
    setTimeout(mostra, 3000);
    const b = document.getElementById('wgEditBtn'); if (b) b.addEventListener('click', () => setEdit(!editing));
    window.WG.renderAll = D => {
      if (grid && builtOffer !== curOffer()){
        builtOffer = curOffer();
        lastD = D || lastD || RZ()?.buildD?.();
        build((load() || RZ().DEFAULT).map(it => ({...it, id:it.id || uid()})));
        return;
      }
      return renderAll(D);
    };
  }
  let rzT; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => renderAll(), 250); });
  window.WG = {renderAll, renderOne:el => renderOne(el, lastD), grid:() => grid, edit:() => setEdit(true), toggle};

  if (window.GridStack) init();
  else if (document.querySelector('script[src*="gridstack-all"]') && document.readyState === 'loading') addEventListener('DOMContentLoaded', () => window.GridStack ? init() : carrega()); /* a grade já vem na página: espera, sem baixar de novo */
  else carrega();
  function carrega(){
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = CDN + 'gridstack.min.css'; document.head.appendChild(css);
    const s = document.createElement('script'); s.src = CDN + 'gridstack-all.js'; s.onload = init; s.onerror = () => { host.innerHTML = '<p class="w-empty">Não consegui carregar a grade. Atualize a página.</p>'; }; document.head.appendChild(s);
  }
})();
