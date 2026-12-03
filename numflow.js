/* Feedback de mudança de dados (odômetro estilo NumberFlow — APENAS ao clicar em Atualizar)
 * + Command Palette (Ctrl/Cmd+K) + Modo Privacidade (Ctrl/Cmd+Shift+P) */
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const COST_RE = /gasto|investido|cpa|cpv|cpc|cpl|cpm|custo/i;
  let armed = false, playingUntil = 0, snap = new Map();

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
    /* números em todo o site: Resumo, Campanhas, Análise, Lançamentos, Conferência */
    const sel = '.wg-body b, .wg-body .v, .wg-body td, .ck-hero b, .ck-t b, .ck-now b, .kpi .v, .stat .v, .cg-hm b, .cg-m b, .an-spv, .cr-table tbody td, .cr-table tfoot td, .tw td, .ua td';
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

  const easeOutQuart = t => 1 - Math.pow(1 - t, 4);

  function animateValue(el, fromVal, toVal, curTxt, delay, html){
    if (RM.matches || Math.abs(toVal - fromVal) < 1e-6) return;
    const isMoney = /R\$/.test(curTxt);
    const isPct = /%/.test(curTxt);
    const isX = /x$/i.test(curTxt.trim());
    const decMatch = curTxt.match(/,(\d+)/);
    const dec = decMatch ? decMatch[1].length : 0;
    const cntSpan = el.querySelector('[data-cnt]');
    const smallEl = el.querySelector('small');
    const emEl = el.querySelector('em');
    const sxEl = el.querySelector('.sx');

    const startAt = performance.now() + delay;
    const dur = 1100;

    function renderVal(v){
      if (!el.isConnected) return;
      if (isMoney && cntSpan && smallEl){
        const neg = v < -0.004;
        const abs = Math.abs(v);
        const fixed = abs.toFixed(2);
        const [intP, decP] = fixed.split('.');
        cntSpan.textContent = (+intP).toLocaleString('pt-BR');
        smallEl.textContent = ',' + decP;
        if (emEl) emEl.textContent = neg ? '−' : '';
        return;
      }
      if (cntSpan && !smallEl && !sxEl){
        cntSpan.textContent = Math.round(v).toLocaleString('pt-BR');
        return;
      }
      if (isMoney){
        const neg = v < -0.004 ? '−' : '';
        const abs = Math.abs(v).toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2});
        el.textContent = `${neg}R$ ${abs}`;
        return;
      }
      if (isPct){
        const txt = v.toLocaleString('pt-BR', {minimumFractionDigits:dec, maximumFractionDigits:dec});
        if (sxEl && el.firstChild?.nodeType === 3) el.firstChild.nodeValue = txt;
        else el.textContent = txt + '%';
        return;
      }
      if (isX){
        const txt = v.toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2});
        if (sxEl && el.firstChild?.nodeType === 3) el.firstChild.nodeValue = txt;
        else el.textContent = txt + 'x';
        return;
      }
      el.textContent = dec ? v.toLocaleString('pt-BR', {minimumFractionDigits:dec, maximumFractionDigits:dec}) : Math.round(v).toLocaleString('pt-BR');
    }

    renderVal(fromVal);
    const step = now => {
      if (!el.isConnected) return;
      if (now < startAt){ requestAnimationFrame(step); return; }
      const p = Math.min(1, (now - startAt) / dur);
      if (p < 1){
        renderVal(fromVal + (toVal - fromVal) * easeOutQuart(p));
        requestAnimationFrame(step);
      } else {
        el.innerHTML = html;
      }
    };
    requestAnimationFrame(step);
  }

  const lastDiff = new Map();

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
      const realChange = Math.abs(d) >= 1e-6;
      const cached = lastDiff.get(key);
      let fromTxt = prev.txt, fromVal = prev.val;
      if (realChange){
        lastDiff.set(key, { txt: prev.txt, val: prev.val });
      } else if (cached){
        fromTxt = cached.txt;
        fromVal = cached.val;
      } else if (Math.abs(cur.val) >= 1e-6){
        fromTxt = cur.txt.replace(/\d/g, '0');
        fromVal = 0;
      } else {
        continue;
      }
      if (fromTxt === cur.txt) continue;
      const rect = cur.el.getBoundingClientRect();
      if (rect.width === 0 || rect.bottom < -40 || rect.top > innerHeight + 40) continue;
      const delay = Math.min(160, changed * 18);
      changed++;
      playingUntil = Math.max(playingUntil, Date.now() + 1250 + delay);
      animateValue(cur.el, fromVal, cur.val, cur.txt, delay, cur.html);
      cur.el.classList.add('nf-flash');
      setTimeout(() => cur.el.classList.remove('nf-flash'), 1400);
      if (!realChange) continue;
      const isCost = COST_RE.test(cur.lbl);
      const good = isCost ? d < 0 : d > 0;
      const deltaTxt = fmtDelta(d, cur.txt);
      const lbl = cur.lbl.replace(/\s+/g, ' ').trim();
      if (lbl && !SKIP_LBL.test(lbl) && !byLbl.has(lbl.toLowerCase())){
        byLbl.set(lbl.toLowerCase(), { label:lbl, from:fromTxt, to:cur.txt, delta:deltaTxt, good, p:PRIO(lbl) });
      }
    }
    const details = [...byLbl.values()].sort((a, b) => a.p - b.p);
    snap.clear();
    if (details.length && window.NT?.push){
      const GROUPS = [
        { k:'gasto', title:'Gasto', match:/^(gasto|investido)$/i, deriv:/cpm|cpa|custo.*venda|roi/i },
        { k:'cliques', title:'Cliques', match:/^cliques/i, deriv:/ctr|cpc|conversa|hook/i },
        { k:'conversas', title:'Conversas', match:/^(conversas|leads)$/i, deriv:/custo.*conversa|cpl|conv.*venda|vendas/i },
        { k:'vendas', title:'Resultado', match:/^(vendas|lucro|faturamento)$/i, deriv:/faturamento|lucro|roi|ticket/i },
        { k:'impr', title:'Impressões', match:/^impress/i, deriv:/hook|hold|cpm/i },
      ];
      const used = new Set();
      const pushGrp = (primary, derivs) => {
        const sub = derivs.slice(0, 3);
        const preview = sub.length ? sub.map(x => `${x.label} ${x.delta}`).join(' · ') : `${primary.from} → ${primary.to}`;
        window.NT.push({
          k: primary.good ? 'up' : 'info',
          title: `${primary.label} ${primary.delta}`,
          body: preview,
          plain: preview,
          details: sub.length ? sub : [primary]
        }, {silent: true});
      };
      for (const g of GROUPS){
        const prim = details.find(x => !used.has(x.label) && g.match.test(x.label));
        if (!prim) continue;
        used.add(prim.label);
        const derivs = details.filter(x => x !== prim && g.deriv.test(x.label));
        derivs.forEach(x => used.add(x.label));
        pushGrp(prim, derivs);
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

  /* ---------- Command Palette (Ctrl/Cmd+K) ---------- */
  let cp = null;
  const cmds = () => {
    const base = [
      {t:'Ir para Resumo', k:'Tela', fn:() => window.showScreen?.('sec-resumo')},
      {t:'Ir para Campanhas', k:'Tela', fn:() => window.showScreen?.('sec-criativos')},
      {t:'Ir para Análise de Criativos', k:'Tela', fn:() => window.showScreen?.('sec-analise')},
      {t:'Ir para Lançamentos', k:'Tela', fn:() => window.showScreen?.('sec-lanc')},
      {t:'Ir para Conferência', k:'Tela', fn:() => window.showScreen?.('sec-conf')},
      {t:'Ir para Configurações', k:'Tela', fn:() => window.showScreen?.('sec-config')},
      {t:'Atualizar dados (Meta + Leona)', k:'Ação', fn:() => document.getElementById('gRef')?.click()},
      {t:'Alternar Modo Privacidade (ocultar R$)', k:'Ação', fn:() => togglePrivacy()},
      {t:'Exportar tabela atual em CSV', k:'Ação', fn:() => window.CR?.exportCSV?.()},
      {t:'Anotar decisão de hoje (Diário)', k:'Diário', fn:() => {
        const txt = prompt('Decisão / anotação para hoje:'); if (!txt?.trim()) return;
        const k = 'painel-notes', d = new Date().toLocaleDateString('sv-SE');
        let all = {}; try { all = JSON.parse(localStorage.getItem(k) || '{}'); } catch(_) {}
        (all[d] ||= []).push({at:new Date().toISOString(), text:txt.trim()});
        try { localStorage.setItem(k, JSON.stringify(all)); } catch(_) {}
        window.NT?.push?.({k:'info', title:'Anotação salva', body:txt.trim(), plain:txt.trim()});
      }},
      {t:'Período: Hoje', k:'Período', fn:() => window.CR?.setPeriod?.('today')},
      {t:'Período: 7 dias', k:'Período', fn:() => window.CR?.setPeriod?.('7')},
      {t:'Período: 30 dias', k:'Período', fn:() => window.CR?.setPeriod?.('30')},
    ];
    const cres = (window.CR?.snap?.()?.top || []).slice(0, 12).map(c => ({
      t: `Abrir dossiê: ${c.label}`, k: 'Criativo',
      fn: () => { window.showScreen?.('sec-analise'); setTimeout(() => document.querySelector(`[data-cdet="${CSS.escape(c.key)}"]`)?.click(), 60); }
    }));
    return [...base, ...cres];
  };
  function openPalette(){
    if (!cp){
      cp = document.createElement('div');
      cp.id = 'cmdPal';
      cp.className = 'ov';
      cp.innerHTML = `<div class="card modal cp-box" role="dialog" aria-modal="true" aria-label="Comandos"><input id="cpIn" placeholder="Ir para tela, período, criativo ou ação…" autocomplete="off"><div id="cpList"></div></div>`;
      document.body.appendChild(cp);
      cp.addEventListener('mousedown', e => { if (e.target === cp) cp.classList.remove('on'); });
      cp.querySelector('#cpIn').addEventListener('input', renderCP);
      cp.querySelector('#cpList').addEventListener('click', e => {
        const b = e.target.closest('[data-cpi]'); if (!b) return;
        const list = cp._items || []; const item = list[+b.dataset.cpi];
        cp.classList.remove('on'); item?.fn();
      });
    }
    cp.classList.add('on');
    const inp = cp.querySelector('#cpIn'); inp.value = ''; renderCP(); setTimeout(() => inp.focus(), 20);
  }
  function renderCP(){
    const q = (cp.querySelector('#cpIn').value || '').trim().toLowerCase();
    const list = cmds().filter(x => !q || x.t.toLowerCase().includes(q) || x.k.toLowerCase().includes(q)).slice(0, 10);
    cp._items = list;
    cp.querySelector('#cpList').innerHTML = list.length
      ? list.map((x, i) => `<button type="button" class="cp-i" data-cpi="${i}"><span>${x.t}</span><small>${x.k}</small></button>`).join('')
      : `<div class="cp-empty">Nenhum comando encontrado</div>`;
  }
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
})();
