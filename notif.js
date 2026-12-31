/* Notificações estilo macOS (canto superior direito) + central permanente com sino.
   Vendas novas, o que mudou em cada oferta e avisos importantes, ao clicar em Atualizar.
   Só a venda avisa sozinha, de minuto em minuto (pedido de 15/12): aviso + som, sem mexer em nenhum número do painel.
   Guarda os últimos 30 avisos e TODAS as vendas do dia neste navegador (painel-notif-v1). */
(() => {
  const KEY = 'painel-notif-v1', MAX = 30; /* o sino guarda só os 30 últimos (pedido de 15/12); na tela aparecem todos */
  let st; try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch(_){}
  st = Object.assign({list:[], seen:{}, sound:true, native:false, boot:false, vol:0.85}, st || {});
  st.list = st.list.filter(n => !/^(Escalar |Cortar .*\?$|.* perdendo força$)/.test(n.title || '')); /* avisos automáticos que saíram em 20/12 */
  /* venda de hoje nunca sai do sino: o limite de 30 vale só para o resto (28/12: leads e cliques empurravam venda para fora) */
  const poda = l => { const h = new Date().setHours(0, 0, 0, 0); let n = 0; return l.filter(x => (x.k === 'sale' && (x.ts >= h || x.at >= h)) || ++n <= MAX); };
  st.list = poda(st.list);
  /* dois volumes (29/12): venda e aviso separados; o da venda começa igual ao geral que ele já usava */
  const volDe = k => { const v = k === 'sale' ? st.vSale ?? st.vol : st.vol; return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : .85; };
  let optsOpen = false;
  const save = () => {
    st.list = poda(st.list);
    const ks = Object.keys(st.seen); if (ks.length > 3000) ks.slice(0, ks.length - 3000).forEach(k => delete st.seen[k]);
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch(_){}
  };
  /* muitos avisos de uma vez: grava e redesenha a central uma vez só */
  let saveT = 0, panRaf = 0;
  const saveSoon = () => { saveT ||= setTimeout(() => { saveT = 0; save(); }, 60); };
  /* Dashboard aberta em duas abas: o sino e o que já foi avisado valem para as duas */
  addEventListener('storage', e => {
    if (e.key !== KEY || !e.newValue) return;
    try {
      const o = JSON.parse(e.newValue), has = new Set((o.list || []).map(n => n.id)), mine = saveT ? st.list.filter(n => !has.has(n.id) && Date.now() - n.at < 2000) : [];
      st = {...st, ...o, list:poda([...mine, ...(o.list || [])]), seen:{...st.seen, ...o.seen}};
      syncBell(); if (panel.classList.contains('on')) renderPanel();
    } catch(_){}
  });
  /* vendas já marcadas, com o aviso ainda esperando o criativo: se a página fechar ou levar F5 nessa hora, desmarca, e o aviso sai na próxima abertura */
  const pend = new Set(), solta = () => { if (!pend.size) return; pend.forEach(id => delete st.seen['s:' + id]); pend.clear(); save(); };
  addEventListener('pagehide', solta);
  addEventListener('pagehide', () => { if (saveT){ clearTimeout(saveT); saveT = 0; save(); } });
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const brl = v => (+v || 0).toLocaleString('pt-BR', {style:'currency', currency:'BRL'});
  const ago = ts => { const m = Math.round((Date.now() - ts) / 60000); if (m < 1) return 'agora'; if (m < 60) return `há ${m} min`; const h = Math.round(m / 60); if (h < 24) return `há ${h}h`; const d = Math.round(h / 24); return d === 1 ? 'ontem' : `há ${d} dias`; };

  /* ícones do app por tipo */
  const ICON = {
    info:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v5M12 8h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    ok:'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    load:'<svg viewBox="0 0 24 24" class="nt-spin"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="2.4"/><path d="M20 12a8 8 0 0 0-8-8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    sale:'<svg viewBox="0 0 24 24"><path d="M12 3v18M16.5 7.5c-.8-1.4-2.4-2-4.5-2-2.6 0-4.5 1.3-4.5 3.2 0 4.6 9.3 2.3 9.3 6.8 0 2-2 3.3-4.8 3.3-2.2 0-3.9-.8-4.8-2.3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    goal:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>',
    up:'<svg viewBox="0 0 24 24"><path d="M4 16l6-6 4 4 6-7M14 7h6v6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    warn:'<svg viewBox="0 0 24 24"><path d="M12 4 2.8 19.5h18.4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v4.5M12 17.2v.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    err:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 9l6 6M15 9l-6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    click:'<svg viewBox="0 0 24 24"><path d="M4 4l7.07 17 2.51-7.39L21 11.07z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    spend:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v10M14.5 9.5c-.5-.9-1.4-1.3-2.5-1.3-1.4 0-2.5.7-2.5 1.8 0 2.5 5 1.3 5 3.8 0 1.1-1.1 1.8-2.6 1.8-1.2 0-2.1-.4-2.6-1.3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    lead:'<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="7" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M19 8v6M16 11h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    ic:'<svg viewBox="0 0 24 24"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><line x1="3" y1="6" x2="21" y2="6" stroke="currentColor" stroke-width="2"/><path d="M16 10a4 4 0 0 1-8 0" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  };
  (() => {
    const s = document.createElement('style');
    /* cor do símbolo por tipo (o fundo do ícone é igual para todos, estilo iPhone — ver fim do mtm.css) */
    s.textContent = `.nt-ic.k-click svg{color:#7cb4ff!important}
      .nt-ic.k-spend svg{color:#f4f4f5!important}
      .nt-ic.k-lead svg{color:#c9a5ff!important}
      .nt-ic.k-ic svg{color:#f5d27a!important}
      .nt.nt-min{align-items:center}.nt.nt-min .nt-tx{justify-content:center}`;
    document.head.appendChild(s);
  })();
  const IC_SLIDERS = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>';
  const IC_TRASH = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>';
  const IC_PLAY = '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M7 5.5v13l11-6.5z"/></svg>';

  /* ---------- interface ---------- */
  const bell = document.createElement('button'); bell.id = 'ntBell'; bell.setAttribute('aria-label', 'Notificações');
  bell.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg><b></b>';
  const stack = document.createElement('div'); stack.id = 'ntStack';
  const panel = document.createElement('aside'); panel.id = 'ntPanel';
  /* fecha de uma vez tudo o que está na tela; o histórico do sino continua guardado */
  const allBtn = document.createElement('button'); allBtn.id = 'ntAll'; allBtn.type = 'button'; allBtn.title = 'Fechar todas as notificações da tela';
  allBtn.innerHTML = '<svg viewBox="0 0 24 24" width="9" height="9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg><span>Fechar todas</span>';
  document.body.append(bell, allBtn, stack, panel);

  const unread = () => st.list.filter(n => !n.read).length;
  const syncBell = () => { const n = unread(), b = bell.querySelector('b'); b.textContent = n; b.style.display = n ? '' : 'none'; bell.classList.toggle('has', !!n); };

  const card = (n, banner) => {
    const hasDet = !banner && Array.isArray(n.details) && n.details.length > 0;
    const detHTML = hasDet ? `<div class="nt-det">${n.details.map(d => `<div class="nt-dr"><span class="nt-dl">${esc(d.label)}</span><span class="nt-dv">${esc(d.from)} → <b>${esc(d.to)}</b></span><em class="nt-dd ${d.good?'pos':'neg'}">${esc(d.delta)}</em></div>`).join('')}</div>` : '';
    const hasBody = !!(n.body || n.sub);
    /* oferta em linha própria embaixo do título (antes ficava dentro do título e era cortada com "...") */
    const dot = n.offer?.name ? `<i style="--c:${esc(n.offer.color || '#a1a1aa')}"></i>` : '';
    /* todos os avisos têm a mesma altura: título + 2 linhas. Texto comprido divide a linha com a oferta; o que ainda sobrar abre ao clicar */
    const txt = String(n.body || '').replace(/<[^>]+>/g, '') + (n.sub ? ' · ' + n.sub : ''), long = !!dot && n.k !== 'sale' && txt.length > 38;
    const offLine = dot && !long ? `<div class="nt-of">${dot}<span>${esc(n.offer.name)}</span></div>` : '';
    return `<div class="nt t-${n.k} ${n.read ? '' : 'un'} ${hasDet ? 'has-det' : ''} ${hasBody || offLine ? '' : 'nt-min'}" data-nid="${n.id}"${txt.length > 70 ? ` title="${esc(txt)}"` : ''}>
    <div class="nt-ic k-${n.k}">${ICON[n.k] || ICON.warn}${banner && n.count > 1 ? `<i>${n.count}</i>` : ''}</div>
    <div class="nt-tx"><div class="nt-r1"><b>${esc(n.title)}</b><span>${ago(n.ts)}</span>${hasDet ? '<i class="nt-chev" aria-hidden="true">▾</i>' : ''}</div>${offLine}${hasBody ? `<p class="${offLine ? 'l1' : ''}">${long ? `<span class="nt-oi">${dot}${esc(n.offer.name)}</span> · ` : ''}${n.body}${n.sub ? `<em> · ${esc(n.sub)}</em>` : ''}</p>` : ''}${detHTML}</div>
    ${banner ? '<button class="nt-x" aria-label="Fechar"><svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' : ''}</div>`;
  };

  /* texto que não coube: clicar no aviso abre e fecha */
  const openTx = c => { const p = c.querySelector('.nt-tx p'); if (c.classList.contains('open') || (p && p.scrollHeight > p.clientHeight + 2)) c.classList.toggle('open'); };
  stack.addEventListener('click', e => { const c = e.target.closest('.nt'); if (c && !e.target.closest('.nt-x')) openTx(c); });

  function renderPanel(){
    const groups = {}, t0 = new Date(); t0.setHours(0, 0, 0, 0);
    st.list.forEach(n => { const g = n.ts >= +t0 ? 'Hoje' : n.ts >= +t0 - 864e5 ? 'Ontem' : 'Antes'; (groups[g] ||= []).push(n); });
    const nTot = st.list.length, nV = st.list.filter(n => n.k === 'sale' && n.ts >= +t0).length;
    const volRow = (k, nome) => { const p = Math.round(volDe(k) * 100); return `<div class="snd-vol ${st.sound ? '' : 'off'}"><span>${nome}</span><input type="range" min="0" max="100" step="1" value="${p}" data-vol="${k}" aria-label="${nome}"><em>${p}%</em></div>`; };
    panel.innerHTML = `<div class="ntp-h"><div><h3>Notificações</h3><small>${nTot ? [nV && `${nV} venda${nV > 1 ? 's' : ''} hoje`, nTot > nV && `${nTot - nV} aviso${nTot - nV > 1 ? 's' : ''}`].filter(Boolean).join(' · ') : 'Tudo em dia'}</small></div><div class="ntp-act">
        ${nTot ? `<button data-a="clear" class="ntp-clr" data-tip="Limpar todas">${IC_TRASH}</button>` : ''}
        <button data-a="mute" class="${!st.sound ? 'on' : ''}" data-tip="${st.sound ? 'Silenciar sons' : 'Ativar sons'}">${st.sound ? '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>' : '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>'}</button>
        <button data-a="demo" data-tip="Testar som e aviso"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg></button>
        <button data-a="opts" class="${optsOpen ? 'on' : ''}" data-tip="Configurar sons">${IC_SLIDERS}</button></div></div>
      <div class="ntp-opts-w ${optsOpen ? 'on' : ''}"><div class="ntp-opts">
        <label class="sw"><input type="checkbox" data-o="sound" ${st.sound ? 'checked' : ''}><i></i>Som ativado</label>
        <div class="snd ${st.sound ? '' : 'off'}"><span>Som de venda</span><select data-snd="sale">${optSom('sale', st.sSale)}</select><button type="button" data-meu="sale" title="Usar som do PC" aria-label="Usar som do PC">+</button><button type="button" data-play="sale" title="Ouvir">${IC_PLAY}</button></div>
        ${volRow('sale', 'Volume das vendas')}
        <div class="snd ${st.sound ? '' : 'off'}"><span>Som do sistema</span><select data-snd="other">${optSom('other', st.sOther)}</select><button type="button" data-meu="other" title="Usar som do PC" aria-label="Usar som do PC">+</button><button type="button" data-play="other" title="Ouvir">${IC_PLAY}</button></div>
        <div class="snd ${st.sound ? '' : 'off'}"><span>Som do Atualizar</span><select data-snd="ref">${optSom('ref', st.sRef)}</select><button type="button" data-meu="ref" title="Usar som do PC" aria-label="Usar som do PC">+</button><button type="button" data-play="ref" title="Ouvir">${IC_PLAY}</button></div>
        ${volRow('other', 'Volume dos avisos')}
        <button type="button" class="snd-tds ${st.sound ? '' : 'off'}" data-meu="todos">Colocar todos os sons de uma vez</button>
        <label class="sw"><input type="checkbox" data-o="native" ${st.native ? 'checked' : ''}><i></i>Notificação do navegador</label>
      </div></div>
      <div class="ntp-l">${st.list.length ? ['Hoje', 'Ontem', 'Antes'].filter(g => groups[g]).map(g => `<h4>${g}</h4>${groups[g].map(n => card(n, false)).join('')}`).join('') : '<p class="ntp-e">Nenhuma notificação ainda. Vendas e avisos importantes ficam registrados aqui.</p>'}</div>`;
  }
  function confirmClear(){
    let ov = document.getElementById('ntConfirm');
    if (!ov){
      ov = document.createElement('div'); ov.id = 'ntConfirm'; ov.className = 'ov';
      ov.innerHTML = `<div class="card modal nt-cf" role="dialog" aria-modal="true" aria-label="Limpar notificações">
        <h4>Limpar notificações?</h4>
        <p id="ntCfTxt"></p>
        <div class="nt-cf-a"><button type="button" class="btn ghost" data-ntc="no">Cancelar</button><button type="button" class="btn" data-ntc="yes">Limpar tudo</button></div>
      </div>`;
      document.body.appendChild(ov);
      ov.addEventListener('mousedown', e => { if (e.target === ov) ov.classList.remove('on'); });
      ov.addEventListener('click', e => {
        const b = e.target.closest('[data-ntc]'); if (!b) return;
        ov.classList.remove('on');
        if (b.dataset.ntc === 'yes'){ st.list = []; st.limpo = Date.now(); save(); /* limpa só o histórico: o que já foi avisado não volta como novo */ syncBell(); renderPanel(); }
      });
    }
    ov.querySelector('#ntCfTxt').textContent = `Remover ${st.list.length} registro${st.list.length > 1 ? 's' : ''} do histórico.`;
    ov.classList.add('on');
  }
  const syncDockBell = () => document.querySelector('[data-act="#ntBell"]')?.classList.toggle('on', panel.classList.contains('on'));
  bell.addEventListener('click', e => { e.stopPropagation(); const on = !panel.classList.contains('on'); if (on) optsOpen = false; panel.classList.toggle('on', on); syncDockBell(); if (on){ renderPanel(); if (st.list.some(n => !n.read)){ st.list.forEach(n => n.read = true); save(); syncBell(); } } });
  document.addEventListener('pointerdown', e => { if (panel.classList.contains('on') && !panel.contains(e.target) && !bell.contains(e.target) && !e.target.closest('#ntConfirm') && !e.target.closest('[data-act="#ntBell"]')){ panel.classList.remove('on'); syncDockBell(); } });
  addEventListener('keydown', e => { if (e.key === 'Escape'){ document.getElementById('ntConfirm')?.classList.remove('on'); panel.classList.remove('on'); syncDockBell(); } });
  panel.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    const mb = e.target.closest('[data-meu]'); if (mb){ escolheMeu(mb.dataset.meu); return; }
    const pl = e.target.closest('[data-play]'); if (pl){ play(pl.dataset.play, somDe(pl.dataset.play)); return; }
    if (a === 'clear'){ confirmClear(); return; }
    if (a === 'mute'){ st.sound = !st.sound; save(); renderPanel(); return; }
    if (a === 'demo'){ panel.classList.remove('on'); demo(); return; }
    if (a === 'opts'){ optsOpen = !optsOpen; panel.querySelector('[data-a="opts"]')?.classList.toggle('on', optsOpen); panel.querySelector('.ntp-opts-w')?.classList.toggle('on', optsOpen); return; }
    const c = e.target.closest('.nt'); if (c){ if (c.classList.contains('has-det')) c.classList.toggle('open'); else openTx(c); const n = st.list.find(q => q.id === c.dataset.nid); if (n && !n.read){ n.read = true; save(); syncBell(); c.classList.remove('un'); } }
  });
  panel.addEventListener('input', e => {
    if (!e.target.hasAttribute('data-vol')) return;
    const v = Math.max(0, Math.min(100, +e.target.value || 0));
    if (e.target.dataset.vol === 'sale') st.vSale = v / 100; else { st.vSale = volDe('sale'); st.vol = v / 100; } save();
    const em = e.target.parentElement?.querySelector('em'); if (em) em.textContent = v + '%';
  });
  panel.addEventListener('change', async e => {
    if (e.target.hasAttribute('data-vol')){ const k = e.target.dataset.vol; play(k, k === 'sale' ? st.sSale : st.sOther); return; }
    const sk = e.target.dataset.snd; if (sk && e.target.value === '_tira'){ tiraMeu(somDe(sk)); return; }
    if (sk){ poeSom(sk, e.target.value); save(); renderPanel(); play(sk, somDe(sk)); return; }
    const o = e.target.dataset.o; if (!o) return;
    if (o === 'native' && e.target.checked && 'Notification' in window && Notification.permission !== 'granted'){
      const p = await Notification.requestPermission().catch(() => 'denied'); if (p !== 'granted'){ e.target.checked = false; window.toast?.('O navegador bloqueou as notificações do sistema'); return; }
    }
    st[o] = e.target.checked; save(); if (o === 'sound') renderPanel();
  });
  stack.addEventListener('click', e => {
    const b = e.target.closest('.nt'); if (!b) return;
    if (e.target.closest('.nt-x')){ hide(b); return; }
    optsOpen = false; panel.classList.add('on'); renderPanel(); hide(b);
  });

  /* ---------- motor de áudio de estúdio (WebAudio com reverb + compressor + síntese harmônica) ---------- */
  let actx = null, bus = null;
  const AC = () => (actx ||= new (window.AudioContext || window.webkitAudioContext)());
  function makeIR(c, sec = 1.05, decay = 3.2){
    const len = Math.floor(c.sampleRate * sec), buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++){
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++){
        const t = i / len;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * (1 - Math.exp(-i / (c.sampleRate * .012)));
      }
    }
    return buf;
  }
  function masterBus(){
    const c = AC();
    if (bus && bus.ctx === c) return bus;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 18; comp.ratio.value = 4; comp.attack.value = .003; comp.release.value = .18;
    const dry = c.createGain(), wet = c.createGain(), rev = c.createConvolver(), lp = c.createBiquadFilter();
    rev.buffer = makeIR(c, 1.15, 3.4);
    lp.type = 'lowpass'; lp.frequency.value = 5400;
    dry.gain.value = .88; wet.gain.value = .32;
    const inN = c.createGain();
    inN.connect(dry); dry.connect(comp);
    inN.connect(rev); rev.connect(lp); lp.connect(wet); wet.connect(comp);
    comp.connect(c.destination);
    return (bus = {ctx:c, in:inN, dry});
  }
  const out = (vol = .7, wet = true) => {
    const b = masterBus(), c = b.ctx, g = c.createGain();
    g.gain.value = vol * volDe('other');
    g.connect(wet ? b.in : b.dry);
    return g;
  };
  const panNode = (dst, pan = 0) => {
    const c = AC();
    if (!c.createStereoPanner) return dst;
    const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan));
    p.connect(dst); return p;
  };
  /* nota acústica suave (fundamental + harmônicos sutis, envelope musical sem cliques) */
  const note = (dst, at, f, {v = .22, d = .55, a = .008, type = 'sine', det = 0, glide = 0, pan = 0, h2 = .18, h3 = .04} = {}) => {
    const c = AC(), p = pan ? panNode(dst, pan) : dst;
    const g = c.createGain();
    g.gain.setValueAtTime(.0001, at);
    g.gain.linearRampToValueAtTime(v, at + a);
    g.gain.exponentialRampToValueAtTime(.0001, at + d);
    g.connect(p);
    const addOsc = (mult, amp, tp) => {
      if (amp <= 0) return;
      const o = c.createOscillator(), og = c.createGain();
      o.type = tp; o.frequency.setValueAtTime(f * mult, at);
      if (det) o.detune.setValueAtTime(det, at);
      if (glide) o.frequency.exponentialRampToValueAtTime(glide * mult, at + Math.min(.09, d * .45));
      og.gain.value = amp;
      o.connect(og).connect(g);
      o.start(at); o.stop(at + d + .06);
    };
    addOsc(1, 1, type);
    addOsc(2, h2, 'sine');
    addOsc(3, h3, 'sine');
  };
  /* percussão metálica filtrada (moeda/gaveta/cristal sem chiado seco) */
  const metallic = (dst, at, freqs, {v = .18, d = .38, q = 18, pan = 0} = {}) => {
    const c = AC(), p = pan ? panNode(dst, pan) : dst;
    freqs.forEach((f, idx) => {
      const o = c.createOscillator(), bp = c.createBiquadFilter(), g = c.createGain();
      o.type = idx % 2 === 0 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(f, at);
      bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
      const amp = v / Math.sqrt(idx + 1);
      g.gain.setValueAtTime(.0001, at);
      g.gain.linearRampToValueAtTime(amp, at + .003);
      g.gain.exponentialRampToValueAtTime(.0001, at + d / (1 + idx * .25));
      o.connect(bp).connect(g).connect(p);
      o.start(at); o.stop(at + d + .05);
    });
  };
  /* impacto curto percussivo (latch da caixa / marimba / tap) */
  const tap = (dst, at, f0, f1, {v = .22, d = .05, pan = 0} = {}) => {
    const c = AC(), p = pan ? panNode(dst, pan) : dst;
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f0, at);
    o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), at + d);
    g.gain.setValueAtTime(.0001, at);
    g.gain.linearRampToValueAtTime(v, at + .002);
    g.gain.exponentialRampToValueAtTime(.0001, at + d);
    o.connect(g).connect(p); o.start(at); o.stop(at + d + .02);
  };
  /* bell harmônico com detune estéreo (Apple Pay / Stripe / Caixa) */
  const chime = (dst, at, f, {v = .22, d = 1.1, pan = 0} = {}) => {
    note(dst, at, f, {v, d, a:.005, det:-3, pan, h2:.22, h3:.06});
    note(dst, at, f * 2, {v:v * .32, d:d * .72, a:.004, det:4, pan:-pan * .5, h2:.1, h3:0});
  };

  /* sons de venda: arquivos som_de_venda*.mp3 pré-carregados no buffer de áudio */
  const SALE_FILES = {
    s2: ['Principal (Ka-Ching)', 'som_de_venda_2.mp3?v=202611310'],
    s1: ['Caixa Clássica', 'som_de_venda.mp3?v=202611310'],
    s3: ['Pix Relâmpago', 'som_de_venda_3.mp3?v=202611310'],
    s4: ['Venda VIP', 'som_de_venda_4.mp3?v=202611310'],
    s5: ['Notificação Ouro', 'som_de_venda_5.mp3?v=202611310'],
    nenhum: ['Sem Som', null],
  };
  const saleBufs = {}, saleLoading = {};
  async function loadSaleBuf(id = st.sSale){
    const url = (SALE_FILES[id] || SALE_FILES.s2)[1];
    if (!url) return null;
    if (saleBufs[url]) return saleBufs[url];
    if (saleLoading[url]) return saleLoading[url];
    saleLoading[url] = (async () => {
      try {
        const r = await fetch(url);
        if (!r.ok) return null;
        saleBufs[url] = await AC().decodeAudioData(await r.arrayBuffer());
        return saleBufs[url];
      } catch(_){ return null; }
      finally { delete saleLoading[url]; }
})();
    return saleLoading[url];
  }
  async function playSale(id = st.sSale){
    const entry = SALE_FILES[id] || SALE_FILES.s2, url = entry[1];
    if (!url) return;
    const vol = volDe('sale');
    try {
      const c = AC();
      if (c.state === 'suspended') await c.resume().catch(() => {});
      if (c.state === 'running'){
        const buf = await loadSaleBuf(id);
        if (buf){
          const src = c.createBufferSource(), g = c.createGain();
          src.buffer = buf; g.gain.value = vol;
          src.connect(g).connect(c.destination);
          src.start();
          return;
        }
      }
    } catch(_){}
    try { const a = new Audio(url); a.volume = vol; a.play().catch(()=>{}); } catch(_){}
  }

  const SND = {
    sale: SALE_FILES,
    other: {
      glass: ['Vidro macOS (Glass)', () => {
        const o = out(.78), t = AC().currentTime;
        chime(o, t, 1174.66, {v:.18, d:.5, pan:-.1});
        chime(o, t + .075, 1760.0, {v:.2, d:.85, pan:.14});
      }],
      ding: ['Celesta (Suave)', () => {
        const o = out(.78), t = AC().currentTime;
        note(o, t, 880, {v:.18, d:.55, a:.006, h2:.2, h3:.03, pan:-.1});
        note(o, t + .08, 1318.5, {v:.19, d:.85, a:.006, h2:.16, h3:.02, pan:.12});
      }],
      suave: ['Marimba Aérea', () => {
        const o = out(.8), t = AC().currentTime;
        tap(o, t, 523, 240, {v:.12, d:.035});
        note(o, t, 523.25, {v:.2, d:.6, a:.005, h2:.14, h3:0, pan:-.12});
        note(o, t + .12, 783.99, {v:.18, d:.9, a:.006, h2:.12, h3:0, pan:.12});
      }],
      pop: ['Bolha Moderna (UI Pop)', () => {
        const o = out(.78, false), t = AC().currentTime;
        note(o, t, 360, {v:.24, d:.14, a:.004, glide:740, h2:.08, h3:0});
        note(o, t + .055, 740, {v:.12, d:.22, a:.004, h2:.05, h3:0});
      }],
      cristal: ['Gota de Cristal', () => {
        const o = out(.78), t = AC().currentTime;
        chime(o, t, 1567.98, {v:.18, d:.85, pan:-.1});
        chime(o, t + .1, 2093.0, {v:.15, d:1.0, pan:.15});
      }],
      alerta: ['Aviso Calmo (Marimba)', () => {
        const o = out(.8), t = AC().currentTime;
        note(o, t, 659.25, {v:.2, d:.35, a:.005, h2:.16, h3:.02});
        note(o, t + .14, 523.25, {v:.18, d:.55, a:.005, h2:.14, h3:0});
      }],
      nenhum: ['Sem Som', () => {}],
    }
  };
  /* sons do PC dele: o arquivo fica só neste navegador (IndexedDB); st.meus guarda [{id, l}] */
  if (!Array.isArray(st.meus)) st.meus = [];
  const meuBuf = {};
  const meuDB = (modo, fn) => new Promise((ok, no) => {
    const q = indexedDB.open('painel-sons', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('s');
    q.onerror = () => no(q.error);
    q.onsuccess = () => {
      const t = q.result.transaction('s', modo), r = fn(t.objectStore('s'));
      t.oncomplete = () => { q.result.close(); ok(r.result); };
      t.onerror = t.onabort = () => { q.result.close(); no(t.error); };
    };
  });
  const poeMeu = m => { SND.sale[m.id] = [esc(m.l), null]; SND.other[m.id] = [esc(m.l), () => {}]; };
  st.meus.forEach(poeMeu);
  /* três sons: venda, avisos e Atualizar (sRef vazio = igual aos avisos) */
  const somDe = k => k === 'sale' ? st.sSale : k === 'ref' && st.sRef ? st.sRef : st.sOther;
  const poeSom = (k, id) => { st[k === 'sale' ? 'sSale' : k === 'ref' ? 'sRef' : 'sOther'] = id; };
  const ehMeu = id => st.meus.some(m => m.id === id);
  const optSom = (k, at) => { const o = ([id, [l]]) => `<option value="${id}" ${at === id ? 'selected' : ''}>${l}</option>`, L = Object.entries(SND[k === 'ref' ? 'other' : k]), M = L.filter(x => ehMeu(x[0]));
    return (k === 'ref' ? `<option value="" ${at ? '' : 'selected'}>Igual aos avisos</option>` : '') + (M.length ? `<optgroup label="Meus sons">${M.map(o).join('')}${ehMeu(at) ? '<option value="_tira">Tirar este som</option>' : ''}</optgroup><optgroup label="Da Dashboard">` : '') + L.filter(x => !ehMeu(x[0])).map(o).join('') + (M.length ? '</optgroup>' : ''); };
  /* iguala o volume: arquivo baixo sobe até 6x, sem estourar */
  const preparaMeu = async ab => { const b = await AC().decodeAudioData(ab.slice(0)); let p = 0;
    for (let c = 0; c < b.numberOfChannels; c++) for (const v of b.getChannelData(c)){ const a = v < 0 ? -v : v; if (a > p) p = a; }
    return {b, g: p > 0 ? Math.min(6, .9 / p) : 1}; };
  async function playMeu(k, id){
    const c = AC();
    if (c.state === 'suspended') await c.resume().catch(() => {});
    if (c.state !== 'running') return true;
    try {
      if (!meuBuf[id]){ const ab = await meuDB('readonly', s => s.get(id)); if (!ab) return false; meuBuf[id] = await preparaMeu(ab); }
    } catch(_){ return false; }
    const src = c.createBufferSource(), g = c.createGain();
    src.buffer = meuBuf[id].b; g.gain.value = meuBuf[id].g * volDe(k);
    src.connect(g).connect(c.destination); src.start();
    return true;
  }
  async function guardaMeu(k, f, mudo){
    if (f.size > 3e6){ window.toast?.('Som muito grande: use um arquivo curto'); return false; }
    const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    try {
      const ab = await f.arrayBuffer(), x = await preparaMeu(ab);
      if (x.b.duration > 15){ window.toast?.('Som muito longo: use um de até 15 segundos'); return false; }
      await meuDB('readwrite', s => s.put(ab, id)); meuBuf[id] = x;
    } catch(_){ window.toast?.('Não consegui abrir esse arquivo de som'); return false; }
    const m = {id, l: f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/^gta (6|vi) /i, '').trim().slice(0, 40) || 'Meu som'};
    st.meus.push(m); poeMeu(m); poeSom(k, id);
    save(); if (!mudo){ renderPanel(); play(k, id); } return true;
  }
  /* vários arquivos: cada um vai para o lugar pelo nome; o que não disser nada ocupa a vaga que sobrar */
  async function guardaTodos(fs){
    const R = [['sale', /money|cash|venda|dinheiro/i], ['ref', /message|whatup|refresh|atualiz/i], ['other', /pick|item|aviso/i]], usa = {}, sobra = [];
    fs.forEach(f => { const r = R.find(([k, x]) => !usa[k] && x.test(f.name)); if (r) usa[r[0]] = f; else sobra.push(f); });
    ['sale', 'other', 'ref'].forEach(k => { if (!usa[k] && sobra.length) usa[k] = sobra.shift(); });
    let n = 0; for (const k of Object.keys(usa)) if (await guardaMeu(k, usa[k], true)) n++;
    renderPanel(); if (n){ window.toast?.(n > 1 ? `${n} sons no lugar` : 'Som no lugar'); ['sale', 'other', 'ref'].filter(k => usa[k]).forEach((k, i) => setTimeout(() => play(k, somDe(k)), i * 1300)); }
  }
  function escolheMeu(k){
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'audio/*,.mp3,.wav,.ogg,.m4a';
    i.multiple = k === 'todos';
    i.onchange = () => { if (k === 'todos') guardaTodos([...i.files]); else if (i.files[0]) guardaMeu(k, i.files[0]); }; i.click();
  }
  function tiraMeu(id){
    if (!ehMeu(id)) return;
    st.meus = st.meus.filter(m => m.id !== id); delete SND.sale[id]; delete SND.other[id]; delete meuBuf[id];
    if (st.sSale === id) st.sSale = 's2'; if (st.sOther === id) st.sOther = 'glass'; if (st.sRef === id) st.sRef = '';
    save(); renderPanel(); meuDB('readwrite', s => s.delete(id)).catch(() => {});
  }
  if (!st._saleDef2){ st.sSale = 's2'; st._saleDef2 = 1; save(); }
  if (!st.sSale || !SND.sale[st.sSale]) st.sSale = 's2';
  if (!st.sOther || !SND.other[st.sOther]) st.sOther = 'glass';
  if (!st.sRef || !SND.other[st.sRef]) st.sRef = '';
  const play = async (k, id) => {
    if (ehMeu(id)){ if (await playMeu(k, id)) return; id = k === 'sale' ? 's2' : 'glass'; } /* arquivo sumiu do navegador: toca o padrão */
    if (k === 'sale') return playSale(id || st.sSale);
    try {
      const c = AC();
      if (c.state === 'suspended') await c.resume().catch(() => {});
      if (c.state !== 'running') return;
      (SND.other[id] || SND.other.glass)[1]();
    } catch(_){}
  };
  const chaChing = () => { if (st.sound) play('sale', st.sSale); };
  let dingAt = 0; /* vários avisos juntos: um som só */
  const toca = k => { if (st.sound && Date.now() - dingAt > 900){ dingAt = Date.now(); play(k, somDe(k)); } };
  const ding = () => toca('other'), dingRef = () => toca('ref');
  const closable = () => [...stack.children].filter(el => !el.matches('.out,.t-load')); /* o "Atualizando" fica: ele some sozinho quando termina */
  const many = () => {
    stack.classList.toggle('many', stack.children.length > 6); /* muitos juntos: sem desfoque, para não pesar */
    allBtn.classList.toggle('on', closable().length > 1);
  };
  function hide(el){ el.classList.add('out'); many(); setTimeout(() => { el.remove(); many(); }, 160); }
  allBtn.addEventListener('click', () => {
    allBtn.blur(); stack.scrollTop = 0;
    closable().forEach((el, i) => { const d = Math.min(i, 7) * 16; el.style.setProperty('animation-delay', d + 'ms', 'important'); hide(el); });
  });
  function banner(n){
    const w = document.createElement('div'); w.innerHTML = card(n, true); const el = w.firstElementChild; el.classList.add('in'); el.dataset.ts = n.ts;
    stack.prepend(el); many(); /* sem limite na tela: passou da altura, a pilha rola */
    const arm = ms => setTimeout(() => stack.matches(':hover') || document.hidden ? arm(4000) : hide(el), ms); /* mouse em cima da pilha, ou outra aba na frente, segura todos */
    arm(n.k === 'sale' ? 14000 : 18000);
  }
  let lastPushKey = '', lastPushAt = 0;
  /* enquanto a barrinha anda, os avisos esperam: aparecem no mesmo instante em que os números mudam */
  let fila = null;
  function segura(on){ if (on){ fila ||= []; return; } const l = fila || []; fila = null; l.forEach(x => push(...x)); }
  function push(n, {silent = false, quiet = false, test = false} = {}){
    if (fila && !test){ fila.push([n, {silent, quiet}]); return; }
    const pk = `${n.k}|${n.title}|${n.body}|${n.sub || ''}|${n.offer?.name || ''}|${n.sid || ''}`; /* duas vendas iguais (nome, valor e criativo) são duas; com a oferta: "Cliques +1" de duas ofertas são dois avisos */
    if (!test && pk === lastPushKey && Date.now() - lastPushAt < 500) return;
    lastPushKey = pk; lastPushAt = Date.now();
    n.id = n.id || 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); n.at = Date.now(); n.ts = n.ts || n.at; n.read = false;
    if (!test){ if (n.sid) st.list = st.list.filter(x => x.sid !== n.sid); st.list.unshift(n); st.list = poda(st.list); saveSoon(); syncBell(); }
    if (panel.classList.contains('on')) panRaf ||= requestAnimationFrame(() => { panRaf = 0; renderPanel(); });
    if (silent) return;
    banner(n); if (!quiet) (n.k === 'sale' ? chaChing : ding)();
    if (st.native && 'Notification' in window && Notification.permission === 'granted' && document.visibilityState !== 'visible'){
      try { new Notification(n.title, {body:n.plain || n.body.replace(/<[^>]+>/g, ''), tag:n.id, silent:!st.sound}); } catch(_){}
    }
  }
  setInterval(() => { stack.querySelectorAll('.nt').forEach(el => { if (el.dataset.ts) el.querySelector('.nt-r1 > span').textContent = ago(+el.dataset.ts); }); }, 30e3);

  /* ---------- vendas ---------- */
  /* as que sales() vai avisar agora */
  const novas = list => { if (!st.boot || !Array.isArray(list)) return []; let v = st.seen; try { v = {...v, ...JSON.parse(localStorage.getItem(KEY) || '{}').seen}; } catch(_){} return list.filter(s => !v['s:' + s.id] && !s.man); };
  const nome = v => String(v || '').toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
  /* valor, criativo e cliente, na hora certa da venda */
  const cartao = (s, c) => { const cr = c || s.cr || 'Criativo não identificado'; return {k:'sale', sid:s.id, title:'Venda aprovada!', body:`<b class="nt-v">${brl(s.v)}</b><span class="nt-cr">${esc(cr)}</span>`, plain:`${brl(s.v)} · ${cr}${s.nm ? ' · ' + nome(s.nm) : ''}`, sub:nome(s.nm), offer:s.offer, ts:Math.min(Date.now(), Date.parse(s.at) || Date.now())}; };
  /* confere o sino com as vendas de hoje: a já avisada que não está na lista volta para o lugar dela, calada. O que ele limpou não volta */
  function repoe(list){
    if (!st.boot || !Array.isArray(list)) return 0;
    const h = Math.max(new Date().setHours(0, 0, 0, 0), st.limpo || 0), tem = (s, ts) => st.list.some(x => x.k === 'sale' && (x.sid ? x.sid === s.id : x.ts === ts && x.sub === nome(s.nm))) || (fila || []).some(x => x[0].sid === s.id);
    let q = 0;
    for (const s of list){
      const ts = Date.parse(s.at); if (!(ts >= h) || s.man || st.seen['s:' + s.id] !== 1 || pend.has(s.id) || tem(s, ts)) continue;
      const n = {...cartao(s), id:'v' + s.id, at:ts, read:true}, i = st.list.findIndex(x => x.at < ts);
      st.list.splice(i < 0 ? st.list.length : i, 0, n); q++;
    }
    if (q){ save(); syncBell(); if (panel.classList.contains('on')) renderPanel(); }
    return q;
  }
  function sales(list){
    if (!Array.isArray(list)) return;
    try { Object.assign(st.seen, JSON.parse(localStorage.getItem(KEY) || '{}').seen); } catch(_){} /* outra aba pode ter avisado agora */
    const fresh = list.filter(s => !st.seen['s:' + s.id]);
    fresh.forEach(s => st.seen['s:' + s.id] = 1);
    if (!st.boot){ st.boot = true; st.limpo = Date.now(); save(); return; } /* primeira vez: só marca o que já existia */
    if (!fresh.length){ save(); return; }
    const news = fresh.filter(s => !s.man); /* venda que ele registrou à mão já foi avisada na hora */
    if (!news.length){ save(); return; }
    save();
    news.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
    const mostra = crs => news.forEach((s, i) => {
      /* todas aparecem; o som toca uma vez só, na última */
      push(cartao(s, crs[i]), {quiet:i < news.length - 1});
    });
    /* o criativo vem antes do aviso (até 8 s: o anúncio do contato pode estar na Leona) */
    const busca = news.map(s => window.CR?.criativoDaVenda?.(s.id));
    if (!busca.some(p => p && p.then)) return mostra(news.map(s => s.cr));
    news.forEach(s => pend.add(s.id));
    Promise.all(busca.map(p => Promise.race([Promise.resolve(p), new Promise(r => setTimeout(() => r(''), 8e3))]).catch(() => ''))).then(crs => { const vale = news.some(s => pend.has(s.id)); news.forEach(s => pend.delete(s.id)); if (vale) mostra(crs); });
  }

  /* ---------- avisos importantes (uma vez por dia por assunto) ---------- */
  const spDate = () => new Date().toLocaleDateString('en-CA', {timeZone:'America/Sao_Paulo'});
  const spHour = () => +(new Intl.DateTimeFormat('en-US', {timeZone:'America/Sao_Paulo', hour:'2-digit', hourCycle:'h23'}).format(new Date())) % 24;
  const once = (key, n) => { const k = spDate() + ':' + key; if (st.seen[k]) return; st.seen[k] = 1; push(n); };
  function check(D){
    if (!D?.ck || D.ck.firme === false) return; /* dado velho, atualização no meio ou fonte fora do ar: não avisa; quando fechar a conta, confere de novo */
    const H = spHour();
    /* cada oferta com a conta dela: gasto, venda e custo por venda nunca se misturam */
    (window.CR?.dayByOffer?.() || []).forEach(h => {
    const offer = h.offer, mv = h.meta || 0, id = ':' + h.id;
    if (mv > 0 && h.lu >= mv) once('meta' + id, {k:'goal', offer, title:'Meta do dia batida!', body:`Lucro de hoje: <b>${brl(h.lu)}</b>`, sub:`Meta ${brl(mv)}`});
    if (h.inv > 0 && h.fat > h.inv) once('roi1' + id, {k:'up', offer, title:'Hoje virou lucro', body:`Faturamento <b>${brl(h.fat)}</b> passou o gasto de ${brl(h.inv)}`, plain:`Faturamento ${brl(h.fat)} passou o gasto de ${brl(h.inv)}`});
    const cpa = H >= 10 && h.vendas === 0 && h.inv > 0 ? h.cpa() : 0;
    if (cpa && h.inv > 2 * cpa) once('semvenda' + id, {k:'warn', offer, title:'Gasto sem venda hoje', body:`<b>${brl(h.inv)}</b> investidos e nenhuma venda até agora`, plain:`${brl(h.inv)} investidos e nenhuma venda`, sub:`Custo médio por venda em 7 dias ${brl(cpa)}`});
    });
    /* cansaço: um aviso por criativo a cada 7 dias, com a oferta dele */
    const can = D.ck.cansa || [], x2 = v => v.toFixed(2).replace('.', ',') + 'x';
    can.forEach(c => { const k = 'cansa:' + c.key; if (Date.now() - (st.seen[k] || 0) < 7 * 864e5) return; delete st.seen[k]; st.seen[k] = Date.now();
      push({k:'warn', offer:c.offer, title:`${c.label} está cansando`, body:`ROI ${x2(c.de)} na 1ª semana, <b>${x2(c.para)}</b> nos últimos 7 dias`, plain:`ROI ${x2(c.de)} na 1ª semana, ${x2(c.para)} nos últimos 7 dias`, sub:`${c.n} dias rodando: hora de um vídeo novo`}); });
  }
  /* clicou em Atualizar e uma fonte falhou: avisa sempre. Sem clique: uma vez por dia por fonte */
  function errors(errs, manual){
    (errs || []).forEach(([src, m]) => {
      const msg = String(m || ''), n = {k:'err', title:/token|expir|OAuth|permiss/i.test(msg) ? `${src}: precisa de atenção` : `${src} não atualizou`, body:esc(msg.slice(0, 140))};
      if (manual) push(n, /atenção/.test(n.title) ? {quiet:true} : {silent:true}); /* o aviso do fim já diz na tela; banner à parte só para o que ele precisa resolver */ else once('err:' + src, n);
    });
  }

  /* cliente mandou foto depois da chave do Pix e não entrou venda: avisa uma vez. A venda entrou: o aviso sai do sino */
  function comprov(l){
    const vivos = new Set(l.map(x => String(x.id))), n0 = st.list.length;
    st.list = st.list.filter(n => !n.cp || vivos.has(n.cp)); if (st.list.length !== n0){ save(); syncBell(); if (panel.classList.contains('on')) renderPanel(); }
    l.forEach(x => { const k = 'comp:' + x.id + ':' + x.at; if (st.seen[k]) return; st.seen[k] = 1;
      const h = new Date(x.at).toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit', timeZone:'America/Sao_Paulo'}), nm = nome(x.nm || 'Cliente');
      push({k:'warn', cp:String(x.id), title:'Comprovante sem venda?', body:`<b>${esc(nm)}</b> mandou ${x.doc ? 'um arquivo' : 'uma foto'} às ${h}`, plain:`${nm} mandou ${x.doc ? 'um arquivo' : 'uma foto'} às ${h}`, sub:'+' + x.p}); });
  }

  /* venda nova avisa sozinha: olha a cada minuto só as vendas de ontem e hoje. O painel continua mudando só no botão Atualizar.
     Com várias abas abertas, uma só olha (a trava passa para outra quando ela fecha). */
  function watchSales(){
    let on = false;
    const tick = async () => { if (on) return; on = true; try { const l = await window.CR?.peekSales?.(); if (l?.length) sales(l); } catch(_){} try { await window.CR?.olhaNumeros?.(); } catch(_){} try { const l = await window.CR?.olhaComp?.(); if (l) comprov(l); } catch(_){} on = false; }; /* e se algum número de WhatsApp caiu */
    const start = () => { setTimeout(tick, 15e3); setInterval(tick, 60e3); return new Promise(() => {}); };
    navigator.locks?.request ? navigator.locks.request('dash-aviso-venda', start).catch(() => {}) : start();
  }

  /* demonstração: não entra no histórico */
  let demoTimers = [];
  function demo(){
    demoTimers.forEach(clearTimeout); demoTimers = [];
    const L = [
      {k:'sale', title:'Venda aprovada!', body:'Valor: <b>R$ 20,00</b>', sub:'Maria · ctv 41'},
      {k:'sale', title:'Venda aprovada!', body:'Valor: <b>R$ 15,00</b>', sub:'Joana · ctv 62', count:2},
      {k:'up', title:'Hoje virou lucro', body:'Faturamento <b>R$ 210,00</b> passou o gasto de R$ 196,40'},
      {k:'goal', title:'Meta do dia batida!', body:'Lucro de hoje: <b>R$ 318,20</b>', sub:'Meta R$ 316,00'},
      {k:'sale', title:'Venda aprovada!', body:'Valor: <b>R$ 40,00</b>', sub:'Cláudia · ctv 71'},
    ];
    demoTimers = L.map((n, i) => setTimeout(() => push({...n}, {test:true}), i * 1600));
  }
  /* permissões logo ao abrir: notificação do sistema (+ som destravado no 1º toque) */
  const askPerm = async () => {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'default'){ try { await Notification.requestPermission(); } catch(_){} }
    if (Notification.permission === 'granted' && !st.native){ st.native = true; save(); }
  };
  askPerm();
  const firstTouch = () => {
    askPerm();
    try { actx ||= new (window.AudioContext || window.webkitAudioContext)(); actx.resume?.(); loadSaleBuf(); } catch(_){}
    removeEventListener('pointerdown', firstTouch, true); removeEventListener('keydown', firstTouch, true);
  };
  addEventListener('pointerdown', firstTouch, true); addEventListener('keydown', firstTouch, true);
  /* status do sistema (carregando / pronto) e avisos rápidos: banner único com barra de progresso real */
  const live = {};
  function status(id, title, body, {loading = false, err = false, hold, progress = null, kind} = {}){
    let el = live[id] && document.body.contains(live[id].el) ? live[id].el : null;
    const k = kind || (err ? 'err' : loading ? 'load' : 'ok');
    const pct = progress != null ? Math.max(4, Math.min(100, Math.round(progress * 100))) : null;
    const isBar = loading && pct != null;
    const htmlBody = isBar ? `<span class="nt-bar"><i style="width:${pct}%"></i></span>` : esc(body || '');
    const n = {id:'s-' + id, k, title, body:htmlBody, ts:Date.now(), read:true};
    if (!el){
      const w = document.createElement('div'); w.innerHTML = card(n, true); el = w.firstElementChild;
      el.classList.add('in', 'sys'); el.dataset.k = k; stack.prepend(el); many();
      live[id] = {el, k, title, body:htmlBody, isBar};
    } else {
      const prev = live[id];
      if (prev.k !== k){
        el.className = `nt t-${k} sys`;
        el.dataset.k = k;
        const icEl = el.querySelector('.nt-ic');
        if (icEl){
          icEl.className = 'nt-ic k-' + k + ' nt-pop';
          icEl.innerHTML = ICON[k];
          setTimeout(() => icEl.classList.remove('nt-pop'), 280);
        }
        prev.k = k; many();
      }
      if (prev.title !== title){
        el.querySelector('.nt-r1 b').textContent = title;
        prev.title = title;
      }
      if (isBar && prev.isBar){
        const bar = el.querySelector('.nt-bar > i');
        if (bar) bar.style.width = pct + '%';
      } else if (prev.body !== htmlBody || prev.isBar !== isBar){
        const p = el.querySelector('.nt-tx p') || el.querySelector('.nt-tx').appendChild(document.createElement('p')); p.innerHTML = htmlBody; el.classList.remove('nt-min');
        prev.body = htmlBody;
        prev.isBar = isBar;
      }
      el.querySelector('.nt-r1 span').textContent = 'agora';
    }
    clearTimeout(live[id].tm);
    if (!loading) live[id].tm = setTimeout(() => { hide(el); delete live[id]; }, hold || (err ? 9000 : 3200));
  }
  let infoN = 0; /* número próprio: dois avisos juntos não se apagam */
  const info = (msg, k = 'info') => status('i' + (++infoN), k === 'ok' ? 'Feito' : 'Aviso', msg, {hold:k === 'ok' ? 4000 : 6000, kind:k});
  const seen = id => { st.seen['s:' + id] = 2; /* 2 = já vista como venda à mão: não volta como outra */ saveSoon(); };
  window.toast = m => info(m);
  const drop = id => { const l = live[id]; if (l){ clearTimeout(l.tm); hide(l.el); delete live[id]; } };
  window.NT = {drop, novas, sales, comprov, repoe, check, errors, push, demo, status, info, seen, ding, dingRef, segura};
  syncBell();
  watchSales();
  setTimeout(() => { try { const l = window.CR?.salesRecent?.(); if (l && l.length){ sales(l); repoe(l); } } catch(_){} }, 4000);
})();
