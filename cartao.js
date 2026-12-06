/* Cartão de Anúncios: saldo estimado baseado somente no gasto das contas Meta.
   Saldo = saldo informado − gasto acumulado desde o ajuste + recargas.
   Escopo: Todas as contas (padrão) ou Conta da oferta ativa. */
(() => {
  const K = 'painel-cartao-v1';
  const jget = k => { try { return JSON.parse(localStorage.getItem(k)); } catch(_){ return null; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(_){} };
  const DEF = {saldo:null, at:0, spendAtSet:0, recargas:[], scope:'all', alertaDias:1.5, alertaUsd:30, cache:null, avisadoEm:0};
  let S = Object.assign({}, DEF, jget(K) || {});
  const save = () => { jset(K, S); window.SYNC?.emit?.('cartao'); };
  window.SYNC?.on?.('cartao', () => {
    S = Object.assign({}, DEF, jget(K) || {});
    try { window.renderMain?.(); } catch(_) {}
    const ov = document.getElementById('cardOv');
    if (ov?.classList.contains('on') && !ov.contains(document.activeElement)) renderModal(ov);
  });
  let busy = false;

  const cfg = () => jget('painel-criativos-v1') || {};
  const sec = () => jget('painel-criativos-secrets-v1') || {};
  const activeOffer = () => {
    const lt = jget('painel-lt-v1') || {};
    const id = lt.ui?.offer;
    return id && id !== 'all' ? (lt.offers || []).find(o => o.id === id) || null : null;
  };
  const accounts = () => {
    const C = cfg(), T = sec().tokens || {};
    const off = S.scope === 'offer' ? activeOffer() : null;
    const allow = off && Array.isArray(off.accounts) && off.accounts.length ? off.accounts : null;
    return (C.accounts || []).filter(a => a.act && T[a.id] && (!allow || allow.includes(a.id)))
      .map(a => ({id:a.id, label:a.label, act:'act_' + String(a.act).replace(/^act_/, ''), token:T[a.id]}));
  };
  const G = (path, params, token) => `https://graph.facebook.com/${cfg().apiVersion || 'v26.0'}/${path}?` + new URLSearchParams({...params, access_token:token});
  const fx = () => { const C = cfg(); return (+C.fx?.rate || 0) * (1 + (+C.fx?.iof || 0) / 100); };
  const ymd = ts => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  async function insSpend(a, params){
    const r = await fetch(G(a.act + '/insights', {...params, fields:'spend'}, a.token)).then(r => r.json());
    if (r.error) throw new Error(`${a.label}: ${r.error.message}`);
    return +((r.data && r.data[0]?.spend) || 0);
  }

  async function refresh(force){
    if (busy || (!force && S.cache?.at && Date.now() - S.cache.at < 60e3)) return;
    const A = accounts(); if (!A.length) return;
    busy = true;
    try {
      const sinceYmd = ymd(S.at || Date.now()), todayYmd = ymd(Date.now());
      const res = await Promise.all(A.map(async a => {
        const [spendToday, spendSinceDay, spend7d, b] = await Promise.all([
          insSpend(a, {date_preset:'today'}).catch(() => 0),
          S.at ? insSpend(a, {time_range:JSON.stringify({since:sinceYmd, until:todayYmd})}).catch(() => 0) : Promise.resolve(0),
          insSpend(a, {date_preset:'last_7d'}).catch(() => 0),
          fetch(G(a.act, {fields:'balance'}, a.token)).then(r => r.json()).catch(() => ({}))
        ]);
        return {spendToday, spendSinceDay, spend7d, pend:(+b.balance || 0) / 100};
      }));
      S.cache = {
        at: Date.now(),
        scope: S.scope,
        spendToday: res.reduce((s, r) => s + r.spendToday, 0),
        spendSinceDay: res.reduce((s, r) => s + r.spendSinceDay, 0),
        spend7d: res.reduce((s, r) => s + r.spend7d, 0),
        pend: res.reduce((s, r) => s + r.pend, 0),
        err: ''
      };
    } catch(e){ S.cache = {...(S.cache || {}), at:Date.now(), err:e.message}; }
    busy = false; save(); alertIfLow(); try { window.renderMain?.(); } catch(_){}
  }

  function state(){
    const c = S.cache || {spendToday:0, spendSinceDay:0, spend7d:0};
    const since = S.at || 0;
    const gastoDesdeAjuste = S.saldo == null ? 0 : Math.max(0, (c.spendSinceDay || 0) - (S.spendAtSet || 0));
    const rec = (S.recargas || []).filter(r => r.at > since).reduce((s, r) => s + r.v, 0);
    const livre = S.saldo == null ? null : S.saldo + rec - gastoDesdeAjuste;
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const horasHoje = Math.max(0.5, (Date.now() - startOfDay) / 3600e3);
    const gastoHoje = c.spendToday || 0;
    const ritmoHoje = gastoHoje > 0 ? (gastoHoje / horasHoje) * 24 : 0;
    const ritmo7d = (c.spend7d || 0) / 7;
    const ritmo = ritmoHoje > 0 ? ritmoHoje : ritmo7d;
    const duracao = livre != null && ritmo > 0 ? Math.max(0, livre / ritmo) : null;
    const acabaEm = duracao != null ? new Date(Date.now() + duracao * 864e5) : null;
    const baseTotal = S.saldo != null ? Math.max(1, S.saldo + rec) : 1;
    const pct = livre != null ? Math.max(0, Math.min(100, (livre / baseTotal) * 100)) : 0;
    const baixo = livre != null && (livre < (S.alertaUsd || 0) || (duracao != null && duracao < (S.alertaDias || 0)));
    return {saldo:livre, livre, pend:c.pend || 0, gastoDesdeAjuste, rec, gastoHoje, ritmo, ritmoHoje, duracao, acabaEm, pct, baixo, fx:fx(), at:S.at || 0, err:c.err || '', configurado:S.saldo != null};
  }

  function alertIfLow(){
    const s = state(); if (!s.baixo || Date.now() - (S.avisadoEm || 0) < 6 * 3600e3) return;
    S.avisadoEm = Date.now(); save();
    const msg = `Cartão de anúncios baixo: US$ ${s.livre.toFixed(2).replace('.', ',')}${s.duracao != null ? ` · dura ${fmtDur(s.duracao)}` : ''}. Recarregue.`;
    try { window.NT?.info ? NT.info(msg, 'info') : window.toast?.(msg); } catch(_){}
  }

  const num = v => +String(v || '').replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  function setSaldo(v){
    v = num(v); if (!(v >= 0)) return false;
    S.saldo = v; S.at = Date.now(); S.spendAtSet = S.cache?.spendToday || 0;
    S.recargas = []; S.avisadoEm = 0;
    if (S.cache) S.cache.spendSinceDay = S.spendAtSet;
    save(); try { window.renderMain?.(); } catch(_){}
    refresh(true).catch(() => {});
    return true;
  }
  function addRecarga(v){ v = num(v); if (!(v > 0)) return false; S.recargas.push({v, at:Date.now()}); S.avisadoEm = 0; save(); try { window.renderMain?.(); } catch(_){} return true; }
  function setAlerta(dias, usd){ if (num(dias) >= 0) S.alertaDias = num(dias); if (num(usd) >= 0) S.alertaUsd = num(usd); save(); }
  function setScope(sc){ S.scope = sc === 'offer' ? 'offer' : 'all'; save(); refresh(true).then(() => { const ov = document.getElementById('cardOv'); if (ov?.classList.contains('on')) renderModal(ov); }).catch(() => {}); }

  const esc = s => String(s || '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  const us = v => v == null ? '—' : 'US$ ' + v.toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2});
  const brl = v => v == null ? '' : 'R$ ' + v.toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2});
  const fmtDur = d => {
    if (d == null) return '—';
    const h = Math.round(d * 24);
    if (h < 1) return '< 1h';
    if (h < 24) return `~${h}h`;
    const dias = Math.floor(h / 24), remH = h % 24;
    return dias < 4 && remH ? `~${dias}d ${remH}h` : `~${d.toFixed(1).replace('.', ',')} dias`;
  };
  const fmtEnd = dt => {
    if (!dt) return '—';
    const now = new Date(), sameDay = dt.toDateString() === now.toDateString();
    const tom = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toDateString() === dt.toDateString();
    const hh = dt.toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'});
    if (sameDay) return `Hoje, ${hh}`;
    if (tom) return `Amanhã, ${hh}`;
    return dt.toLocaleDateString('pt-BR', {weekday:'short', day:'2-digit', month:'2-digit'}) + `, ${hh}`;
  };

  function renderModal(ov){
    const s = state(), off = activeOffer();
    const conv = s.fx && s.livre != null ? `≈ ${brl(s.livre * s.fx)}` : '';
    const dur = fmtDur(s.duracao);
    const end = fmtEnd(s.acabaEm);
    const sc = S.scope === 'offer' && off ? 'offer' : 'all';
    ov.querySelector('.cd-body').innerHTML = `
      <div class="cd-head">
        <div><h3>Cartão de Anúncios</h3><small>${s.err ? esc(s.err) : (s.configurado ? 'Baseado somente no gasto · ritmo de hoje' : 'Informe o saldo atual após a recarga')}</small></div>
        <button class="cd-x" type="button" aria-label="Fechar">×</button>
      </div>
      <div class="cd-scope" style="display:flex;gap:4px;padding:3px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);margin:2px 0 12px">
        <button type="button" data-scope="all" style="flex:1;padding:6px 10px;font-size:12px;font-weight:500;border-radius:7px;border:0;cursor:pointer;transition:.15s;background:${sc === 'all' ? 'rgba(255,255,255,.12)' : 'transparent'};color:${sc === 'all' ? '#fff' : 'var(--sec)'}">Todas as contas</button>
        <button type="button" data-scope="offer" ${off ? '' : 'disabled title="Selecione uma oferta no topo"'} style="flex:1;padding:6px 10px;font-size:12px;font-weight:500;border-radius:7px;border:0;cursor:${off ? 'pointer' : 'not-allowed'};opacity:${off ? '1' : '.45'};transition:.15s;background:${sc === 'offer' ? 'rgba(255,255,255,.12)' : 'transparent'};color:${sc === 'offer' ? '#fff' : 'var(--sec)'}">${off ? esc(off.name) : 'Conta da oferta'}</button>
      </div>
      ${!s.configurado ? `<p class="cd-hint">Sempre que recarregar o cartão, informe o saldo total em dólares (ex.: <b>80</b>). O painel desconta somente o gasto das contas a partir desse momento.</p>` : `
        <div class="cd-hero ${s.baixo ? 'neg' : ''}">
          <div class="cd-hero-top">
            <div class="cd-hv"><b>${us(s.livre)}</b><span>disponível ${conv}</span></div>
            <span class="cd-pill ${s.baixo ? 'neg' : ''}">${s.baixo ? 'Saldo baixo' : dur}</span>
          </div>
          <div class="cd-bar"><i style="width:${s.pct.toFixed(1)}%"></i></div>
        </div>
        <div class="cd-grid">
          <div class="cd-stat"><span>Duração (ritmo hoje)</span><b class="${s.baixo ? 'neg' : ''}">${dur}</b></div>
          <div class="cd-stat"><span>Previsão de término</span><b>${end}</b></div>
          <div class="cd-stat"><span>Gasto hoje (Meta)</span><b>${us(s.gastoHoje)}</b></div>
          <div class="cd-stat"><span>Ritmo do dia</span><b>${s.ritmo ? us(s.ritmo) + '/dia' : '—'}</b></div>
        </div>
        <div class="cd-rows">
          <div class="cd-r"><span>Gasto desde o ajuste</span><b>${us(s.gastoDesdeAjuste)}</b></div>
          <div class="cd-r" title="Valor em aberto na Meta (informativo — não desconta do saldo acima)"><span>A cobrar na Meta (pendente)</span><b>${us(s.pend)}</b></div>
          ${s.rec ? `<div class="cd-r"><span>Recargas somadas</span><b>+${us(s.rec)}</b></div>` : ''}
        </div>`}
      <div class="cd-acts">
        <input class="cd-in" inputmode="decimal" placeholder="Saldo atual em US$ (ex: 80,00)">
        <button class="btn" type="button" data-popcard="saldo">Definir Saldo</button>
        <button class="btn ghost" type="button" data-popcard="rec">+ Somar</button>
      </div>
      <div class="cd-al">
        <span>Alertar abaixo de</span>
        <input class="cd-ai" data-al="dias" inputmode="decimal" value="${S.alertaDias}"> <small>dias ou</small>
        <small>US$</small> <input class="cd-ai" data-al="usd" inputmode="decimal" value="${S.alertaUsd}">
      </div>`;
  }

  function open(){
    let ov = document.getElementById('cardOv');
    if (!ov){
      ov = document.createElement('div');
      ov.id = 'cardOv'; ov.className = 'ov';
      ov.innerHTML = `<div class="modal cd-modal" role="dialog" aria-modal="true" aria-label="Cartão de Anúncios"><div class="cd-body"></div></div>`;
      document.body.appendChild(ov);
      ov.addEventListener('click', e => {
        if (e.target === ov || e.target.closest('.cd-x')) { ov.classList.remove('on'); return; }
        const scBtn = e.target.closest('[data-scope]');
        if (scBtn){ setScope(scBtn.dataset.scope); renderModal(ov); return; }
        const btn = e.target.closest('[data-popcard]');
        if (!btn) return;
        const inp = ov.querySelector('.cd-in'), v = inp?.value;
        const ok = btn.dataset.popcard === 'rec' ? addRecarga(v) : setSaldo(v);
        const say = m => window.NT?.info ? NT.info(m, ok ? 'ok' : 'info') : window.toast?.(m);
        say(ok ? (btn.dataset.popcard === 'rec' ? 'Recarga registrada no cartão' : 'Saldo do cartão ajustado') : 'Digite o valor em US$');
        if (ok) renderModal(ov);
      });
      ov.addEventListener('input', e => {
        if (!e.target.matches('[data-al]')) return;
        const d = ov.querySelector('[data-al="dias"]')?.value;
        const u = ov.querySelector('[data-al="usd"]')?.value;
        setAlerta(d, u);
      });
      ov.addEventListener('change', e => {
        if (!e.target.matches('[data-al]')) return;
        const d = ov.querySelector('[data-al="dias"]')?.value;
        const u = ov.querySelector('[data-al="usd"]')?.value;
        setAlerta(d, u);
        const s = state();
        ov.querySelector('.cd-hero')?.classList.toggle('neg', s.baixo);
        const pill = ov.querySelector('.cd-pill');
        if (pill){ pill.classList.toggle('neg', s.baixo); pill.textContent = s.baixo ? 'Saldo baixo' : fmtDur(s.duracao); }
        ov.querySelector('.cd-stat b')?.classList.toggle('neg', s.baixo);
      });
      ov.addEventListener('keydown', e => {
        if (e.key === 'Escape') ov.classList.remove('on');
        if (e.key === 'Enter' && e.target.classList.contains('cd-in')) ov.querySelector('[data-popcard="saldo"]')?.click();
      });
    }
    renderModal(ov);
    ov.classList.add('on');
    setTimeout(() => ov.querySelector('.cd-in')?.focus(), 40);
    refresh().then(() => { if (ov.classList.contains('on') && !ov.contains(document.activeElement)) renderModal(ov); }).catch(() => {});
  }

  window.CARD = {refresh, state, setSaldo, addRecarga, setAlerta, setScope, open, get cfg(){ return {alertaDias:S.alertaDias, alertaUsd:S.alertaUsd, scope:S.scope}; }};
  setTimeout(refresh, 2500);
})();
