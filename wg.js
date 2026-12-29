/* Widgets do Resumo, só nas duas laterais da tela; o meio é o feed (resumo.js). Refeito em 29/12 sem biblioteca de fora: com o zoom da tela dele,
   a GridStack soltava o cartão do mouse e a lateral vazia só aceitava widget no topo. As contas de lugar ficam em grade.js.
   Igual ao iPhone: segurar 1,5 s numa widget entra no modo de mexer; arrasta por qualquer parte, de um lado para o outro; − tira; clicar abre os tamanhos; clicar fora guarda.
   Guarda só a preferência de layout (painel-grid-v1, em "pacote::oferta" = {l, r}). Os desenhos antigos continuam guardados, sem uso. Não toca em dados. */
(() => {
  const KEY = 'painel-grid-v1', rz = document.getElementById('rzG'), LADO = {l:document.getElementById('wgL'), r:document.getElementById('wgR')}; if (!rz || !LADO.l || !LADO.r) return;
  const COL = GRADE.COL, LIN = 84, SEGURA = 1500, RZ = () => window.RZ, esc = s => RZ().esc(s), K2 = ['l', 'r'];
  let P = {l:[], r:[]}, EL = {}, lastD = null, editing = false, snap = null, hist = [], hi = -1, seq = 0, pronto = false, oferta = null;

  const zoom = () => parseFloat(document.documentElement.style.zoom) || 1, uid = () => 'w' + Date.now().toString(36) + (seq++).toString(36);
  const st0 = () => { try { return JSON.parse(localStorage.getItem('painel-lt-v1') || '{}'); } catch(_){ return {}; } }, curOffer = () => st0()?.ui?.offer || 'all', offersSt = () => st0().offers || [];
  const direta = id => /latam|direct/i.test(offersSt().find(o => o.id === id)?.name || '');
  const readAll = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch(_){ return {}; } };
  const CAT = () => RZ().CAT, tam = t => CAT()[t]?.sizes || [[3, 3]], todos = () => [...P.l, ...P.r], tem = t => todos().find(i => i.t === t);
  const serve = t => !CAT()[t].so || CAT()[t].so === (direta(curOffer()) ? 'dir' : 'x1'), listaT = () => Object.keys(CAT()).filter(serve);
  /* só o que existe, uma de cada, num tamanho que ela tem */
  const limpa = q => { const v = new Set(), f = L => GRADE.monta((L || []).filter(i => CAT()[i.t] && !v.has(i.t) && v.add(i.t)).map(i => { const s = tam(i.t).reduce((b, z) => { const d = Math.abs(z[0] - i.w) * 9 + Math.abs(z[1] - i.h); return d < b.d ? {z, d} : b; }, {z:tam(i.t)[0], d:1e9}).z; return {t:i.t, id:i.id || uid(), x:i.x, y:i.y, w:s[0], h:s[1]}; })); return {l:f(q.l), r:f(q.r)}; };
  const layoutOf = id => { const v = readAll()['pacote::' + id]; return limpa(v?.l && v?.r ? v : direta(id) ? RZ().DEFAULT_DIR : RZ().DEFAULT); };
  const nu = q => ({l:GRADE.ordem(q.l).map(({t, id, x, y, w, h}) => ({t, id, x, y, w, h})), r:GRADE.ordem(q.r).map(({t, id, x, y, w, h}) => ({t, id, x, y, w, h}))});
  const store = () => { try { const v = readAll(); v['pacote::' + curOffer()] = nu(P); localStorage.setItem(KEY, JSON.stringify(v)); } catch(_){} };

  /* ---------- montar ---------- */
  function cria(it){ const el = document.createElement('div'), n = esc(CAT()[it.t].n); el.className = 'wi'; el.dataset.id = it.id;
    el.innerHTML = `<div class="wgi" data-t="${it.t}"><div class="wg-body" data-id="${it.id}"></div></div><button type="button" class="wg-x" title="Tirar" aria-label="Tirar ${n}"></button><button type="button" class="wg-menu" title="Tamanho" aria-label="Tamanho de ${n}">⋯</button><span class="wg-rs" title="Puxe para mudar o tamanho"></span>`; return el; }
  const uma = () => { const w = LADO.l.clientWidth; return w > 0 && w < 420; }; /* tela estreita: uma por linha */
  function poe(){ const u = uma();
    for (const k of K2){ let y = 0; for (const it of GRADE.ordem(P[k])){ const el = EL[it.id] ||= cria(it), q = u ? {x:0, y, w:COL, h:it.h} : it; y += it.h; if (el.parentElement !== LADO[k]) LADO[k].appendChild(el);
        el.style.cssText = `left:${q.x / COL * 100}%;top:${q.y * LIN}px;width:${q.w / COL * 100}%;height:${q.h * LIN}px`; el.classList.toggle('wi-l', q.w === COL); const md = q.w + 'x' + q.h; if (el.dataset.md !== md){ el.dataset.md = md; if (pronto) renderOne(el); } }
      LADO[k].style.height = (u ? y : GRADE.alto(P[k])) * LIN + 'px'; }
    const vivo = new Set(todos().map(i => i.id)); for (const id in EL) if (!vivo.has(id)){ EL[id].remove(); delete EL[id]; } }
  const de = el => todos().find(i => i.id === el.dataset.id);
  function build(q){ P = limpa(q); poe(); renderAll(lastD); }

  /* ---------- desenhar ---------- */
  /* monta fora da tela e só troca o que mudou: widget igual não custa nada. Devolve o corpo que trocou */
  function monta(el, D){ const it = de(el); if (!D || !it) return null; const b = el.querySelector('.wg-body'), f = document.createElement('div'); f.dataset.id = it.id;
    try { CAT()[it.t].render(f, D, {w:it.w, h:it.h}); } catch(e){ console.warn('widget', it.t, e); f.innerHTML = '<p class="w-empty">Não Deu para Montar</p>'; } f.__D = D; for (const k of Object.keys(f)) b[k] = f[k]; const h = it.w + 'x' + it.h + f.innerHTML; if (b.__h === h) return null; b.__h = h; b.replaceChildren(...f.childNodes); return b; }
  const mede = L => { try { RZ().fitAll(L.filter(Boolean)); } catch(e){ console.warn('encaixe', e); } };
  function renderOne(el, D = lastD){ mede([monta(el, D)]); }
  function renderAll(D){ if (D) lastD = D; if (!lastD || !pronto) return; if (oferta !== curOffer()){ oferta = curOffer(); P = layoutOf(oferta); poe(); } sobe(); const L = todos().map(i => EL[i.id] && monta(EL[i.id], lastD)); mede(L); iguala(); if (lastD.ck) mostra(); }
  /* números do feed no mesmo tamanho: o maior que cabe em todos os blocos ao mesmo tempo */
  function iguala(){
    if (!rz.clientWidth) return; rz.style.removeProperty('--gpn');
    let k = 1; const r = document.createRange();
    rz.querySelectorAll('.gp-m>b').forEach(b => { const c = b.parentElement.clientWidth - 12; if (c <= 0 || !b.firstChild) return;
      const f = [...b.childNodes].filter(x => !x.classList?.contains('nf-chip')); r.setStartBefore(f[0]); r.setEndAfter(f[f.length - 1]);
      const z = b.parentElement.getBoundingClientRect().width / b.parentElement.offsetWidth || 1, w = r.getBoundingClientRect().width / z; if (w > c) k = Math.min(k, c / w); });
    if (k < 1) rz.style.setProperty('--gpn', Math.max(.55, k * .98).toFixed(3));
  }
  /* as laterais começam lá em cima, ao lado das ofertas; o feed começa depois dos períodos */
  function sobe(){ const h = document.querySelector('.hdr'); if (!h || !rz.clientWidth) return; rz.style.setProperty('--rz-up', Math.max(0, Math.round((rz.getBoundingClientRect().top - h.getBoundingClientRect().top) / zoom() - 52)) + 'px'); }
  /* F5 sem tremer: as laterais nascem escondidas e aparecem uma vez só, já no tamanho certo e com os números (até 3 s, se os dados demorarem) */
  function mostra(){ if (!rz.classList.contains('gs-abrindo') || mostra.ia) return; mostra.ia = 1; requestAnimationFrame(() => requestAnimationFrame(() => rz.classList.remove('gs-abrindo'))); }

  /* ---------- histórico ---------- */
  const pushHist = () => { const s = JSON.stringify(nu(P)); if (hist[hi] === s) return; hist = hist.slice(0, hi + 1); hist.push(s); hi = hist.length - 1; syncBar(); if (drawer.classList.contains('on')) lista(); };
  const goHist = d => { const j = hi + d; if (j < 0 || j >= hist.length) return; hi = j; P = JSON.parse(hist[hi]); poe(); syncBar(); if (drawer.classList.contains('on')) lista(); };
  const syncBar = () => { bar.querySelector('[data-a="undo"]').disabled = hi <= 0; bar.querySelector('[data-a="redo"]').disabled = hi >= hist.length - 1; bar.querySelector('[data-a="lib"] i').textContent = listaT().filter(t => !tem(t)).length; };

  /* ---------- barra, lista de widgets e tamanhos ---------- */
  const bar = document.createElement('div'); bar.className = 'wg-bar-ed';
  bar.innerHTML = `<span class="wg-bt"><i></i>Mexendo nas Widgets</span><div class="wg-ba">
    <button data-a="undo" title="Desfazer" aria-label="Desfazer">↶</button><button data-a="redo" title="Refazer" aria-label="Refazer">↷</button>
    <button data-a="lib" title="Widgets que ainda não estão na tela">Adicionar <i></i></button><button data-a="arruma" title="Encosta as widgets e tira os espaços vazios">Organizar</button><button data-a="reset" title="Volta ao desenho original">Voltar ao Padrão</button><select class="wg-copy" title="Copia as widgets de outra oferta para esta (dá para desfazer)"></select>
    <button data-a="cancel">Cancelar</button><button data-a="save" class="pri">Pronto</button></div>`;
  const drawer = document.createElement('aside'); drawer.className = 'wg-lib'; const menu = document.createElement('div'); menu.className = 'wg-pop'; document.body.append(bar, drawer, menu);
  const fillCopy = () => { const sel = bar.querySelector('.wg-copy'), os = offersSt().filter(o => o.id !== curOffer()); sel.hidden = !os.length; sel.innerHTML = '<option value="">Copiar Widgets de…</option>' + os.map(o => `<option value="${esc(o.id)}">${esc(o.name || 'Oferta')}</option>`).join(''); };
  bar.addEventListener('change', e => { const sel = e.target.closest('.wg-copy'); if (!sel?.value) return; const nome = sel.selectedOptions[0].textContent, q = layoutOf(sel.value); sel.value = ''; P = limpa({l:q.l.map(i => ({...i, id:''})), r:q.r.map(i => ({...i, id:''}))}); poe(); pushHist(); window.toast?.(`Widgets de ${nome} copiadas · Pronto para manter`); });

  /* a lista mostra a widget de verdade, com os números dele. O que já está na tela fica separado, embaixo, e não dá para pôr de novo */
  function lista(){ const L = listaT(), fora = L.filter(t => !tem(t)), na = L.filter(tem), rol = drawer.querySelector('.wl-l')?.scrollTop || 0, C = CAT();
    drawer.innerHTML = `<div class="wl-h"><h3>Widgets</h3><button type="button" data-a="close" title="Fechar" aria-label="Fechar">✕</button></div><div class="wl-l">
      <h4>Para Adicionar<span>${fora.length}</span></h4>${fora.length ? fora.map(t => `<div class="wl-c" data-add="${t}" role="button" tabindex="0" aria-label="Adicionar ${esc(C[t].n)}"><div class="wl-t"><div><b>${esc(C[t].n)}</b><small>${esc(C[t].q)}</small></div><i>+</i></div><div class="wl-p" style="height:${tam(t)[0][1] * LIN - 14}px"><div class="wgi" data-t="${t}"><div class="wg-body" data-pv="${t}"></div></div></div></div>`).join('') : '<p class="wl-n">Todas já estão na tela.</p>'}
      <h4>Já na Tela<span>${na.length}</span></h4>${na.map(t => `<div class="wl-j"><button type="button" data-ver="${t}" title="Mostrar onde está">${esc(C[t].n)}</button><button type="button" data-tira="${t}">Tirar</button></div>`).join('')}</div>`;
    drawer.querySelectorAll('[data-pv]').forEach(b => { const s = tam(b.dataset.pv)[0]; b.__D = lastD; if (s[0] === COL) { b.closest('.wl-p').classList.add('wl-g'); if (s[1] === 4) b.closest('.wl-p').classList.add('wl-4'); } try { lastD && C[b.dataset.pv].render(b, lastD, {w:s[0], h:s[1]}); RZ().fit(b); } catch(e){ console.warn('prévia', e); } });
    drawer.querySelector('.wl-l').scrollTop = rol; }
  const openLib = () => { closeMenu(); lista(); drawer.classList.add('on'); };
  const pisca = el => { el.scrollIntoView({behavior:'smooth', block:'center'}); el.classList.add('wg-new'); setTimeout(() => el.classList.remove('wg-new'), 1200); };
  const nova = t => { const [w, h] = tam(t)[0]; return {t, id:uid(), x:0, y:0, w, h}; };
  function adiciona(t){ if (!CAT()[t] || tem(t)) return; const it = nova(t), k = GRADE.vaga(P.l, it.w, it.h).y <= GRADE.vaga(P.r, it.w, it.h).y ? 'l' : 'r'; P[k].push({...it, ...GRADE.vaga(P[k], it.w, it.h)}); poe(); pushHist(); pisca(EL[it.id]); }
  function remove(id){ for (const k of K2) if (P[k].some(i => i.id === id)) P[k] = GRADE.tira(P[k], id); closeMenu(); poe(); pushHist(); }
  drawer.addEventListener('click', e => { if (e.target.closest('[data-a="close"]')) return drawer.classList.remove('on'); const v = e.target.closest('[data-ver]'), x = e.target.closest('[data-tira]'); if (v) return pisca(EL[tem(v.dataset.ver).id]); if (x) return remove(tem(x.dataset.tira).id); });
  drawer.addEventListener('keydown', e => { const c = e.target.closest('[data-add]'); if (c && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); adiciona(c.dataset.add); } });

  const nomeT = ([w, h], L) => { const q = L.filter(s => s[0] === w).sort((a, b) => a[1] - b[1]), i = q.findIndex(s => s[1] === h); return (w === COL ? 'Larga' : 'Metade') + ({2:[' Baixa', ' Alta'], 3:[' Baixa', ' Média', ' Alta'], 4:[' Baixa', ' Média', ' Alta', ' Bem Alta']}[q.length]?.[i] || ''); };
  let menuId = null; const closeMenu = () => { menu.classList.remove('on'); menuId = null; };
  function openMenu(el){ const it = de(el), L = tam(it.t), r = el.querySelector('.wg-menu').getBoundingClientRect(), z = zoom(); menuId = it.id;
    menu.innerHTML = `<h4>${esc(CAT()[it.t].n)}</h4><p class="wp-q">${esc(CAT()[it.t].q)}</p><div class="wp-sz">${L.map(s => `<button type="button" data-sz="${s}" class="${s[0] === it.w && s[1] === it.h ? 'on' : ''}"><i style="--w:${s[0]};--h:${s[1]}"></i>${nomeT(s, L)}</button>`).join('')}</div><div class="wp-ac"><button type="button" data-x="del" class="neg">Tirar da Tela</button></div>`;
    menu.classList.add('on'); let y = r.bottom / z + 6; const x = Math.max(8, Math.min(r.right / z - 290, innerWidth / z - 320)); if (y + menu.offsetHeight > innerHeight / z - 84) y = Math.max(8, r.top / z - menu.offsetHeight - 6); menu.style.left = x + 'px'; menu.style.top = y + 'px'; }
  const ladoDe = id => P.l.some(i => i.id === id) ? 'l' : 'r';
  const muda = (base, id, w, h) => { const k = base.l.some(i => i.id === id) ? 'l' : 'r', it = base[k].find(i => i.id === id), o = {l:base.l.map(i => ({...i})), r:base.r.map(i => ({...i}))}; o[k] = GRADE.poe(GRADE.tira(o[k], id), {...it, w, h}); return o; };
  menu.addEventListener('click', e => { const id = menuId; if (!id) return; const s = e.target.closest('[data-sz]'); if (s){ const [w, h] = s.dataset.sz.split(',').map(Number); P = muda(P, id, w, h); poe(); pushHist(); return openMenu(EL[id]); } if (e.target.closest('[data-x="del"]')) remove(id); });
  document.addEventListener('pointerdown', e => { if (menu.classList.contains('on') && !menu.contains(e.target) && !e.target.closest('.wg-menu')) closeMenu(); });

  /* ---------- modo de mexer ---------- */
  function setEdit(on){ editing = on; document.body.classList.toggle('wg-editing', on); if (on){ snap = JSON.stringify(nu(P)); hist = [snap]; hi = 0; syncBar(); fillCopy(); } else { drawer.classList.remove('on'); closeMenu(); fim(true); renderAll(); } }
  const salva = () => { fim(true); store(); setEdit(false); window.toast?.('Widgets salvas'); };
  const pode = () => { if (pronto && !uma()) return true; window.toast?.('Aumente a janela para mexer nas widgets'); return false; };
  const toggle = () => { if (pronto) editing ? salva() : pode() && setEdit(true); };
  new MutationObserver(() => { if (editing && document.body.dataset.screen !== 'sec-resumo') salva(); }).observe(document.body, {attributes:true, attributeFilter:['data-screen']});
  bar.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'undo') goHist(-1); if (a === 'redo') goHist(1); if (a === 'lib') drawer.classList.contains('on') ? drawer.classList.remove('on') : openLib();
    if (a === 'arruma'){ P = {l:GRADE.organiza(P.l), r:GRADE.organiza(P.r)}; poe(); pushHist(); } if (a === 'reset'){ P = limpa(direta(curOffer()) ? RZ().DEFAULT_DIR : RZ().DEFAULT); poe(); pushHist(); }
    if (a === 'cancel'){ P = JSON.parse(snap); poe(); setEdit(false); } if (a === 'save') salva(); });

  /* ---------- arrastar e puxar o tamanho. Tudo medido na tela na hora, então o zoom não atrapalha: o cartão fica preso no ponto em que ele pegou ---------- */
  let sg = null, ar = null, eat = false; /* sg: apertou e ainda não moveu; ar: arrastando */
  const solta = () => { if (!sg) return; clearTimeout(sg.t); sg.el?.classList.remove('wg-seg'); sg = null; };
  function pega(it, x, y, r, el){ /* r: onde o cartão estava na tela */
    const z = zoom(), g = document.createElement('div'); g.className = 'wg-gh'; g.style.width = r.width / z + 'px'; g.style.height = r.height / z + 'px'; g.innerHTML = el.outerHTML; document.body.appendChild(g);
    ar = {id:it.id, it, nova:!P.l.concat(P.r).some(i => i.id === it.id), base:JSON.parse(JSON.stringify(nu(P))), dx:x - r.left, dy:y - r.top, x, y, g, k:'', lado:ladoDe(it.id)}; document.body.classList.add('wg-pegou'); closeMenu(); anda(); passo(); }
  function anda(){ const a = ar; if (!a || a.rs) return; const z = zoom(), gx = a.x - a.dx, gy = a.y - a.dy, m = 7 * z; a.g.style.transform = `translate(${gx / z}px,${gy / z}px)`;
    const RL = LADO.l.getBoundingClientRect(), RR = LADO.r.getBoundingClientRect(), L1 = RL.right + 60 * z, R1 = RR.left - 60 * z, noL = a.x < L1, noR = a.x > R1;
    if (noL || noR) a.lado = noL ? 'l' : 'r'; else if (a.nova){ if (a.k){ a.k = ''; P = JSON.parse(JSON.stringify(a.base)); poe(); } return; } /* no meio: fica no último lugar em que cabia */
    else if (a.k || a.lado === null) return;
    const R = a.lado === 'l' ? RL : RR, d = {id:a.id, lado:a.lado, x:(gx - m - R.left) / R.width * COL, y:Math.max(0, Math.round((gy - m - R.top) / (LIN * z)))}, k = d.lado + (d.x >= 1.5) + d.y; if (k === a.k) return; a.k = k;
    P = GRADE.move(a.base, d, a.it); poe(); document.querySelectorAll('.wi.wg-alvo').forEach(e => e.classList.remove('wg-alvo')); EL[a.id]?.classList.add('wg-alvo'); }
  /* perto da borda de cima ou de baixo, a página rola sozinha */
  function passo(){ const a = ar; if (!a) return; const b = 90, v = a.y < b ? (a.y - b) / 6 : a.y > innerHeight - b ? (a.y - innerHeight + b) / 6 : 0; if (v){ const s = scrollY; scrollBy(0, v); if (scrollY !== s) a.rs ? puxa() : anda(); } a.f = requestAnimationFrame(passo); }
  function fim(volta){ const a = ar; if (!a) return; ar = null; cancelAnimationFrame(a.f); document.body.classList.remove('wg-pegou', 'wg-puxa'); const el = EL[a.id]; el?.classList.remove('wg-alvo', 'wg-pux');
    if (volta){ P = a.base; poe(); a.g?.remove(); return; }
    if (a.g){ const r = EL[a.id]?.querySelector('.wgi').getBoundingClientRect(), z = zoom(); if (r && !matchMedia('(prefers-reduced-motion:reduce)').matches){ el.classList.add('wg-alvo'); a.g.classList.add('wg-cai'); a.g.style.transform = `translate(${r.left / z}px,${r.top / z}px)`; setTimeout(() => { el.classList.remove('wg-alvo'); a.g.remove(); }, 190); } else a.g.remove(); }
    pushHist(); }
  function puxa(){ const a = ar, R = LADO[a.lado].getBoundingClientRect(), b = a.base[a.lado].find(i => i.id === a.id), z = zoom(), w = (a.x - a.dx - R.left) / R.width * COL - b.x, h = (a.y - a.dy - R.top) / (LIN * z) - b.y;
    const s = tam(b.t).reduce((q, t) => { const d = Math.abs(t[0] - w) * 1.4 + Math.abs(t[1] - h); return d < q.d ? {t, d} : q; }, {d:1e9}).t, k = s.join(); if (k === a.k) return; a.k = k; P = muda(a.base, a.id, s[0], s[1]); poe(); }

  for (const k of K2){ const H = LADO[k];
    H.addEventListener('pointerdown', e => { if (e.button || !pronto || ar || e.target.closest('.wg-x,.wg-menu')) return; solta(); const el = e.target.closest('.wi'), x = e.clientX, y = e.clientY;
      if (editing && el && e.target.closest('.wg-rs')){ e.preventDefault(); const r = el.getBoundingClientRect(); ar = {rs:1, id:el.dataset.id, base:JSON.parse(JSON.stringify(nu(P))), lado:k, dx:x - r.right, dy:y - r.bottom, x, y, k:''}; el.classList.add('wg-pux'); document.body.classList.add('wg-pegou', 'wg-puxa'); closeMenu(); passo(); return; }
      sg = {el, x, y}; if (editing) return;
      sg.t = setTimeout(() => { const q = sg; solta(); if (!q || !pode()) return; eat = true; setEdit(true); if (q.el) pega(de(q.el), q.x, q.y, q.el.querySelector('.wgi').getBoundingClientRect(), q.el.querySelector('.wgi')); }, SEGURA); el?.classList.add('wg-seg'); });
    H.addEventListener('click', e => { if (!editing || eat) return; const x = e.target.closest('.wg-x'), m = e.target.closest('.wg-menu'); if (x) remove(x.closest('.wi').dataset.id); if (m) menuId === m.closest('.wi').dataset.id ? closeMenu() : openMenu(m.closest('.wi')); });
    H.addEventListener('dragstart', e => e.preventDefault()); }
  drawer.addEventListener('pointerdown', e => { const c = e.target.closest('[data-add]'); if (c && !e.button) sg = {add:c.dataset.add, c, x:e.clientX, y:e.clientY}; });
  addEventListener('pointermove', e => { if (ar){ if (!e.buttons && e.pointerType === 'mouse') return fim(); /* soltou fora da janela */ ar.x = e.clientX; ar.y = e.clientY; return ar.rs ? puxa() : anda(); }
    if (!sg || Math.hypot(e.clientX - sg.x, e.clientY - sg.y) < 6) return; const q = sg; solta(); if (!editing) return;
    if (q.add){ if (tem(q.add)) return; const w = q.c.querySelector('.wgi'), r = w.getBoundingClientRect(), it = nova(q.add); drawer.classList.remove('on'); pega(it, e.clientX, e.clientY, {width:r.width, height:r.height, left:e.clientX - r.width / 2, top:e.clientY - 40}, w); ar.lado = null; }
    else if (q.el) pega(de(q.el), q.x, q.y, q.el.querySelector('.wgi').getBoundingClientRect(), q.el.querySelector('.wgi')), ar.x = e.clientX, ar.y = e.clientY, anda(); });
  addEventListener('pointerup', e => { const q = sg; solta(); if (ar){ eat = true; const n = ar.nova && !ar.k; fim(n); } else if (q && editing && !eat){ if (q.add) adiciona(q.add); else if (q.el){ if (menuId === q.el.dataset.id) closeMenu(); else openMenu(q.el); } else if (!menu.classList.contains('on')) salva(); }
    if (eat) setTimeout(() => { eat = false; }, 60); });
  ['pointercancel', 'blur'].forEach(n => addEventListener(n, () => { solta(); fim(true); eat = false; })); addEventListener('wheel', () => { if (!editing) solta(); }, {passive:true});
  addEventListener('scroll', () => { if (menu.classList.contains('on')) closeMenu(); }, {passive:true});
  addEventListener('click', e => { if (eat && !e.target.closest('.wg-bar-ed')){ eat = false; e.stopPropagation(); e.preventDefault(); } }, true); /* soltar depois de arrastar não abre nada */
  /* clicar no feed ou no vazio guarda e sai */
  document.addEventListener('pointerdown', e => { if (editing && !ar && !e.target.closest('.wg-l,.wg-bar-ed,.wg-lib,.wg-pop,#dock,.toast,#ntStack') && !menu.classList.contains('on')) salva(); });
  addEventListener('keydown', e => { if (!editing) return;
    if (e.key === 'Escape'){ if (ar) return fim(true); if (menu.classList.contains('on')) return closeMenu(); if (drawer.classList.contains('on')) return drawer.classList.remove('on'); return salva(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z'){ e.preventDefault(); goHist(e.shiftKey ? 1 : -1); } });

  /* ---------- iniciar ---------- */
  function init(){ if (window.ResizeObserver){ const ro = new ResizeObserver(() => { sobe(); iguala(); }); ro.observe(rz); ro.observe(document.querySelector('.hdr')); } document.fonts?.ready?.then(iguala);
    oferta = curOffer(); P = layoutOf(oferta); poe(); pronto = true; lastD = lastD || RZ()?.buildD?.(); renderAll(lastD); setTimeout(mostra, 3000); }
  let rzT; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (pronto){ if (editing && uma()) salva(); poe(); renderAll(); } }, 250); });
  window.WG = {renderAll, layout:() => nu(P), falta:() => listaT().filter(t => !tem(t)), edit:() => pode() && setEdit(true), toggle, build};
  init();
})();
