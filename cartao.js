/* Cartão de Anúncios: saldo estimado do cartão (ex.: Lotus) sem API do banco.
   Saldo = saldo informado − cobranças reais da Meta no cartão desde então + recargas.
   Cobranças reais: atividades "ad_account_billing_charge" de cada conta (Graph API, só leitura).
   "A cobrar": campo balance da conta (gasto ainda não cobrado). Atualiza ao abrir e no Atualizar. */
(() => {
  const K = 'painel-cartao-v1';
  const jget = k => { try { return JSON.parse(localStorage.getItem(k)); } catch(_){ return null; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(_){} };
  const DEF = {saldo:null, at:0, recargas:[], accs:null, alertaDias:1.5, alertaUsd:30, cache:null, avisadoEm:0};
  let S = Object.assign({}, DEF, jget(K) || {});
  const save = () => jset(K, S);
  let busy = false;

  const cfg = () => jget('painel-criativos-v1') || {};
  const sec = () => jget('painel-criativos-secrets-v1') || {};
  const accounts = () => {
    const C = cfg(), T = sec().tokens || {};
    return (C.accounts || []).filter(a => a.act && T[a.id] && (!S.accs || S.accs.includes(a.id)))
      .map(a => ({id:a.id, label:a.label, act:'act_' + String(a.act).replace(/^act_/, ''), token:T[a.id]}));
  };
  const G = (path, params, token) => `https://graph.facebook.com/${cfg().apiVersion || 'v26.0'}/${path}?` + new URLSearchParams({...params, access_token:token});
  const fx = () => { const C = cfg(); return (+C.fx?.rate || 0) * (1 + (+C.fx?.iof || 0) / 100); };

  async function charges(a, since){
    const out = []; let url = G(`${a.act}/activities`, {since:Math.floor(since / 1000), limit:500, fields:'event_type,event_time,extra_data'}, a.token);
    for (let i = 0; i < 8 && url; i++){
      const r = await fetch(url).then(r => r.json());
      if (r.error) throw new Error(`${a.label}: ${r.error.message}`);
      for (const x of r.data || []){
        if (x.event_type !== 'ad_account_billing_charge') continue;
        let e = {}; try { e = JSON.parse(x.extra_data || '{}'); } catch(_){}
        const v = (+e.new_value || 0) / 100; if (v > 0) out.push({at:Date.parse(x.event_time), v, cur:e.currency || 'USD', acc:a.label, tx:e.transaction_id || ''});
      }
      url = r.paging?.next || null;
    }
    return out;
  }

  async function refresh(){
    if (busy || (S.cache?.at && Date.now() - S.cache.at < 60e3)) return; const A = accounts(); if (!A.length) return;
    busy = true;
    try {
      const since7 = Date.now() - 7 * 864e5, since = Math.min(since7, S.at || since7);
      const res = await Promise.all(A.map(async a => {
        const [ch, b] = await Promise.all([charges(a, since), fetch(G(a.act, {fields:'balance,currency'}, a.token)).then(r => r.json())]);
        return {ch, pend:(+b.balance || 0) / 100, cur:b.currency || 'USD'};
      }));
      const ch = res.flatMap(r => r.ch).sort((a, b) => b.at - a.at);
      const seen = new Set(), uniq = ch.filter(c => !c.tx || (!seen.has(c.tx) && seen.add(c.tx)));
      S.cache = {at:Date.now(), charges:uniq.slice(0, 200), pend:res.reduce((s, r) => s + r.pend, 0), err:''};
    } catch(e){ S.cache = {...(S.cache || {}), at:Date.now(), err:e.message}; }
    busy = false; save(); alertIfLow(); try { window.renderMain?.(); } catch(_){}
  }

  function state(){
    const c = S.cache || {charges:[], pend:0};
    const since = S.at || 0;
    const after = (c.charges || []).filter(x => x.at > since);
    const cobrado = after.reduce((s, x) => s + x.v, 0);
    const rec = (S.recargas || []).filter(r => r.at > since).reduce((s, r) => s + r.v, 0);
    const saldo = S.saldo == null ? null : S.saldo - cobrado + rec;
    const w7 = (c.charges || []).filter(x => x.at > Date.now() - 7 * 864e5);
    const dias = Math.max(1, Math.min(7, (Date.now() - Math.min(...w7.map(x => x.at), Date.now())) / 864e5));
    const ritmo = w7.length ? w7.reduce((s, x) => s + x.v, 0) / dias : 0;
    const livre = saldo == null ? null : saldo - (c.pend || 0);
    const duracao = livre != null && ritmo > 0 ? livre / ritmo : null;
    const baixo = livre != null && (livre < (S.alertaUsd || 0) || (duracao != null && duracao < (S.alertaDias || 0)));
    return {saldo, livre, pend:c.pend || 0, cobrado, rec, ritmo, duracao, baixo, fx:fx(), at:c.at || 0, err:c.err || '', ultimas:after.slice(0, 5), configurado:S.saldo != null};
  }

  function alertIfLow(){
    const s = state(); if (!s.baixo || Date.now() - (S.avisadoEm || 0) < 6 * 3600e3) return;
    S.avisadoEm = Date.now(); save();
    const msg = `Cartão de anúncios baixo: US$ ${s.livre.toFixed(2).replace('.', ',')}${s.duracao != null ? ` · dura ~${s.duracao.toFixed(1).replace('.', ',')} dia(s)` : ''}. Recarregue.`;
    try { window.NT?.info ? NT.info(msg, 'info') : window.toast?.(msg); } catch(_){}
  }

  const num = v => +String(v || '').replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  function setSaldo(v){ v = num(v); if (!(v >= 0)) return false; S.saldo = v; S.at = Date.now(); S.recargas = []; S.avisadoEm = 0; save(); try { window.renderMain?.(); } catch(_){} return true; }
  function addRecarga(v){ v = num(v); if (!(v > 0)) return false; S.recargas.push({v, at:Date.now()}); S.avisadoEm = 0; save(); try { window.renderMain?.(); } catch(_){} return true; }
  function setAlerta(dias, usd){ if (num(dias) >= 0) S.alertaDias = num(dias); if (num(usd) >= 0) S.alertaUsd = num(usd); save(); }

  window.CARD = {refresh, state, setSaldo, addRecarga, setAlerta, get cfg(){ return {alertaDias:S.alertaDias, alertaUsd:S.alertaUsd}; }};
  /* ao abrir; o Atualizar chama CARD.refresh() junto com a Meta */
  setTimeout(refresh, 2500);
})();
