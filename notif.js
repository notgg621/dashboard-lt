/* Notificações estilo macOS (canto superior direito) + central com sino.
   Vendas novas (checagem leve só na Leona a cada 60s, sem mexer nos números da dash) e avisos importantes.
   Guarda só o histórico de avisos neste navegador (painel-notif-v1). */
(() => {
  const KEY = 'painel-notif-v1', MAX = 150;
  let st; try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch(_){}
  st = Object.assign({list:[], seen:{}, sound:true, native:false, boot:false}, st || {});
  const save = () => { try { if (st.list.length > MAX) st.list.length = MAX; const ks = Object.keys(st.seen); if (ks.length > 3000) ks.slice(0, ks.length - 3000).forEach(k => delete st.seen[k]); localStorage.setItem(KEY, JSON.stringify(st)); } catch(_){} };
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
  };

  /* ---------- interface ---------- */
  const bell = document.createElement('button'); bell.id = 'ntBell'; bell.setAttribute('aria-label', 'Notificações');
  bell.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg><b></b>';
  const stack = document.createElement('div'); stack.id = 'ntStack';
  const panel = document.createElement('aside'); panel.id = 'ntPanel';
  document.body.append(bell, stack, panel);

  const unread = () => st.list.filter(n => !n.read).length;
  const syncBell = () => { const n = unread(), b = bell.querySelector('b'); b.textContent = n > 99 ? '99+' : n; b.style.display = n ? '' : 'none'; bell.classList.toggle('has', !!n); };

  const card = (n, banner) => `<div class="nt ${n.k} ${n.read ? '' : 'un'}" data-nid="${n.id}">
    <div class="nt-ic k-${n.k}">${ICON[n.k] || ICON.warn}${banner && n.count > 1 ? `<i>${n.count}</i>` : ''}</div>
    <div class="nt-tx"><div class="nt-r1"><b>${esc(n.title)}</b><span>${ago(n.ts)}</span></div><p>${n.body}${n.sub ? `<em> · ${esc(n.sub)}</em>` : ''}</p></div>
    <button class="nt-x" aria-label="Fechar"><svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;

  function renderPanel(){
    const groups = {}, t0 = new Date(); t0.setHours(0, 0, 0, 0);
    st.list.forEach(n => { const g = n.ts >= +t0 ? 'Hoje' : n.ts >= +t0 - 864e5 ? 'Ontem' : 'Antes'; (groups[g] ||= []).push(n); });
    const unread = st.list.filter(n => !n.read).length;
    panel.innerHTML = `<div class="ntp-h"><div><h3>Notificações</h3><small>${unread ? unread + (unread > 1 ? ' não lidas' : ' não lida') : 'Tudo em dia'}</small></div><div class="ntp-act">
        <button data-a="demo" data-tip="Testar"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg></button>
        <button data-a="read" data-tip="Marcar Lidas"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L7 17l-5-5"/><path d="M22 10l-7.5 7.5L13 16"/></svg></button>
        <button data-a="clear" data-tip="Limpar"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg></button></div></div>
      <div class="ntp-opts"><label class="sw"><input type="checkbox" data-o="sound" ${st.sound ? 'checked' : ''}><i></i>Som</label>
        <div class="snd ${st.sound ? '' : 'off'}"><span>Som de Venda</span><select data-snd="sale">${Object.entries(SND.sale).map(([k, [l]]) => `<option value="${k}" ${st.sSale === k ? 'selected' : ''}>${l}</option>`).join('')}</select><button type="button" data-play="sale" title="Ouvir">▶</button></div>
        <div class="snd ${st.sound ? '' : 'off'}"><span>Outros Avisos</span><select data-snd="other">${Object.entries(SND.other).map(([k, [l]]) => `<option value="${k}" ${st.sOther === k ? 'selected' : ''}>${l}</option>`).join('')}</select><button type="button" data-play="other" title="Ouvir">▶</button></div>
        <label class="sw"><input type="checkbox" data-o="native" ${st.native ? 'checked' : ''}><i></i>Notificação do Sistema</label></div>
      <div class="ntp-l">${st.list.length ? ['Hoje', 'Ontem', 'Antes'].filter(g => groups[g]).map(g => `<h4>${g}</h4>${groups[g].map(n => card(n)).join('')}`).join('') : '<p class="ntp-e">Nenhuma notificação ainda. Vendas e avisos importantes aparecem aqui.</p>'}</div>`;
  }
  bell.addEventListener('click', e => { e.stopPropagation(); const on = !panel.classList.contains('on'); panel.classList.toggle('on', on); if (on){ renderPanel(); if (st.list.some(n => !n.read)){ st.list.forEach(n => n.read = true); save(); syncBell(); } } });
  document.addEventListener('pointerdown', e => { if (panel.classList.contains('on') && !panel.contains(e.target) && !bell.contains(e.target)) panel.classList.remove('on'); });
  addEventListener('keydown', e => { if (e.key === 'Escape') panel.classList.remove('on'); });
  panel.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    const pl = e.target.closest('[data-play]'); if (pl){ play(pl.dataset.play, pl.dataset.play === 'sale' ? st.sSale : st.sOther); return; }
    if (a === 'demo'){ panel.classList.remove('on'); demo(); return; }
    if (a === 'read'){ st.list.forEach(n => n.read = true); save(); syncBell(); renderPanel(); return; }
    if (a === 'clear'){ st.list = []; save(); syncBell(); renderPanel(); return; }
    const x = e.target.closest('.nt-x'); if (x){ const id = x.closest('.nt').dataset.nid; st.list = st.list.filter(n => n.id !== id); save(); syncBell(); renderPanel(); return; }
    const c = e.target.closest('.nt'); if (c){ const n = st.list.find(q => q.id === c.dataset.nid); if (n && !n.read){ n.read = true; save(); syncBell(); c.classList.remove('un'); } }
  });
  panel.addEventListener('change', async e => {
    const sk = e.target.dataset.snd; if (sk){ if (sk === 'sale') st.sSale = e.target.value; else st.sOther = e.target.value; save(); play(sk, e.target.value); return; }
    const o = e.target.dataset.o; if (!o) return;
    if (o === 'native' && e.target.checked && 'Notification' in window && Notification.permission !== 'granted'){
      const p = await Notification.requestPermission().catch(() => 'denied'); if (p !== 'granted'){ e.target.checked = false; window.toast?.('O navegador bloqueou as notificações do sistema'); return; }
    }
    st[o] = e.target.checked; save(); if (o === 'sound') renderPanel();
  });
  stack.addEventListener('click', e => {
    const b = e.target.closest('.nt'); if (!b) return;
    if (e.target.closest('.nt-x')){ hide(b); return; }
    panel.classList.add('on'); renderPanel(); hide(b);
  });

  /* ---------- sons (WebAudio, sintetizados: sem arquivos externos) ---------- */
  let actx = null;
  const AC = () => (actx ||= new (window.AudioContext || window.webkitAudioContext)());
  const out = vol => { const g = AC().createGain(); g.gain.value = vol; g.connect(AC().destination); return g; };
  const tone = (o, at, f, vol, dec, type = 'sine', glide) => { const c = AC(), x = c.createOscillator(), g = c.createGain(); x.type = type; x.frequency.setValueAtTime(f, at); if (glide) x.frequency.exponentialRampToValueAtTime(glide, at + dec * .6);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .006); g.gain.exponentialRampToValueAtTime(.0001, at + dec); x.connect(g).connect(o); x.start(at); x.stop(at + dec + .05); };
  const bel = (o, at, f, vol, dec) => [[1, 1], [2.76, .5], [5.4, .25], [8.93, .12]].forEach(([m, a]) => tone(o, at, f * m, vol * a, dec / m ** .3));
  const noise = (o, at, dur, f, q, vol) => { const c = AC(), b = c.createBuffer(1, Math.max(1, c.sampleRate * dur | 0), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    const src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(); src.buffer = b; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; g.gain.value = vol; src.connect(bp).connect(g).connect(o); src.start(at); };
  const coin = (o, at, vol = .2) => { tone(o, at, 1975, vol, .09, 'square'); tone(o, at + .08, 2637, vol, .5, 'square'); };
  const SND = {
    sale: {
      caixa:   ['Caixa Registradora', () => { const o = out(.55), t = AC().currentTime; noise(o, t, .06, 2200, 1.2, .9); noise(o, t + .03, .12, 900, .8, .5); bel(o, t + .09, 1568, .22, 1.1); bel(o, t + .17, 2093, .2, 1.3); [.22, .27, .33].forEach((d, i) => noise(o, t + d, .05, 5200 + i * 700, 6, .25)); }],
      gaveta:  ['Gaveta + Moedas', () => { const o = out(.55), t = AC().currentTime; noise(o, t, .14, 600, .7, .8); noise(o, t + .1, .05, 2600, 2, .6); [.18, .24, .29, .36, .41, .5].forEach((d, i) => { noise(o, t + d, .05, 4800 + (i % 3) * 900, 7, .35); tone(o, t + d, 3200 + i * 180, .05, .25); }); }],
      chaching:['Cha-Ching Duplo', () => { const o = out(.5), t = AC().currentTime; [0, .32].forEach(d => { noise(o, t + d, .05, 2600, 1.4, .8); bel(o, t + d + .06, 1760, .2, .9); bel(o, t + d + .12, 2349, .18, 1.1); }); }],
      moeda:   ['Moeda de Videogame', () => { const o = out(.35), t = AC().currentTime; coin(o, t); }],
      moedas:  ['Chuva de Moedas', () => { const o = out(.3), t = AC().currentTime; [0, .11, .2, .27, .33].forEach((d, i) => coin(o, t + d, .16 - i * .02)); }],
      sino:    ['Sino de Balcão', () => { const o = out(.6), t = AC().currentTime; noise(o, t, .02, 3000, 3, .5); bel(o, t + .005, 2489, .3, 2.2); }],
      vitoria: ['Venda Aprovada (fanfarra)', () => { const o = out(.4), t = AC().currentTime; [[523, 0], [659, .1], [784, .2], [1047, .32]].forEach(([f, d]) => { tone(o, t + d, f, .14, .5, 'triangle'); tone(o, t + d, f * 2, .04, .4); }); bel(o, t + .44, 2093, .12, 1.2); }],
      pix:     ['Pix Recebido', () => { const o = out(.45), t = AC().currentTime; tone(o, t, 1175, .16, .25); tone(o, t + .12, 1568, .18, .6); tone(o, t + .12, 2349, .05, .5); }],
      nenhum:  ['Sem Som', () => {}],
    },
    other: {
      ding:    ['Ding', () => { const o = out(1), t = AC().currentTime; [[880, 0], [1320, .09]].forEach(([f, d]) => tone(o, t + d, f, .08, .35)); }],
      pop:     ['Pop', () => { const o = out(.6), t = AC().currentTime; tone(o, t, 420, .25, .12, 'sine', 900); }],
      cristal: ['Cristal', () => { const o = out(.5), t = AC().currentTime; bel(o, t, 1760, .14, 1); bel(o, t + .12, 2637, .1, 1.2); }],
      suave:   ['Suave', () => { const o = out(.6), t = AC().currentTime; tone(o, t, 660, .09, .6); tone(o, t + .15, 990, .07, .8); }],
      alerta:  ['Alerta', () => { const o = out(.5), t = AC().currentTime; [0, .16].forEach(d => tone(o, t + d, 1046, .12, .14, 'triangle')); }],
      nenhum:  ['Sem Som', () => {}],
    }
  };
  st.sSale ||= 'caixa'; st.sOther ||= 'ding';
  const play = (k, id) => { try { (SND[k][id] || SND[k][k === 'sale' ? 'caixa' : 'ding'])[1](); } catch(_){} };
  const chaChing = () => { if (st.sound) play('sale', st.sSale); };
  const ding = () => { if (st.sound) play('other', st.sOther); };
  function hide(el){ el.classList.add('out'); setTimeout(() => el.remove(), 420); }
  function banner(n){
    const w = document.createElement('div'); w.innerHTML = card(n, true); const el = w.firstElementChild; el.classList.add('in');
    stack.prepend(el); while (stack.children.length > 4) stack.lastElementChild.remove();
    let tm = setTimeout(() => hide(el), n.k === 'sale' ? 7000 : 9000);
    el.addEventListener('mouseenter', () => clearTimeout(tm)); el.addEventListener('mouseleave', () => { tm = setTimeout(() => hide(el), 3000); });
  }
  function push(n, {silent = false, test = false} = {}){
    n.id = n.id || 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); n.ts = n.ts || Date.now(); n.read = false;
    if (!test){ st.list.unshift(n); save(); syncBell(); }
    if (panel.classList.contains('on')) renderPanel();
    if (silent) return;
    banner(n); (n.k === 'sale' ? chaChing : ding)();
    if (st.native && 'Notification' in window && Notification.permission === 'granted' && document.visibilityState !== 'visible'){
      try { new Notification(n.title, {body:n.plain || n.body.replace(/<[^>]+>/g, ''), tag:n.id, silent:!st.sound}); } catch(_){}
    }
  }
  setInterval(() => { stack.querySelectorAll('.nt').forEach(el => { const n = st.list.find(q => q.id === el.dataset.nid); if (n) el.querySelector('.nt-r1 span').textContent = ago(n.ts); }); }, 30e3);

  /* ---------- vendas ---------- */
  function sales(list){
    if (!Array.isArray(list)) return;
    const fresh = list.filter(s => !st.seen['s:' + s.id]);
    fresh.forEach(s => st.seen['s:' + s.id] = 1);
    if (!st.boot){ st.boot = true; save(); return; } /* primeira vez: só marca o que já existia */
    if (!fresh.length){ save(); return; }
    fresh.sort((a, b) => (a.d + String(a.h).padStart(2, '0')).localeCompare(b.d + String(b.h).padStart(2, '0')));
    const today = new Date().toISOString().slice(0, 10);
    fresh.forEach((s, i) => {
      const ts = (() => { const d = new Date(s.d + 'T' + String(s.h).padStart(2, '0') + ':30:00-03:00'); return Math.min(Date.now(), +d || Date.now()); })();
      const loud = i >= fresh.length - 3; /* banner só para as 3 mais recentes; o resto vai direto para a central */
      push({k:'sale', title:'Venda aprovada!', body:`Valor: <b>${brl(s.v)}</b>`, plain:`Valor: ${brl(s.v)}`, sub:[s.nm, s.cr].filter(Boolean).join(' · '), ts, count:fresh.length}, {silent:!loud});
    });
  }

  /* ---------- avisos importantes (uma vez por dia por assunto) ---------- */
  const spDate = () => new Date().toLocaleDateString('en-CA', {timeZone:'America/Sao_Paulo'});
  const spHour = () => +(new Intl.DateTimeFormat('en-US', {timeZone:'America/Sao_Paulo', hour:'2-digit', hourCycle:'h23'}).format(new Date())) % 24;
  const once = (key, n) => { const k = spDate() + ':' + key; if (st.seen[k]) return; st.seen[k] = 1; push(n); };
  function check(D){
    const h = D?.ck?.hoje; if (!h) return;
    const mv = h.meta?.v || 0, H = spHour();
    if (mv > 0 && h.lu >= mv) once('meta', {k:'goal', title:'Meta do dia batida!', body:`Lucro de hoje: <b>${brl(h.lu)}</b>`, sub:`Meta ${brl(mv)}`});
    if (h.inv > 0 && h.fat > h.inv) once('roi1', {k:'up', title:'Hoje virou lucro', body:`Faturamento <b>${brl(h.fat)}</b> passou o gasto de ${brl(h.inv)}`, plain:`Faturamento ${brl(h.fat)} passou o gasto de ${brl(h.inv)}`});
    const cpa = D.A?.cac || 0;
    if (H >= 10 && h.vendas === 0 && cpa && h.inv > 2 * cpa) once('semvenda', {k:'warn', title:'Gasto sem venda hoje', body:`<b>${brl(h.inv)}</b> investidos e nenhuma venda até agora`, plain:`${brl(h.inv)} investidos e nenhuma venda`, sub:`CPA médio do período ${brl(cpa)}`});
    (D.ck.att || []).forEach(c => once('att:' + c.key + ':' + c.cls, {k:'warn', title:c.cls === 'cortar' ? `Cortar ${c.label}?` : `${c.label} perdendo força`, body:esc(c.why), sub:`${brl(c.sp3)} em 3 dias · ${c.sn3} vendas`}));
    if (D.ck.esc3) once('esc:' + D.ck.esc3.key, {k:'up', title:`Escalar ${D.ck.esc3.label}`, body:`ROI 3 dias <b>${D.ck.esc3.roi.toFixed(2).replace('.', ',')}x</b> com ${D.ck.esc3.sn} vendas`, plain:`ROI 3 dias ${D.ck.esc3.roi.toFixed(2).replace('.', ',')}x`});
  }
  function errors(errs){
    (errs || []).forEach(([src, msg]) => { if (/token|expir|OAuth|permiss/i.test(msg)) once('err:' + src, {k:'err', title:`${src}: precisa de atenção`, body:esc(msg).slice(0, 140)}); });
  }

  /* checagem leve de vendas: só Leona, a cada 60s; não redesenha a dash (números mudam no Atualizar) */
  let polling = false;
  setInterval(async () => { if (polling || !window.CR?.pollSales) return; polling = true; try { const l = await window.CR.pollSales(); if (l) sales(l); } catch(_){} finally { polling = false; } }, 60e3);

  /* demonstração: não entra no histórico */
  function demo(){
    const L = [
      {k:'sale', title:'Venda aprovada!', body:'Valor: <b>R$ 20,00</b>', sub:'Maria · ctv 41'},
      {k:'sale', title:'Venda aprovada!', body:'Valor: <b>R$ 15,00</b>', sub:'Joana · ctv 62', count:2},
      {k:'up', title:'Hoje virou lucro', body:'Faturamento <b>R$ 210,00</b> passou o gasto de R$ 196,40'},
      {k:'goal', title:'Meta do dia batida!', body:'Lucro de hoje: <b>R$ 318,20</b>', sub:'Meta R$ 316,00'},
      {k:'warn', title:'Cortar ctv 54?', body:'3 dias sem venda', sub:'R$ 15,46 em 3 dias · 0 vendas'},
      {k:'sale', title:'Venda aprovada!', body:'Valor: <b>R$ 40,00</b>', sub:'Cláudia · ctv 71'},
    ];
    L.forEach((n, i) => setTimeout(() => push({...n}, {test:true}), i * 1600));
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
    try { actx ||= new (window.AudioContext || window.webkitAudioContext)(); actx.resume?.(); } catch(_){}
    removeEventListener('pointerdown', firstTouch, true); removeEventListener('keydown', firstTouch, true);
  };
  addEventListener('pointerdown', firstTouch, true); addEventListener('keydown', firstTouch, true);
  /* status do sistema (carregando / pronto) e avisos rápidos: banner único com barra de progresso real */
  const live = {};
  function status(id, title, body, {loading = false, err = false, hold, progress = null} = {}){
    let el = live[id] && document.body.contains(live[id].el) ? live[id].el : null;
    const k = err ? 'err' : loading ? 'load' : 'ok';
    const pct = progress != null ? Math.max(4, Math.min(100, Math.round(progress * 100))) : null;
    const isBar = loading && pct != null;
    const htmlBody = isBar ? `<span class="nt-bar"><i style="width:${pct}%"></i></span>` : esc(body || '');
    const n = {id:'s-' + id, k, title, body:htmlBody, ts:Date.now(), read:true};
    if (!el){
      const w = document.createElement('div'); w.innerHTML = card(n, true); el = w.firstElementChild;
      el.classList.add('in', 'sys'); el.dataset.k = k; stack.prepend(el);
      while (stack.children.length > 5) stack.lastElementChild.remove();
      live[id] = {el, k, title, body:htmlBody, isBar};
    } else {
      const prev = live[id];
      if (prev.k !== k){
        el.className = `nt ${k} sys`;
        el.dataset.k = k;
        const icEl = el.querySelector('.nt-ic');
        if (icEl){
          icEl.className = 'nt-ic k-' + k + ' nt-pop';
          icEl.innerHTML = ICON[k];
          setTimeout(() => icEl.classList.remove('nt-pop'), 280);
        }
        prev.k = k;
      }
      if (prev.title !== title){
        el.querySelector('.nt-r1 b').textContent = title;
        prev.title = title;
      }
      if (isBar && prev.isBar){
        const bar = el.querySelector('.nt-bar > i');
        if (bar) bar.style.width = pct + '%';
      } else if (prev.body !== htmlBody || prev.isBar !== isBar){
        el.querySelector('.nt-tx p').innerHTML = htmlBody;
        prev.body = htmlBody;
        prev.isBar = isBar;
      }
      el.querySelector('.nt-r1 span').textContent = 'agora';
    }
    clearTimeout(live[id].tm);
    if (!loading) live[id].tm = setTimeout(() => { hide(el); delete live[id]; }, hold || (err ? 9000 : 3200));
  }
  const info = (msg, k = 'info') => status('i' + Date.now(), k === 'ok' ? 'Feito' : 'Aviso', msg, {hold:4000});
  window.toast = m => info(m);
  window.NT = {sales, check, errors, push, demo, status, info};
  syncBell();
  setTimeout(() => { try { const l = window.CR?.salesRecent?.(); if (l && l.length) sales(l); } catch(_){} }, 4000);
})();
