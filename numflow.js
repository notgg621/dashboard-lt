/* Feedback de mudança de dados (odômetro estilo NumberFlow — APENAS ao clicar em Atualizar)
 * + Command Palette (Ctrl/Cmd+K) + Modo Privacidade (Ctrl/Cmd+Shift+P) */
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const COST_RE = /gasto|investido|cpa|cpv|cpc|cpl|cpm|custo/i;
  const LD_KEY = 'painel-nf-lastdiff-v1';
  let armed = false, playingUntil = 0, snap = new Map();
  let lastDiff = new Map();
  try { const raw = JSON.parse(localStorage.getItem(LD_KEY) || 'null'); if (raw && typeof raw === 'object') Object.entries(raw).forEach(([k, v]) => { if (v && typeof v.from === 'number' && typeof v.to === 'number') lastDiff.set(k, v); }); } catch(_){}
  const saveLastDiff = () => { try { localStorage.setItem(LD_KEY, JSON.stringify(Object.fromEntries(lastDiff))); } catch(_){} };

  const parseNum = txt => {
    const s = String(txt || '').replace(/\s+/g, ' ').trim();
    if (!s || s === '—' || s === 'N/A') return null;
    const neg = /^-|^−|-\s*R\$/.test(s);
    const cleaned = s.replace(/[^0-9,.-]/g, '').replace(/\./g, '').replace(',', '.');
    const n = parseFloat(cleaned);
    if (!Number.isFinite(n)) return null;
    return neg && n > 0 ? -n : n;
  };

  const fmtDelta = (d, sample) => {
    const abs = Math.abs(d), sgn = d > 0 ? '+' : '−';
    if (/R\$/.test(sample)) return `${sgn}R$ ${abs.toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2})}`;
    if (/%/.test(sample)) return `${sgn}${abs.toLocaleString('pt-BR', {minimumFractionDigits:1, maximumFractionDigits:2})}%`;
    if (/x$/i.test(sample.trim())) return `${sgn}${abs.toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2})}x`;
    return `${sgn}${Math.round(abs).toLocaleString('pt-BR')}`;
  };

  const collect = () => {
    const out = new Map();
    const root = document.querySelector('.sec-b.on') || document.body;
    /* números em todo o site: Resumo, deltas, Campanhas, Análise, Lançamentos, Conferência */
    const sel = '.wg-body b, .wg-body .v, .wg-body td, .gp-d .dl, .mt-d .dl, .ck-hero b, .ck-t b, .ck-now b, .kpi .v, .stat .v, .cg-hm b, .cg-m b, .an-spv, .cr-table tbody td, .cr-table tfoot td, .tw td, .ua td';
    const seen = new Map();
    [...root.querySelectorAll(sel)].forEach(el => {
      if (el.querySelector('b, td, .v')) return;              /* só o elemento mais interno */
      const txt = (el.textContent || '').trim();
      const val = parseNum(txt);
      if (val == null) return;
      const box = el.closest('.grid-stack-item, [data-cdet], tr, .ck-t, .kpi, .stat');
      const bid = box?.getAttribute('gs-id') || box?.dataset?.cdet || box?.querySelector?.('.nmt, th')?.textContent?.trim()?.slice(0, 40) || '';
      const lbl = el.closest('.gp-m, .cg-m, .hj-s > div, .fn-r, td, .kpi, .stat')?.querySelector('span, small, th')?.textContent?.trim()?.slice(0, 40) || box?.querySelector('h3, h4, small, span')?.textContent?.trim()?.slice(0, 40) || '';
      const base = `${bid}|${lbl}`, n = seen.get(base) || 0; seen.set(base, n + 1);
      out.set(`${base}|${n}`, { el, txt, val, lbl, html: el.innerHTML });
    });
    return out;
  };

  const rafMap = new WeakMap();

  const findDigitNodes = el => {
    const out = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) if (/\d/.test(n.nodeValue)) out.push(n);
    return out;
  };

  const makeFormatter = origNodeTxt => {
    const m = origNodeTxt.match(/^([^\d\-−+]*)([\-−+]?\s*(?:R\$\s*)?[\-−+]?)([\d.,]+)(.*)$/);
    if (!m) return null;
    const lead = m[1] || '', curPrefix = /R\$/.test(m[2]) ? 'R$ ' : '', tail = m[4] || '';
    const decMatch = m[3].match(/,(\d+)$/);
    const dec = decMatch ? decMatch[1].length : 0;
    return v => {
      const neg = v < -1e-9;
      const abs = Math.abs(v);
      const num = abs.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
      return `${lead}${neg ? '−' : ''}${curPrefix}${num}${tail}`;
    };
  };

  function flowNumber(el, fromVal, toVal, delay){
    const prevRaf = rafMap.get(el);
    if (prevRaf) cancelAnimationFrame(prevRaf);
    if (RM.matches) return;

    el.classList.remove('nf-up', 'nf-dn');
    void el.offsetWidth;
    el.style.animationDelay = delay + 'ms';
    el.classList.add(toVal >= fromVal ? 'nf-up' : 'nf-dn');
    setTimeout(() => { if (el.isConnected) { el.classList.remove('nf-up', 'nf-dn'); el.style.animationDelay = ''; } }, 2150 + delay);

    const nodes = findDigitNodes(el);
    const dur = 2000;
    const tStart = performance.now() + delay;
    const ease = p => p >= 1 ? 1 : 1 - Math.pow(1 - p, 2.4);

    if (nodes.length === 2 && /^,\d+$/.test(nodes[1].nodeValue.trim())){
      const n0 = nodes[0], n1 = nodes[1], o0 = n0.nodeValue, o1 = n1.nodeValue;
      const dec = o1.trim().length - 1;
      const hasSign = /^[\-−+]/.test(o0.trim());
      const setSplit = v => {
        const neg = v < -1e-9, abs = Math.abs(v);
        const [intP, decP] = abs.toFixed(dec).split('.');
        const intFmt = (+intP).toLocaleString('pt-BR');
        n0.nodeValue = (neg && hasSign ? '−' : '') + intFmt;
        n1.nodeValue = ',' + decP;
      };
      setSplit(fromVal);
      const step = now => {
        if (!el.isConnected || !n0.isConnected || !n1.isConnected) { rafMap.delete(el); return; }
        if (now < tStart) { rafMap.set(el, requestAnimationFrame(step)); return; }
        const p = Math.min(1, (now - tStart) / dur);
        const e = ease(p);
        if (p < 1) { setSplit(fromVal + (toVal - fromVal) * e); rafMap.set(el, requestAnimationFrame(step)); }
        else { n0.nodeValue = o0; n1.nodeValue = o1; rafMap.delete(el); }
      };
      rafMap.set(el, requestAnimationFrame(step));
      return;
    }

    if (nodes.length !== 1) return;
    const tn = nodes[0], origTxt = tn.nodeValue;
    const fmt = makeFormatter(origTxt);
    if (!fmt) return;

    tn.nodeValue = fmt(fromVal);

    const step = now => {
      if (!el.isConnected || !tn.isConnected) { rafMap.delete(el); return; }
      if (now < tStart) { rafMap.set(el, requestAnimationFrame(step)); return; }
      const p = Math.min(1, (now - tStart) / dur);
      const e = ease(p);
      if (p < 1) {
        tn.nodeValue = fmt(fromVal + (toVal - fromVal) * e);
        rafMap.set(el, requestAnimationFrame(step));
      } else {
        tn.nodeValue = origTxt;
        rafMap.delete(el);
      }
    };
    rafMap.set(el, requestAnimationFrame(step));
  }

  function arm(){
    armed = true;
    snap = collect();
  }

  function play(){
    if (!armed) return;
    armed = false;
    const now = collect();
    let changed = 0;
    const SKIP_LBL = /pilha|gráfico|ativo|pausado|roas|meta|hoje|período/i;
    const PRIO = l => /venda/i.test(l) ? 1 : /lucro/i.test(l) ? 2 : /faturamento/i.test(l) ? 3 : /conversa|lead/i.test(l) ? 4 : /gasto|invest/i.test(l) ? 5 : /clique/i.test(l) ? 6 : /impress/i.test(l) ? 7 : 8;
    const byLbl = new Map();
    for (const [key, cur] of now){
      const prev = snap.get(key);
      if (!prev) continue;
      const d = cur.val - prev.val;
      const realChange = Math.abs(d) >= 1e-6 && prev.txt !== cur.txt;
      const saved = lastDiff.get(key);
      const replay = !realChange && saved && Math.abs(saved.to - cur.val) < 1e-6 && Math.abs(saved.to - saved.from) >= 1e-6;
      if (!realChange && !replay) continue;
      const rect = cur.el.getBoundingClientRect();
      if (rect.width === 0 || rect.bottom < -40 || rect.top > innerHeight + 40) continue;
      const fromV = realChange ? prev.val : saved.from;
      if (realChange){ lastDiff.set(key, { from: prev.val, to: cur.val }); saveLastDiff(); }
      const delay = Math.min(260, changed * 38);
      changed++;
      playingUntil = Math.max(playingUntil, Date.now() + 2150 + delay);
      flowNumber(cur.el, fromV, cur.val, delay);
      if (!realChange) continue;
      const isCost = COST_RE.test(cur.lbl);
      const good = isCost ? d < 0 : d > 0;
      const deltaTxt = fmtDelta(d, cur.txt);
      const lbl = cur.lbl.replace(/\s+/g, ' ').trim();
      if (lbl && !SKIP_LBL.test(lbl) && !byLbl.has(lbl.toLowerCase())){
        byLbl.set(lbl.toLowerCase(), { label:lbl, from:prev.txt, to:cur.txt, delta:deltaTxt, d, good, p:PRIO(lbl) });
      }
    }
    const details = [...byLbl.values()].sort((a, b) => a.p - b.p);
    snap.clear();
    if (details.length && window.NT?.push){
      const find = (re, minD = 0) => details.find(x => re.test(x.label) && x.d >= minD);
      const pushSmart = (title, k, subs, fallback) => {
        const sub = subs.filter(Boolean).slice(0, 3);
        const preview = sub.length ? sub.map(x => `${x.label} ${x.delta}`).join(' · ') : fallback;
        window.NT.push({ k, title, body: preview, plain: preview, details: sub.length ? sub : [] }, {silent: true});
      };
      let sent = 0;
      const vendas = find(/^vendas$/i, 1);
      if (vendas){
        const fat = details.find(x => /^faturamento/i.test(x.label));
        const luc = details.find(x => /^lucro/i.test(x.label));
        const roi = details.find(x => /^roi$/i.test(x.label));
        pushSmart(vendas.d === 1 ? 'Nova venda (+1)' : `Vendas ${vendas.delta}`, 'ok', [fat, luc, roi], `${vendas.from} → ${vendas.to}`);
        sent++;
      }
      const conv = find(/^(conversas|leads)$/i, 1);
      if (conv){
        const cpl = details.find(x => /custo.*conversa|cpl/i.test(x.label));
        const tx = details.find(x => /conv/i.test(x.label) && x !== conv);
        pushSmart(`${conv.label} ${conv.delta}`, 'up', [cpl, tx], `${conv.from} → ${conv.to}`);
        sent++;
      }
      const ic = find(/initiate checkout|^ic$/i, 1);
      if (ic){
        const cpic = details.find(x => /custo.*ic/i.test(x.label));
        pushSmart(`Initiate Checkout ${ic.delta}`, 'up', [cpic], `${ic.from} → ${ic.to}`);
        sent++;
      }
      const cli = find(/^cliques/i, 1);
      if (cli){
        const ctr = details.find(x => /^ctr/i.test(x.label));
        const cpc = details.find(x => /^cpc/i.test(x.label));
        const imp = details.find(x => /^impress/i.test(x.label) && x.d > 0);
        pushSmart(`${cli.d === 1 ? '1 novo clique' : `Cliques ${cli.delta}`}`, 'up', [ctr, cpc, imp], `${cli.from} → ${cli.to}`);
        sent++;
      }
      if (!sent){
        const imp = find(/^impress/i, 50);
        if (imp){
          const cpm = details.find(x => /^cpm$/i.test(x.label));
          const hook = details.find(x => /^hook/i.test(x.label));
          pushSmart(`Impressões ${imp.delta}`, 'info', [cpm, hook], `${imp.from} → ${imp.to}`);
        }
      }
    }
  }

  window.NF = { arm, play };
  window.NF.isArmed = () => armed;
  window.NF.isPlaying = () => Date.now() < playingUntil;

  /* ---------- Modo Privacidade (Ctrl/Cmd+Shift+P) ---------- */
  function togglePrivacy(force){
    const on = force != null ? !!force : !document.body.classList.contains('is-priv');
    document.body.classList.toggle('is-priv', on);
    try { localStorage.setItem('painel-priv', on ? '1' : '0'); } catch(_) {}
  }
  try { if (localStorage.getItem('painel-priv') === '1') togglePrivacy(true); } catch(_) {}

  /* ---------- Command Palette & Atalhos Rápidos (Ctrl/Cmd+K) ---------- */
  let cp = null, capturingId = null;
  const SC_KEY = 'painel-shortcuts-v1';
  const DEF_SC = { 'go-resumo':'1', 'go-camp':'2', 'go-analise':'3', 'go-vendas':'4', 'go-conf':'5', 'go-cfg':'6', 'act-sale':'v' };
  let SC = { ...DEF_SC };
  try { const s = JSON.parse(localStorage.getItem(SC_KEY) || 'null'); if (s && typeof s === 'object') SC = { ...DEF_SC, ...s }; } catch(_) {}
  const saveSC = () => { try { localStorage.setItem(SC_KEY, JSON.stringify(SC)); } catch(_) {} };

  const cmds = () => {
    const base = [
      {id:'go-resumo', t:'Ir para Resumo', k:'Tela', fn:() => window.showScreen?.('sec-resumo')},
      {id:'go-camp', t:'Ir para Campanhas', k:'Tela', fn:() => window.showScreen?.('sec-criativos')},
      {id:'go-analise', t:'Ir para Análise de Criativos', k:'Tela', fn:() => window.showScreen?.('sec-analise')},
      {id:'go-vendas', t:'Ir para Vendas', k:'Tela', fn:() => window.showScreen?.('sec-lanc')},
      {id:'go-conf', t:'Ir para Conferência', k:'Tela', fn:() => window.showScreen?.('sec-conf')},
      {id:'go-cfg', t:'Ir para Configurações', k:'Tela', fn:() => window.showScreen?.('sec-config')},
      {id:'act-sale', t:'Registrar Venda rápida', k:'Ação', fn:() => window.CR?.quickSale?.()},
      {id:'act-card', t:'Abrir Cartão de Anúncios', k:'Ação', fn:() => window.CARD?.open?.()},
      {id:'act-bg', t:'Abrir Backgrounds & Tema', k:'Ação', fn:() => window.BG?.open?.()},
      {id:'act-ref', t:'Atualizar dados (Meta + Leona)', k:'Ação', fn:() => document.getElementById('gRef')?.click()},
      {id:'act-priv', t:'Alternar Modo Privacidade (ocultar R$)', k:'Ação', fn:() => togglePrivacy()},
      {id:'act-csv', t:'Exportar tabela atual em CSV', k:'Ação', fn:() => window.CR?.exportCSV?.()},
      {id:'act-p0', t:'Período: Hoje', k:'Período', fn:() => window.CR?.setPeriod?.('today')},
      {id:'act-p7', t:'Período: 7 dias', k:'Período', fn:() => window.CR?.setPeriod?.('7')},
      {id:'act-p30', t:'Período: 30 dias', k:'Período', fn:() => window.CR?.setPeriod?.('30')},
    ];
    const cres = (window.CR?.snap?.()?.top || []).slice(0, 10).map(c => ({
      id:'cre-' + c.key, t: `Abrir dossiê: ${c.label}`, k: 'Criativo',
      fn: () => { window.showScreen?.('sec-analise'); setTimeout(() => document.querySelector(`[data-cdet="${CSS.escape(c.key)}"]`)?.click(), 60); }
    }));
    return [...base, ...cres];
  };
  function openPalette(){
    if (!cp){
      cp = document.createElement('div');
      cp.id = 'cmdPal';
      cp.className = 'ov';
      cp.innerHTML = `<div class="card modal cp-box" role="dialog" aria-modal="true" aria-label="Comandos e Atalhos">
        <div class="cp-hd"><div><b>Comandos & Atalhos</b><small>Clique em uma tecla para configurar o atalho rápido</small></div><button class="cd-x" type="button" id="cpX" aria-label="Fechar">×</button></div>
        <input id="cpIn" placeholder="Buscar tela, período, criativo ou ação…" autocomplete="off">
        <div id="cpList"></div>
      </div>`;
      document.body.appendChild(cp);
      cp.addEventListener('mousedown', e => { if (e.target === cp){ capturingId = null; cp.classList.remove('on'); } });
      cp.querySelector('#cpX').addEventListener('click', () => { capturingId = null; cp.classList.remove('on'); });
      cp.querySelector('#cpIn').addEventListener('input', () => { capturingId = null; renderCP(); });
      cp.querySelector('#cpList').addEventListener('click', e => {
        const kb = e.target.closest('[data-cpk]');
        if (kb){ e.stopPropagation(); capturingId = capturingId === kb.dataset.cpk ? null : kb.dataset.cpk; renderCP(); return; }
        const b = e.target.closest('[data-cpi]'); if (!b) return;
        const list = cp._items || []; const item = list[+b.dataset.cpi];
        capturingId = null; cp.classList.remove('on'); item?.fn();
      });
    }
    capturingId = null;
    cp.classList.add('on');
    const inp = cp.querySelector('#cpIn'); inp.value = ''; renderCP(); setTimeout(() => inp.focus(), 20);
  }
  function renderCP(){
    const q = (cp.querySelector('#cpIn').value || '').trim().toLowerCase();
    const list = cmds().filter(x => !q || x.t.toLowerCase().includes(q) || x.k.toLowerCase().includes(q)).slice(0, 12);
    cp._items = list;
    cp.querySelector('#cpList').innerHTML = list.length
      ? list.map((x, i) => {
          const k = SC[x.id], cap = capturingId === x.id;
          const kbtn = !x.id.startsWith('cre-') ? `<button type="button" class="cp-bind ${k ? 'has' : ''} ${cap ? 'cap' : ''}" data-cpk="${x.id}" title="Clique para definir ou limpar tecla">${cap ? 'Tecla…' : (k ? k.toUpperCase() : '+ Atalho')}</button>` : '';
          return `<div class="cp-row"><button type="button" class="cp-i" data-cpi="${i}"><span>${x.t}</span><small>${x.k}</small></button>${kbtn}</div>`;
        }).join('')
      : `<div class="cp-empty">Nenhum comando encontrado</div>`;
  }
  window.addEventListener('keydown', e => {
    if (capturingId && cp?.classList.contains('on')){
      e.preventDefault(); e.stopPropagation();
      if (e.key === 'Escape'){ capturingId = null; return renderCP(); }
      if (e.key === 'Backspace' || e.key === 'Delete'){ delete SC[capturingId]; saveSC(); capturingId = null; return renderCP(); }
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey){
        const ch = e.key.toLowerCase();
        for (const id in SC) if (SC[id] === ch) delete SC[id];
        SC[capturingId] = ch; saveSC(); capturingId = null; return renderCP();
      }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') || document.activeElement?.isContentEditable) return;
    if (document.querySelector('.ov.on, .qs-ov')) return;
    const ch = e.key.toLowerCase();
    const hitId = Object.keys(SC).find(id => SC[id] === ch);
    if (!hitId || hitId === 'act-sale') return; /* 'v' já tratado por quickSale */
    const cmd = cmds().find(x => x.id === hitId);
    if (cmd){ e.preventDefault(); cmd.fn(); }
  }, true);
  /* ---------- Focus Trap & Return-to-Trigger para modais (.ov.on) ---------- */
  let lastTrigger = null;
  document.addEventListener('click', e => { if (!e.target.closest('.ov')) lastTrigger = e.target.closest('button,a,[tabindex]'); }, true);
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'){ e.preventDefault(); openPalette(); return; }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'p'){ e.preventDefault(); togglePrivacy(); return; }
    const ov = document.querySelector('.ov.on');
    if (!ov) return;
    if (e.key === 'Escape'){ ov.classList.remove('on'); lastTrigger?.focus?.(); return; }
    if (e.key === 'Tab'){
      const f = [...ov.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])')].filter(el => el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
    }
  });
  window.NF.openPalette = openPalette;
})();
