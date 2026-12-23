/* Lembretes (23/12): o que ele não pode esquecer. Botão discreto ao lado do sino; clica e abre, clica fora e fecha.
   Moram numa chave própria (painel-lembretes-v1) para uma aba antiga nunca apagar. Entram no backup e na cópia diária.
   Não falam com Meta, Leona nem Cakto e não mexem em número nenhum. */
(function(g){
  const K = 'painel-lembretes-v1', FEITOS = 30;
  /* contas sobre a lista, sem tela (qa/lembretes.test.js) */
  const limpo = s => String(s ?? '').replace(/\r/g, '').trim();
  const arruma = x => {
    const l = (Array.isArray(x?.l) ? x.l : []).filter(i => i && i.id && limpo(i.t)).map(i => ({id:String(i.id), t:limpo(i.t).slice(0, 140), d:limpo(i.d).slice(0, 2000), at:+i.at || 0, ...(i.ok ? {ok:+i.ok} : {})}));
    const feitos = l.filter(i => i.ok).sort((a, b) => b.ok - a.ok).slice(0, FEITOS);
    return {l:[...l.filter(i => !i.ok).sort((a, b) => b.at - a.at), ...feitos], r:{t:String(x?.r?.t || ''), d:String(x?.r?.d || '')}};
  };
  const abertos = x => x.l.filter(i => !i.ok), prontos = x => x.l.filter(i => i.ok);
  g.LB = {K, arruma, abertos, prontos};
  if (typeof document === 'undefined') return;

  const ler = () => { try { return arruma(JSON.parse(localStorage.getItem(K) || 'null')); } catch(_){ return arruma(null); } };
  let M = ler(), edit = null, verFeitos = false, desf = null, tDesf = 0, saindo = null;
  const grava = () => { try { localStorage.setItem(K, JSON.stringify(M)); } catch(_){ g.toast?.('Não consegui guardar: memória do navegador cheia'); } };
  /* sempre parte do que está guardado agora: com duas abas abertas, uma não apaga o lembrete da outra */
  const muda = f => { M = ler(); f(M); M = arruma(M); grava(); conta(); };
  g.LB.dump = () => { const x = ler(); return {l:x.l}; };
  g.LB.restore = x => { if (!Array.isArray(x?.l)) return; muda(m => { m.l = x.l; }); lista(); };

  const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const svg = (p, n, w) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="${w || 1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const I = {nota:'<path d="M9 6h11M9 12h11M9 18h7"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>', mais:'<path d="M12 5v14M5 12h14"/>', ok:'<path d="M5.5 12.5l4.2 4.2 8.8-9.4"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>', seta:'<path d="M9 6l6 6-6 6"/>'};

  const bt = document.createElement('button'); bt.id = 'lbBtn'; bt.type = 'button'; bt.setAttribute('aria-haspopup', 'dialog'); bt.setAttribute('aria-expanded', 'false');
  bt.innerHTML = svg(I.nota, 15) + '<span>Lembretes</span><b></b>';
  const pop = document.createElement('aside'); pop.id = 'lbPop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Lembretes');
  pop.innerHTML = `<header><h3>Lembretes</h3><small></small></header>
    <form class="lb-n" autocomplete="off"><label class="lb-nt">${svg(I.mais, 15)}<input id="lbT" maxlength="140" placeholder="Novo lembrete" aria-label="Título do lembrete"></label>
      <div class="lb-mais"><div><textarea id="lbD" maxlength="2000" rows="2" placeholder="Descrição (opcional)" aria-label="Descrição do lembrete"></textarea><button type="submit">Guardar</button></div></div></form>
    <div class="lb-l"></div><footer><span>Lembrete apagado</span><button type="button" data-b="volta">Desfazer</button></footer>`;
  document.body.append(bt, pop);
  const $ = s => pop.querySelector(s), form = $('form'), iT = $('#lbT'), iD = $('#lbD'), L = $('.lb-l');
  const aberto = () => pop.classList.contains('on');

  function conta(){
    const n = abertos(M).length, b = bt.querySelector('b'); b.textContent = n || ''; bt.classList.toggle('tem', !!n); bt.setAttribute('aria-label', n ? `Lembretes, ${n} pendente${n > 1 ? 's' : ''}` : 'Lembretes');
    $('header small').textContent = n ? `${n} pendente${n > 1 ? 's' : ''}` : '';
    document.documentElement.style.setProperty('--lb-w', bt.offsetWidth + 8 + 'px');
  }
  const linha = (i, novo) => i.id === edit
    ? `<div class="lb-i ed" data-i="${e(i.id)}"><input class="lb-et" maxlength="140" value="${e(i.t)}" aria-label="Título"><textarea class="lb-ed" maxlength="2000" rows="2" placeholder="Descrição (opcional)" aria-label="Descrição">${e(i.d)}</textarea></div>`
    : `<div class="lb-i${i.ok ? ' ok' : ''}${i.id === novo ? ' novo' : ''}" data-i="${e(i.id)}"><button type="button" class="lb-c" data-b="ok" aria-label="${i.ok ? 'Voltar para pendente' : 'Marcar como feito'}">${svg(I.ok, 12, 2.6)}</button>
        <div class="lb-x" ${i.ok ? '' : 'data-b="edita" role="button" tabindex="0" title="Clique para editar"'}><b>${e(i.t)}</b>${i.d ? `<p>${e(i.d)}</p>` : ''}</div>
        <button type="button" class="lb-d" data-b="apaga" aria-label="Apagar">${svg(I.x, 12, 2.2)}</button></div>`;
  function lista(novo){
    const A = abertos(M), F = prontos(M), y = L.scrollTop;
    L.innerHTML = (A.length ? A.map(i => linha(i, novo)).join('') : `<p class="lb-v">Nada pendente.</p>`)
      + (F.length ? `<button type="button" class="lb-f${verFeitos ? ' on' : ''}" data-b="feitos" aria-expanded="${verFeitos}">${svg(I.seta, 12, 2.2)}Feitos <i>${F.length}</i></button>${verFeitos ? F.map(i => linha(i)).join('') : ''}` : '');
    L.scrollTop = y;
  }
  /* guarda o que ele escreveu na edição; título apagado = continua o de antes */
  function fechaEd(vale = true){
    if (!edit) return; const c = L.querySelector('.lb-i.ed'), id = edit, t = limpo(c?.querySelector('.lb-et').value), d = limpo(c?.querySelector('.lb-ed').value); edit = null;
    if (vale && c) muda(m => { const i = m.l.find(x => x.id === id); if (i){ if (t) i.t = t; i.d = d; } });
    lista();
  }
  const solta = () => form.classList.toggle('on', document.activeElement === iT || document.activeElement === iD || !!(iT.value.trim() || iD.value.trim()));
  function rascunho(){ M = ler(); M.r = {t:iT.value, d:iD.value}; grava(); }
  function cria(){
    const t = limpo(iT.value), d = limpo(iD.value); if (!t){ iT.focus(); return; }
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    muda(m => { m.l.unshift({id, t, d, at:Date.now()}); m.r = {t:'', d:''}; });
    iT.value = iD.value = ''; L.scrollTop = 0; lista(id); iT.focus(); solta();
  }
  const semDesf = () => { clearTimeout(tDesf); desf = null; pop.classList.remove('dz'); };

  function abre(v){
    if (v === aberto()) return;
    if (v){ M = ler(); iT.value = M.r.t; iD.value = M.r.d; edit = null; verFeitos = false; conta(); lista(); L.scrollTop = 0; solta(); }
    else { fechaEd(); semDesf(); if (pop.contains(document.activeElement)) document.activeElement.blur(); }
    pop.classList.toggle('on', v); bt.classList.toggle('on', v); bt.setAttribute('aria-expanded', String(v));
    if (v && !abertos(M).length) setTimeout(() => { if (aberto()) iT.focus({preventScroll:true}); }, 60);
  }
  bt.addEventListener('click', () => abre(!aberto()));
  document.addEventListener('pointerdown', ev => {
    if (!aberto()) return;
    if (!pop.contains(ev.target) && !bt.contains(ev.target)) return abre(false);
    if (edit && !ev.target.closest('.lb-i.ed') && !ev.target.closest('[data-b]')) fechaEd();
  });
  addEventListener('keydown', ev => { if (ev.key === 'Escape' && aberto()) edit ? fechaEd(false) : abre(false); });

  form.addEventListener('focusin', () => { if (edit) fechaEd(); solta(); });
  form.addEventListener('focusout', () => setTimeout(solta, 0));
  form.addEventListener('input', rascunho);
  form.addEventListener('submit', ev => { ev.preventDefault(); cria(); });
  iT.addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.isComposing){ ev.preventDefault(); iT.value.trim() && iD.focus(); } });
  iD.addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing){ ev.preventDefault(); cria(); } });
  L.addEventListener('keydown', ev => {
    if (ev.key !== 'Enter' || ev.isComposing) return;
    if (ev.target.matches('.lb-et') || (ev.target.matches('.lb-ed') && !ev.shiftKey)){ ev.preventDefault(); fechaEd(); }
    else if (ev.target.matches('.lb-x')){ ev.preventDefault(); ev.target.click(); }
  });
  pop.addEventListener('click', ev => {
    const b = ev.target.closest('[data-b]'); if (!b) return; const a = b.dataset.b, box = b.closest('[data-i]'), id = box?.dataset.i;
    if (a === 'volta'){ const x = desf; semDesf(); if (x){ muda(m => { if (!m.l.some(i => i.id === x.id)) m.l.push(x); }); lista(); } return; }
    if (a === 'feitos'){ if (edit) fechaEd(); verFeitos = !verFeitos; lista(); return; }
    if (!id || saindo === id) return; if (edit && edit !== id) fechaEd();
    if (a === 'edita'){ if (String(getSelection())) return; edit = id; lista(); const t = L.querySelector('.lb-et'); t.focus({preventScroll:true}); t.setSelectionRange(t.value.length, t.value.length); return; }
    /* o risco e a saída aparecem antes de a linha ir para Feitos */
    const el = L.querySelector(`[data-i="${CSS.escape(id)}"]`), some = f => { saindo = id; el?.classList.add('sai'); setTimeout(() => { saindo = null; f(); if (!edit) lista(); }, 260); };
    if (a === 'ok'){ const volta = !!M.l.find(i => i.id === id)?.ok; if (!volta) el?.classList.add('ok'); const faz = () => muda(m => { const i = m.l.find(x => x.id === id); if (i){ if (volta) delete i.ok; else i.ok = Date.now(); } }); faz(); setTimeout(() => some(() => {}), volta ? 0 : 320); }
    if (a === 'apaga'){ const x = M.l.find(i => i.id === id); semDesf(); muda(m => { m.l = m.l.filter(i => i.id !== id); }); some(() => {}); desf = x; pop.classList.add('dz'); tDesf = setTimeout(semDesf, 7000); }
  });
  addEventListener('storage', ev => { if (ev.key !== K) return; M = ler(); conta(); if (aberto() && !edit) lista(); });
  conta(); document.fonts?.ready.then(conta); addEventListener('resize', conta);
  g.LB.abre = abre;
})(typeof window === 'undefined' ? globalThis : window);
