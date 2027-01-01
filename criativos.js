/* ============================================================
   Aba CRIATIVOS — gasto/métricas da Meta × vendas reais da Leona
   SOMENTE LEITURA: só faz GET na Meta (ads_read) e só chama
   ferramentas de leitura da Leona (via proxy). Nada é criado,
   editado, pausado ou excluído em nenhuma das duas.
   Depende de globais do index.html: S, money, esc, toast, num,
   br, brShort, addDays, parseISO, daysBetween, barPath, RM, uid.
   ============================================================ */
(() => {
'use strict';

/* ---------- chaves de armazenamento ---------- */
const CK = 'painel-criativos-v1';          // configuração, regras, vínculos (vai no backup)
const SK = 'painel-criativos-secrets-v1';  // tokens — fora do backup, salvo se marcar a opção
const VK = 'painel-criativos-vendas-v1';   // vendas da Leona (API ou CSV), dedup por id
const AK = 'painel-criativos-ads-v1';      // catálogo de anúncios vistos + status + miniatura
const LK = 'painel-criativos-leads-v1';
const NLK = 'painel-criativos-novosleads-v1'; // contatos novos (X1): {by:{id:{d,h,s,a,p}}, from, max}    // data de entrada do lead (cache)
const SS = 'painel-criativos-cache-v1';    // cache de respostas da sessão (sessionStorage)
const TZ = 'America/Sao_Paulo';
const CONV = 'onsite_conversion.messaging_conversation_started_7d';

const PER = [['today','Hoje'],['yesterday','Ontem'],['2','2d'],['3','3d'],['7','7d'],['14','14d'],['30','30d'],['60','60d'],['90','90d'],['all','Tudo'],['custom','Período']];
const OBJ = [['all','Todos'],['conv','Conversas'],['sales','Compras por msg'],['other','Outros']];
const STA = [['all','Todos'],['active','Ativos']];

/* Fontes de venda por oferta (Leona, Hotmart, Cakto ou outro checkout). */
const SALES_SOURCES = { leona: true, cakto: null };

const DEF = () => ({
  apiVersion: 'v26.0',
  accounts: [],
  fx: {rate: null, auto: true, iof: 0, fetchedAt: 0, src: '', daily: {}},
  period: 'today', custom: {start:'', end:''}, account: 'all', objective: 'all', status: 'all',
  sort: {k:'lu', dir:-1}, adjust: false,
  leona: {proxy: ''},
  checkout: {type: 'leona', url: ''},
  offer: {panelName: 'Oferta 1', source: 'leona', campInclude: '', campExclude: ''},
  excludedProducts: [],
  rules: {fadigaFreq:2.5},
  limits: {hook:[30,20], hold:[10,5], ctr:[1.5,0.8], c2s:[15,8], roi:[1.5,1], cpc:[3,6], cpv:[20,30]},
  links: {sale:{}, source:{}},
  backupTokens: false,
});

/* ---------- armazenamento ---------- */
const jget = (k, st=localStorage) => { try { return JSON.parse(st.getItem(k)); } catch(e){ return null; } };
const CHEIO = new Set(); /* chaves que o navegador não conseguiu gravar: aparecem na Saúde dos dados */
const jset = (k, v, st=localStorage) => { try { st.setItem(k, JSON.stringify(v)); if (st === localStorage) CHEIO.delete(k); return true; } catch(e){ if (st === localStorage) CHEIO.add(k); return false; } };
function merge(d, v){
  if (!v || typeof v!=='object' || Array.isArray(v)) return v===undefined ? d : v;
  const o = {...d};
  for (const k in v) o[k] = (d && typeof d[k]==='object' && d[k] && !Array.isArray(d[k])) ? merge(d[k], v[k]) : v[k];
  return o;
}
let C = merge(DEF(), jget(CK) || {});
delete C.fAt; delete C.fOf; delete C.q; /* a busca por nome vale só enquanto a página está aberta: gravada, o texto apagado voltava ao recarregar (23/12) */
if (C._mig4 !== 1){ C.cols = null; C.level = 'camp'; C._mig4 = 1; try { localStorage.setItem(CK, JSON.stringify(C)); } catch(_) {} }
if (C._mig5 !== 1){ C.adjust = false; C._mig5 = 1; try { localStorage.setItem(CK, JSON.stringify(C)); } catch(_) {} }
if (C._mig3 !== 1){ C.adjust = true; if (+C.fx.iof === 3.5) C.fx.iof = 0; C._mig3 = 1; try { localStorage.setItem(CK, JSON.stringify(C)); } catch(_) {} }
let SEC = Object.assign({tokens:{}, leona:'', panelKey:''}, jget(SK) || {});
let SALES = jget(VK) || {};
var SV = 0; /* versão das vendas: refaz o vínculo automático produto/pixel → oferta */
let ADS = jget(AK) || {};
const PXK = 'painel-criativos-pixels-v1';    // nome e data de criação de cada pixel (Meta), p/ ligar pixel → oferta pelo nome
let PXN = jget(PXK) || {};
let LEADS = jget(LK) || {};
let NL = jget(NLK) || {by:{}, from:null, max:0};
const saveNL = () => { try { const lim = addDays(tToday(), -130); for (const k in NL.by) if (NL.by[k].d < lim) delete NL.by[k]; jset(NLK, NL); } catch(_){} };
var LVV = 0; /* versão de status/tags/orçamento: muda a chave do cache da tabela */
/* desempenho: dentro de um desenho (só leitura) cada conta é feita uma vez. A memória nasce e morre no próprio desenho, e cai se venda, vínculo ou oferta mudar */
let LEM = null;
const lendo = f => { if (LEM) return f(); LEM = {m:null}; try { return f(); } finally { LEM = null; } };
const lembra = (k, f) => {
  if (!LEM) return f();
  if (!LEM.m || LEM.lv !== LVV || LEM.sv !== SV || LEM.of !== S.offers) Object.assign(LEM, {lv:LVV, sv:SV, of:S.offers, m:new Map()});
  const m = LEM.m; if (m.has(k)) return m.get(k);
  const v = f(); m.set(k, v); return v;
};
const porDia = L => { const m = {}; for (const x of L) (m[x.d] ||= []).push(x); return m; };
const _nBR = new Intl.NumberFormat('pt-BR'); /* um formatador só: criar um por número pesava */
/* memória dos filtros por oferta: ver filtroDaOferta */
const FLK = 'painel-filtros-v1', FLIMPO = {account:'all', status:'all', product:'', tagF:''}, FQ = {}; let FAT = '';
const filtrosJa = () => Object.fromEntries(Object.keys(FLIMPO).map(k => [k, C[k] ?? FLIMPO[k]]));
function guardaFiltro(){ if (!FAT) return; const m = jget(FLK) || {}, f = filtrosJa(); if (JSON.stringify(m[FAT]) !== JSON.stringify(f)){ m[FAT] = f; jset(FLK, m); } }
const saveC = leve => { guardaFiltro(); if (leve !== 'periodo') LVV++; /* só o período mudou: as memórias que não dependem dele continuam valendo (antes relia 120 dias a cada clique) */ const {q, ...p} = C; jset(CK, p); }; /* sem a busca (q) */
const saveSec = () => jset(SK, SEC);
const saveAds = () => { LVV++; jset(AK, ADS); };
const saveLeads = () => jset(LK, LEADS);
/* vendas manuais apagadas ou conciliadas: lembradas entre abas para nunca voltarem */
const MDK = 'painel-man-del-v1', MCK = 'painel-man-conc-v1';
const MAN_DEL = new Set(jget(MDK) || []);
const manDel = id => { MAN_DEL.add(id); try { jset(MDK, [...MAN_DEL].slice(-500)); } catch(_){} };
/* tira da memória as manuais apagadas/conciliadas (inclusive por outra aba) */
const dropDeleted = () => { try { for (const id of (jget(MDK) || [])) MAN_DEL.add(id); } catch(_){} for (const id of MAN_DEL) if (SALES[id]) delete SALES[id]; };
dropDeleted();
/* conciliação: quando a venda verdadeira chega (Leona), a manual equivalente sai sozinha.
   Regra: mesmo valor (±R$ 0,01), até 12 h de diferença E o telefone ou o primeiro nome batendo.
   Manual sem nome e sem telefone nunca sai sozinha (26/12: a de uma cliente sumiu com a venda de outra): só avisa em manTalvez. */
const firstName = x => (x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/\s+/)[0] || '';
const manName = m => m.nm && !/^(venda manual|lançamento manual)/i.test(m.nm) ? firstName(m.nm) : '';
const ult8 = x => { const n = String(x || '').replace(/\D/g, ''); return n.length >= 8 ? n.slice(-8) : ''; };
/* telefone nas duas vendas manda mais que o nome: igual = mesma cliente, diferente = outra cliente (20/12) */
const manFits = (m, a, fm) => { const x = ult8(m.ln), y = ult8(a.ln); return Math.abs(a.v - m.v) < 0.011 && Math.abs(Date.parse(a.at) - Date.parse(m.at)) <= 12 * 3600e3 && (x && y ? x === y : !!fm && firstName(a.nm) === fm); };
/* o criativo marcado na venda à mão passa para a verdadeira quando ela chega sem nenhum; o anúncio do contato, se aparecer, continua mandando */
function herdaLink(m, a){ try { const lm = C.links.sale[m.id], lc = C.links.sale[a.id], chute = lm?.auto > 1 && !lm.mao; if (!lm?.k || (lc && (!(lc.auto > 1) || chute)) || (!isDisparo(a) && !lc && attribAd(a))) return; C.links.sale[a.id] = {k:lm.k, l:lm.l, ...(lm.ad ? {ad:lm.ad} : {}), auto:lm.auto || 2, ...(lm.auto ? {} : {mao:1})}; saveC(); } catch(e){ console.warn('herdaLink', e); } }
/* manual com oferta escolhida só sai para venda da MESMA oferta. Com nome igual, basta a verdadeira não ser comprovadamente de outra */
const manSameOffer = (m, a, fm) => { if (!m.of || typeof S === 'undefined' || !Array.isArray(S.offers)) return true; const o = saleOffer(a) || (fm ? null : offerForSale(a)); return !o || o.id === m.of; };
/* manual sem nome e sem telefone com uma venda verdadeira de mesmo valor chegada depois: pode ser a mesma. Só mostra, quem decide é ele */
const manTalvez = m => m.o !== 'manual' || manName(m) || ult8(m.ln) ? null : Object.values(SALES).find(a => a.o !== 'manual' && !(m.ex || []).includes(a.id) && Math.abs(a.v - m.v) < 0.011 && Math.abs(Date.parse(a.at) - Date.parse(m.at)) <= 12 * 3600e3 && manSameOffer(m, a, '')) || null;
function reconcile(){
  const used = new Set(Object.values(SALES).filter(x => x.o === 'manual' && x.rec).map(x => x.rec));
  const api = Object.values(SALES).filter(x => x.o !== 'manual');
  const done = [];
  for (const m of Object.values(SALES)){
    if (m.o !== 'manual') continue;
    const fm = manName(m);
    const tm = Date.parse(m.at);
    if (!fm && !ult8(m.ln)) continue; /* sem nome e sem telefone: sem como saber qual é a real */
    const ex = new Set(m.ex || []);
    const cand = api.filter(a => !used.has(a.id) && !ex.has(a.id) && manFits(m, a, fm) && manSameOffer(m, a, fm))
      .sort((a, b) => Math.abs(Date.parse(a.at) - tm) - Math.abs(Date.parse(b.at) - tm))[0];
    if (!cand) continue;
    used.add(cand.id); done.push({at:Date.now(), man:m.id, v:m.v, mn:m.nm || '', api:cand.id, an:cand.nm || '', d:m.d});
    herdaLink(m, cand); manDel(m.id); delete SALES[m.id];
  }
  if (done.length){
    try { jset(MCK, [...done, ...(jget(MCK) || [])].slice(0, 100)); } catch(_){}
    setTimeout(() => done.forEach(c => (window.NT?.seen?.(c.api), window.NT?.info ? NT.info(`Venda manual de ${M(c.v)} conciliada com a venda real${c.an ? ' de ' + c.an.split(' ')[0] : ''}`, 'ok') : toast('Venda manual conciliada'))), 0);
  }
  return done.length;
}
function saveSales(){
  SV++; dropDeleted(); reconcile();
  /* outra aba pode ter registrado venda manual: nunca sobrescrever com a cópia velha desta aba */
  try { const st = jget(VK) || {}; for (const id in st) if (id.startsWith('manual-') && !SALES[id] && !MAN_DEL.has(id)) SALES[id] = st[id]; } catch(_){}
  if (jset(VK, SALES)){ window.SYNC?.emit?.('sales'); return; }
  // cheio: descarta vendas com mais de 400 dias e tenta de novo
  const lim = addDays(tToday(), -400);
  for (const id in SALES) if (SALES[id].d < lim) delete SALES[id];
  if (!jset(VK, SALES)) note('Armazenamento do navegador cheio — vendas antigas não foram salvas.');
  else window.SYNC?.emit?.('sales');
}
/* outra aba mudou vínculos, ofertas ou contas: recarrega aqui, senão esta aba gravaria por cima a cópia antiga dela.
   O que é só da tela (período, filtros, ordem) continua o desta aba. */
const redesenha = () => { if (VIEW) VIEW = compute(); render(); window.renderMain?.(); };
const DA_ABA = ['period', 'custom', 'account', 'objective', 'status', 'sort', 'level', 'cols', 'preset', 'product', 'q', 'creSort', 'tagF'];
addEventListener('storage', ev => {
  if (ev.key !== CK || !ev.newValue) return;
  try { const n = merge(DEF(), JSON.parse(ev.newValue)); for (const k of DA_ABA) if (k in C) n[k] = C[k]; else delete n[k]; const igual = JSON.stringify(n) === JSON.stringify(C); C = n; if (!igual){ LVV++; if (VIEW) aoVer(redesenha); } } catch(_) {}
});
window.SYNC?.on?.('sales', () => {
  try {
    const st = jget(VK) || {};
    for (const id in SALES) delete SALES[id];
    Object.assign(SALES, st);
    const md = jget(MDK); MAN_DEL.clear(); if (Array.isArray(md)) md.forEach(x => MAN_DEL.add(String(x)));
    dropDeleted(); aoVer(redesenha);
  } catch(_) {}
});
const MEM = jget(SS, sessionStorage) || {};   // {key: {at, ...payload}}
const saveMem = () => { if (!jset(SS, MEM, sessionStorage)) { for (const k in MEM) delete MEM[k]; } };
/* 09/12: vendas Cakto passaram a valer a comissão (antes: valor pago pela cliente, com taxa) → rebaixa as salvas */
if (localStorage.getItem('painel-cakto-liq') !== '1'){
  for (const id in SALES) if (SALES[id].o === 'cakto') delete SALES[id];
  for (const k in MEM) if (k.startsWith('cakto|')) delete MEM[k];
  jset(VK, SALES); saveMem(); try { localStorage.setItem('painel-cakto-liq', '1'); } catch(_) {}
}

/* ---------- datas no fuso America/Sao_Paulo ---------- */
const _fd = new Intl.DateTimeFormat('en-CA', {timeZone:TZ, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23', weekday:'short'});
const _WD = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
function tzParts(d){
  const p = {}; _fd.formatToParts(d).forEach(x => p[x.type] = x.value);
  return {date:`${p.year}-${p.month}-${p.day}`, hour:(+p.hour)%24, min:(+p.minute)%60, wd:_WD.indexOf(p.weekday)};
}
const tToday = () => tzParts(new Date()).date;
const WDN = ['dom','seg','ter','qua','qui','sex','sáb'];
const hhmm = d => d.toLocaleTimeString('pt-BR', {timeZone:TZ, hour:'2-digit', minute:'2-digit'});

/* ---------- formatos ---------- */
const ok = v => v!=null && isFinite(v);
const M = v => ok(v) ? money(v) : '—';
const M0 = v => ok(v) ? 'R$ ' + _nBR.format(Math.round(v)) : '—';
const nv = n => `${n} ${n === 1 ? 'venda' : 'vendas'}`;
const I = v => ok(v) ? _nBR.format(Math.round(v)) : '—';
const P = (v, d=1) => ok(v) ? (v*100).toFixed(d).replace('.',',') + '%' : '—';
const X = v => ok(v) ? v.toFixed(2).replace('.',',') + 'x' : '—';
const D2 = v => ok(v) ? v.toFixed(2).replace('.',',') : '—';
const SECS = v => ok(v) ? v.toFixed(1).replace('.',',') + 's' : '—';
const sgn = v => !ok(v) ? 'mut' : v>0 ? 'pos' : v<0 ? 'neg' : 'mut';
const $c = s => document.querySelector(s);

/* ---------- criativo a partir do nome do anúncio ---------- */
const STOPW = new Set(['de','da','do','em','na','no','ou','um','se','ao','as','os','co','cp']);
function ckey(name){
  const s = String(name || '');
  const m = /\bctv\s*[-_#.]?\s*(\d+)(?:[\s_-]+([a-z]{2})(?![a-z0-9]))?/i.exec(s);
  if (m){
    let suf = (m[2] || '').toLowerCase(); if (STOPW.has(suf)) suf = '';
    const k = 'ctv ' + (+m[1]) + (suf ? ' ' + suf : '');
    return {k, l:k};
  }
  const n = s.trim() || '(sem nome)';
  return {k:'n:' + n.toLowerCase(), l:n};
}
function objCat(o){
  o = String(o || '').toUpperCase();
  if (o==='MESSAGES' || o==='OUTCOME_ENGAGEMENT') return 'conv';
  if (o==='OUTCOME_SALES' || o==='CONVERSIONS' || o==='PRODUCT_CATALOG_SALES') return 'sales';
  return 'other';
}
const passObj = o => C.objective==='all' || objCat(o)===C.objective;
function passCamp(name){
  const n = String(name || '').toLowerCase();
  const inc = C.offer.campInclude.split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
  const exc = C.offer.campExclude.split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
  if (inc.length && !inc.some(t=>n.includes(t))) return false;
  return !exc.some(t=>n.includes(t));
}
const accById = id => C.accounts.find(a=>a.id===id);
/* oferta de cada conta (C4 = LATAM por padrão em configs antigas sem o campo) */
const offerName = id => (typeof S !== 'undefined' && S.offers.find(o => o.id === id)?.name) || null;
const SHARED = '*'; /* conta com várias ofertas: separa por produto/pixel */
const accOffer = a => a ? (a.offerId && offerName(a.offerId) != null ? offerName(a.offerId) : (a.offer || '')) : '';
/* ligação conta/painel → oferta pelo ID (renomear a oferta não desconecta mais) */
const normOf = n => String(n || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
function findOfferByName(n){
  if (typeof S === 'undefined' || !n) return null;
  const k = normOf(n); if (!k) return null; let o = S.offers.find(x => normOf(x.name) === k);
  if (!o){ const c = S.offers.filter(x => { const m = normOf(x.name); return m && (m.includes(k) || k.includes(m)); }); if (c.length === 1) o = c[0]; }
  return o || null;
}
function linkOffers(){
  if (typeof S === 'undefined') return;
  let ch = false;
  // painel
  let po = C.offer.panelId && S.offers.find(o => o.id === C.offer.panelId);
  if (!po){ po = panelOffer(); if (po){ C.offer.panelId = po.id; ch = true; } }
  if (po && C.offer.panelName !== po.name){ C.offer.panelName = po.name; ch = true; }
  // contas
  C.accounts.forEach(a => {
    if (a.offerId && S.offers.some(o => o.id === a.offerId)) return;
    if (a.offerId) return; /* a oferta dela saiu da lista: o dinheiro fica "sem oferta"; NUNCA passa para outra (19/12: a C5 caiu no crochê) */
    const legacy = a.offer || '';
    if (legacy === '' || legacy === SHARED) return; // conta marcada para todas as ofertas / compartilhada
    const o = S.offers.find(x => normOf(x.name) === normOf(legacy)); /* só nome idêntico; parecido não serve */
    if (o){ a.offerId = o.id; ch = true; }
  });
  if (ch) saveC();
}
const sameOffer = (a, b) => String(a||'').trim().toUpperCase() === String(b||'').trim().toUpperCase();
/* conta pertence à oferta do painel? (campo vazio = todas as ofertas) */
const activeOffer = () => (!S.ui?.offer || S.ui.offer === 'all') ? null : S.offers.find(o => o.id === S.ui.offer) || null;
const accIs = (a, off) => !!a && (a.offerId && offerOf(a.offerId) ? a.offerId === off.id : sameOffer(accOffer(a), off.name)); /* pelo ID: conta sem oferta não vai para a principal */
const accInOffer = id => { const a = accById(id), off = activeOffer(); return !off || accOffer(a) === SHARED || accIs(a, off); };

/* ---------- oferta por produto (vendas) e por pixel/campanha (gasto) ----------
   Várias ofertas na mesma conta (ex.: testes na C2): a conta fica como "separar por produto" (SHARED).
   Venda → oferta pelo produto; gasto → oferta pelo pixel do conjunto ou por um trecho do nome da campanha.
   Regra vale em qualquer conta; sem regra, segue a oferta da conta (comportamento antigo). Só leitura. */
const isShared = id => accOffer(accById(id)) === SHARED;
let CPX = {}, CPXv = -1;
const campPx = cid => {
  if (CPXv !== LVV){ CPX = {}; for (const id in ADS){ const A = ADS[id]; if (A && A.cid && A.px) CPX[A.cid] = A.px; } CPXv = LVV; }
  return CPX[cid] || '';
};

/* ---------- venda de página → anúncio: sempre pelo ID ----------
   1º o ID que o link carrega ({{ad.id}} → s.sid). Link publicado sem o ID: a Dashboard lê na Meta o endereço exato de cada
   anúncio (loadLinks → A.lks, com histórico) e acha o ID do único anúncio que usa o mesmo link da venda.
   Nomes de campanha, conjunto, anúncio e oferta NUNCA entram nesta conta: renomear não muda nada.
   Dois anúncios com o mesmo link = não dá para saber → fica "sem anúncio" (nunca chuta). */
const lkKey = (camp, cont) => { const n = v => String(v || '').trim().toLowerCase(); return n(camp) + '¦' + n(cont); };
let LKM = null, LKMv = -1;
function adByLink(s){
  if (!s.lk) return '';
  if (!LKM || LKMv !== LVV){
    const m = {}; for (const id in ADS) for (const k of ADS[id]?.lks || []) (m[k] ||= []).push(id);
    LKM = m; LKMv = LVV;
  }
  let ids = LKM[s.lk] || []; if (ids.length > 1) ids = ids.filter(id => ADS[id].st !== 'DELETED');
  return ids.length === 1 ? ids[0] : '';
}
/* ID do anúncio escrito no link da venda (utm_content = nome|{{ad.id}}): vale para venda guardada antes da correção de 11/12 */
const utmAd = v => (String(v || '').match(/(?:^|\D)(\d{13,20})(?!\d)/) || [])[1] || '';
const lkAd = s => { if (!s.lk) return ''; const id = utmAd(s.lk.split('¦')[1]); return id && ADS[id] && !ADS[id].miss ? id : ''; };
const adIdOf = s => s.sid || lkAd(s) || adByLink(s);
/* endereços de um criativo da Meta (link do botão, dos cards ou do criativo flexível) + parâmetros de URL */
function adLinks(cr){
  const urls = new Set(), walk = (o, d) => { if (!o || typeof o !== 'object' || d > 8) return; for (const k in o){ const v = o[k]; if (typeof v === 'string'){ if ((k === 'link' || k === 'website_url') && /^https?:/i.test(v)) urls.add(v); } else walk(v, d + 1); } };
  walk(cr?.object_story_spec, 0); walk(cr?.asset_feed_spec, 0); if (cr?.link_url) urls.add(cr.link_url);
  return [...urls].map(u => { const i = u.indexOf('?'), q = new URLSearchParams((i < 0 ? '' : u.slice(i + 1).split('#')[0]) + '&' + (cr.url_tags || '')); let host = ''; try { host = new URL(u).hostname; } catch(_){}
    return {host, camp:q.get('utm_campaign') || '', cont:q.get('utm_content') || '', id:/\{\{ad\.id\}\}/.test(['utm_content', 'utm_term', 'sck'].map(k => q.get(k) || '').join(' '))}; });
}
const SOCIAL = /(^|\.)(whatsapp\.com|wa\.me|facebook\.com|fb\.com|fb\.me|instagram\.com|messenger\.com|m\.me)$/i;
/* link de destino e foto do anúncio, na mesma leitura. Anúncio novo: só as campanhas dele. A cada 30 min: só os ligados. tudo = passada completa (as fotos vencem) */
async function loadLinks(acc, act, token, tudo){
  C._lkAt ||= {}; const last = C._lkAt[acc.id] || 0;
  const novos = [...new Set(Object.values(ADS).filter(A => A && A.a === acc.id && !A.miss && A.cid && A.st && A.st !== 'DELETED' && !A.lkc).map(A => A.cid))];
  const semFoto = Object.values(ADS).some(A => A && A.a === acc.id && !A.miss && A.lkc && A.thg === undefined && isOn(A)); /* uma vez só: a foto grande entrou em 31/12 */
  if (!tudo && !novos.length && !semFoto && Date.now() - last < 30 * 60e3) return;
  const p = {fields:'id,creative{url_tags,link_url,object_story_spec,asset_feed_spec,thumbnail_url,image_url,actor_id}', limit:50};
  if (!tudo && novos.length) p.filtering = soDe(novos.slice(0, 40));
  else if (!tudo) p.effective_status = JSON.stringify(['ACTIVE', 'PENDING_REVIEW', 'IN_PROCESS', 'WITH_ISSUES']);
  for (const o of await gall(G(act + '/ads', p, token), acc.label)){
    const A = ADS[o.id]; if (!A) continue;
    A.th = o.creative?.image_url || o.creative?.thumbnail_url || A.th || ''; A.thg = o.creative?.object_story_spec?.video_data?.image_url || o.creative?.image_url || ''; /* foto grande, só na ficha do criativo */ if (o.creative?.actor_id) A.pg = String(o.creative.actor_id);
    const L = adLinks(o.creative).filter(x => x.host && !SOCIAL.test(x.host));
    A.lkc = 1; A.site = L[0]?.host || ''; A.hasId = L.length > 0 && L.every(x => x.id);
    for (const x of L) if (x.cont && !x.cont.includes('{{')){ const k = lkKey(x.camp, x.cont); if (!(A.lks ||= []).includes(k)) A.lks.push(k); } /* histórico: venda antiga continua ligada se o link mudar */
  }
  C._lkAt[acc.id] = Date.now();
}
const soDe = ids => JSON.stringify([{field:'campaign.id', operator:'IN', value:ids}]);

/* ---------- vínculo AUTOMÁTICO produto/pixel → oferta (padrão: o usuário não precisa marcar nada) ----------
   Oferta manual (o.manual, ou antiga com marcações) usa só o que foi marcado à mão. As outras são automáticas:
   0. escolhido por ele no aviso "De qual oferta é?" (C.pinOffer);
   1. nome: palavra que só o nome de UMA oferta tem (ex.: "bíblia", "mapa") aparece no produto, no NOME DO PIXEL no Meta
      (ex.: pixel "A Bíblia Oculta") ou nas campanhas do pixel — renomear campanha NÃO é necessário;
   2. pixel ← vendas: as vendas dos anúncios desse pixel são de produto já ligado a uma oferta (≥ 70%);
   3. pixel ← conta: só para pixel que já vendeu ou que está desligado (todas as contas dele são de uma oferta só);
   4. produto ← vendas: ≥ 70% das vendas dele vieram de anúncios de pixel/conta dessa oferta.
   Pixel ligado, sem venda e sem nenhum sinal = "sem oferta" (PEND): o gasto aparece só em "Todas" e o Dashboard
   pergunta uma vez, com a imagem do criativo. Nunca mais cai calado na oferta da conta.
   Campanha sem pixel: nome → senão, página do Facebook nunca vista antes + ligada = "sem oferta"; senão oferta da conta. */
const PEND = {id:'__pend', name:'sem oferta'};
/* ligar a campanha (ou o conjunto) muda só o status dela; o do anúncio fica "campanha pausada" até a próxima leitura da Meta.
   setSt/adSt corrigem essa sobra: antes o ctv 41 da C2 $new sumia do filtro "Ativo" com a campanha ligada (15/12) */
const ST_OFF = ['PAUSED', 'DELETED', 'ARCHIVED', 'CAMPAIGN_PAUSED', 'ADSET_PAUSED'];
const setSt = A => A.sst === 'CAMPAIGN_PAUSED' && A.cst === 'ACTIVE' ? 'ACTIVE' : A.sst;
const adSt = A => A.cst === 'ACTIVE' && (A.st === 'CAMPAIGN_PAUSED' || A.st === 'ADSET_PAUSED') ? (setSt(A) === 'ACTIVE' ? 'ACTIVE' : 'ADSET_PAUSED') : A.st;
const accFora = A => !!A?.a && !accById(A.a); /* anúncio guardado de conta que saiu das Configurações */
const isOn = A => !!A && !accFora(A) && (adSt(A) || A.cst) === 'ACTIVE' && !ST_OFF.includes(A.cst) && !ST_OFF.includes(setSt(A));
/* oferta com número próprio de WhatsApp (o.cx): só entra nela o que tem o ID (campanha, produto, pixel, conexão). O nome nunca liga nada a ela.
   23/12: "Amigurumis" puxou 4 vendas antigas do gnomo amigurumi, que eram do crochê, pela palavra do nome */
const soId = o => !!(o?.cx || []).length;
const isManual = o => !!o && (o.manual === true || (o.manual == null && ((o.prods || []).length || (o.pix || []).length)));
const OFF_STOP = new Set(['oferta','ofertas','compras','compra','mensagens','conversas','copia','teste','testes','campanha','contribuicao','pixel']);
const offStem = w => w.length > 5 ? w.slice(0, 5) : w;
const NAME_W = new Set(['pelo nome', 'pelo nome do pixel', 'pelo nome das campanhas']);
const offWords = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter(w => w.length >= 4 && !OFF_STOP.has(w));
const accOff = (a, offers) => { const n = accOffer(a); if (!n || n === SHARED) return null; return offers.find(o => a.offerId === o.id) || offers.find(o => sameOffer(o.name, n)) || null; };
let AUTO = null, AUTOk = '', AUTOat = 0;
let ART = null; /* desempenho: a mesma regra é pedida milhares de vezes num clique. Vale só até o fim do trecho em execução, e cai se algo mudar */
function autoRules(extra){
  if (!extra && ART && ART.lv === LVV && ART.sv === SV && ART.of === S.offers) return ART.out;
  const out = autoRules1(extra);
  if (!extra && typeof S !== 'undefined'){ ART = {lv:LVV, sv:SV, of:S.offers, out}; queueMicrotask(() => { ART = null; }); }
  return out;
}
function autoRules1(extra){
  if (typeof S === 'undefined' || !Array.isArray(S.offers)) return {prod:{}, pix:{}, why:{}, pend:{}, pgPend:{}, pgPin:{}, ids:{}, lost:new Set(), byName:() => null, quase:() => null};
  const offers = extra ? [...S.offers.filter(o => o.id !== extra.id), extra] : S.offers;
  const key = LVV + '|' + SV + '|' + JSON.stringify(offers.map(o => [o.id, o.name, isManual(o), isManual(o) ? [o.prods, o.pix] : 0, o.ids || 0, soId(o)]));
  if (!extra && AUTO && AUTOk === key && Date.now() - AUTOat < 5000) return AUTO;
  const prod = {}, pix = {}, why = {}, pins = C.pinOffer || {};
  /* IDs colados na oferta (pixel, campanha ou produto/bump da Cakto): valem antes de tudo, inclusive do nome */
  const ids = {}; for (const o of offers) for (const i of o.ids || []){ ids[i] = o.id; if (/^\d+$/.test(i)){ pix[i] = o.id; why['x|' + i] = 'pelo ID'; } }
  const byId = id => offers.find(o => o.id === id);
  /* marcado à mão vale primeiro e sai da disputa */
  for (const o of offers) if (isManual(o)){ (o.prods || []).forEach(p => { prod[p] = o.id; why['p|' + p] = 'marcado'; }); (o.pix || []).forEach(p => { if (!ids[p]){ pix[p] = o.id; why['x|' + p] = 'marcado'; } }); }
  /* 0. escolhido no aviso */
  const pgPin = {};
  for (const k in pins){ if (!byId(pins[k])) continue; const [t, id] = [k.slice(0, 3), k.slice(3)];
    if (t === 'px:' && !pix[id]){ pix[id] = pins[k]; why['x|' + id] = 'escolhido por você'; } else if (t === 'pg:') pgPin[id] = pins[k];
    else if (t === 'ca:' && !ids[id]) ids[id] = pins[k]; /* campanha renomeada na Dashboard continua na oferta dela */ }
  /* palavras que só uma oferta automática tem — pelo radical (5 letras): "brincando" casa com "brincadeiras" */
  const cnt = {}, ow = offers.filter(o => !isManual(o) && !soId(o)).map(o => { const w = new Set(offWords(o.name).map(offStem)); w.forEach(x => cnt[x] = (cnt[x] || 0) + 1); return [o, w]; });
  const dist = ow.map(([o, w]) => [o, [...w].filter(x => cnt[x] === 1)]).filter(([, w]) => w.length);
  const byName = t => { const ws = new Set(offWords(t).map(offStem)); const hit = dist.filter(([, w]) => w.some(x => ws.has(x))); return hit.length === 1 ? hit[0][0] : null; };
  /* nome parecido com o de uma oferta só por ID: campanha sem o ID cadastrado fica "sem oferta" e pergunta, não cai calada na oferta da conta */
  const qz = offers.filter(soId).map(o => [o, offWords(o.name).map(offStem).filter(x => !cnt[x])]);
  const quase = t => { const ws = new Set(offWords(t).map(offStem)); return qz.find(([, w]) => w.some(x => ws.has(x)))?.[0] || null; };
  /* 0b. já descoberto antes: fica gravado pelo ID do pixel (e pelo produto) — renomear pixel, campanha ou oferta não desfaz.
     Exceção: gravado PELO NOME e hoje o nome aponta para OUTRA oferta (ex.: oferta nova "brincadeiras" depois do
     pixel "Brincando com a Bíblia" cair na oferta da Bíblia) → vale o nome de hoje, e a gravação é corrigida.
     Só para pixel: PRODUTO que já tem dono nunca troca de oferta por causa do nome de uma oferta nova. */
  const learn = C.learnOffer || {}, relearn = {};
  for (const k in learn){ const L = learn[k]; if (!L || !byId(L.o) || isManual(byId(L.o))) continue; const [t, id] = [k.slice(0, 3), k.slice(3)];
    if (NAME_W.has(L.w) && soId(byId(L.o)) && !ids[id]){ relearn[k] = 1; continue; }
    if (NAME_W.has(L.w) && t === 'px:'){ const nm = PXN[id]?.n; const o2 = nm && byName(nm); if (o2 && o2.id !== L.o){ relearn[k] = 1; continue; } }
    if (t === 'px:' && !pix[id]){ pix[id] = L.o; why['x|' + id] = L.w; } else if (t === 'pr:' && !prod[id]){ prod[id] = L.o; why['p|' + id] = L.w; } }
  /* TRAVA: pixel ou produto que já teve dono e o dono saiu da lista fica "sem oferta". Nunca é herdado pela conta nem por outra oferta. */
  const lost = new Set(); for (const src of [pins, learn]) for (const k in src){ const o = src === pins ? pins[k] : learn[k]?.o; if (o && !byId(o)) lost.add(k); }
  /* pixels: contas e campanhas onde aparecem */
  const P = {};
  for (const id in ADS){ const A = ADS[id]; if (!A || A.miss || !A.px) continue; const p = P[A.px] ||= {accs:new Set(), camps:new Set()}; if (A.a) p.accs.add(A.a); if (A.c) p.camps.add(A.c); }
  const sales = Object.values(SALES);
  const adOf = s => { const A = !C.links.sale[s.id] && ADS[adIdOf(s)]; return A && !A.miss && A.k ? A : null; };
  const vote = (vs, set, tag, pre) => { for (const k in vs){ const e = Object.entries(vs[k]).sort((a, b) => b[1] - a[1]), tot = e.reduce((t, x) => t + x[1], 0); if (e[0][1] >= tot * .7){ set[k] = e[0][0]; why[pre + k] = tag; } } };
  /* 1. nome */
  for (const p of new Set(sales.map(s => s.pr).filter(Boolean))) if (!prod[p]){ const o = byName(p); if (o){ prod[p] = o.id; why['p|' + p] = 'pelo nome'; } }
  for (const px of new Set([...Object.keys(P), ...Object.keys(PXN)])) if (!pix[px] && PXN[px]?.n){ const o = byName(PXN[px].n); if (o){ pix[px] = o.id; why['x|' + px] = 'pelo nome do pixel'; } }
  for (const px in P) if (!pix[px]){ const v = {}; for (const c of P[px].camps){ const o = byName(c); if (o) v[o.id] = (v[o.id] || 0) + 1; }
    const best = Object.entries(v).sort((a, b) => b[1] - a[1])[0]; if (best && best[1] * 2 > P[px].camps.size){ pix[px] = best[0]; why['x|' + px] = 'pelo nome das campanhas'; } }
  /* 2. pixel ← vendas de produto já ligado */
  const pv = {}, sold = new Set(), soldAd = new Set();
  for (const s of sales){ const A = adOf(s); if (!A) continue; soldAd.add(adIdOf(s)); if (A.px) sold.add(A.px); if (!A.px || pix[A.px] || lost.has('px:' + A.px) || !s.pr || !prod[s.pr]) continue; const v = pv[A.px] ||= {}; v[prod[s.pr]] = (v[prod[s.pr]] || 0) + 1; }
  vote(pv, pix, 'pelas vendas', 'x|');
  /* 3. pixel ← conta: só pixel que já vendeu ou que está desligado; pixel novo ligado sem nenhum sinal fica "sem oferta" */
  const live = new Set(); for (const id in ADS){ const A = ADS[id]; if (A && !A.miss && A.px && isOn(A)) live.add(A.px); }
  const pend = {};
  for (const px in P) if (!pix[px]){
    if (lost.has('px:' + px) || (live.has(px) && !sold.has(px))){ pend[px] = true; continue; }
    const os = new Set([...P[px].accs].map(id => { const a = accById(id), o = a && accOff(a, offers); return o && !isManual(o) ? o.id : '?'; }));
    if (os.size === 1 && !os.has('?')){ pix[px] = [...os][0]; why['x|' + px] = 'pela conta ' + [...P[px].accs].map(accLabel).join(', '); } }
  /* página do Facebook já conhecida = aparece em anúncio com pixel ligado ou com venda; página nova em campanha sem pixel ligada = "sem oferta" */
  const pgKnown = new Set(), pgPend = {};
  for (const id in ADS){ const A = ADS[id]; if (A && A.pg && ((A.px && pix[A.px]) || soldAd.has(id) || !isOn(A))) pgKnown.add(A.pg); }
  for (const id in ADS){ const A = ADS[id]; if (A && !A.miss && A.pg && !A.px && isOn(A) && !pgKnown.has(A.pg) && !pgPin[A.pg] && !byName(A.c)) pgPend[A.pg] = true; }
  /* 4. produto ← vendas (pixel do anúncio; senão a conta do anúncio) */
  const vv = {};
  for (const s of sales){ if (!s.pr || prod[s.pr] || lost.has('pr:' + s.pr)) continue; const A = adOf(s); if (!A) continue;
    let oid = A.px && pix[A.px]; if (!oid){ const a = accById(A.a), o = a && accOff(a, offers); oid = o && !isManual(o) ? o.id : null; }
    if (oid){ const v = vv[s.pr] ||= {}; v[oid] = (v[oid] || 0) + 1; } }
  vote(vv, prod, 'pelas vendas', 'p|');
  for (const k in prod) if (!byId(prod[k])) delete prod[k];
  for (const k in pix) if (!byId(pix[k])) delete pix[k];
  for (const k in pgPin) if (!byId(pgPin[k])) delete pgPin[k];
  /* grava pelo ID o que foi descoberto por sinal forte (nome do pixel/produto/campanha, vendas); "pela conta" não, é só reserva */
  if (!extra){
    const STRONG = new Set(['pelo nome', 'pelo nome do pixel', 'pelo nome das campanhas', 'pelas vendas']);
    let nw = 0; C.learnOffer ||= {};
    const keep = (k, o, w) => { if (STRONG.has(w) && (!C.learnOffer[k] || (relearn[k] && C.learnOffer[k].o !== o)) && !isManual(byId(o))){ C.learnOffer[k] = {o, w, at:tToday()}; nw++; } };
    for (const px in pix) keep('px:' + px, pix[px], why['x|' + px]);
    for (const p in prod) keep('pr:' + p, prod[p], why['p|' + p]);
    if (nw) setTimeout(saveC, 0); /* fora do cálculo: saveC muda a versão e refaz o cache uma vez */
  }
  const out = {prod, pix, why, pend, pgPend, pgPin, byName, quase, ids, lost};
  if (!extra){ AUTO = out; AUTOk = key; AUTOat = Date.now(); }
  return out;
}
const offerOf = id => (typeof S !== 'undefined' && S.offers.find(o => o.id === id)) || null;
/* página do Facebook de cada campanha (a do 1º anúncio visto) */
let CPG = {}, CPGv = -1;
const campPg = cid => {
  if (CPGv !== LVV){ CPG = {}; for (const id in ADS){ const A = ADS[id]; if (A && A.cid && A.pg && !CPG[A.cid]) CPG[A.cid] = A.pg; } CPGv = LVV; }
  return CPG[cid] || '';
};
function ruleOffer(cid, cname){
  if (typeof S === 'undefined' || !Array.isArray(S.offers)) return null;
  const px = cid ? campPx(cid) : '', R = autoRules();
  if (cid && R.ids[cid]) return offerOf(R.ids[cid]);
  if (cid && R.lost.has('ca:' + cid)) return PEND;
  if (px && R.pix[px]) return offerOf(R.pix[px]);
  if (px && R.pend[px]) return PEND;
  const n = normOf(cname);
  if (n) for (const o of S.offers){ const tg = normOf(o.tag); if (tg && n.includes(tg)) return o; }
  if (!px){
    /* campanha sem pixel: nome da oferta na campanha (opcional) → página escolhida no aviso → página nova = sem oferta */
    if (cname){ const o = R.byName(cname); if (o) return offerOf(o.id); if (R.quase(cname)) return PEND; }
    const pg = cid ? campPg(cid) : '';
    if (pg && R.pgPin[pg]) return offerOf(R.pgPin[pg]);
    if (pg && (R.pgPend[pg] || R.lost.has('pg:' + pg))) return PEND;
  }
  return null;
}
const rowOffer = x => ruleOffer(x.cid || ADS[x.ad]?.cid, x.camp || ADS[x.ad]?.c);
const adOffer = id => { const A = ADS[id]; return A && !A.miss ? ruleOffer(A.cid, A.c) : null; };
function saleOffer(s){
  if (typeof S === 'undefined' || !Array.isArray(S.offers)) return null;
  if (s.of){ const o = offerOf(s.of); if (o) return o; } /* venda manual: a oferta que ele escolheu */
  if (s.pid){ const o = offerOf(autoRules().ids[s.pid]); if (o) return o; }
  if (s.pr){ const id = autoRules().prod[s.pr]; if (id){ const o = offerOf(id); if (o) return o; } }
  const at = attribAd(s);
  return at && at.ad ? adOffer(at.ad) : null;
}
/* oferta explícita (off) + contas dela (accs): linha de gasto / venda / anúncio pertencem? */
const rowMine = (x, off, accs) => { const r = rowOffer(x); return r ? r.id === off.id : accs.has(x.acc); };
/* venda que não pode ir para a oferta principal por palpite: a oferta dela saiu da lista, o anúncio dela está "sem oferta",
   ou (a partir de 19/12) é de um produto que nenhuma oferta conhece. Fica "sem oferta": conta em Todas e aparece na Saúde dos dados. */
const semDono = s => (s.of && !offerOf(s.of)) || (s.pr && autoRules().lost.has('pr:' + s.pr)) || (s.pr && s.d >= '2026-12-19');
const saleMine = (s, off, accs, isPanel) => { const r = saleOffer(s); if (r) return r.id === off.id; if (s.of && !offerOf(s.of)) return false; const at = attribAd(s), acc = at && at.acc; return acc ? accs.has(acc) : isPanel && !semDono(s); };
/* a oferta de uma venda (mesma regra das contas do painel) e a etiqueta dela nos avisos */
const offerForSale = s => saleOffer(s) || S.offers.find(o => saleMine(s, o, accSetOf(o), isMain(o))) || null;
const saleNote = x => ({id:x.id, d:x.d, h:x.h, v:x.v, nm:String(x.nm || '').trim().split(/\s+/)[0] || 'Cliente', cr:crName(x), pr:x.pr || '', at:x.at, man:x.o === 'manual', offer:offTag(offerForSale(x))});
const offTag = o => o ? {name:o.name, color:o.color || '#a1a1aa'} : null;
const creOffer = c => { for (const id in c?.ads || {}){ const o = adOffer(id); if (o) return offTag(o); } return offTag(activeOffer()); };
/* contas a ler para uma oferta: as dela + as compartilhadas */
/* …e as de outra oferta onde ela também anuncia (o Cardigã roda na C2, que é do crochê): antes a hora a hora dela vinha zerada */
const accsForOffer = off => { const own = accSetOf(off); return C.accounts.filter(a => own.has(a.id) || accOffer(a) === SHARED || (DATA?.rows || []).some(x => x.acc === a.id && rowMine(x, off, own))); };
const accSetOf = off => new Set(C.accounts.filter(a => accIs(a, off)).map(a => a.id)); /* duas ofertas de mesmo nome não dividem a conta */
/* oferta ativa no topo */
const rowDe = (x, off) => { const r = rowOffer(x); return r ? r.id === off.id : !isShared(x.acc) && accIs(accById(x.acc), off); };
const rowInOffer = x => { const off = activeOffer(); return !off || rowDe(x, off); };
const adInOffer = id => { const A = ADS[id]; if (!A || !A.a) return false; const off = activeOffer(); if (!off) return true; const r = adOffer(id); if (r) return r.id === off.id; return !isShared(A.a) && accInOffer(A.a); };
const accLabel = id => accById(id)?.label || '—';
const actId = a => { const s = String(a.act||'').trim(); return s ? (s.startsWith('act_') ? s : 'act_' + s.replace(/\D/g,'')) : ''; };

/* ---------- período ---------- */
/* "Tudo" começa no primeiro dia com gasto de anúncio (ou lançado à mão), em qualquer conta ligada. Antes começava no 1º Lançamento da planilha
   e dava menos que 90 dias (31/12). Venda de antes do 1º gasto fica fora: sem o custo dela, o lucro sairia inflado. Nunca menor que 90 dias. */
let iniP = null, iniErr = 0;
function inicio(){
  const t = tToday(), menor = l => l.reduce((a, d) => d && d < a ? d : a, t), lanc = menor(S.entries.map(e => e.date)), piso = addDays(t, -89), min = addDays(t, -36*30);
  let base = menor([lanc, ...Object.values(SALES).map(s => s.d)]); if (base < min) base = min;
  const k = [base, ...C.accounts.filter(a => actId(a) && SEC.tokens[a.id]).map(a => a.id)].join('|'), v = C._ini;
  if (v?.k !== k && !iniP && Date.now() - iniErr > 10 * 60e3) iniP = leInicio(base, k).catch(e => { iniErr = Date.now(); console.warn('inicio', e.message); }).then(() => { iniP = null; });
  return [v?.d || base, lanc, piso].sort()[0];
}
async function leInicio(base, k){
  const t = tToday(), days = dayList(base, t); let d = t;
  for (const a of C.accounts.filter(a => actId(a) && SEC.tokens[a.id])){
    const act = actId(a); let have = await IDB.getMany(days.map(x => act + '|' + x));
    const gastou = () => days.find(x => have[act + '|' + x]?.rows.some(r => r.sp > 0)) || t, falta = days.filter(x => x < gastou() && !have[act + '|' + x]);
    if (falta.length){ for (const c of chunks(falta)) await loadAccount(a, c, {start:t, end:t}); have = await IDB.getMany(days.map(x => act + '|' + x)); }
    if (gastou() < d) d = gastou();
  }
  const era = C._ini?.d; C._ini = {k, d}; saveC(); if (C.period === 'all' && era !== d) quickPeriod();
}
function crRange(){
  const t = tToday(), p = C.period, pk = window.perPick?.(p);
  if (pk) return pk; /* dia ou período do calendário */
  if (p==='today') return {start:t, end:t};
  if (p==='yesterday'){ const y = addDays(t,-1); return {start:y, end:y}; }
  if (p==='month') return {start:t.slice(0,8)+'01', end:t};
  if (p==='custom' && C.custom.start && C.custom.end){
    const [a,b] = [C.custom.start, C.custom.end].sort(); return {start:a, end:b>t?t:b};
  }
  if (p==='all'){
    return {start:inicio(), end:t};
  }
  const n = +p || 7; return {start:addDays(t,-(n-1)), end:t};
}
/* intervalo buscado na Meta: sempre vai até HOJE (o Resumo e o Lucro por Dia dependem disso, mesmo com a aba Campanhas em "Ontem")
   e cobre o período do Resumo; o filtro da tabela continua sendo r */
const MIN_DIAS = 14;
const fetchRange = r => {
  const hoje = tToday(), end = r.end > hoje ? r.end : hoje;
  const per = String((typeof S !== 'undefined' && S.ui && S.ui.period) || ''), n = /^\d+$/.test(per) ? +per : per === 'yesterday' ? 2 : 1;
  let start = addDays(end, -Math.max(5, Math.min(n, 120) - 1));
  if (r.start < start) start = r.start;
  if (window.perPick?.(per)){ const p0 = prevStart(r); if (p0 < start) start = p0; } /* calendário: lê também o período anterior, para a comparação */
  const min = addDays(end, 1 - MIN_DIAS); /* sempre lê ao menos 14 dias */
  return {start:start < min ? start : min, end};
};
/* oferta principal: pelo ID. Nome parecido só vale em configuração antiga, sem ID guardado */
const panelOffer = () => C.offer.panelId ? S.offers.find(o => o.id === C.offer.panelId) || S.offers.find(o => normOf(o.name) === normOf(C.offer.panelName)) || null : findOfferByName(C.offer.panelName);
const isMain = off => !!off && panelOffer()?.id === off.id;

/* ---------- câmbio ---------- */
const iofF = () => 1 + (+C.fx.iof || 0)/100;
const brlFactor = () => (+C.fx.rate || 0) * iofF();
/* cotação do dia d (YYYY-MM-DD): cotação manual vale pra tudo; senão a do dia,
   ou a do último dia útil anterior, ou a última cotação salva */
function rateFor(d){
  if (!C.fx.auto && C.fx.rate) return +C.fx.rate;
  const D = C.fx.daily || {};
  if (D[d]) return D[d];
  const prev = lembra('r|' + d, () => Object.keys(D).filter(x => x < d).sort().pop()); /* fim de semana não tem cotação: procurava a lista inteira a cada linha */
  return prev ? D[prev] : (+C.fx.rate || 0);
}
const ymd = s => s.replace(/-/g,'');
const fto = (url, opts = {}, ms = 15000) => {
  const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const tm = ac ? setTimeout(() => ac.abort(), ms) : 0;
  return fetch(url, ac ? {...opts, signal: ac.signal} : opts).finally(() => clearTimeout(tm));
};

async function fetchFxDaily(start, end){
  if (!C.fx.auto && C.fx.rate) return;
  C.fx.daily ||= {};
  // começa 7 dias antes para cobrir fim de semana/feriado no início do período
  const s0 = addDays(start, -7), t = tToday();
  /* a 1ª cotação da manhã ficava valendo para sempre (10/12 saiu 1,7% errado): os últimos 4 dias são relidos até valer a de fechamento;
     fx.dv = 2 marca que os dias antigos já foram relidos uma vez */
  const fixo = addDays(t, -3), todos = C.fx.dv !== 2;
  const need = []; for (let d = s0; d <= end; d = addDays(d, 1)) if (d < t && (!C.fx.daily[d] || d >= fixo || todos)) need.push(d);
  if (todos) for (const d in C.fx.daily) if (d < s0) need.unshift(d);
  need.sort();
  // fins de semana/feriados nunca têm cotação: não repetir a busca do mesmo intervalo por 6h
  const fk = 'crFxTry|' + s0 + '|' + end;
  try { if (!todos && Date.now() - (+sessionStorage.getItem(fk) || 0) < 3600e3) return; sessionStorage.setItem(fk, Date.now()); } catch(_) {}
  try {
    const n = Math.min(400, need.length + 10);
    const u = `https://economia.awesomeapi.com.br/json/daily/USD-BRL/${n}?start_date=${ymd(need[0] || t)}&end_date=${ymd(end)}`;
    const arr = await (await fto(u)).json(), lidos = new Set();
    if (!Array.isArray(arr) || !arr.length) throw new Error('resposta vazia');
    for (const q of arr){
      const v = parseFloat(q.bid), ts = +q.timestamp;
      if (!(v > 0) || !ts) continue;
      const d = new Date(ts*1000).toLocaleDateString('sv-SE', {timeZone: TZ});
      if (!lidos.has(d)){ lidos.add(d); C.fx.daily[d] = +v.toFixed(4); } // 1ª cotação do dia que aparecer (lista vem da mais nova p/ mais antiga → fica a última do dia)
    }
    // guarda só ~2 anos
    const keep = addDays(t, -730); for (const d in C.fx.daily) if (d < keep) delete C.fx.daily[d];
    C.fx.dv = 2; saveC();
  } catch(e){ try { sessionStorage.removeItem(fk); } catch(_) {} /* falhou: tenta de novo no próximo Atualizar */ warns.push('Cotação diária indisponível — usando a última cotação salva nos dias sem dado.'); }
}
async function fetchFx(force){
  if (!C.fx.auto && C.fx.rate) return;
  if (!force && C.fx.rate && Date.now() - (C.fx.fetchedAt||0) < 6*3600e3) return;
  try {
    const j = await (await fto('https://economia.awesomeapi.com.br/json/last/USD-BRL')).json();
    const v = parseFloat(j.USDBRL.bid);
    if (v>0){ C.fx.rate = +v.toFixed(4); C.fx.fetchedAt = Date.now(); C.fx.src = j.USDBRL.create_date || ''; saveC(); }
  } catch(e){ warns.push('Cotação automática indisponível — usando a última salva. Dá pra editar em Configurações.'); }
}

/* ---------- Meta Graph API (somente GET) ---------- */
const sleep = ms => new Promise(r=>setTimeout(r, ms));
/* ---------- proteção da conta de anúncio ----------
   Regra da Meta, por conta: 60 pontos a cada 5 min (ler vale 1, alterar vale 3). Passou, trava 5 min, e insistir aumenta a trava.
   Três regras, valendo para todas as abas: 1) a Dashboard para sozinha em 35 (o resto fica para o robô de comentários e para alterar campanha);
   2) a Meta pediu pausa: ninguém pede de novo até passar 5 min (10, 20, 40 se repetir na mesma hora); 3) enquanto isso vale o último número lido.
   Gasto (insights) tem cota própria, bem maior: não conta nos 35, mas respeita a pausa. */
const limite = () => Object.assign(new Error('a Meta limitou as consultas por alguns minutos'), {limite:true});
const COTK = 'painel-meta-cota-v1', TETO = 35, JANELA = 5 * 60e3;
const contaDe = u => (String(u).match(/act_\d+/) || [''])[0], ehGasto = u => /\/insights/.test(u);
const cota = () => { const c = jget(COTK) || {}; return {c:c.c || {}, p:c.p || {}}; };
const usados = (act, c = cota()) => (c.c[act] || []).filter(t => Date.now() - t < JANELA);
function anota(act, n = 1){ if (!act) return; const c = cota(); c.c[act] = [...usados(act, c), ...Array(n).fill(Date.now())]; jset(COTK, c); }
/* pode pedir? n = quantas leituras vêm por aí */
function podePedir(u, n = 1){
  const act = contaDe(u), c = cota(), g = ehGasto(u);
  if (['*', act + (g ? '|g' : '')].some(k => c.p[k]?.ate > Date.now())) return false;
  return g || !act || usados(act, c).length + n <= TETO;
}
function pediuPausa(u, code){
  const c = cota(), k = [4, 341, 368].includes(code) ? '*' : contaDe(u) + (ehGasto(u) ? '|g' : ''), a = c.p[k], n = a && Date.now() - a.em < 3600e3 ? Math.min(3, a.n + 1) : 0;
  c.p[k] = {em:Date.now(), n, ate:Date.now() + JANELA * 2 ** n, cod:code, de:(String(u).match(/act_\d+\/(\w+)/) || [])[1] || 'conta'}; /* cod e de: o motivo fica guardado para qualquer aba conferir */ jset(COTK, c);
}
const PAUSA = new Set([4,17,32,341,368,613,80000,80003,80004,80014]);
class ReduceDataError extends Error { constructor(msg){ super(msg); this.name='ReduceDataError'; } }
const G = (path, params, token) => `https://graph.facebook.com/${C.apiVersion}/${path}?` + new URLSearchParams({...params, access_token:token});
const INFLIGHT = new Map();
/* a Meta às vezes segura uma resposta por 9 s: o gasto é pedido mais uma vez após 3,5 s e fica a que chegar primeiro. Status não repete: gastaria a cota */
function lerMeta(url){
  return new Promise((ok, no) => {
    let abertas = 0, fim = false, tm = 0;
    const vai = () => { abertas++; if (!ehGasto(url)) anota(contaDe(url)); fto(url).then(async r => ({r, j:await r.json()})).then(x => { fim = true; clearTimeout(tm); ok(x); }, e => { if (!--abertas && !fim){ clearTimeout(tm); no(e); } }); };
    vai(); if (ehGasto(url)) tm = setTimeout(() => { if (!fim) vai(); }, 3500);
  });
}
/* busca adiantada (27/12): ao voltar para a aba ou chegar perto do Atualizar, as leituras lentas saem antes do clique. Aqui fica só a RESPOSTA: nada na tela
   nem nos números muda até ele clicar. Vale 30 s; a que falhou sai da lista e o clique pede de novo. Venda nunca é adiantada: é sempre lida no clique */
const QT = new Map(), QT_VALE = 30e3;
const jaVeio = k => { const q = QT.get(k); if (!q) return null; if (Date.now() - q.at < QT_VALE) return q.p; QT.delete(k); return null; };
const guardaQt = (k, p) => { const q = {at:Date.now(), p}; QT.set(k, q); p.catch(() => { if (QT.get(k) === q) QT.delete(k); }); return p; };
async function gget(url, label, antes){
  const q = jaVeio(url); if (q) return q;
  if (antes) return guardaQt(url, gget1(url));
  return gget1(url);
}
async function gget1(url){
  if (INFLIGHT.has(url)) return INFLIGHT.get(url);
  const p = (async () => {
  for (let a = 0; a < 3; a++){
    if (!podePedir(url)) throw limite();
    let r, j;
    try { ({r, j} = await lerMeta(url)); }
    catch(e){ if (a < 2){ await sleep(1500 * 2 ** a); continue; } throw new Error('sem conexão com a Meta'); }
    if (!j.error) return j;
    const e = j.error;
    try { (window.__metaErrs ||= []).push({url:url.replace(/access_token=[^&]+/,'access_token=***').slice(0,160), code:e.code, sub:e.error_subcode, msg:e.message, user:e.error_user_msg}); } catch(_){}
    /* erro "reduce the amount of data": não retentar (gall reduz o limit) */
    if ((e.code === 1 || r.status >= 500) && /reduce.*amount.*data/i.test(e.message)) throw new ReduceDataError(e.message);
    if (PAUSA.has(e.code)){ pediuPausa(url, e.code); throw limite(); } /* pediu pausa: nunca insistir */
    if (e.code === 1 || e.code === 2 || e.is_transient || r.status >= 500){ if (a < 2){ await sleep(1200 * (a + 1)); continue; } throw new Error('a Meta está instável agora'); }
    const msg = e.code===190 ? 'token inválido ou expirado'
      : (e.code===10 || e.code===200 || e.code===294) ? 'sem permissão — o token precisa de ads_read e da conta atribuída ao usuário do sistema'
      : e.code===803 || e.code===100 && /does not exist|nonexist/i.test(e.message) ? 'ID da conta não encontrado' : e.message;
    const err = new Error(msg); err.code = e.code; err.raw = e.message; throw err;
  }
  })();
  INFLIGHT.set(url, p);
  try { return await p; } finally { INFLIGHT.delete(url); }
}
async function gall(url, label, antes){
  const out = []; let u = url, n = 0, minLim = 10;
  while (u && n++ < 300){
    try {
      const j = await gget(u, label, antes); out.push(...(j.data || [])); u = j.paging?.next || null;
    } catch(e){
      if (e instanceof ReduceDataError){
        /* reduz limit pela metade na URL atual e retenta */
        const pu = new URL(u); let lim = +(pu.searchParams.get('limit') || 200);
        if (lim <= minLim) throw e; /* já no mínimo: falha avisada, nunca uma lista pela metade */
        lim = Math.max(minLim, Math.floor(lim / 2));
        pu.searchParams.set('limit', lim);
        u = pu.toString();
        continue;
      }
      throw e;
    }
  }
  if (u) throw new Error('a Meta não terminou de mandar a lista');
  return out;
}
const F_BASE = ['ad_id','ad_name','adset_name','campaign_name','campaign_id','objective','account_currency','spend','impressions','reach','frequency','cpm','clicks','inline_link_clicks','outbound_clicks','inline_link_click_ctr','actions','cost_per_action_type'];
const F_VID = ['video_thruplay_watched_actions','video_p25_watched_actions','video_p50_watched_actions','video_p75_watched_actions','video_p100_watched_actions','video_avg_time_watched_actions'];
const av = (arr, t) => { const x = (arr||[]).find(a=>a.action_type===t); return x ? +x.value || 0 : 0; };
const avSum = arr => (arr||[]).reduce((s,a)=>s+(+a.value||0), 0);
function normRow(x, acc){
  return {ad:x.ad_id, n:x.ad_name, acc:acc.id, camp:x.campaign_name, cid:x.campaign_id, set:x.adset_name, obj:x.objective,
    cur:x.account_currency||'USD', d:x.date_start, sp:+x.spend||0, im:+x.impressions||0,
    cl:Math.max(+x.inline_link_clicks||0, av(x.actions,'link_click'), avSum(x.outbound_clicks)), clt:+x.clicks||0,
    ob:avSum(x.outbound_clicks), lpv:av(x.actions,'landing_page_view'),
    ic:av(x.actions,'initiate_checkout') || av(x.actions,'offsite_conversion.fb_pixel_initiate_checkout'),
    ld:av(x.actions,'lead') || av(x.actions,'offsite_conversion.fb_pixel_lead') || av(x.actions,CONV),
    cv:av(x.actions,CONV), v3:av(x.actions,'video_view'), th:avSum(x.video_thruplay_watched_actions),
    p25:avSum(x.video_p25_watched_actions), p50:avSum(x.video_p50_watched_actions), p75:avSum(x.video_p75_watched_actions),
    p100:avSum(x.video_p100_watched_actions), at:avSum(x.video_avg_time_watched_actions),
    pu:Math.max(av(x.actions,'omni_purchase'), av(x.actions,'purchase'), av(x.actions,'offsite_conversion.fb_pixel_purchase'), av(x.actions,'onsite_conversion.purchase'))}; /* compras que a Meta dá ao anúncio */
}
/* campanha que leva ao WhatsApp (tem conversa e nenhuma visita a página) não tem checkout: às vezes a Meta conta 1 solto, que virava aviso em oferta x1 */
function semIcWpp(rows){
  const G = {}, k = x => x.cid || x.ad;
  for (const x of rows){ const g = G[k(x)] ||= {cv:0, lpv:0}; g.cv += x.cv || 0; g.lpv += x.lpv || 0; }
  return rows.map(x => x.ic && G[k(x)].cv && !G[k(x)].lpv ? {...x, ic:0} : x);
}
/* ---------- histórico salvo (IndexedDB): 1 registro por conta+dia ---------- */
const IDB = (() => {
  let dbp = null;
  const open = () => dbp ||= new Promise((res, rej) => {
    const q = indexedDB.open('painel-criativos-hist', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('days');
    q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
  });
  const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => {
    const t = db.transaction('days', mode), st = t.objectStore('days'); const out = fn(st);
    t.oncomplete = () => res(out && 'result' in out ? out.result : out); t.onerror = () => rej(t.error); }); };
  return {
    getMany: async keys => { const db = await open(); return new Promise((res, rej) => {
      const t = db.transaction('days'), st = t.objectStore('days'), out = {};
      keys.forEach(k => { const g = st.get(k); g.onsuccess = () => { if (g.result) out[k] = g.result; }; });
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error); }); },
    putMany: obj => tx('readwrite', st => { for (const k in obj) st.put(obj[k], k); }),
    clear: () => tx('readwrite', st => st.clear()),
  };
})();
/* ---------- cópia automática: 1 por dia, 14 dias, num banco à parte (a limpeza do histórico não apaga). Sem chaves. ---------- */
const CPK = ['painel-lt-v1', CK, VK];
const COPIA = (() => {
  let dbp = null;
  const open = () => dbp ||= new Promise((res, rej) => { const q = indexedDB.open('painel-copias', 1); q.onupgradeneeded = () => q.result.createObjectStore('c'); q.onsuccess = () => res(q.result); q.onerror = () => { dbp = null; rej(q.error); }; });
  const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('c', mode), g = fn(t.objectStore('c')); t.oncomplete = () => res(g?.result); t.onerror = t.onabort = () => rej(t.error); }); };
  const dias = async () => ((await tx('readonly', s => s.getAllKeys())) || []).sort().reverse();
  const tirar = async k => { const v = {at:Date.now()}; for (const n of CPK) v[n] = localStorage.getItem(n); if (!JSON.parse(v[CPK[0]] || 'null')?.offers?.length) return false; await tx('readwrite', s => { s.put(v, k); }); return true; };
  return {dias, tirar,
    async diaria(){ const t = tToday(), L = await dias(); if (L.includes(t)) return; if (!await tirar(t)) return; const velhas = [t, ...L].slice(14); if (velhas.length) await tx('readwrite', s => { velhas.forEach(k => s.delete(k)); }); },
    /* antes de voltar guarda o estado de agora, para dar para desfazer */
    async voltar(k){ const v = await tx('readonly', s => s.get(k)); if (!v || !JSON.parse(v[CPK[0]] || 'null')?.offers?.length) throw new Error('cópia vazia'); await tirar(k === tToday() + ' antes' ? k + ' 2' : tToday() + ' antes'); for (const n of CPK) if (v[n] != null) localStorage.setItem(n, v[n]); }};
})();
setTimeout(() => { navigator.storage?.persist?.().catch(() => {}); COPIA.diaria().catch(e => console.warn('cópia automática', e?.message)); }, 8000);
/* ---------- base na nuvem (nuvem/): lê Meta, Leona e Cakto 24 h. Por enquanto só guarda e compara; a tela continua usando as leituras de sempre ---------- */
const NUVEM_URL = ''; // endereço do servidor; vazio = etapa ainda não ligada
const NVK = 'painel-nuvem-v1';  // {on, copia:dia, conf:{dia:{g,gt,v,soAqui,soLa}}}
const NUV = (() => {
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const url = () => (local && localStorage.getItem('painel-nuvem-teste')) || NUVEM_URL;
  let M = jget(NVK) || {}; const salva = () => jset(NVK, M);
  const pede = async (path, body) => {
    if (!url()) throw new Error('a nuvem ainda não foi ligada');
    if (!SEC.panelKey) throw new Error('falta a Chave do painel (aba Leona)');
    const r = await fto(url() + path, {method:body ? 'POST' : 'GET', headers:{'x-painel-key':SEC.panelKey, ...(body ? {'content-type':'application/json'} : {})}, ...(body ? {body:JSON.stringify(body)} : {})});
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status); return j;
  };
  /* cópia fora do computador: ofertas, lançamentos, ajustes e vendas, compactados e sem chaves */
  const gz = async s => { const b = await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(); let o = ''; const u = new Uint8Array(b); for (let i = 0; i < u.length; i += 32768) o += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(o); };
  const un = async s => new Response(new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  const copia = async force => {
    const t = tToday(); if (!force && M.copia === t) return;
    const v = {}; for (const n of CPK) v[n] = localStorage.getItem(n);
    if (!JSON.parse(v[CPK[0]] || 'null')?.offers?.length) return;
    await pede('/copia', {d:t, gz:await gz(JSON.stringify(v))}); M.copia = t; salva();
  };
  const ver = async d => JSON.parse(await un((await pede('/copia?d=' + d)).gz));
  const ligar = async () => {
    const tokens = {}; for (const a of C.accounts) if (SEC.tokens[a.id]) tokens[actId(a).replace(/\D/g, '')] = SEC.tokens[a.id];
    const r = await pede('/ligar', {tokens, leona:SEC.leona || '', caktoId:SEC.caktoId || '', caktoSecret:SEC.caktoSecret || ''});
    M.on = 1; salva(); copia(true).catch(() => {}); return r;
  };
  /* compara só dias fechados: hoje muda a cada minuto e cada lado leu numa hora */
  const compara = async (n = 7) => {
    const t = tToday(), a = addDays(t, -n), b = addDays(t, -1), q = `?de=${a}&ate=${b}`, [R, V] = await Promise.all([pede('/resumo' + q), pede('/vendas' + q)]);
    const out = {g:0, gt:0, dif:[], v:0, soAqui:[], soLa:[], valor:[]}, L = Object.fromEntries(R.gasto.map(x => [x.acc + '|' + x.d, x]));
    for (const ac of C.accounts.filter(x => SEC.tokens[x.id])){ const act = actId(ac), ds = dayList(a, b), H = await IDB.getMany(ds.map(d => act + '|' + d));
      for (const d of ds){ const h = H[act + '|' + d], l = L[act.replace(/\D/g, '') + '|' + d]; if (!h || diaVelho(h, d)) continue; /* aqui ainda não leu o dia inteiro */
        out.gt++; const x = h.rows.reduce((s, r) => s + r.sp, 0); if (l && Math.abs(x - l.sp) < .015) out.g++; else out.dif.push({c:ac.label, d, aqui:x, la:l ? l.sp : null}); } }
    const la = Object.fromEntries([...V.vendas.filter(x => x.o === 'leona').map(x => normSale(x.x, 'api')), ...caktoSales(V.vendas.filter(x => x.o === 'cakto').map(x => x.x), a, b)].filter(s => s && s.d >= a && s.d <= b).map(s => [s.id, s]));
    const aqui = Object.values(SALES).filter(s => (s.o === 'api' || s.o === 'cakto') && s.d >= a && s.d <= b);
    for (const s of aqui){ const o = la[s.id]; if (!o) out.soAqui.push(s.id); else if (Math.abs(o.v - s.v) > .01) out.valor.push(s.id); else out.v++; }
    const ids = new Set(aqui.map(s => s.id)); for (const id in la) if (!ids.has(id)) out.soLa.push(id);
    out.ok = out.gt > 0 && out.g === out.gt && !out.soAqui.length && !out.soLa.length && !out.valor.length;
    (M.conf ||= {})[t] = {ok:out.ok ? 1 : 0}; for (const d of Object.keys(M.conf).sort().slice(0, -30)) delete M.conf[d]; salva(); return out;
  };
  const seguidos = () => { let n = 0; for (const d of Object.keys(M.conf || {}).sort().reverse()){ if (!M.conf[d].ok) break; n++; } return n; };
  return {url, pede, ligar, compara, copia, ver, seguidos, get on(){ return !!(url() && M.on); }, desliga(){ M.on = 0; salva(); },
    async diaria(){ if (!this.on) return; await copia(); if (!M.conf?.[tToday()] && DATA) await compara(); }};
})();
setTimeout(() => NUV.diaria().catch(e => console.warn('nuvem', e?.message)), 45000);
const RECENT_DAYS = 2;          // últimos dias sempre rebuscados (a Meta ainda ajusta os números)
const LIVE_TTL = 45e3;          // hoje: tempo quase real (45s) para bater com a Meta/UTMify
const RECENT_TTL = 3*60e3;      // ontem: reconsulta a cada 3 min
/* dia guardado está bom? Lido antes de o dia acabar = incompleto. Até 3 dias depois a Meta ainda corrige: relê a cada 6 h.
   Antes, com 2 dias ele virava definitivo, mesmo lido pela metade. */
const fimDia = d => Date.parse(d + 'T23:59:59-03:00');
const diaVelho = (h, d) => !h || h.at < fimDia(d) || (h.at < fimDia(d) + 72 * 3600e3 && Date.now() - h.at > 6 * 3600e3);
function dayList(a, b){ const o = []; for (let d = a; d <= b; d = addDays(d, 1)) o.push(d); return o; }
function chunks(days){
  const out = []; let cur = null;
  for (const d of days){
    if (cur && d === addDays(cur.end, 1) && daysBetween(cur.start, d) < 30) cur.end = d;
    else { cur = {start:d, end:d}; out.push(cur); }
  }
  return out;
}
let histNoVideo = false;
const urlDias = (act, c, token, video) => G(act+'/insights', {level:'ad', time_increment:1, time_range:JSON.stringify({since:c.start, until:c.end}), limit:200, fields:[...F_BASE, ...(video ? F_VID : [])].join(',')}, token);
const urlAlcance = (act, r, token) => G(act+'/insights', {level:'ad', time_range:JSON.stringify({since:r.start, until:r.end}), limit:200, fields:'ad_id,reach'}, token);
const urlHora = (act, date, token) => G(act+'/insights', {level:'campaign', time_range:JSON.stringify({since:date, until:date}),
  breakdowns:'hourly_stats_aggregated_by_advertiser_time_zone', fields:'campaign_id,campaign_name,spend,impressions,clicks,inline_link_clicks,outbound_clicks,actions,account_currency', limit:200}, token);
/* dias que precisam ser pedidos de novo à Meta */
function diasPedir(have, act, days, force){
  const t = tToday(), recentFrom = addDays(t, -(RECENT_DAYS-1));
  return days.filter(d => { const h = have[act + '|' + d];
    if (!h) return true;
    if (d >= addDays(t, -7) && h.rows.length && h.rows[0].pu === undefined) return true; /* dia guardado antes de ler as compras da Meta */
    if (d === t) return force || Date.now() - h.at > LIVE_TTL;
    if (d >= recentFrom) return Date.now() - h.at > RECENT_TTL; /* ontem já fechou: nem o clique relê antes de 3 min (dobrava a resposta da Meta) */
    return diaVelho(h, d); });
}
/* adianta as leituras lentas das contas vivas e os contatos. No máximo 1 vez a cada 25 s, e só com a aba na frente. Status das campanhas fica de fora: gasta a cota da conta */
let qtAt = 0;
async function adianta(){
  if (busy || JUNTO || !DATA || document.hidden || Date.now() - qtAt < 25e3) return false; qtAt = Date.now();
  for (const [k, q] of QT) if (Date.now() - q.at >= QT_VALE) QT.delete(k);
  const t = tToday(), r = crRange(), fr = fetchRange(r), q = p => p.catch(() => {}), l = [];
  for (const a of C.accounts){ const token = SEC.tokens[a.id], act = actId(a); if (!act || !token || contaParada(a.id)) continue;
    l.push(q(gall(urlHora(act, t, token), a.label, true)), (async () => {
      const days = dayList(fr.start, fr.end), have = await IDB.getMany(days.map(d => act + '|' + d)).catch(() => ({})), need = diasPedir(have, act, days, true);
      await Promise.all([...(need.includes(t) ? [{start:t, end:t}] : []), ...chunks(need.filter(d => d !== t)).slice(0, 1)].map(c => q(gall(urlDias(act, c, token, !histNoVideo), a.label, true))));
    })());
    if (r.end >= t && daysBetween(r.start, r.end) <= 92) l.push(q(gall(urlAlcance(act, r, token), a.label, true))); }
  if (SEC.leona || SEC.panelKey) for (const p of [{op:'leads', page:1}, ...S.offers.flatMap(o => (o.cx || []).map(x => ({op:'numero', cx:x.id, from:numDesde(x), page:1})))]) if (!jaVeio(qtLeona(p))) l.push(q(guardaQt(qtLeona(p), leona(p))));
  await Promise.all(l); return true;
}
async function loadAccount(acc, fr, r, force, offline, progCb){
  const token = SEC.tokens[acc.id], act = actId(acc);
  const days = dayList(fr.start, fr.end), t = tToday(), recentFrom = addDays(t, -(RECENT_DAYS-1));
  const keys = days.map(d => act + '|' + d);
  const have = await IDB.getMany(keys).catch(() => ({}));
  const need = diasPedir(have, act, days, force);
  if (offline){
    const rows = []; for (const k of keys) if (have[k]) for (const x of have[k].rows) rows.push({...x, acc:acc.id});
    const rk = `reach|${act}|${r.start}|${r.end}`;
    return {at:Date.now(), rows, reach: MEM[rk]?.reach || {}, cached:true, falta:days.some(d => !have[act + '|' + d])};
  }
  const reachP = reachFor(acc, r, act, token, t, recentFrom); /* ao mesmo tempo que os dias: antes esperava eles terminarem */
  /* hoje vai num pedido só dele, ao mesmo tempo que o resto */
  const parts = chunks(need.filter(d => d !== t)), hojeP = need.includes(t) ? le({start:t, end:t}) : null; hojeP?.catch(() => {});
  for (let i = 0; i < parts.length; i++){
    progCb?.(i / (parts.length + 1)); /* só conta o que já chegou */
    await le(parts[i]);
  }
  await hojeP;
  async function le(c){
    setLoad(true); const video = !histNoVideo; /* dois pedidos ao mesmo tempo: cada um tenta de novo sem vídeo */
    let daily;
    try { daily = await gall(urlDias(act, c, token, video), acc.label); }
    catch(e){
      if (e.code!==100 || !video) throw e;
      if (!histNoVideo) warns.push(`${acc.label}: a Meta recusou campos de vídeo (${e.raw}) — carregado sem retenção.`);
      histNoVideo = true; daily = await gall(urlDias(act, c, token, false), acc.label);
    }
    const put = {}; const now = Date.now();
    for (const d of dayList(c.start, c.end)) put[act + '|' + d] = {at:now, rows:[]};
    for (const x of daily){ const row = normRow(x, acc); (put[act + '|' + row.d] ||= {at:now, rows:[]}).rows.push(row); }
    await IDB.putMany(put).catch(() => note('Não deu pra salvar o histórico neste navegador — vai baixar de novo na próxima vez.'));
    Object.assign(have, put);
  }
  const rows = []; for (const k of keys) if (have[k]) for (const x of have[k].rows) rows.push({...x, acc:acc.id});
  // alcance não soma entre dias → pedido separado do período, só para até 92 dias (e guardado na sessão)
  const reach = await reachP;
  progCb?.(1); setLoad(true);
  return {at:Date.now(), rows, reach};
}
async function reachFor(acc, r, act, token, t, recentFrom){
  let reach = {};
  if (daysBetween(r.start, r.end) <= 92){
    const rk = `reach|${act}|${r.start}|${r.end}`;
    const fresh = MEM[rk] && (r.end < recentFrom && MEM[rk].at > fimDia(r.end) || Date.now() - MEM[rk].at < (r.end >= t ? LIVE_TTL : RECENT_TTL));
    if (fresh) reach = MEM[rk].reach;
    else try {
      const tot = await gall(urlAlcance(act, r, token), acc.label);
      reach = Object.fromEntries(tot.map(t=>[t.ad_id, +t.reach||0])); MEM[rk] = {at:Date.now(), reach}; saveMem();
    } catch(e){ warns.push(`${acc.label}: alcance/frequência indisponível agora (${e.message}).`); }
  }
  return reach;
}
/* status atual + miniatura: lote de 50 ids por chamada */
/* catálogo de anúncios da conta (nome, status, campanha, miniatura): 1 listagem paginada por conta,
   no máximo a cada 6h — substitui o antigo ?ids= (descontinuado na v26) e as consultas 1 a 1 */
const CAT_TTL = 60e3; /* status ligado/pausado tem que bater com o Gerenciador: relê a cada sync (~1 min) */
/* nome recém-trocado: leitura que já estava a caminho não traz o antigo de volta */
const REN_AT = {}, renKeep = cid => { const r = REN_AT[cid]; return r && Date.now() - r.at < 120e3 ? r.n : ''; };
/* liga/desliga e orçamento recém-trocados: leitura começada antes da ordem (ou até 15 s depois) não traz o estado antigo de volta */
/* anúncio reprovado ou em análise: ligar não muda isso, a tela não pode dizer "ativo" */
const REVER = ['DISAPPROVED', 'PENDING_REVIEW', 'IN_PROCESS', 'PREAPPROVED', 'WITH_ISSUES', 'PENDING_BILLING_INFO'];
const stNovo = (st, v) => v === 'ACTIVE' && REVER.includes(st) ? st : v;
const FEITO = {}, feito = (id, f, v, ini) => { const k = FEITO[id + f]; return k && ini < k.at + 15e3 && !REVER.includes(v) ? k.v : v; };
/* duas abas abertas (29/12): a que tinha o catálogo antigo gravava por cima e a tela voltava ao orçamento de antes da ordem.
   A ordem que a Meta confirmou fica no registro: vale sobre qualquer leitura anterior a ela. E cada aba fica com a leitura mais nova de cada anúncio */
const lidoEm = A => Math.max(A?.ts || 0, A?.lt || 0);
function juntaOrdens(L){
  const u = {}; for (const x of L || []){ if (!x?.ok || (x.op !== 'status' && x.op !== 'budget')) continue; const k = x.op + x.id, at = Date.parse(x.at); if (at > (u[k]?.at || 0)) u[k] = {at, v:x.a}; }
  let mud = false; const poe = (A, f, o, v) => { if (o && o.at > lidoEm(A) && v !== undefined && A[f] !== v){ A[f] = v; mud = true; } };
  for (const id in ADS){ const A = ADS[id]; if (!A) continue; const c = u['status' + A.cid], s = u['status' + A.sid2], a = u['status' + id], b = u['budget' + A.cid], g = u['budget' + A.sid2];
    poe(A, 'cst', c, c?.v); poe(A, 'sst', s, s?.v); poe(A, 'st', a, a && stNovo(A.st, a.v)); poe(A, 'cb', b, b?.v); poe(A, 'ab', g, g?.v); }
  return mud;
}
const juntaAds = N => { let mud = false; for (const id in N || {}) if (!ADS[id] || lidoEm(N[id]) > lidoEm(ADS[id])){ ADS[id] = N[id]; mud = true; } return mud; };
juntaOrdens(jget('painel-meta-log'));
addEventListener('storage', ev => { if ((ev.key !== AK && ev.key !== 'painel-meta-log') || !ev.newValue) return;
  const a = ev.key === AK && juntaAds(jget(AK)), b = juntaOrdens(jget('painel-meta-log')); if (a || b){ LVV++; if (VIEW) aoVer(redesenha); } });
/* IN_PROCESS = a Meta ainda gravando uma mudança (ex.: orçamento). Não é ligada nem desligada: vale o botão dela lá (status); no anúncio, o que já se sabia.
   Sem isso, subir o orçamento fazia a campanha aparecer desligada (30/12) */
const semPassagem = (o, ant, ad) => o?.effective_status !== 'IN_PROCESS' ? o?.effective_status : o.status === 'PAUSED' ? 'PAUSED' : ad ? ant || 'IN_PROCESS' : o.status || ant || 'IN_PROCESS';
const marca = (op, rs) => { for (const r of rs) if (r.ok && op !== 'rename') FEITO[r.id + (op === 'status' ? 's' : 'b')] = {v:r.after, at:Date.now()}; };
/* conta sem campanha ligada e sem gasto hoje: o status dela é relido a cada 10 min, não a cada clique. Apareceu gasto, volta a ser lida sempre */
const contaParada = id => !Object.values(ADS).some(A => A && A.a === id && isOn(A)) && !(DATA?.rows || []).some(x => x.acc === id && x.d === tToday() && x.sp > 0);
/* guarda o que a Meta respondeu. lidas = campanhas lidas por dentro (null = todas): só nelas a falta de um anúncio quer dizer apagado */
function guardaCat(acc, camps, sets, ads, lidas, now){
  const campMap = {}; for (const c of camps) campMap[c.id] = c;
  const setMap = {}; for (const s of sets) setMap[s.id] = s;
  let temNovo = false;
  for (const o of ads){
    if (!ADS[o.id]?.ts) temNovo = true;
    const k = ckey(o.name), camp = campMap[o.campaign_id] || {}, aset = setMap[o.adset_id] || {};
    ADS[o.id] = {...(ADS[o.id]||{}), n:o.name, k:k.k, l:k.l, a:acc.id, c:renKeep(o.campaign_id) || camp.name || ADS[o.id]?.c || '', o:camp.objective || ADS[o.id]?.o || '',
      st:feito(o.id, 's', semPassagem(o, ADS[o.id]?.st, true), now), ts:now, miss:false,
      cid:camp.id || o.campaign_id, cst:feito(o.campaign_id, 's', semPassagem(camp, ADS[o.id]?.cst) || ADS[o.id]?.cst, now), cb:feito(o.campaign_id, 'b', +camp.daily_budget||0, now), cbl:+camp.lifetime_budget||0,
      sid2:aset.id || o.adset_id, sn2:aset.name || ADS[o.id]?.sn2 || '', px:String(aset.promoted_object?.pixel_id || ADS[o.id]?.px || ''), sst:feito(o.adset_id, 's', semPassagem(aset, ADS[o.id]?.sst) || ADS[o.id]?.sst, now), ab:feito(o.adset_id, 'b', +aset.daily_budget||0, now), abl:+aset.lifetime_budget||0};
  }
  for (const id in ADS){
    const A = ADS[id];
    if (!A || A.a !== acc.id || A.miss || A.ts === now) continue; A.lt = now;
    const cp = campMap[A.cid], dentro = !lidas || lidas.has(A.cid);
    if (cp){ A.c = renKeep(A.cid) || cp.name || A.c; A.cst = feito(A.cid, 's', semPassagem(cp, A.cst), now); A.cb = feito(A.cid, 'b', +cp.daily_budget||0, now); A.cbl = +cp.lifetime_budget||0; }
    else A.cst = 'DELETED'; /* a lista de campanhas veio inteira e esta não está nela: foi apagada, não continua "Ativo" */
    if (cp && !dentro) continue; /* campanha parada: o anúncio fica como estava */
    /* anúncio que a Meta não devolveu = apagado/arquivado (a Meta omite esses por padrão) → desligado, nunca "?" */
    A.st = 'DELETED'; const as = setMap[A.sid2]; A.sst = as ? feito(A.sid2, 's', semPassagem(as, A.sst), now) : 'DELETED';
    A.ts = now;
  }
  return temNovo;
}
const CAMPOS = {camp:'id,name,objective,status,effective_status,daily_budget,lifetime_budget', set:'id,name,status,effective_status,daily_budget,lifetime_budget,campaign_id,promoted_object', ad:'id,name,status,effective_status,campaign_id,adset_id'};
const PARADA = ['PAUSED', 'ARCHIVED', 'DELETED'];
/* quais campanhas ler por dentro: as que não estão paradas, as novas e as que têm anúncio sem status */
function paraLer(accId, camps){
  const tem = new Set(), falta = new Set();
  for (const id in ADS){ const A = ADS[id]; if (A && A.a === accId && !A.miss && A.cid){ tem.add(A.cid); if (!A.st) falta.add(A.cid); } }
  return camps.filter(c => !PARADA.includes(c.effective_status) || tem.size && !tem.has(c.id) || falta.has(c.id)).map(c => c.id);
}
/* Conta travada na Meta (20/12: cartão recusado parou a C2 $new e a tela seguia mostrando tudo ligado). Só afirma o que a Meta diz; código desconhecido não vira aviso */
function situ(x){
  if (!x || x.s === 1) return null;
  if (x.s === 3 || x.s === 8 || (x.s === 2 && x.r === 3)) return {k:'pag', t:'travada por pagamento', m:'A Meta não conseguiu cobrar e os anúncios pararam. Pague para voltar.', pag:true};
  if (x.s === 9) return {k:'prazo', t:'com pagamento pendente', m:'A Meta deu um prazo. Pague antes que os anúncios parem.', pag:true};
  if (x.s === 2) return {k:'des', t:'desativada pela Meta', m:'Os anúncios pararam. Veja o motivo no Gerenciador.'};
  if (x.s === 7) return {k:'ana', t:'em análise na Meta', m:'A Meta está revisando a conta. Veja no Gerenciador.'};
  if (x.s === 100 || x.s === 101) return {k:'fim', t:'encerrada na Meta', m:'Os anúncios pararam. Veja no Gerenciador.'};
  return null;
}
async function lerSitu(acc, act, token){
  const j = await gget(G(act, {fields:'account_status,disable_reason'}, token), acc.label).catch(() => null);
  if (!j?.account_status) return; /* não leu: fica o que já sabia */
  (C.sit ||= {})[acc.id] = {s:+j.account_status, r:+j.disable_reason || 0, at:Date.now()}; saveC();
}
/* avisa quando trava (repete 1 vez por dia enquanto durar) e quando libera. Conta sem campanha ligada não incomoda */
function avisaSitu(acc){
  const x = C.sit?.[acc.id], q = situ(x), av = (C.sitAv ||= {}), k = q ? q.k + '|' + tToday() : '';
  if (q ? av[acc.id] === k || !Object.values(ADS).some(A => A && A.a === acc.id && isOn(A)) : !av[acc.id] || x?.s !== 1) return;
  if (q) av[acc.id] = k; else delete av[acc.id];
  saveC(); window.NT?.push?.(q ? {k:'warn', title:`${esc(acc.label)} ${q.t}`, body:q.m} : {k:'ok', title:`${esc(acc.label)} liberada pela Meta`, body:'A conta voltou ao normal.'});
}
const cobranca = a => { const id = encodeURIComponent(actId(a).replace(/^act_/, '')); return `https://business.facebook.com/billing_hub/accounts/details?asset_id=${id}&payment_account_id=${id}`; };
const gerenciador = a => 'https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=' + encodeURIComponent(actId(a).replace(/^act_/, ''));
const faixaSitu = () => C.accounts.filter(a => accInOffer(a.id) && Object.values(ADS).some(A => A && A.a === a.id && isOn(A))).map(a => [a, situ(C.sit?.[a.id])]).filter(x => x[1])
  .map(([a, q]) => ({k:'sit|' + a.id + '|' + q.k, h:`<b>${esc(a.label)} ${q.t}.</b> ${q.m} <a href="${q.pag ? cobranca(a) : gerenciador(a)}" target="_blank" rel="noopener">${q.pag ? 'Abrir a cobrança' : 'Abrir o Gerenciador'}</a>`}));
/* Leitura leve, a cada clique: a lista de campanhas (1 pedido) e, por dentro, só as de paraLer (2 pedidos a cada 40). Reler a conta inteira toda vez era o que a Meta recusava. */
/* a lista de campanhas (ligada ou não, e o orçamento) vale assim que chega, mesmo que a Meta recuse o resto da leitura (30/12).
   Orçamento diferente do que estava = ele mudou no Gerenciador: fica anotado, para não sugerir outro degrau no mesmo dia. Devolve se algo mudou */
function guardaCamps(acc, camps, now){
  const M = new Map(camps.map(c => [String(c.id), c])), O = C._orcAt ||= {}, era = {}; let mud = false;
  for (const id in ADS){ const A = ADS[id], c = A && A.a === acc.id && A.cid && M.get(String(A.cid)); if (!c) continue;
    const s = feito(A.cid, 's', semPassagem(c, A.cst), now), b = feito(A.cid, 'b', +c.daily_budget || 0, now);
    if (A.cb > 0 && b > 0 && A.cb !== b) era[A.cid] = {de:A.cb, para:b, at:now};
    if (A.cst !== s || A.cb !== b){ mud = true; A.cst = s; A.cb = b; } }
  Object.assign(O, era); for (const k in O) if (now - O[k].at > 8 * 864e5) delete O[k];
  (C._campAt ||= {})[acc.id] = now; return mud;
}
/* 30/12: o Orçamento do feed acompanha o que ele muda no Gerenciador. Só a lista de campanhas, das contas que estão rodando:
   ao voltar para a página ou a cada 3 min com ela na frente, deixando folga na cota para o Atualizar */
let campVez = 0;
async function vivoCamps(voltou){
  if (busy || JUNTO || !DATA || document.hidden || Date.now() - campVez < (voltou ? 30e3 : 175e3)) return; campVez = Date.now(); let mud = false;
  await Promise.all(C.accounts.map(async a => { const k = SEC.tokens[a.id], act = actId(a), now = Date.now(); if (!act || !k || contaParada(a.id) || now - Math.max(C._campAt?.[a.id] || 0, C._catAt?.[a.id] || 0) < 25e3 || !podePedir(act, 12)) return;
    try { const L = await gall(G(act + '/campaigns', {fields:CAMPOS.camp, limit:200}, k), a.label); if (L.length && guardaCamps(a, L, now)) mud = true; } catch(_){} }));
  if (mud){ saveC(); saveAds(); } if (!busy && !JUNTO) window.FE?.verba?.();
}
async function loadAdMeta(acc, ids, force, progCb){
  C._catAt ||= {}; if (C._catV !== 5){ C._catAt = {}; C._catV = 5; } /* v5: lê o pixel de cada conjunto */
  if (!force && Date.now() - (C._catAt[acc.id] || 0) < CAT_TTL){ progCb?.(1); return; }
  if (contaParada(acc.id) && Date.now() - (C._catAt[acc.id] || 0) < 10 * 60e3){ progCb?.(1); return; }
  const token = SEC.tokens[acc.id], act = actId(acc), now = Date.now();
  try {
    if (!podePedir(act, 6)) throw limite(); /* só começa se a leitura inteira couber: pela metade gasta cota e não serve */
    setLoad(true);
    let nCat = 0; const passo = x => { progCb?.(Math.min(1, ++nCat / 4)); setLoad(true); return x; };
    const sitP = lerSitu(acc, act, token).catch(() => {});
    const camps = await gall(G(act+'/campaigns', {fields:CAMPOS.camp, limit:200}, token), acc.label).then(passo);
    if (!camps.length && Object.values(ADS).some(A => A.a === acc.id && A.cid && A.cst && A.cst !== 'DELETED')) throw new Error('a Meta respondeu sem nenhuma campanha; mantive o último estado'); /* resposta vazia não apaga a conta inteira */
    if (camps.length) guardaCamps(acc, camps, now);
    const alvo = paraLer(acc.id, camps), sets = [], ads = [];
    for (let i = 0; i < alvo.length; i += 40){ const filtering = soDe(alvo.slice(i, i + 40));
      const [x, y] = await Promise.all([gall(G(act+'/adsets', {fields:CAMPOS.set, limit:200, filtering}, token), acc.label), gall(G(act+'/ads', {fields:CAMPOS.ad, limit:200, filtering}, token), acc.label)]);
      sets.push(...x); ads.push(...y); }
    passo();
    const temNovo = guardaCat(acc, camps, sets, ads, new Set(alvo), now);
    await sitP; avisaSitu(acc);
    await loadLinks(acc, act, token).then(() => { C._lkErr = ''; }, e => { C._lkErr = acc.label + ': ' + e.message; }); passo(); /* link e foto: falha não bloqueia o resto */
    /* nome dos pixels (ex.: "A Bíblia Oculta") — liga pixel → oferta sem depender do nome da campanha; relê com anúncio novo ou a cada 6 h */
    C._pxAt ||= {};
    if (temNovo || Date.now() - (C._pxAt[acc.id] || 0) > 6 * 3600e3){
      try {
        const pxs = await gall(G(act+'/adspixels', {fields:'id,name,creation_time', limit:100}, token), acc.label);
        for (const p of pxs) PXN[p.id] = {n:p.name || '', t:p.creation_time || ''};
        jset(PXK, PXN); C._pxAt[acc.id] = now;
      } catch(_){ /* sem permissão para ler pixels: segue pelos outros sinais */ }
    }
    C._catAt[acc.id] = now; saveC();
    varreCat(acc).catch(() => {});
  } catch(e){
    const age = C._catAt[acc.id] ? Math.round((Date.now() - C._catAt[acc.id]) / 60e3) : null;
    LEVE.status = Math.max(LEVE.status || 0, age ?? 999);
    if (e.limite && age != null && age < 15){ progCb?.(1); setLoad(true); return; } /* leitura recente: não é problema, só fica dito no aviso do fim */
    const ageMsg = age != null ? ` (dados de ${age} min atrás)` : '';
    warns.push(`${acc.label}: não deu pra ler status/miniaturas — ${e.message}${ageMsg}`);
  }
  progCb?.(1); setLoad(true);
}
/* Passada completa, inclusive campanhas paradas e fotos: 2 vezes por dia, por trás, um pedido de cada vez. Não segura a tela. */
async function varreCat(acc){
  C._varAt ||= {}; const ult = C._varAt[acc.id] || 0; if (Date.now() - ult < 12 * 3600e3) return;
  if (!ult && C._thAt?.[acc.id]){ C._varAt[acc.id] = Date.now() - 6 * 3600e3; return saveC(); } /* a versão anterior já tinha lido a conta inteira */
  const token = SEC.tokens[acc.id], act = actId(acc), now = Date.now(); if (!podePedir(act, 20)) return;
  C._varAt[acc.id] = now - 11 * 3600e3; saveC(); /* se falhar, só tenta de novo daqui a 1 h */
  const ler = (nome, fields, limit) => gall(G(act + '/' + nome, {fields, limit}, token), acc.label);
  const camps = await ler('campaigns', CAMPOS.camp, 200), sets = await ler('adsets', CAMPOS.set, 100), ads = await ler('ads', CAMPOS.ad, 100);
  if (!camps.length || !ads.length) return;
  guardaCat(acc, camps, sets, ads, null, now); saveAds();
  C._varAt[acc.id] = now; saveC(); if (!ult) pinta(); /* navegador novo: mostra as paradas assim que chegam */
  if (podePedir(act, 10)) await loadLinks(acc, act, token, true).then(saveAds);
}
/* source_id de venda que não está em nenhum catálogo: marca como desconhecido (sem chamadas extras à Meta) */
async function resolveUnknown(accs){
  const fr = DATA.fr, now = Date.now();
  const sids = [...new Set(Object.values(SALES).filter(s=>s.d>=fr.start && s.d<=fr.end && s.sid).map(s=>s.sid))];
  sids.filter(id => !ADS[id]).forEach(id => ADS[id] = {miss:true, ts:now});
  saveAds();
}

/* ---------- Leona (via proxy somente leitura) ---------- */
function proxyUrl(){
  if (C.leona.proxy) return C.leona.proxy.replace(/\/$/,'');
  const h = location.hostname;
  return (h==='127.0.0.1' || h==='localhost' || location.protocol==='file:') ? 'http://127.0.0.1:8787/api/leona' : '/api/leona';
}
const qtLeona = p => 'leona?' + new URLSearchParams(p);
async function leona(params, ov){
  const q = !ov && jaVeio(qtLeona(params)); if (q) return q;
  const h = {}, tk = ov?.token ?? SEC.leona, pk = ov?.key ?? SEC.panelKey;
  if (tk) h['x-leona-token'] = tk;
  if (pk) h['x-painel-key'] = pk;
  let r;
  try { r = await fto((ov?.url || proxyUrl()) + '?' + new URLSearchParams(params), {headers:h}); }
  catch(e){ throw new Error('o proxy da Leona não respondeu — rode "node leona-proxy.js" na pasta do painel (ou use Importar vendas)'); }
  const j = await r.json().catch(()=>({error:'resposta inválida do proxy'}));
  if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status);
  return j;
}
function normSale(x, origin){
  const st = String(x.status || x.sale_status || '').trim().toLowerCase();
  if (st && /^(cancel|refund|chargeback|reembols|estorn|devol|recus|fail|void|pend|wait|aguard|unpaid|expir|abert|gerad)/.test(st)) return null;
  const v = +x.amount || 0; if (!(v > 0)) return null;
  const at = x.sold_at || x.at; const dt = new Date(at); if (isNaN(dt)) return null;
  const p = tzParts(dt);
  return {id:String(x.id), v, cur:x.currency||'BRL', at, d:p.date, h:p.hour, m:p.min, w:p.wd, src:x.source||'',
    sid:(x.source_id!=null ? String(x.source_id).trim() : '') || utmAd(x.utm), ln:String(x.lead_number||''), nm:x.customer_name||'', pr:x.product_name||'', o:origin||'api',
    ...(x.product_id ? {pid:String(x.product_id)} : {}), ...(x.bumps ? {bp:x.bumps} : {}),
    ...(!x.source_id && !utmAd(x.utm) && x.utm ? {lk:lkKey(x.utm_campaign, x.utm)} : {})}; /* link que trouxe a venda, quando veio sem o ID do anúncio */
}
/* a fonte respondeu sem nenhuma venda num intervalo que já tinha várias: é falha dela, não cancelamento em massa. Não apaga nada. */
function semSumico(novas, o, a, b){
  if (novas.length) return;
  const n = Object.values(SALES).filter(s => s.o === o && s.d >= a && s.d <= b).length;
  if (n >= 3) throw new Error(`respondeu sem nenhuma venda, e aqui já havia ${n} nesses dias. Mantive as salvas`);
}
/* o que mudou em dias já fechados na última releitura de 45 dias (aparece na Saúde dos dados) */
const VRK = 'painel-varredura-log';
function logVarredura(o, novas, a, b, fechado){
  const ids = new Set(novas.filter(s => s.d < fechado).map(s => s.id)), antes = new Set(Object.values(SALES).filter(s => s.o === o && s.d >= a && s.d <= b && s.d < fechado).map(s => s.id));
  const L = jget(VRK) || {}; L[o] = {at:Date.now(), add:[...ids].filter(x => !antes.has(x)).length, rem:[...antes].filter(x => !ids.has(x)).length}; jset(VRK, L);
}
const SDK = 'painel-criativos-sdone-v1', SWK = 'painel-vendas-varredura', SWC = 'painel-cakto-varredura';
let SDONE = jget(SDK) || {};
const rStartOrRecent = (fr, recentFrom) => fr.start > recentFrom ? fr.start : recentFrom;
async function fetchSales(fr, force, progCb){
  const t = tToday(), recentFrom = addDays(t, -1), forceFrom = rStartOrRecent(fr, recentFrom);
  const key = `leona|${fr.start}|${fr.end}`;
  if (!force && MEM[key] && Date.now() - MEM[key].at < (fr.end >= t ? LIVE_TTL : RECENT_TTL)){ progCb?.(1); return; }
  const miss = dayList(fr.start, fr.end).filter(d => d >= forceFrom || !SDONE[d]);
  if (!miss.length){ progCb?.(1); return; }
  const rs = miss[0], re = miss[miss.length-1];
  const q = {start:addDays(rs,-1), end:addDays(re,1)}; // margem de fuso; filtramos local
  const all = [];
  for (let page=1; page<=200; page++){
    const j = await leona({op:'sales', ...q, page});
    all.push(...j.sales);
    progCb?.(j.has_more ? Math.min(.92, 1 - Math.pow(.72, page)) : 1);
    setLoad(true);
    if (!j.has_more) break;
  }
  const novas = all.map(x => normSale(x, 'api')).filter(s => s && s.d >= rs && s.d <= re);
  semSumico(novas, 'api', rs, re);
  for (const id in SALES){ const s = SALES[id]; if (s.d>=rs && s.d<=re && s.o==='api') delete SALES[id]; }
  novas.forEach(s => { SALES[s.id] = s; });
  saveSales(); MEM[key] = {at:Date.now()}; saveMem();
  for (const d of dayList(rs, re)) if (d < recentFrom) SDONE[d] = 1; jset(SDK, SDONE);
}
/* dia fechado não era relido: venda registrada depois com data antiga (29/11 e 06/12) ou cancelada nunca entrava.
   A cada 6 h relê os dias fechados dos últimos 45, DEPOIS de o clique terminar: na frente dele, segurava a tela.
   Só troca dia fechado: hoje e ontem são do Atualizar, que é mais novo. */
let VRR = false;
async function varreVendas(){
  if (VRR) return; VRR = true;
  const t = tToday(), a = addDays(t, -45), b = addDays(t, -2), vence = k => Date.now() - (+localStorage.getItem(k) || 0) > 6 * 3600e3;
  const foto = o => Object.values(SALES).filter(s => s.o === o && s.d >= a && s.d <= b).map(s => s.id + '|' + s.v + '|' + s.d).sort().join();
  const troca = (o, novas, k) => {
    semSumico(novas, o, a, b); logVarredura(o, novas, a, b, addDays(t, -1)); const antes = foto(o);
    for (const id in SALES){ const s = SALES[id]; if (s.o === o && s.d >= a && s.d <= b) delete SALES[id]; }
    novas.forEach(s => { SALES[s.id] = s; }); saveSales();
    try { localStorage.setItem(k, String(Date.now())); } catch(_){}
    return foto(o) !== antes;
  };
  let mudou = false;
  try {
    if (SEC.leona && vence(SWK)){
      const all = [];
      for (let page = 1; page <= 200; page++){ const j = await leona({op:'sales', start:addDays(a, -1), end:addDays(b, 1), page}); all.push(...j.sales); if (!j.has_more) break; }
      mudou = troca('api', all.map(x => normSale(x, 'api')).filter(s => s && s.d >= a && s.d <= b), SWK);
      for (const d of dayList(a, b)) SDONE[d] = 1; jset(SDK, SDONE);
    }
    if (caktoOn() && vence(SWC)) mudou = troca('cakto', caktoSales((await cakto({op:'sales', start:addDays(a, -1), end:addDays(b, 1)})).sales, a, b), SWC) || mudou;
  } finally { VRR = false; }
  if (mudou) pinta();
}
/* ---------- Cakto (LATAM / LP) via /api/cakto, somente leitura ---------- */
const caktoOn = () => !!(SEC.caktoId && SEC.caktoSecret);
async function cakto(params, ov){
  const h = {'x-cakto-id': ov?.id ?? SEC.caktoId, 'x-cakto-secret': ov?.secret ?? SEC.caktoSecret};
  if (SEC.panelKey) h['x-painel-key'] = SEC.panelKey;
  const base = location.protocol === 'file:' || /^(127\.0\.0\.1|localhost)$/.test(location.hostname) ? 'https://dashboard-seven-lt.vercel.app' : '';
  const r = await fto(base + '/api/cakto?' + new URLSearchParams(params), {headers:h});
  const j = await r.json().catch(()=>({error:'resposta inválida'}));
  if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status);
  return j;
}
/* Compra com order bump: a Cakto devolve um pedido por produto, sem campo que aponte o principal, mas com a mesma cliente
   e o mesmo paidAt. Vira UMA venda da oferta do principal, com o total. Só vale para produto colado nos IDs de uma oferta (mine). */
function joinBumps(list, mine){
  const T = x => Date.parse(x.sold_at) || 0, M = new Map();
  for (const x of list) if (x.offer_type === 'main' && x.buyer && mine(x.product_id)) M.set(x, {...x});
  const out = [];
  for (const x of list){
    if (M.has(x)){ out.push(M.get(x)); continue; }
    let best = null, gap = 120e3;
    if (x.offer_type === 'orderbump' && x.buyer) for (const m of M.keys())
      if (m.buyer === x.buyer && m.currency === x.currency){ const g = Math.abs(T(m) - T(x)); if (g <= gap){ if (!best || g < gap) best = m; gap = g; } }
    if (!best){ out.push(x); continue; }
    const m = M.get(best); m.amount = Math.round((m.amount + x.amount) * 100) / 100; (m.bumps ||= []).push({n:x.product_name, v:x.amount, pid:x.product_id});
  }
  return out;
}
function caktoSales(list, a, b){
  const ids = autoRules().ids;
  return joinBumps(list || [], pid => !!ids[pid]).map(x => {
    const s = normSale(x, 'cakto'); if (!s || s.d < a || s.d > b) return null;
    if (s.cur !== 'BRL'){ const fx = rateFor(s.d) || C.fx.rate; if (!fx) throw new Error('sem cotação do dólar para converter a venda'); s.vo = s.v; s.v = Math.round(s.v * fx * 100) / 100; }
    return s;
  }).filter(Boolean);
}
async function fetchCakto(fr, force){
  if (!caktoOn()) return;
  const t = tToday(), key = `cakto|${fr.start}|${fr.end}`; /* reembolso e venda atrasada de dia antigo: varreVendas */
  if (!force && MEM[key] && Date.now() - MEM[key].at < (fr.end >= t ? LIVE_TTL : RECENT_TTL)) return;
  const j = await cakto({op:'sales', start:addDays(fr.start,-1), end:addDays(fr.end,1)});
  const novas = caktoSales(j.sales, fr.start, fr.end);
  semSumico(novas, 'cakto', fr.start, fr.end);
  for (const id in SALES){ const s = SALES[id]; if (s.o==='cakto' && s.d>=fr.start && s.d<=fr.end) delete SALES[id]; }
  novas.forEach(s => { SALES[s.id] = s; });
  saveSales(); MEM[key] = {at:Date.now()}; saveMem();
}
async function loadLeads(sales, reler){ /* reler: telefones lidos de novo; o que já se sabia só sai quando a resposta chega */
  const todo = [...new Set(sales.map(s=>s.ln).filter(n => n && (!LEADS[n] || reler?.has(n))))];
  const todoNames = [...new Set(sales.filter(s => !s.ln && s.nm && s.nm !== 'Venda manual').map(s => s.nm))];
  let i = 0, j = 0, done = 0, fail = null, dirtySales = false;
  const total = Math.max(1, todo.length + todoNames.length);
  const worker = async () => {
    while (i < todo.length){
      const n = todo[i++];
      try { const r = await leona({op:'lead', number:n}); LEADS[n] = r.found ? {c:r.created_at, a:r.primeiro_anuncio, u:r.ultimo_anuncio, s:r.source_id} : {none:1}; }
      catch(e){ fail = e; if (/token|proxy/i.test(e.message)) { i = todo.length; j = todoNames.length; } }
      done++; if (!busy) setLoad(true, done / total);
    }
    while (j < todoNames.length){
      const nm = todoNames[j++];
      try {
        const r = await leona({op:'findLead', query:nm});
        const nn = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
        const same = (r.customers || []).filter(x => nn(x.name) === nn(nm)), c = same.length === 1 ? same[0] : null; /* nome repetido: não chuta de quem é a venda */
        if (c){
          if (c.phone) LEADS[c.phone] = {c:c.created_at, a:c.primeiro_anuncio, u:c.ultimo_anuncio, s:c.source_id};
          for (const s of sales) if (!s.ln && s.nm === nm){
            if (c.phone) s.ln = c.phone;
            if (!s.sid && c.source_id) s.sid = c.source_id;
            dirtySales = true;
          }
        }
      } catch(e){ fail = e; if (/token|proxy/i.test(e.message)) { j = todoNames.length; } }
      done++; if (!busy) setLoad(true, done / total);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  if (dirtySales) saveSales();
  saveLeads(); if (!busy) setLoad('');
  if (fail && done < total) throw fail;
}

/* ---------- importação CSV/JSON da Leona (plano C) ---------- */
function parseCSV(txt){
  const d = (txt.split('\n')[0].match(/;/g)||[]).length > (txt.split('\n')[0].match(/,/g)||[]).length ? ';' : ',';
  const rows = []; let row = [], cur = '', q = false;
  for (let i=0; i<txt.length; i++){
    const ch = txt[i];
    if (q){ if (ch==='"'){ if (txt[i+1]==='"'){ cur+='"'; i++; } else q = false; } else cur += ch; }
    else if (ch==='"') q = true;
    else if (ch===d){ row.push(cur); cur=''; }
    else if (ch==='\n' || ch==='\r'){ if (ch==='\r' && txt[i+1]==='\n') i++; row.push(cur); rows.push(row); row=[]; cur=''; }
    else cur += ch;
  }
  if (cur || row.length){ row.push(cur); rows.push(row); }
  return rows.filter(r=>r.some(c=>c.trim()));
}
function parseDateBR(s){
  s = String(s||'').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return /[zZ]|[+-]\d{2}:?\d{2}$/.test(s) ? s : s.replace(' ','T') + (s.length>10?'':'T12:00') + '-03:00';
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:[ ,T]+(\d{1,2}):(\d{2}))?/.exec(s); if (!m) return null;
  const y = m[3].length===2 ? '20'+m[3] : m[3];
  return `${y}-${String(m[2]).padStart(2,'0')}-${String(m[1]).padStart(2,'0')}T${String(m[4]||'12').padStart(2,'0')}:${m[5]||'00'}:00-03:00`;
}
function importSales(text, filename){
  let list = [];
  text = String(text).replace(/^\ufeff/, '');
  if (/^PK/.test(text)) throw new Error('é um arquivo do Excel; salve como CSV e suba de novo');
  if (/^\s*[\[{]/.test(text)){
    const j = JSON.parse(text); list = Array.isArray(j) ? j : (j.sales || j.data || []);
  } else {
    const rows = parseCSV(text); const H = rows.shift().map(h=>h.trim().toLowerCase());
    const col = (...rs) => { for (const re of rs){ const i = H.findIndex(h=>re.test(h)); if (i >= 0) return i; } return -1; }; /* o mais certo primeiro */
    const ix = {id:col(/^(id|id da venda|sale.?id|venda id)$/, /^(id do pedido|pedido|n[ºo°.]* ?(do )?pedido|order.?id|transa[cç][aã]o|transaction.?id)$/), v:col(/^(amount|valor|valor total|total|preço|preco)/),
      at:col(/^(pago em|data d[oe] pagamento|paid.?at|sold.?at)/, /sold_?at|data|date|vendid|criado em/), st:col(/^(status|situa[cç][aã]o|status d[oe] pagamento|payment.?status)$/),
      sid:col(/source_?id|an[uú]ncio|ad.?id|id do an/), utm:col(/utm.?content/), uc:col(/utm.?campaign/), src:col(/^(source|origem|fonte)$/), ln:col(/lead|telefone|whats|celular|phone/, /^n[uú]mero$/), nm:col(/cliente|customer|comprador|nome/), pr:col(/produto|product|sorteio/, /^campanha$/), cur:col(/currency|moeda/)};
    if (ix.v<0 || ix.at<0) throw new Error('não encontrei as colunas de valor e data no arquivo');
    const g = (r, k) => ix[k] >= 0 ? r[ix[k]] || '' : '';
    list = rows.map(r => ({id:g(r, 'id'), amount:num(r[ix.v]), sold_at:parseDateBR(r[ix.at]), status:g(r, 'st'), source_id:g(r, 'sid'), utm:g(r, 'utm'), utm_campaign:g(r, 'uc'), source:g(r, 'src'), lead_number:g(r, 'ln'), customer_name:g(r, 'nm'), product_name:g(r, 'pr'), currency:g(r, 'cur') || 'BRL'}));
  }
  let add = 0, upd = 0, ign = 0;
  list.forEach(x => {
    if (!x.id) x.id = 'csv-' + [x.sold_at, x.lead_number, x.amount].join('|');
    const pago = !/^\s*(n[aã]o|sem pag|processa|em an[aá]lise|inv[aá]lid)/i.test(String(x.status || '')), s = pago ? normSale(x, 'csv') : null;
    if (!s || !(s.v>0)){ ign++; if (SALES[x.id]?.o === 'csv') delete SALES[x.id]; return; } /* estava paga e foi devolvida: sai */
    SALES[s.id] ? upd++ : add++; SALES[s.id] = s;
  });
  saveSales();
  return {add, upd, ign};
}

/* ---------- agregação ---------- */
const zero = () => ({sp:0, im:0, cl:0, clt:0, ob:0, lpv:0, ic:0, ld:0, cv:0, v3:0, th:0, p25:0, p50:0, p75:0, p100:0, atW:0, rc:0, sn:0, sv:0, pu:0, sg:0}); /* sg = vendas só prováveis, dentro de sn */
function addM(t, x, brl){
  t.sp+=brl; t.im+=x.im; t.cl+=x.cl; t.clt+=(x.clt||0); t.ob+=(x.ob||0); t.lpv+=(x.lpv||0); t.ic+=(x.ic||0); t.ld+=(x.ld||0); t.cv+=x.cv; t.v3+=x.v3; t.th+=x.th;
  t.p25+=x.p25; t.p50+=x.p50; t.p75+=x.p75; t.p100+=x.p100; t.atW+=x.at*x.v3; t.pu+=(x.pu||0);
}
const addT = (a, b) => { for (const k in b) a[k] += b[k]; return a; };
const toCents = v => Math.round((+v || 0) * 100);
const fromCents = c => Math.round(c) / 100;
function met(t0, fs=1, fv=1){
  const sp = fromCents(toCents(t0.sp * fs)), sv = fromCents(toCents(t0.sv * fv));
  const t = {...t0, sp, sv};
  const leads = t.ld || t.cv;
  return {...t, cpm:t.im?t.sp/t.im*1000:null, ctr:t.im?t.cl/t.im:null, ctrAll:t.im?t.clt/t.im:null, hook:t.im&&t.v3?t.v3/t.im:null, hold:t.im&&t.th?t.th/t.im:null,
    r25:t.v3?t.p25/t.v3:null, r50:t.v3?t.p50/t.v3:null, r75:t.v3?t.p75/t.v3:null, r100:t.v3?t.p100/t.v3:null,
    avgT:t.v3?t.atW/t.v3:null, freq:t.rc?t.im/t.rc:null, cpc:t.cv?t.sp/t.cv:null, c2s:t.cv?t.sn/t.cv:null,
    cplpv:t.lpv?t.sp/t.lpv:null, c2lpv:t.cl?t.lpv/t.cl:null, cpl:leads?t.sp/leads:null, cpic:t.ic?t.sp/t.ic:null, cpcl:t.cl?t.sp/t.cl:null,
    tk:t.sn?t.sv/t.sn:null, lu:fromCents(toCents(sv) - toCents(sp)), roi:t.sp?t.sv/t.sp:null, cpv:t.sn?t.sp/t.sn:null};
}
/* Produto vendido por disparo na base (ID do produto na Leona): a venda chega com o anúncio ANTIGO da cliente.
   Soma no total da oferta, mas não dá crédito a anúncio nenhum. Só conta para um criativo se ele escolher à mão. */
const DISPARO = ['36994']; /* Papai Noel Porta-Rolo (Natal), 12/12 */
const DISP0 = '2026-12-12'; /* 1º disparo: antes disso o mesmo produto foi vendido por anúncio */
/* cliente que chegou até 3 dias antes da compra veio do anúncio, não da lista antiga: a venda é do anúncio dela.
   Menos quem NÓS subimos na Leona para o disparo (lista importada, sem anúncio): essa também acabou de chegar, mas veio do disparo (21/12) */
const dispNovo = s => { const c = LEADS[s.ln]?.c; return !!c && !!s.at && new Date(s.at) - new Date(c) < 3 * 864e5 && !importado(s); };
const temAd = x => /^\d{6,}$/.test(String(x || '').trim());
const importado = s => { const L = LEADS[s.ln]; if (!L?.c || [s.sid, L.u, L.a, L.s].some(temAd)) return false; const t = tzParts(new Date(L.c)); return (lotes()[t.date + ' ' + t.hour + ':' + t.min] || 0) >= LOTE; };
const isDisparo = s => !!s.pid && s.d >= DISP0 && (C.disparo || DISPARO).includes(String(s.pid)) && !dispNovo(s);
function attrib(s){
  if (isDisparo(s)){ const lk = C.links.sale[s.id]; return lk && (!lk.auto || lk.mao) ? linkOf(s, lk) : null; }
  return attribAd(s);
}
/* ligada pelo horário ou pela compra da Meta: é provável, não provada. A tela diz (20/12) */
const provavel = s => { const k = C.links.sale[s.id]; return k?.auto > 1 && !k.mao; };
const crName = s => attrib(s)?.l || (isDisparo(s) ? 'Disparo' : null);
/* em "Todas": dois "ctv 1" de ofertas diferentes são criativos diferentes */
const OFK = '::of:';
const baseK = k => String(k ?? '').split(OFK)[0];
/* Venda ligada depois (contato, horário, Meta ou à mão): qual anúncio DAQUELE criativo. Sem isso a venda contava no criativo e sumia
   da linha da campanha, e o aviso dizia "Escalar" com a tabela em zero (ctv 160, 20/12). Só com prova: anúncio guardado no vínculo,
   na venda ou no contato, do mesmo criativo; ou o criativo tem um anúncio só. Dois ou mais possíveis = fica sem campanha. */
function linkAd(s, lk){
  const L = LEADS[s.ln] || {}, serve = id => id && ADS[id]?.k === lk.k && !ADS[id].miss;
  const id = [lk.ad, s.sid, L.u, L.a, L.s].map(x => String(x || '').trim()).find(serve); if (id) return id;
  let um = null; for (const x in ADS) if (serve(x)){ if (um) return null; um = x; }
  return um;
}
const linkOf = (s, lk) => { const ad = linkAd(s, lk); return {k:lk.k, l:lk.l, acc:ad ? ADS[ad].a || null : null, ad, manual:true}; };
function attribAd(s){
  const lk = C.links.sale[s.id] || (s.sid && C.links.source[s.sid]);
  if (lk) return linkOf(s, lk);
  const aid = adIdOf(s), a = ADS[aid];
  if (a && !a.miss && a.k) return {k:a.k, l:a.l, acc:a.a, ad:aid};
  return null;
}
/* mesma regra do total (saleMine): a tabela e o topo nunca discordam */
let salesIn = (a, b) => { const off = activeOffer(), accs = off && accSetOf(off), main = isMain(off); return Object.values(SALES).filter(s => s.d>=a && s.d<=b && !C.excludedProducts.includes(s.pr) && (!off || saleMine(s, off, accs, main))); };
function sumDays(c, a, b){ const t = zero(); for (const d in c.days) if (d>=a && d<=b) addT(t, c.days[d]); return t; }

/* métricas, recomendação e miniatura do criativo */
function finishC(c, fs, fv){
  const {r} = DATA;
  c.m = met(c.t, fs, fv);
  c.l3 = met(sumDays(c, addDays(r.end,-2), r.end), fs, fv);
  c.p3 = met(sumDays(c, addDays(r.end,-5), addDays(r.end,-3)), fs, fv);
  c.w3 = tres(c);
  c.thumb = Object.keys(c.ads).map(id=>ADS[id]?.th).find(Boolean) || '';
}
function compute(){
  const {r, fr} = DATA; const iof = iofF();
  CIDR = {}; for (const x of DATA.rows) if (x.cid) CIDR[x.ad] = x.cid;
  const toBrl = x => x.cur==='BRL' ? x.sp : x.sp * rateFor(x.d) * iof;
  const cr = {};
  const byOf = {}, rowOf = {}; let split = () => null;
  const getC = (k, l, of) => { const o = split(k, of), key = o ? k + OFK + o.id : k; return cr[key] ||= {key, label:o ? `${l} · ${o.name}` : l, ads:{}, days:{}, t:zero(), sales:[], accs:new Set()}; };
  const AD = {}; /* dias por anúncio: base da conta por campanha/conjunto/anúncio */
  const rows = DATA.rows.filter(x => rowInOffer(x) && passCamp(x.camp));
  if (!activeOffer()){
    rows.forEach(x => { if (!passObj(x.obj)) return; const o = rowOf[x.ad] ||= rowOffer(x) || S.offers.find(f => accSetOf(f).has(x.acc)) || PEND; (byOf[ckey(x.n).k] ||= new Set()).add(o.id); });
    split = (k, of) => of && byOf[k]?.size > 1 ? of : null;
  }
  // totais sem filtro de conta/objetivo (conciliação e ajuste)
  let allSp = 0; rows.forEach(x => { if (x.d>=r.start && x.d<=r.end) allSp += toBrl(x); });
  // ---- fatores por dia para bater com a planilha (lançamentos do painel = verdade) ----
  /* lançamento de uma oferta só ajusta ela mesma: em "Todas" não há ajuste por dia */
  const off0 = activeOffer(), entD = {};
  if (off0) S.entries.forEach(e => { if (e.offerId===off0.id && e.date>=fr.start && e.date<=fr.end) entD[e.date] = e; });
  const spD = {}, svD = {};
  rows.forEach(x => { spD[x.d] = (spD[x.d]||0) + toBrl(x); });
  const dpD = {}; salesIn(fr.start, fr.end).forEach(s => { if (attrib(s)) svD[s.d] = (svD[s.d]||0) + s.v; else if (isDisparo(s)) dpD[s.d] = (dpD[s.d]||0) + s.v; });
  const fsD = {}, fvD = {};
  const today0 = tToday();
  if (C.adjust) for (const d in entD){
    if (d === today0) continue; // dia em andamento: lançamento parcial
    const e = entD[d];
    if (spD[d] > 0 && e.inv > 0) fsD[d] = e.inv / spD[d];
    if (svD[d] > 0 && e.fat > (dpD[d] || 0)) fvD[d] = (e.fat - (dpD[d] || 0)) / svD[d]; /* venda de disparo não vira venda de campanha */
  }
  const kS = d => fsD[d] || 1, kV = d => fvD[d] || 1;
  for (const x of rows){
    if (!passObj(x.obj)) continue;
    const kk = ckey(x.n), brl = toBrl(x) * kS(x.d), c = getC(kk.k, kk.l, rowOf[x.ad]);
    addM(c.days[x.d] ||= zero(), x, brl);
    addM((AD[x.ad] ||= {})[x.d] ||= zero(), x, brl);
    if (x.d>=r.start && x.d<=r.end){
      addM(c.t, x, brl); c.accs.add(x.acc);
      const a = c.ads[x.ad] ||= {ad:x.ad, n:x.n, acc:x.acc, camp:ADS[x.ad]?.c || x.camp, cid:x.cid, set:x.set, obj:x.obj, t:zero(), sales:[]};
      addM(a.t, x, brl);
    }
  }
  for (const c of Object.values(cr)) for (const a of Object.values(c.ads)){ const rc = DATA.reach[a.ad] || 0; a.t.rc = rc; c.t.rc += rc; }
  // vendas
  const allSales = salesIn(fr.start, fr.end); const un = [], man = [], disp = [], noAd = [], prov = []; /* noAd: criativo conhecido, anúncio não. Conta no total e não cabe em nenhuma linha: a tela diz */
  let allSv = 0;
  for (const s of allSales){
    const inP = s.d>=r.start && s.d<=r.end; if (inP) allSv += s.v;
    const at = attrib(s);
    if (!at){ if (inP) (isDisparo(s) ? disp : un).push(s); continue; }
    if (at.manual && inP) man.push(s);
    if (!at.ad && inP) noAd.push(s);
    const pv = provavel(s) ? 1 : 0;
    if (at.ad && ADS[at.ad] && (!passObj(ADS[at.ad].o) || ADS[at.ad].c && !passCamp(ADS[at.ad].c))) continue;
    const sv = s.v * kV(s.d);
    const c = getC(at.k, at.l, byOf[at.k]?.size > 1 ? rowOf[at.ad] || offerForSale(s) : null), dd = c.days[s.d] ||= zero(); dd.sn++; dd.sv += sv; dd.sg += pv;
    if (at.ad){ const da = (AD[at.ad] ||= {})[s.d] ||= zero(); da.sn++; da.sv += sv; da.sg += pv; }
    if (!inP) continue;
    if (pv) prov.push(s);
    c.t.sn++; c.t.sv += sv; c.t.sg += pv; c.sales.push(s);
    if (at.ad){
      const a = c.ads[at.ad] ||= {ad:at.ad, n:ADS[at.ad]?.n||at.ad, acc:at.acc, camp:ADS[at.ad]?.c||'', obj:ADS[at.ad]?.o, t:zero(), sales:[]};
      a.t.sn++; a.t.sv += sv; a.t.sg += pv; a.sales.push(s); if (at.acc) c.accs.add(at.acc);
    }
  }
  // ajuste aos valores lançados (opcional)
  const ent = S.entries.filter(e => (!off0 || e.offerId === off0.id) && e.date >= r.start && e.date <= r.end);
  const pInv = ent.reduce((s,e)=>s+e.inv,0), pFat = ent.reduce((s,e)=>s+e.fat,0);
  const fs = 1, fv = 1; // o ajuste agora é feito dia a dia (fsD/fvD) acima
  // totais "reais" do período: planilha nos dias lançados, Meta/Leona nos dias sem lançamento
  let realInv = 0, realFat = 0, daysPlan = 0, daysAuto = 0;
  const fatD = {}; (r.start >= fr.start && r.end <= fr.end ? allSales : salesIn(r.start, r.end)).forEach(s => { fatD[s.d] = (fatD[s.d] || 0) + s.v; }); /* uma passada só: antes relia todas as vendas a cada dia do período */
  for (const m of medDe(r.start, r.end, off0?.id)) fatD[m.d] = (fatD[m.d] || 0) - m.v;
  for (let d = r.start; d <= r.end; d = addDays(d, 1)){
    /* cada lançamento troca só a parte automática da oferta dele */
    let inv = spD[d] || 0, fat = fatD[d] || 0; const E = ent.filter(e => e.date === d);
    for (const e of E){ const lv = liveDay(e.offerId, d) || {inv:0, fat:0}, par = d === today0 || isPartial(e), di = e.inv - lv.inv, df = e.fat - lv.fat; inv += par ? Math.max(di, 0) : di; fat += par ? Math.max(df, 0) : df; }
    realInv += inv; realFat += fat; E.length ? daysPlan++ : daysAuto++;
  }
  // lista final
  let list = Object.values(cr).filter(c => c.t.im>0 || c.t.sp>0 || c.t.sn>0);
  list.forEach(c => finishC(c, fs, fv));
  return {AD, list, un, man, disp, noAd, prov, allSp, allSv, pInv, pFat, ent:ent.length, fs, fv, realInv, realFat, daysPlan, daysAuto, adjDays:Object.keys(fvD).length + Object.keys(fsD).length};
}

/* ---------- vida do criativo: idade e cansaço (conta em idade.js) ----------
   Usa todo o histórico guardado, não o período da tela, e separa sempre por oferta|criativo. */
const VIDA_DIAS = 120;
let HIS = {key:'', rows:[], ini:{}}, hisBusy = '', VIDAS = {dep:null, m:{}}, TST = {m:null, of:'', r:null};
async function loadHis(key){
  if (hisBusy === key) return; hisBusy = key;
  try {
    const de = DATA.fr.start, days = dayList(addDays(tToday(), -VIDA_DIAS), addDays(de, -1)).reverse(), rows = [], ini = {};
    for (const a of C.accounts.filter(a => actId(a) && SEC.tokens[a.id])){
      const act = actId(a), have = await IDB.getMany(days.map(d => act + '|' + d)).catch(() => ({})); ini[a.id] = de;
      for (const d of days){ const h = have[act + '|' + d]; if (!h) break; ini[a.id] = d; for (const x of h.rows) rows.push({...x, acc:a.id}); } /* parou no primeiro dia que falta: dali para trás não dá para saber */
    }
    HIS = {key, rows, ini};
  } finally { if (hisBusy === key) hisBusy = ''; }
  if (VIEW && document.body.dataset.screen === 'sec-analise') renderAnalise(); else if (VIEW && document.body.dataset.screen === 'sec-resumo') pintaResumo(); /* a parte Testes de Criativos espera o histórico */
}
let LVM = null; /* dentro da tela de Criativos os dados estão trocados: a vida já vem pronta (senão relia o histórico com outra data e apagava o que tinha) */
function vidas(){
  if (LVM) return LVM;
  if (!VIEW || !DATA?.fr || !window.IDADE) return {};
  const t = tToday(), key = [DATA.fr.start, t, ...C.accounts.filter(a => actId(a) && SEC.tokens[a.id]).map(a => a.id)].join('|');
  if (HIS.key !== key){ loadHis(key).catch(e => console.warn('vida', e.message)); return {}; }
  const dep = [DATA.rows, HIS, autoRules(), S.offers, SV, LVV, t, NL.maxSeen]; /* não depende do período da tela: antes relia 120 dias a cada clique */
  if (VIDAS.dep && dep.every((x, i) => x === VIDAS.dep[i])) return VIDAS.m;
  const G = {}, dono = {}, iof = iofF();
  const ofDe = x => dono[x.ad] ??= (rowOffer(x) || S.offers.find(f => accSetOf(f).has(x.acc)))?.id || '';
  for (const x of [...HIS.rows, ...DATA.rows]){
    const of = ofDe(x); if (!of || !(x.sp > 0)) continue;
    const k = ckey(x.n), g = G[of + '|' + k.k] ||= {of, k:k.k, l:k.l, days:{}, ads:new Set(), inteira:true}, d = g.days[x.d] ||= {sp:0, sv:0, sn:0};
    d.sp += x.cur === 'BRL' ? x.sp : x.sp * rateFor(x.d) * iof; g.ads.add(x.ad); d.im = (d.im || 0) + (x.im || 0); d.cl = (d.cl || 0) + (x.cl || 0); d.cv = (d.cv || 0) + (x.cv || 0); d.pu = (d.pu || 0) + (x.pu || 0); if (x.d === HIS.ini[x.acc]) g.inteira = false;
  }
  for (const s of Object.values(SALES)){
    if (s.d > t || C.excludedProducts.includes(s.pr)) continue;
    const at = attrib(s); if (!at) continue;
    const g = G[(dono[at.ad] || offerForSale(s)?.id) + '|' + at.k]; if (!g) continue;
    const d = g.days[s.d] ||= {sp:0, sv:0, sn:0}; d.sn++; d.sv += s.v; (g.vs ||= []).push([s.d, s.h * 60 + (s.m || 0), s.v]);
  }
  const m = {}; for (const k in G){ const g = G[k], v = IDADE.vida(g.days, t, g.inteira); if (v) m[k] = {...v, key:k, of:g.of, k:g.k, l:g.l, on:[...g.ads].some(id => isOn(ADS[id])), days:g.days, vs:g.vs || [], ads:g.ads}; }
  VIDAS = {dep, m}; return m;
}
const vidaDe = c => { const of = activeOffer()?.id || Object.keys(c?.ads || {}).map(id => adOffer(id)?.id).find(Boolean); return of ? vidas()[of + '|' + baseK(c.key)] || null : null; };
const diasTx = v => `${v.n}${v.inteira ? '' : '+'} dia${v.n === 1 && v.inteira ? '' : 's'} rodando`;
const cansados = of => Object.values(vidas()).filter(v => v.on && v.cansa && (!of || v.of === of)).sort((a, b) => b.r7.sp - a.r7.sp);

/* Etiquetas automáticas (Escalar, Cortar, Fadiga, Observar, Aquecendo) saíram em 20/12 a pedido do Rhuan: erravam com campanha religada
   e com venda só provável. Quem decide é ele, pelos números. Ficam só os 3 dias, que aparecem como número. */
function tres(c){
  const t = tToday(), end = c.days[t] || (DATA && DATA.fr && DATA.fr.end >= t) ? t : DATA.r.end;
  return met(sumDays(c, addDays(end, -2), end));
}
function grade(k, v){
  const L = C.limits[k]; if (!L || !ok(v)) return '';
  const pc = ['hook','hold','ctr','c2s'].includes(k), lower = ['cpc','cpv'].includes(k);
  const val = pc ? v*100 : v;
  if (lower) return val<=L[0] ? 'g-good' : val<=L[1] ? 'g-ok' : 'g-bad';
  return val>=L[0] ? 'g-good' : val>=L[1] ? 'g-ok' : 'g-bad';
}

/* ---------- estado de tela ---------- */
let DATA = null, VIEW = null, busy = false, warns = [], errs = [], expanded = new Set(), detailKey = null;
/* ---------- Atualizar: a tela inteira troca de uma vez, quando a barrinha termina ----------
   JUNTO = ele clicou e está esperando: ninguém desenha sozinho no meio. O que chegar fica guardado e entra no desenho do fim. */
let JUNTO = false, LEVE = {}; /* LEVE: o que ficou para trás sem mexer em gasto nem venda. Vai numa linha do aviso do fim, sem alarme */
const pinta = () => { if (JUNTO) return; try { render(); window.renderMain?.(); } catch(_){} };
const pintaResumo = () => { if (!JUNTO) try { window.renderCockpit?.(); } catch(_){} };
let loadOn = false, SILENT = false, manualRef = false, loadProg = null, loadGen = 0;
async function loadCached(){
  const gen = ++loadGen;
  const r = crRange(), fr = fetchRange(r);
  const accs = C.accounts.filter(a => actId(a) && SEC.tokens[a.id]);
  try {
    const cache = await Promise.all(accs.map(a => loadAccount(a, fr, r, false, true)));
    if (gen !== loadGen) return; // descarta resposta obsoleta se o usuário trocou período rápido
    const rows = [], reach = {}; cache.forEach(x => { rows.push(...x.rows); Object.assign(reach, x.reach); });
    DATA = {rows:semIcWpp(rows), reach, r, fr, at: DATA?.at || Date.now(), stale:true};
  } catch(_) { if (gen !== loadGen) return; DATA ||= {rows:[], reach:{}, r, fr, at: Date.now(), stale:true}; }
  render(); try { window.renderMain?.(); } catch(_){}
}
/* alcance não soma entre dias: ao trocar de período usa o do período novo, nunca o do anterior (a frequência saía errada) */
const reachOf = r => Object.assign({}, ...C.accounts.map(a => MEM[`reach|${actId(a)}|${r.start}|${r.end}`]?.reach || {}));
/* calendário: dia antigo que ainda não está guardado neste navegador é baixado sozinho, uma vez. Dia já guardado e o dia de hoje
   continuam mudando só no botão Atualizar. */
let fillN = 0;
async function fillDays(){
  const my = ++fillN, tudo = C.period === 'all', live = () => my === fillN && (tudo ? C.period === 'all' : !!window.perPick?.(C.period)), r = crRange(), from = tudo ? r.start : prevStart(r), last = addDays(tToday(), -RECENT_DAYS), to = r.end < last ? r.end : last;
  if (from > to) return;
  for (let i = 0; busy && activeRefresh && i < 5; i++) await activeRefresh.catch(() => {});
  if (!live()) return;
  const accs = C.accounts.filter(a => actId(a) && SEC.tokens[a.id]), days = dayList(from, to), jobs = [];
  for (const a of accs){ const have = await IDB.getMany(days.map(d => actId(a) + '|' + d)).catch(() => ({})); for (const c of chunks(days.filter(d => diaVelho(have[actId(a) + '|' + d], d)))) jobs.push(() => loadAccount(a, c, r)); }
  const sd = days.filter(d => !SDONE[d]);
  if (sd.length && SEC.leona) jobs.push(() => fetchSales({start:sd[0], end:sd[sd.length - 1]}, false));
  if (!jobs.length || !live()) return;
  if (caktoOn()) jobs.push(() => fetchCakto({start:from, end:to}, false));
  jobs.push(() => fetchFxDaily(from, to));
  let n = 0, bad = 0; const say = () => window.NT?.status?.('dias', 'Buscando os dias escolhidos', '', {loading:true, progress:.08 + .9 * n / jobs.length});
  say();
  await Promise.all(jobs.map(f => f().catch(e => { bad++; console.warn('calendário', e.message); }).then(() => { n++; if (my === fillN) say(); })));
  if (NL.from && NL.from > from && SEC.leona) backfillLeads(from);
  if (my !== fillN) return;
  window.NT?.status?.('dias', bad ? 'Parte dos dias não veio' : 'Dias carregados', bad ? 'Clique em Atualizar para tentar de novo' : '', bad ? {kind:'warn', hold:8000} : {});
  if (live()) await loadCached();
}
function quickPeriod(){ if (window.perPick?.(C.period)) return pickPeriod(); fillN++; window.NT?.drop?.('dias'); try { const r = crRange(); if (DATA && DATA.fr && r.start >= DATA.fr.start && r.end <= DATA.fr.end){ ++loadGen; DATA = {...DATA, r, reach:reachOf(r)}; render(); window.renderMain?.(); return; } } catch(e){} loadCached(); }
function pickPeriod(){
  const r = crRange(), go = () => fillDays().catch(e => console.warn('calendário', e.message));
  if (DATA?.fr && prevStart(r) >= DATA.fr.start && r.end <= DATA.fr.end){ ++loadGen; DATA = {...DATA, r, reach:reachOf(r)}; render(); window.renderMain?.(); return go(); }
  loadCached().then(go);
}
function setLoad(t, pct){ const el = $c('#crLoad'); if (el){ el.classList.remove('on'); } if (SILENT || (!manualRef && (t || !loadOn))) return;
  if (!window.NT?.status) return;
  if (t){
    loadOn = true;
    const p = pct != null ? pct : (loadProg ? loadProg.pct() : .08);
    window.NT.status('sync', 'Atualizando dados', '', {loading:true, progress:p});
  } else if (loadOn){
    loadOn = false; loadProg = null;
    const hard = errs.length > 0 && !DATA?.rows?.length && !Object.keys(SALES).length;
    const falta = [...new Set(LEVE.falta || [])];
    const sub = errs.length ? (errs.length === 1 ? errs[0].join(': ') : 'Não veio: ' + [...new Set(errs.map(([s]) => s))].join(', '))
      : falta.length ? 'Ainda não veio: ' + falta.join(', ')
      : LEVE.status != null ? 'Status das campanhas: ' + (LEVE.status < 1 ? 'lido agora há pouco' : LEVE.status > 900 ? 'ainda não lido' : `de ${LEVE.status} min atrás`) : 'Meta e Leona em dia';
    window.NT.status('sync', hard ? 'Falha ao atualizar' : errs.length ? 'Atualizado em parte' : 'Dados atualizados', sub, {err:hard, progress:1, ...(errs.length && !hard ? {kind:'warn', hold:8000} : {})});
    if (manualRef && !hard) try { (window.NT.dingRef || window.NT.ding)?.(); } catch(_) {}
  } }
function note(t){ warns.push(t); renderAlert(); }

/* conta sem campanha ligada nem gasto hoje não segura o Atualizar: se as outras já responderam, vale o que está guardado dela, desde que tenha todos os dias. Se depois vier gasto, entra na hora */
async function semPrender(p, vivas, guardado, tarde){
  let veio = false; p.then(() => { veio = true; }, () => { veio = true; });
  await Promise.race([p.catch(() => {}), vivas]); if (veio) return p;
  const c = await guardado().catch(() => null); if (veio || !c || c.falta) return p;
  p.then(x => tarde(x, c), () => {}); return c;
}
/* espera as buscas até o limite. A que passar do tempo não prende a tela: fica dita no aviso e aparece no próximo desenho */
async function esperaTudo(l, ms){
  const falta = new Set(l.map(x => x[0]));
  await Promise.race([Promise.all(l.map(([n, p]) => Promise.resolve(p).catch(() => {}).then(() => falta.delete(n)))), sleep(ms)]);
  if (falta.size) LEVE.falta = [...(LEVE.falta || []), ...falta];
}
/* clique leve: venda e gasto seguram a tela; o resto ganha uma folga curta e, se passar dela, entra sozinho logo depois, num desenho só (no máximo dois) */
async function folga(l, ms){
  const falta = new Set(l); await Promise.race([Promise.all(l.map(p => Promise.resolve(p).catch(() => {}).then(() => falta.delete(p)))), sleep(ms)]); return [...falta];
}
async function entraDepois(l, fr){
  const entra = async () => { while (busy) await sleep(150); if (DATA?.fr !== fr) return false; saveAds(); pinta(); try { notifyOfferDeltas(); } catch(_){} renderAlert(); return true; };
  const todos = Promise.allSettled(l); let veio = false; todos.then(() => { veio = true; });
  await Promise.race([todos, sleep(3000)]); if (!await entra()) return; if (!veio){ await todos; if (!await entra()) return; }
  if (porLigar().length && !AUN) await autoUn(); /* contato que chegou agora pode dizer o criativo de uma venda nova */
}
const statusDe = () => JSON.stringify(Object.keys(ADS).map(id => { const A = ADS[id]; return [id, A?.st, A?.cst, A?.sst, A?.cb, A?.ab, A?.c]; }));
const vendasCk = () => Object.keys(SALES).filter(id => SALES[id].o === 'cakto').join();
function seMudou(p, foto, fr, fim){ const era = foto(); p.then(() => { fim?.(); if (foto() !== era) return entraDepois([], fr); }).catch(() => {}); }
/* Cakto sem venda na última semana não segura o clique (levava até 1,4 s para responder "nada"); se vier venda, entra logo depois */
const caktoViva = () => { const de = addDays(tToday(), -7); return Object.values(SALES).some(s => s.o === 'cakto' && s.d >= de); };
let busyAt = 0, activeRefresh = null, PEEK = []; /* PEEK: vendas vistas pelo vigia e ainda fora dos números */
async function refresh(force){
  if (busy && Date.now() - busyAt < 45e3){ pendingRefresh = pendingRefresh || force || 'p'; return activeRefresh; }
  busy = true; busyAt = Date.now(); warns = []; errs = []; LEVE = {}; const t0 = performance.now();
  const junto = JUNTO && force === true; let leadsOk = null;
  const run = (async () => {
  const r = crRange(), fr = fetchRange(r);
  const accs = C.accounts.filter(a => actId(a) && SEC.tokens[a.id]);
  const nAcc = Math.max(1, accs.length);
  /* a barrinha é o que já chegou de cada busca, com o peso de cada uma; só chega ao fim quando a última termina */
  const soma = l => l.reduce((a, b) => a + b, 0) / l.length;
  const prog = { fx:0, sales:0, cakto:0, leads:0, hora:0, liga:0, cat:Array(nAcc).fill(0), meta:Array(nAcc).fill(0), max:junto && loadProg?.max || 0,
    pct(){ const v = .04 * this.fx + .14 * this.sales + .08 * this.cakto + .14 * this.leads + .08 * this.hora + .06 * this.liga + .2 * soma(this.cat) + .26 * soma(this.meta);
      return this.max = Math.min(.99, Math.max(this.max, v)); }
  };
  const chegou = k => { prog[k] = 1; setLoad(true); };
  loadProg = prog;
  // 1) ao abrir, mostra na hora o que já está salvo (no clique a tela fica como está até o fim)
  if (!junto || !DATA) try {
    const cache = await Promise.all(accs.map(a => loadAccount(a, fr, r, false, true)));
    const rows = [], reach = {}; cache.forEach(x => { rows.push(...x.rows); Object.assign(reach, x.reach); });
    if (rows.length || salesIn(fr.start, fr.end).length){ DATA = {rows:semIcWpp(rows), reach, r, fr, at: DATA?.at || Date.now(), stale:true}; render(); }
  } catch(_) {}
  setLoad(true); renderAlert();
  try {
    const fxP = (async () => { await fetchFx(false); await fetchFxDaily(fr.start, fr.end); chegou('fx'); })();
    if (!C.fx.rate) await fxP;
    if (!accs.length) errs.push(['Meta', 'nenhuma conta com ID e token — abra Configurações']);
    else if (!C.fx.rate && accs.length) errs.push(['Câmbio', 'sem cotação USD→BRL — informe em Configurações']);
    const rows = [], reach = {};
    // 2) busca só o que falta (Meta, Leona e câmbio em paralelo; catálogo só bloqueia se vazio)
    const leadsP = Promise.all([fetchNewLeads(prevStart(r)), leNumeros().catch(e => { warns.push('Contatos do número próprio da oferta: ' + e.message); })]).catch(e => { warns.push('Leads da Leona: ' + e.message); LEVE.falta = [...(LEVE.falta || []), 'contatos da Leona']; }).then(() => chegou('leads')); leadsOk = leadsP;
    /* gasto por hora (gráfico do dia e "ontem até agora") vem junto: antes era pedido só depois de a tela mudar */
    const hd = tToday(), dias = [...new Set([hd, addDays(hd, -1), ...(r.start === r.end ? [r.start, addDays(r.start, -1)] : [])])];
    const horaDe = l => Promise.all(l.flatMap(a => dias.map(d => hourRows(a, d, true)))), pa = a => !!DATA && contaParada(a.id);
    if (junto) horaDe(accs.filter(pa)); /* conta parada: é lida, mas ninguém espera por ela */
    const horaP = junto ? horaDe(accs.filter(a => !pa(a))).then(() => chegou('hora')) : null;
    const salesP = fetchSales(fr, force, p => { prog.sales = p; })
      .catch(e => { chegou('sales'); errs.push(['Leona', e.message + (salesIn(fr.start, fr.end).length ? ' — usando vendas já salvas' : '')]); });
    const caktoP = fetchCakto(fr, force).catch(e => { errs.push(['Cakto', e.message]); }).then(() => chegou('cakto'));
    const espCk = !junto || !DATA || caktoViva(), adiP = junto ? Promise.all([salesP, espCk && caktoP]).then(adiantaVinculo).catch(() => {}) : null;
    const catForce = force === true && accs.some(a => !C._catAt?.[a.id] || Date.now() - C._catAt[a.id] > 3 * 60e3);
    const catP = Promise.all(accs.map((a, i) => loadAdMeta(a, null, catForce, p => { prog.cat[i] = p; }).catch(()=>{ prog.cat[i] = 1; setLoad(true); })));
    const parada = accs.map(a => junto && !!DATA && contaParada(a.id));
    const gasto = accs.map((a, i) => loadAccount(a, fr, r, force, false, p => { prog.meta[i] = p; }).catch(async e => { prog.meta[i] = 1; setLoad(true);
      /* conta que falhou sumia do investimento e o lucro parecia maior: usa o último número salvo e avisa */
      const c = await loadAccount(a, fr, r, false, true); if (!c.rows.length) throw e;
      errs.push(e.limite ? ['Gasto da Meta', e.message + '; ficou o último que veio'] : [a.label, e.message + ' — usando o último gasto salvo']); return c; }));
    const vivas = Promise.allSettled(gasto.filter((_, i) => !parada[i])), hojeSp = l => l.reduce((n, x) => n + (x.d === hd ? x.sp : 0), 0);
    const res = await Promise.allSettled(gasto.map((p, i) => !parada[i] || parada.every(Boolean) ? p : semPrender(p, vivas, () => loadAccount(accs[i], fr, r, false, true), async (x, c) => {
      if (hojeSp(x.rows) === hojeSp(c.rows)) return;
      while (busy) await sleep(200); if (DATA?.fr !== fr) return; /* já veio outra atualização */
      DATA.rows = semIcWpp([...DATA.rows.filter(y => y.acc !== accs[i].id), ...x.rows]); VIEW = compute(); pinta(); })));
    res.forEach((x,i) => {
      if (x.status==='fulfilled'){ rows.push(...x.value.rows); Object.assign(reach, x.value.reach); }
      else errs.push([accs[i].label, x.reason?.message || String(x.reason)]);
    });
    rows.forEach(x => { const k = ckey(x.n); ADS[x.ad] = {...(ADS[x.ad]||{}), n:x.n, k:k.k, l:k.l, a:x.acc, cid:ADS[x.ad]?.cid || x.cid, c:ADS[x.ad]?.c || x.camp /* nome de hoje, não o do dia guardado */, o:x.obj, miss:false}; });
    await Promise.all([salesP, fxP, espCk && caktoP]); let tarde = [];
    if (junto){
      if (errs.some(([s]) => s === 'Leona' || s === 'Cakto')) CR.usePeek(); /* a busca falhou: a venda que já foi avisada entra do mesmo jeito */
      tarde = await folga([leadsP, horaP], 250);
    } else {
      if (Object.keys(ADS).length) catP.then(() => { saveAds(); pinta(); }); else await catP;
      leadsP.then(pintaResumo);
    }
    saveAds();
    const ra = crRange(), rf = ra.start >= fr.start && ra.end <= fr.end ? ra : r; /* trocou de período no meio: fica no que ele escolheu */
    DATA = {rows:semIcWpp(rows), reach:rf.start === r.start && rf.end === r.end ? reach : reachOf(rf), r:rf, fr, at:Date.now()};
    resolveUnknown(accs).catch(()=>{});
    errs = [...new Map(errs.map(x => [x.join('|'), x])).values()]; /* o mesmo motivo em 3 contas é um aviso só */
    if (junto){ /* liga as vendas aos anúncios antes de mostrar, para o criativo não mudar depois */
      ART = null; VIEW = lendo(compute);
      await esperaTudo([['vínculo das vendas', adiP.then(autoUn)]], 1500); prog.liga = 1;
      if (tarde.length) entraDepois(tarde, fr).catch(() => {});
      /* status das campanhas e Cakto parada não seguram: chegam por trás, e a tela só é redesenhada se algo mudou desde este desenho */
      seMudou(catP, statusDe, fr, saveAds); if (!espCk) seMudou(caktoP, vendasCk, fr);
      if (!SILENT){ setLoad(true, 1); await sleep(120); } /* a barrinha enche, e aí tudo entra */
    }
  } catch(e){ errs.push(['Erro', e.message]); DATA ||= {rows:[], reach:{}, r, fr, at:Date.now()}; }
  })();
  activeRefresh = run;
  try { await run; } finally { busy = false; activeRefresh = null; }
  if (JUNTO && !junto) return; /* era a atualização da abertura: a do clique vem logo atrás e mostra tudo */
  if (junto){ const q = crRange(); if (DATA.r.start !== q.start || DATA.r.end !== q.end) return refresh(true); } /* foi para um período fora do que veio */
  /* daqui até os avisos é um quadro só: números, barrinha e avisos mudam no mesmo instante */
  if (!junto) AUN = true;
  JUNTO = false;
  try { if (force && !SILENT) window.NF?.arm?.(); } catch(_){}
  render(); try { window.paintNow?.(); window.NF?.play?.(); } catch(e){ console.warn('desenho', e); }
  setLoad(''); window.NT?.segura?.(false);
  /* tudo que subiu na tela é avisado junto: no clique, já; ao abrir, quando os contatos (que chegam por último) entram. Com outra busca andando, é ela que avisa */
  if (junto) avisaTudo(); else Promise.resolve(leadsOk).then(() => { if (!busy) avisaTudo(); });
  setTimeout(() => { if (!junto) autoUn().catch(()=>{}); else if (semContato().length) loadLeads(semContato()).catch(() => {}); try { checkTrack(); } catch(_){} olhaNumeros().catch(() => {}); if (force === true) varreVendas().catch(e => console.warn('releitura de 45 dias', e.message)); if (force !== 'silent') conferir(force === true).catch(e => console.warn('conferência', e.message)); }, 0);
  window.__lastRefreshMs = Math.round(performance.now() - t0);
  if (pendingRefresh){ const f = pendingRefresh === true; pendingRefresh = false; SILENT = false; return refresh(f); }
  const rr = crRange(); if (!DATA || DATA.r.start !== rr.start || DATA.r.end !== rr.end) return refresh(false);
}
let pendingRefresh = false;
/* avisos do que mudou: saem dos MESMOS números da tela (lead é o contato da Leona, não a conversa da Meta, que chega atrasada).
   A base é desta aba: outra aba aberta não pode gastar o aviso desta. Fica salva só para a próxima abertura */
const OSNAP_K = 'painel-offer-snap-v2';
let OFFER_SNAP = (() => { try { return JSON.parse(localStorage.getItem(OSNAP_K) || 'null'); } catch(_){ return null; } })();
function avisaTudo(){
  try { notifyOfferDeltas(); } catch(e){ console.warn('avisos', e); }
  try { const l = CR.salesRecent(); window.NT?.sales(l); window.NT?.repoe?.(l); } catch(e){ console.warn('aviso de venda', e); }
  try { window.NT?.errors(errs, manualRef); } catch(_){}
}
function hojeDaOferta(off, t){
  const iof = iofF(), accs = accSetOf(off), main = isMain(off), o = {sp:0, cl:0, ic:0, cv:leadsFor(t, t, off).length, sn:0, sa:0, sv:0};
  for (const x of DATA.rows){ if (x.d !== t || !rowDe(x, off)) continue;
    o.sp += x.cur === 'BRL' ? x.sp : x.sp * rateFor(x.d) * iof; o.cl += x.cl || 0; o.ic += x.ic || 0; }
  for (const s of Object.values(SALES)) if (s.d === t && !C.excludedProducts.includes(s.pr) && saleMine(s, off, accs, main)){ o.sn++; o.sv += s.v || 0; if (s.o !== 'manual') o.sa++; }
  return o;
}
function notifyOfferDeltas(){
  if (!DATA?.rows || typeof S === 'undefined' || !Array.isArray(S.offers)) return;
  const t = tToday(), cur = lendo(() => Object.fromEntries(S.offers.map(o => [o.id, hojeDaOferta(o, t)]))), same = OFFER_SNAP?.day === t;
  /* alguma fonte falhou: número menor é falta de dado, não vira base (senão a volta dele seria avisada como novidade) */
  if (same && errs.length) for (const id in cur){ const p = OFFER_SNAP.byOffer?.[id]; if (p) for (const k in cur[id]) cur[id][k] = Math.max(cur[id][k], p[k] || 0); }
  if (OFFER_SNAP && window.NT?.push){
    const rs = v => 'R$ ' + v.toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2});
    for (const off of S.offers){
      const p = (same && OFFER_SNAP.byOffer?.[off.id]) || {}, c = cur[off.id], d = k => c[k] - (p[k] || 0); /* dia novo ou oferta nova: conta desde zero */
      const push = (k, title, body = '') => window.NT.push({k, title, body, plain:body.replace(/<[^>]+>/g, '') || title, offer:offTag(off)}, {quiet:true});
      /* o último fica em cima: lead, clique, checkout, gasto. Venda não entra aqui: cada uma avisa uma vez só, quando cai ("Venda aprovada!") */
      if (d('sp') >= 0.01) push('spend', `Investido +${rs(d('sp'))}`);
      for (const [k, ic, nome] of [['ic', 'ic', 'Checkouts'], ['cl', 'click', 'Cliques'], ['cv', 'lead', 'Leads']]) if (Math.round(d(k)) >= 1) push(ic, `${nome} +${Math.round(d(k))}`);
    }
  }
  OFFER_SNAP = {day:t, byOffer:cur};
  try { localStorage.setItem(OSNAP_K, JSON.stringify(OFFER_SNAP)); } catch(_){}
}

/* ---------- render ---------- */
function shell(){
  const v = $c('#vCriativos');
  const pb = document.getElementById('perBar');
  if (pb && v.contains(pb)) document.getElementById('tabs')?.prepend(pb);
  v.innerHTML = `
  <div class="top">
    <div class="chips" id="crAccChips"></div>
    <div class="top-r">
      <div class="seg" id="crPerSeg"></div>
      <button class="ico-b cr-cfg-b" id="crCfgBtn" title="Contas, Leona, câmbio e regras"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>Configurações</button>
    </div>
  </div>
  <div class="cr-custom" id="crCustom"><input type="date" id="crCs" aria-label="Início"><span class="ter">→</span><input type="date" id="crCe" aria-label="Fim"></div>
  <div class="cr-load" id="crLoad"><i class="spin"></i><span></span></div>
  <div class="cr-alert" id="crAlert"></div>
  <div class="kpis" id="crKpis"></div>
  <div class="stats" id="crStrip"></div>
  <div class="ut">
    <div class="ut-tabs" id="crLevel"></div>
    <div class="ut-box">
      <div class="ut-tool">
        <div class="seg cr-pre" id="crPreset"></div><div class="cols-w"><button class="ut-ib" id="crColsBtn" title="Personalizar colunas"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16M15 4v16"/></svg></button><div class="cols-box" id="crColsBox"></div></div>
        <div class="tgf" id="crTagF"></div>
        <div class="cx-sp"></div>
        <label class="ut-f in"><span id="crQLbl">Buscar</span><input id="crQ" placeholder="Filtrar por nome" autocomplete="off"></label>
        <label class="ut-f in"><span id="crStaLbl">Status</span><select id="crStaSel"></select></label>
        <label class="ut-f in"><span>Produto</span><select id="crProdSel"></select></label>
        <button class="ut-ib" id="crCsvBtn" type="button" title="Exportar tabela em CSV"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/></svg></button>
      </div>
      <div class="cr-notas" id="crNotas"><span class="cn-l">Fora das linhas</span><button type="button" class="cn cn-w" id="crUnBadge"></button><span class="cn-g" id="crDisp"></span><span class="cn cn-e" id="crProva"></span></div>
      <div class="cr-bulk" id="crBulk"></div>
      <div class="mgr-tw" id="crTable"></div>
      <div class="cr-legend"><span id="crCount" class="ter"></span><span id="crAdjNote" class="ter"></span></div>
    </div>
  </div>
  <details class="card cx-more" id="crConcW"><summary><span>Conferência com a planilha</span><span class="ter" id="crConcSum"></span></summary>
    <div class="conc" id="crConc"></div>
    <label class="cr-tog" style="margin-top:10px" title="Distribui o gasto e o faturamento lançados na planilha entre os criativos, dia a dia, proporcional ao que foi rastreado"><input type="checkbox" id="crAdj"> Ajustar tabela à planilha (dias já fechados)</label></details>
  <details class="card cx-more" id="crManW"><summary><span>Vendas Manuais</span><span class="ter" id="crManSum"></span></summary><div id="crMan"></div></details>
  <details class="card cx-more" id="crUnW"><summary><span>Vendas não trackeadas</span><span class="ter" id="crUnSum"></span></summary><div id="crUn"></div></details>
  <details class="card cx-more" id="crHeatW"><summary><span>Vendas por dia da semana × hora</span></summary><div id="crHeat"></div></details>`;
  const conf = document.getElementById('vConf');
  if (conf && !document.getElementById('crSaude')) conf.insertAdjacentHTML('afterbegin', '<div class="card sd" id="crSaude"></div>');
  renderSaude();
  if (conf) ['#crConcW', '#crManW', '#crUnW', '#crHeatW'].forEach(id => { const el = $c(id); if (el) conf.appendChild(el); });
  wire();
  const ch = (id, fn) => $c(id).addEventListener('change', e => { fn(e.target.value); saveC(); VIEW && renderTable(); });
  ch('#crStaSel', v => C.status = v); ch('#crProdSel', v => C.product = v);
  $c('#crPerSeg').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; C.period = b.dataset.p; saveC(); if (C.period==='custom' && !(C.custom.start && C.custom.end)) return render(); quickPeriod(); });
  $c('#crAccChips').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; toggleAcc(b.dataset.a); saveC(); $c('#crAccChips').querySelectorAll('[data-a]').forEach(x => x.classList.toggle('on', x.dataset.a === 'all' ? accSel() === 'all' : accChipOn(x.dataset.a))); VIEW && renderTable(); });
  let qt; $c('#crQ').addEventListener('input', e => { C.q = e.target.value; clearTimeout(qt); qt = setTimeout(() => { VIEW && renderTable(); }, 150); });
  $c('#crUnBadge').addEventListener('click', () => openUntrackedModal());
  ['#crConcW', '#crUnW'].forEach(id => { const d = $c(id); if (d) d.open = true; });
}
const offerAccIds = () => C.accounts.filter(a => accInOffer(a.id)).map(a => a.id);
/* conta marcada que não é da oferta aberta (C2 marcada e Latam aberta) não filtra nada: antes a lista ficava vazia */
const accSel = () => { if (C.account === 'all' || C.account === 'none') return C.account; const l = [].concat(C.account); return offerAccIds().some(id => l.includes(id)) ? l : 'all'; };
const accOn = (id, sel = accSel()) => sel === 'all' ? true : sel === 'none' ? false : sel.includes(id);
const accChipOn = id => accSel() !== 'all' && accOn(id);
const toggleAcc = a => {
  const ids = offerAccIds();
  if (a === 'all'){ C.account = C.account === 'all' ? 'none' : 'all'; return; }
  let sel = (C.account === 'all' || C.account === 'none') ? [] : Array.isArray(C.account) ? [...C.account] : [C.account];
  const i = sel.indexOf(a);
  if (i >= 0) sel.splice(i, 1); else sel.push(a);
  sel = sel.filter(x => ids.includes(x));
  C.account = !sel.length ? 'none' : sel.length >= ids.length ? 'all' : sel;
};
const optHTML = (items, cur, pre) => items.map(([k,l]) => `<option value="${esc(k)}" ${cur===k?'selected':''}>${esc(pre && k==='all' ? pre : l)}</option>`).join('');
const ago = t => { const m = Math.round((Date.now()-t)/60000); return m < 1 ? 'agora' : m < 60 ? `há ${m} min` : hhmm(new Date(t)); };
function segHTML(items, cur, attr){ return items.map(([k,l]) => `<button class="${cur===k?'on':''}" data-${attr}="${k}">${esc(l)}</button>`).join(''); }

/* Vendas recentes sem anúncio: tenta vincular pelo anúncio registrado no contato da Leona;
   se não achar, avisa uma vez com atalho para a tela de vincular. Nunca chuta anúncio. */
const UNK = 'painel-unwarn-v1';
/* Atribuição pelo horário (fallback do autoUn): quando a Leona não guardou o anúncio do contato,
   busca na Meta os cliques/conversas por anúncio hora a hora (fuso da conta) no dia em que o contato chegou.
   Janela: a hora da chegada e a anterior. Só devolve "one" se UM único anúncio teve clique/conversa nela;
   com 2+ devolve só os candidatos (nunca chuta). */
const HRM = {};
/* o fuso da conta não muda: lido uma vez só e guardado */
async function fusoDe(acc){
  const act = actId(acc), k = 'tz|' + act; C.tz ||= {};
  if (!C.tz[act]){ const z = (await gget(G(act, {fields:'timezone_name'}, SEC.tokens[acc.id]), acc.label).catch(() => ({}))).timezone_name; if (z){ C.tz[act] = z; saveC(); } }
  return HRM[k] = C.tz[act] || '';
}
const hrParts = (iso, tz) => { const o = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone:tz, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', hourCycle:'h23'}).formatToParts(new Date(iso)).map(p => [p.type, p.value])); return {d:`${o.year}-${o.month}-${o.day}`, h:+o.hour}; };
async function hourAds(acc, day){
  const act = actId(acc), token = SEC.tokens[acc.id], k = act + '|' + day;
  if (HRM[k] && Date.now() - HRM[k].at < 10 * 60e3) return HRM[k].v;
  const rows = await gall(G(act + '/insights', {level:'ad', time_range:JSON.stringify({since:day, until:day}), breakdowns:'hourly_stats_aggregated_by_advertiser_time_zone', fields:'ad_id,inline_link_clicks,actions', limit:500}, token), acc.label);
  const v = rows.map(x => ({ad:x.ad_id, h:parseInt(x.hourly_stats_aggregated_by_advertiser_time_zone, 10), n:Math.max(+x.inline_link_clicks || 0, av(x.actions, 'link_click')) + av(x.actions, CONV)}));
  HRM[k] = {at:Date.now(), v}; return v;
}
/* anúncio que com certeza é de outra oferta: a venda de uma nunca vai para o criativo da outra (cada uma tem o seu número de WhatsApp) */
const deOutra = (id, so) => { if (!so) return false; const o = adOffer(id), d = o === PEND ? null : o || S.offers.find(f => accSetOf(f).has(ADS[id]?.a)); return !!d && d.id !== so.id; };
async function adByHour(L, old, so){ /* old = ele pediu (registrar venda / Tentar trackear): vale também para contato antigo, pelo dia em que chegou */
  if (!L || L.none || !L.c) return null;
  if (leadAds(L).length) return null; /* a Leona deu um anúncio que não está nas contas ligadas: não é dos nossos, não adivinha outro (20/12) */
  const hit = new Set(); let gap = false; /* gap = conta que não respondeu ou anúncio desconhecido na hora: não dá para dizer "único" */
  let velho = false;
  const porConta = await Promise.all(C.accounts.filter(a => actId(a) && SEC.tokens[a.id]).map(async acc => {
    const act = actId(acc);
    await fusoDe(acc);
    const {d, h} = hrParts(L.c, HRM['tz|' + act] || 'America/Sao_Paulo');
    if (!old && d < addDays(tToday(), -3)){ velho = true; return []; } // contato antigo (voltou depois): sozinho, o horário não diz nada
    const falha = () => { gap = true; return []; }, rows = (await hourAds(acc, d).catch(falha)).filter(r => r.h === h || r.h === h - 1);
    if (h === 0) rows.push(...(await hourAds(acc, addDays(d, -1)).catch(falha)).filter(r => r.h === 23)); /* chegou depois da meia-noite: a hora anterior é a última de ontem */
    return rows;
  }));
  if (velho) return null;
  for (const r of porConta.flat()){ if (!(r.n > 0)) continue;
    const A = ADS[r.ad]; if (!A?.k || A.miss){ gap = true; continue; }
    if (!A.site && !(so && deOutra(r.ad, so))) hit.add(r.ad); } /* anúncio que leva para site não abre conversa */
  const ids = [...hit];
  const cands = [...new Map(ids.map(id => [ADS[id].k, ADS[id].l])).values()]; /* o mesmo criativo em 2 campanhas conta 1 vez */
  return {one: cands.length === 1 && !gap ? ids[0] : null, ad: ids.length === 1 && !gap ? ids[0] : null, cands};
}
/* Anúncio de site NO AR que não dá para rastrear: link sem {{ad.id}} e sem endereço só dele. Avisa uma vez por anúncio. */
const NTK = 'painel-semrastreio-v1';
function checkTrack(){
  if (!window.NT?.push) return;
  const uso = {}; for (const id in ADS) if (ADS[id]?.st !== 'DELETED') for (const k of ADS[id]?.lks || []) uso[k] = (uso[k] || 0) + 1;
  const seen = jget(NTK) || {}, bad = [];
  for (const id in ADS){ const A = ADS[id]; if (!A || A.miss || !A.site || A.hasId || !isOn(A) || seen[id]) continue;
    if ((A.lks || []).some(k => uso[k] === 1)) continue; bad.push(A); seen[id] = Date.now(); }
  if (!bad.length) return;
  jset(NTK, seen);
  NT.push({k:'warn', title:`${bad.length} anúncio${bad.length > 1 ? 's' : ''} sem rastreio`, body:`<b>${bad.slice(0, 6).map(A => esc(A.n)).join(', ')}${bad.length > 6 ? '…' : ''}</b> · o link não leva o ID do anúncio. A venda vai aparecer sem criativo. Corrigir em Parâmetros de URL: <code>utm_content={{ad.name}}|{{ad.id}}</code>`, plain:'Anúncio no ar sem rastreio de venda'});
}
/* anúncios do contato: só números. Sem anúncio, a Leona grava o texto "{source_id}" no campo, que não é um anúncio */
const leadAds = L => L && !L.none ? [L.u, L.a, L.s].map(x => String(x || '').trim()).filter(x => /^\d{6,}$/.test(x)) : [];
const REL = new Map(); /* contato -> última reconsulta. O anúncio às vezes entra na Leona horas depois da venda: procura de novo a cada Atualizar (no máximo 1 vez a cada 5 min) */
const relOk = n => { if (Date.now() - (REL.get(n) || 0) < 5 * 60e3) return false; REL.set(n, Date.now()); return true; };
/* Criativo de uma cliente pelo TELEFONE: anúncio guardado no contato da Leona e, se não houver, o horário em que ela chegou */
async function creativeOf(phone, so){
  const n = String(phone || '').replace(/\D/g, ''); if (n.length < 8) return {how:'nada', cands:[]};
  delete LEADS[n]; await loadLeads([{ln:n}]);
  const L = LEADS[n], ids = leadAds(L);
  const id = ids.find(x => ADS[x]?.k && !ADS[x].miss && !(so && deOutra(x, so)));
  if (id) return {k:ADS[id].k, l:ADS[id].l, sid:String(id), how:'contato', cands:[]};
  if (ids.length) return {sid:String(ids[0]), how:'contato', cands:[]}; /* tem anúncio, mas ele não está nas contas ligadas */
  const h = await adByHour(L, true, so).catch(() => null);
  if (h?.one) return {k:ADS[h.one].k, l:ADS[h.one].l, how:'horario', ad:h.one, cands:[]};
  return {how:'nada', cands:h?.cands || []};
}
/* 3º caminho (depois do contato e do horário): compras que a Meta dá a cada anúncio no dia da venda, pelo ID do anúncio.
   Tira as vendas já ligadas a cada criativo; se só UM criativo da mesma oferta ficar com compra sobrando, a venda é dele.
   Com candidatos do horário, só vale se ele estiver entre eles. Dois ou mais = não chuta. */
function adByMeta(s, cands){
  const so = saleOffer(s); if (!so || !DATA?.rows) return null;
  const accs = accSetOf(so), pu = {}, lab = {};
  for (const x of DATA.rows){ if (x.d !== s.d || !(x.pu > 0)) continue; const A = ADS[x.ad]; if (!A?.k || A.miss || !rowMine(x, so, accs)) continue;
    pu[A.k] = (pu[A.k] || 0) + x.pu; lab[A.k] = A.l; }
  if (!Object.keys(pu).length) return null;
  for (const id in SALES){ const o = SALES[id]; if (o.d !== s.d || o.id === s.id || C.excludedProducts.includes(o.pr) || saleOffer(o)?.id !== so.id) continue;
    const a = attrib(o); if (a?.k && pu[a.k]) pu[a.k]--; }
  /* venda reenviada conta na Meta no dia do ENVIO, não no da venda: sem tirar, sobraria compra num criativo que não vendeu nesse dia */
  const zv = jget(ZK)?.v || {}; for (const id in zv){ const k = C.links.sale[id]?.k; if (zv[id] > 0 && k && pu[k] && SALES[id]?.d !== s.d && tzParts(new Date(zv[id])).date === s.d) pu[k]--; }
  let ks = Object.keys(pu).filter(k => pu[k] > 0);
  if (cands.length) ks = ks.filter(k => cands.includes(lab[k]));
  return ks.length === 1 ? {k:ks[0], l:lab[ks[0]]} : null;
}
/* aviso de decisão só com a conta fechada: AUN = ainda ligando vendas aos anúncios */
let AUN = false;
async function autoUn(){
  AUN = true;
  try { guardaAd(); await autoUn1(); } finally { AUN = false; if (!JUNTO) try { window.renderMain?.(); } catch(_){} zapEnvia().catch(() => {}); }
}
/* guarda no vínculo o anúncio já provado, para não depender do contato continuar salvo */
function guardaAd(){
  let n = 0; for (const id in C.links.sale){ const lk = C.links.sale[id], s = SALES[id]; if (!s || !lk?.k || lk.ad) continue; const ad = linkAd(s, lk); if (ad){ lk.ad = ad; n++; } }
  if (n) saveC(); return n;
}
/* venda ligada pelo horário ou pela Meta: se o anúncio do contato aparecer depois, ele manda */
const porDica = s => C.links.sale[s.id]?.auto > 1;
/* venda de disparo sem o contato guardado: busca uma vez, para saber se a cliente é antiga ou acabou de chegar */
const semContato = () => { const far = addDays(tToday(), -30); return Object.values(SALES).filter(s => s.ln && !LEADS[s.ln] && (isDisparo(s) ? s.d >= far : s.o === 'api' && s.pid && s.d >= addDays(tToday(), -13))); }; /* a recente que já trouxe o anúncio também: é assim que um disparo fora da lista aparece na Saúde */
/* no clique só segura a tela o contato que pode mudar o criativo ou o disparo. A venda que já veio com anúncio não depende dele: é lido depois, por trás */
const semContatoJa = () => semContato().filter(s => !JUNTO || isDisparo(s) || !attrib(s));
const porLigar = () => { const from = addDays(tToday(), -2), far = addDays(tToday(), -30);
  return [...new Set([...(VIEW?.un || []), ...Object.values(SALES).filter(s => (s.o === 'api' || s.o === 'manual' || s.o === 'cakto') && !C.excludedProducts.includes(s.pr) && !isDisparo(s) && (!attrib(s) || porDica(s)))])].filter(s => s.d >= (s.ln ? far : from)); };
/* venda à mão sem telefone: procurar pelo nome é a busca mais lenta da Leona (27/12: de 5 a 15 s, em todo clique, por 3 vendas "Semcomprovante"). No máximo 1 vez a cada 10 min por venda, e nunca por nome que não é de gente */
const NMR = new Map(), nomeOk = s => { if (/^sem ?comprovante|^venda manual/i.test(s.nm || '') || Date.now() - (NMR.get(s.id) || 0) < 10 * 60e3) return false; NMR.set(s.id, Date.now()); return true; };
const releContatos = rec => loadLeads(rec.filter(s => s.ln || nomeOk(s)), new Set(rec.filter(s => s.ln && !leadAds(LEADS[s.ln]).length && relOk(s.ln)).map(s => s.ln))).catch(() => {});
/* no clique: lê os contatos e o gasto por hora que autoUn1 vai usar enquanto a Meta ainda responde. Só lê, quem decide é autoUn1 */
async function adiantaVinculo(){
  const rec = porLigar(), from = addDays(tToday(), -2); if (!rec.length && !semContatoJa().length) return;
  await loadLeads(semContatoJa()).catch(() => {}); await releContatos(rec);
  await Promise.all(rec.filter(s => s.d >= from && !porDica(s) && !leadAds(LEADS[s.ln]).length && !/^\d{6,}$/.test(String(s.sid || ''))).map(s => adByHour(LEADS[s.ln]).catch(() => null)));
}
async function autoUn1(){
  if (!VIEW) return;
  const from = addDays(tToday(), -2);
  /* o anúncio do contato chega atrasado na Leona (1ª mensagem sem descriptografar): por 30 dias a venda continua procurando por ele.
     Horário e compras da Meta seguem só nos últimos 3 dias. */
  /* últimos 3 dias, e não só o período aberto na tela: venda da noite anterior também ganha criativo */
  const semC = semContatoJa();
  if (semC.length){ const era = new Set(semC.filter(isDisparo)); await loadLeads(semC).catch(()=>{}); if (semC.some(s => era.has(s) !== isDisparo(s) || LEADS[s.ln]?.c)){ VIEW = compute(); pinta(); } }
  const rec = porLigar();
  if (!rec.length) return;
  await releContatos(rec);
  let seen = jget(UNK) || {}, changed = false;
  const auto = [], warn = [], hour = [], meta = [];
  for (const s of rec){
    const L = LEADS[s.ln], so = saleOffer(s);
    const deFora = x => /^\d{6,}$/.test(String(x || '').trim()) && !ADS[String(x).trim()];
    /* a venda, ou o último clique da cliente, é de um anúncio que não é nosso: um anúncio nosso mais antigo não leva o crédito (20/12) */
    const id = L && !L.none && !deFora(s.sid) && !deFora(leadAds(L)[0]) ? leadAds(L).find(x => ADS[x]?.k && !ADS[x].miss && !deOutra(x, so)) : null;
    if (id){ C.links.sale[s.id] = {k:ADS[id].k, l:ADS[id].l, ad:id, auto:1}; auto.push([s, ADS[id].l]); changed = true; continue; }
    // contato sem anúncio na Leona (ex.: 1ª mensagem chegou sem descriptografar) → cruza o horário com a Meta
    const fora = leadAds(L).length || /^\d{6,}$/.test(String(s.sid || '')); /* tem anúncio, só que de fora das contas ligadas: nunca adivinha */
    if (porDica(s)){ if (fora && !C.links.sale[s.id].mao){ delete C.links.sale[s.id]; changed = true; } continue; } /* palpite antigo que contraria o anúncio do contato */
    if (s.d < from) continue;
    const h = fora ? null : await adByHour(L, false, so).catch(() => null);
    if (h?.one){ C.links.sale[s.id] = {k:ADS[h.one].k, l:ADS[h.one].l, ad:h.ad, auto:2}; hour.push([s, ADS[h.one].l]); changed = true; continue; }
    const mt = fora ? null : adByMeta(s, h?.cands || []);
    if (mt){ C.links.sale[s.id] = {k:mt.k, l:mt.l, auto:3}; meta.push([s, mt.l]); changed = true; }
    else if (!seen[s.id]){ seen[s.id] = Date.now(); warn.push([s, h?.cands || []]); }
  }
  if (changed){ saveC(); VIEW = compute(); pinta(); }
  jset(UNK, seen);
  if (!window.NT?.push) return;
  auto.forEach(([s, l]) => NT.push({k:'ok', offer:offTag(offerForSale(s)), title:`Venda de ${M(s.v)} vinculada`, body:`Sem anúncio na venda; usei o anúncio do contato na Leona: <b>${esc(l)}</b>`, plain:`Vinculada a ${l}`, sub:s.nm || ''}, {silent:true}));
  hour.forEach(([s, l]) => NT.push({k:'ok', offer:offTag(offerForSale(s)), title:`Venda de ${M(s.v)} vinculada pelo horário`, body:`Contato chegou sem anúncio na Leona. Único anúncio com clique/conversa na hora em que ela chamou: <b>${esc(l)}</b>`, plain:`Vinculada pelo horário a ${l}`, sub:s.nm || ''}, {silent:true}));
  meta.forEach(([s, l]) => NT.push({k:'ok', offer:offTag(offerForSale(s)), title:`Venda de ${M(s.v)} vinculada pela Meta`, body:`Venda sem anúncio; a Meta deu a compra desse dia a um único criativo da oferta: <b>${esc(l)}</b>`, plain:`Vinculada pela Meta a ${l}`, sub:s.nm || ''}, {silent:true}));
  warn.forEach(([s, cs], i) => NT.push({k:'warn', offer:offTag(offerForSale(s)), title:`Venda de ${M(s.v)} sem criativo`, body:`${esc(s.nm || 'Cliente')} · o anúncio pode chegar atrasado na Leona; procuro de novo a cada atualização.${cs.length ? ` Prováveis pelo horário: <b>${cs.map(esc).join(', ')}</b>.` : ''} Para escolher você: Campanhas → Sem atribuição.`, plain:'Venda ainda sem criativo identificado'}, {quiet:i > 0}));
}

function openUntrackedModal(){
  let m = document.getElementById('unModal');
  if (!m){ m = document.createElement('div'); m.id = 'unModal'; m.className = 'ov'; document.body.appendChild(m); }
  const snapshot = [...(VIEW?.un || [])];
  const extra = {};
  const spinSvg = '<svg viewBox="0 0 24 24" width="14" height="14" class="nt-spin" style="vertical-align:-2px;margin-right:6px"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="2.4"/><path d="M20 12a8 8 0 0 0-8-8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const renderUn = () => {
    m.innerHTML = `<div class="card modal wc" role="dialog" aria-modal="true" style="max-width:520px;padding:22px;border-radius:20px;background:rgba(16,17,20,.96);border:1px solid rgba(255,255,255,.09);box-shadow:0 24px 60px rgba(0,0,0,.65)">
      <div class="wc-hd" style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:14px">
        <div>
          <h3 style="margin:0;font-size:16px;font-weight:600">Vendas não trackeadas${snapshot.length ? ` (${snapshot.length})` : ''}</h3>
          <p style="margin:4px 0 0;font-size:12px;color:var(--sec)">O sistema cruza o contato na Leona com os cliques/conversas por hora na Meta.</p>
        </div>
        <button class="cd-x" type="button" data-unx aria-label="Fechar" style="width:28px;height:28px;border-radius:8px;flex-shrink:0">×</button>
      </div>
      ${!snapshot.length ? `<p style="margin:18px 0;text-align:center;color:var(--green);font-size:13px">✓ Nenhuma venda não trackeada no período.</p>` : `
      <div style="display:flex;flex-direction:column;gap:10px;max-height:55vh;overflow-y:auto;padding-right:2px">
        ${snapshot.map(s => {
          const st = extra[s.id] || {};
          const cause = s.sid ? `Origem "${s.sid}" não encontrada nos anúncios` : 'A Leona não conseguiu abrir a 1ª mensagem, que traz o anúncio';
          const statusBox = st.state === 'loading'
            ? `<div style="display:flex;align-items:center;font-size:12px;color:rgba(255,255,255,.85);padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.04)">${spinSvg}<span>${esc(st.msg)}</span></div>`
            : st.state === 'ok'
            ? `<div style="font-size:12px;color:var(--green);padding:8px 10px;border-radius:10px;background:rgba(34,197,94,.08);border:1px solid rgba(34,197,94,.22)"><b>✓ Trackeada</b> · ${esc(st.msg)}</div>`
            : st.state === 'fail'
            ? `<div style="font-size:12px;color:#fbbf24;padding:8px 10px;border-radius:10px;background:rgba(245,158,11,.08);border:1px solid rgba(245,158,11,.2)"><b>Ainda sem anúncio</b> · ${esc(st.msg)}${st.cands?.length ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${st.cands.map(l => `<button type="button" class="btn" data-unpick="${esc(s.id)}" data-l="${esc(l)}" style="padding:5px 10px;font-size:11.5px;border-radius:9px">${esc(l)}</button>`).join('')}</div>` : ''}</div>`
            : `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px"><span style="font-size:11.5px;color:var(--sec)">${esc(cause)}</span><button type="button" class="btn" data-untry="${esc(s.id)}" style="padding:6px 12px;font-size:12px;border-radius:10px;flex-shrink:0">Tentar trackear</button></div>`;
          return `<div style="padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.08)">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
              <div><b style="font-size:13.5px">${esc(s.nm || 'Cliente')}</b> <span style="color:var(--sec);font-size:12px">· ${esc(s.d)} ${s.h != null ? String(s.h).padStart(2,'0') + 'h' : ''}</span></div>
              <b style="color:var(--green);font-size:13.5px">${M(s.v)}</b>
            </div>
            ${statusBox}
          </div>`;
        }).join('')}
      </div>`}
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
        ${snapshot.some(s => !extra[s.id] || extra[s.id].state === 'fail') ? `<button type="button" class="btn" data-untryall style="padding:9px 14px;border-radius:12px;font-size:12.5px">${snapshot.length > 1 ? 'Tentar trackear todas' : 'Tentar trackear'}</button>` : ''}
        <button type="button" class="btn ghost" data-unx style="padding:9px 14px;border-radius:12px;font-size:12.5px">Fechar</button>
      </div>
    </div>`;
  };
  const tryOne = async s => {
    extra[s.id] = { state: 'loading', msg: 'Consultando contato na Leona…' };
    renderUn();
    try {
      const velho = LEADS[s.ln];
      if (s.ln && !leadAds(velho).length) delete LEADS[s.ln]; /* ele clicou: busca o contato agora, não a cópia guardada */
      await loadLeads([s]).catch(() => {});
      if (s.ln && !LEADS[s.ln] && velho) LEADS[s.ln] = velho;
      const L = LEADS[s.ln];
      const so = saleOffer(s), id = L && !L.none ? leadAds(L).find(x => ADS[x]?.k && !ADS[x].miss && !deOutra(x, so)) : null;
      if (id){
        C.links.sale[s.id] = { k: ADS[id].k, l: ADS[id].l, ad: id, auto: 1 };
        saveC(); VIEW = compute(); render(); try { window.renderMain?.(); } catch(_){}
        extra[s.id] = { state: 'ok', msg: `Vinculada a ${ADS[id].l} (encontrado no contato da Leona)` };
        renderUn(); return;
      }
      extra[s.id] = { state: 'loading', msg: 'Cruzando cliques e conversas por hora na Meta…' };
      renderUn();
      const h = await adByHour(L, true, so).catch(() => null);
      if (h?.one){
        C.links.sale[s.id] = { k: ADS[h.one].k, l: ADS[h.one].l, ad: h.ad, auto: 2 };
        saveC(); VIEW = compute(); render(); try { window.renderMain?.(); } catch(_){}
        extra[s.id] = { state: 'ok', msg: `Vinculada a ${ADS[h.one].l} (único anúncio ativo na janela de horário)` };
        renderUn(); return;
      }
      const cands = h?.cands || [];
      extra[s.id] = {
        state: 'fail',
        cands,
        msg: cands.length
          ? `${cands.length} anúncios tiveram conversa nessa hora. Se souber qual foi, clique nele:`
          : (!L || L.none ? 'Contato sem anúncio salvo na Leona e sem janela de horário identificável.' : 'Nenhum anúncio teve clique/conversa na janela de horário da chegada do contato.')
      };
    } catch(e){
      extra[s.id] = { state: 'fail', msg: 'Erro ao consultar: ' + (e.message || e) };
    }
    renderUn();
  };
  renderUn();
  m.classList.add('on');
  m.onclick = async e => {
    if (e.target === m || e.target.closest('[data-unx]')){ m.classList.remove('on'); return; }
    const pk = e.target.closest('[data-unpick]');
    if (pk){
      const s = snapshot.find(x => String(x.id) === String(pk.dataset.unpick)), A = Object.values(ADS).find(a => a.k && !a.miss && a.l === pk.dataset.l);
      if (!s || !A) return;
      C.links.sale[s.id] = {k:A.k, l:A.l}; saveC(); VIEW = compute(); render(); try { window.renderMain?.(); } catch(_){}
      extra[s.id] = {state:'ok', msg:`Ligada a ${A.l} (escolha sua)`}; renderUn(); return;
    }
    const bt = e.target.closest('[data-untry]');
    if (bt){ const s = snapshot.find(x => String(x.id) === String(bt.dataset.untry)); if (s) await tryOne(s); return; }
    if (e.target.closest('[data-untryall]')){
      for (const s of snapshot) if (extra[s.id]?.state !== 'ok') await tryOne(s);
    }
  };
}

/* filtros de Campanhas com memória por oferta (27/12): conta, status, produto e etiqueta ficam gravados; a busca vale só com a página aberta.
   Chave própria, fora do C: o C viaja entre as abas abertas, e uma aba levava o filtro da outra. FAT = oferta que ESTA aba está mostrando.
   Trocou de oferta, traz os dela. Oferta nunca filtrada abre limpa */
function filtroDaOferta(){
  const o = S.ui?.offer || 'all'; if (FAT === o) return;
  const m = jget(FLK) || {}; if (FAT) FQ[FAT] = C.q || '';
  if (FAT || Object.keys(m).length) Object.assign(C, FLIMPO, m[o]); /* primeira vez de todas: o filtro que já estava fica na oferta aberta */
  if (FAT) C.q = FQ[o] || '';
  FAT = o; saveC();
}
const render = () => { filtroDaOferta(); return lendo(render1); };
function render1(){
  if (!$c('#crKpis')) shell();
  $c('#crPerSeg').innerHTML = PER.map(([k,l]) => `<button data-p="${k}" class="${C.period===k?'on':''}">${esc(l)}</button>`).join('');
  $c('#crCustom').classList.toggle('on', C.period==='custom');
  const prods = [...new Set(Object.values(SALES).map(s=>s.pr).filter(Boolean))].sort();
  $c('#crProdSel').innerHTML = optHTML([['', 'Qualquer'], ...prods.map(p=>[p,p])], C.product || '');
  if (document.activeElement !== $c('#crQ')) $c('#crQ').value = C.q || '';
  $c('#crCs').value = C.custom.start || ''; $c('#crCe').value = C.custom.end || '';
  const dotc = ['#e4e4e7','#4ade80','#d4d4d8','#f472b6','#a78bfa'];
  $c('#crAccChips').innerHTML = `<button class="chip ${accSel()==='all'?'on':''}" data-a="all">Todas as contas</button>` +
    C.accounts.filter(a => accInOffer(a.id)).map((a,i) => `<button class="chip ${accChipOn(a.id)?'on':''}" data-a="${esc(a.id)}"><span class="dot" style="background:${dotc[i%dotc.length]}"></span>${esc(a.label)}</button>`).join('');
  $c('#crStaSel').innerHTML = optHTML([['all','Qualquer'],['active','Ativo'],['paused','Pausado']], C.status);
  $c('#crAdj').checked = !!C.adjust;
  C.objective = 'all';
  renderAlert();
  if (!DATA){ $c('#crKpis').innerHTML = ''; $c('#crTable').innerHTML = `<div class="empty">Carregando…</div>`; return; }
  ART = null; VIEW = compute(); VIEWK = viewK();
  /* desempenho: tabela e Análise só redesenham se a tela delas estiver aberta (onScreen redesenha ao entrar) */
  const scr = document.body.dataset.screen;
  renderKpis(); if (!scr || scr === 'sec-criativos') renderTable(); if (!scr || scr === 'sec-analise') renderAnalise(); if (!scr || scr === 'sec-conf') renderConf(); renderResumo();
  if (detailKey && $c('#crDetail').classList.contains('on')) openDetail(detailKey, true);
  clearTimeout(prvT); prvT = setTimeout(provaTela, 2500); /* só depois que ele parou de clicar */
}
/* ---------- prova da tabela: refaz a conta a partir do dado cru e compara com as linhas ----------
   Roda sozinha depois de cada cálculo, no período e na oferta que estão na tela. Filtro ligado não é conferido (a tabela é parcial de propósito). */
let PRV = null, prvT = 0, VIEWK = null;
const viewK = () => [DATA, SV, LVV, S.offers, S.ui?.offer, S.entries.length]; /* de que dados saiu a tabela que está na tela */
function provaTela(){ return lendo(provaTela1); }
function provaTela1(){
  if (!DATA || !window.PROVA) return PRV;
  /* filtro ligado deixa a tabela parcial de propósito: a conferência roda com a tabela inteira por trás e devolve os filtros (antes ela parava calada) */
  const FL = {account:C.account, status:C.status, product:C.product, q:C.q, adjust:C.adjust, tagF:C.tagF}, filtro = accSel() !== 'all' || C.status !== 'all' || C.product || C.q || C.adjust || C.tagF;
  try {
    if (filtro) Object.assign(C, {account:'all', status:'all', product:'', q:'', adjust:false, tagF:''});
    if (filtro || !VIEW || !VIEWK || viewK().some((x, i) => x !== VIEWK[i])) VIEW = compute(); /* nada mudou desde o desenho: confere a própria tabela da tela */
    const {r} = DATA, iof = iofF(), gastos = DATA.rows.filter(x => x.d >= r.start && x.d <= r.end && rowInOffer(x)).map(x => ({cid:x.cid, sp:x.cur === 'BRL' ? x.sp : x.sp * rateFor(x.d) * iof}));
    const vendas = salesIn(r.start, r.end).map(s => {
      const lk = C.links.sale[s.id] || (s.sid && C.links.source[s.sid]); if (isDisparo(s) && !(lk && (!lk.auto || lk.mao))) return {v:s.v};
      const ad = [lk?.ad, s.sid, ...leadAds(LEADS[s.ln])].map(x => String(x || '').trim()).find(x => ADS[x] && !ADS[x].miss && (!lk || ADS[x].k === lk.k));
      return {v:s.v, cid:ad ? ADS[ad].cid || CIDR[ad] || '' : ''}; });
    const linhas = {}; for (const o of levelRows('camp')) linhas[o.key] = {nm:o.name, sp:o.m.sp, sn:o.m.sn, sv:o.m.sv};
    const F = [...VIEW.un, ...VIEW.disp, ...VIEW.noAd], er = window.PROVA({gastos, vendas, linhas, fora:{n:F.length, v:F.reduce((a, s) => a + s.v, 0)}});
    PRV = {at:Date.now(), aj:!!FL.adjust, de:r.start, ate:r.end, camps:Object.keys(linhas).length, n:vendas.length, er};
  } catch(e){ PRV = {at:Date.now(), er:[{t:'conferência parou', nm:e.message}]}; }
  finally { if (filtro){ Object.assign(C, FL); VIEW = compute(); } }
  avisoProva(); try { saudeLocal(); } catch(e){ console.warn('saudeLocal', e); } renderSaude();
  if (PRV.er.length && jget('painel-prova-aviso') !== tToday()){ jset('painel-prova-aviso', tToday()); window.NT?.push?.({k:'warn', title:'A tabela de campanhas não fecha', body:esc(provaTxt(PRV.er[0])) + '. Não decida por ela até corrigir.', plain:provaTxt(PRV.er[0])}); }
  return PRV;
}
const provaTxt = e => [e.t, e.nm, e.n ? `${Math.abs(e.n)} venda${Math.abs(e.n) > 1 ? 's' : ''} a ${e.n < 0 ? 'menos' : 'mais'}` : '', e.d ? `${M(Math.abs(e.d))} a ${e.d < 0 ? 'menos' : 'mais'}` : ''].filter(Boolean).join(', ').replace(/^./, x => x.toUpperCase());
function avisoProva(){ const el = document.getElementById('crProva'); if (!el) return; const t = PRV?.er.length && DATA && PRV.de === DATA.r.start && PRV.ate === DATA.r.end ? provaTxt(PRV.er[0]) : '';
  el.innerHTML = t ? `${CN_IC.alerta}<b>A tabela não fecha</b><i>${esc(t)}</i>` : ''; el.classList.toggle('on', !!t); const cx = document.getElementById('crNotas'); cx?.classList.toggle('tem', !!cx.querySelector('.cn.on')); }
const isUnconfigured = () => !C.accounts.some(a => actId(a) && SEC.tokens[a.id]) && !SEC.leona && !SEC.panelKey && !SEC.checkoutToken;
/* faixa de avisos: o X fecha aquele aviso e ele não volta. Só reaparece se for outro problema:
   WhatsApp que caiu de novo (a chave leva a hora da queda), conta que liberou e travou outra vez, ou erro que ficou 3 dias sem acontecer */
const FXK = 'painel-faixa-v1';
const fxChave = (tipo, txt) => tipo + '|' + String(txt).replace(/(?<!\w)\d+/g, '#');
function fxFiltra(l, sit = {}, now = Date.now(), F = jget(FXK) || {}){
  let mudou = false; const out = [];
  for (const k in F) if (k.startsWith('sit|') && sit[k.split('|')[1]]?.s === 1){ delete F[k]; mudou = true; }
  for (const a of l){
    const v = F[a.k]; if (!v || a.k.startsWith('err|') && now - v > 3 * 864e5){ if (v){ delete F[a.k]; mudou = true; } out.push(a); continue; }
    if (now - v > 36e5){ F[a.k] = now; mudou = true; }
  }
  return {out, F, mudou};
}
function fxFecha(k){ const F = jget(FXK) || {}; F[k] = Date.now(); const ks = Object.keys(F).sort((a, b) => F[b] - F[a]); ks.slice(80).forEach(x => delete F[x]); jset(FXK, F); renderAlert(); }
function renderAlert(){
  if (JUNTO) return; /* o aviso de cima também só muda no fim */
  const el = $c('#crAlert'); if (!el) return;
  if (isUnconfigured()){
    el.innerHTML = `<div class="onb-bar"><span><b>Painel pronto para configurar:</b> conecte suas contas do Meta Ads e sua fonte de vendas (Leona, Hotmart, Cakto ou outro checkout) para ver seus resultados.</span><div class="onb-acts"><button class="t" type="button" data-onb="cfg">Configurar contas</button><button class="t" type="button" data-onb="guide">Primeiros passos & Prompt Claude</button></div></div>`;
    el.className = 'cr-alert on';
  } else {
    const todos = [...faixaNum(), ...faixaSitu(), ...errs.map(([t,m]) => ({k:fxChave('err', t + m), h:`<b>${esc(t)}:</b> ${esc(m)}`})), ...[...new Set(warns)].map(m => ({k:fxChave('av', m), h:esc(m)}))];
    const {out, F, mudou} = fxFiltra(todos, C.sit || {}); if (mudou) jset(FXK, F);
    el.innerHTML = out.map(a => `<div class="cr-av${/^(num|sit)/.test(a.k) ? ' cr-trava' : ''}"><span>${a.h}</span><button type="button" class="cr-avx" data-fx="${esc(a.k)}" aria-label="Fechar e não mostrar de novo" data-tip="Fechar e Não Mostrar de Novo"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`).join('');
    el.className = 'cr-alert' + (out.length ? ' on' : '') + (out.some(a => a.k.startsWith('err|')) ? ' err' : '');
    el.onclick = ev => { const b = ev.target.closest('[data-fx]'); if (b) fxFecha(b.dataset.fx); };
  }
  const rz = document.getElementById('sec-resumo');
  if (rz){
    let nb = document.getElementById('onbNotice');
    if (isUnconfigured()){
      if (!nb){ nb = document.createElement('div'); nb.id = 'onbNotice'; nb.className = 'onb-bar onb-rz'; rz.querySelector('.rz-hero')?.after(nb); }
      nb.innerHTML = `<span><b>Sem contas conectadas ainda.</b> Conecte o <b>Meta Ads</b> e a <b>Leona</b> (ou Hotmart, Cakto e outro checkout) para começar a acompanhar seus números.</span><div class="onb-acts"><button class="t" type="button" data-onb="cfg">Conectar contas</button><button class="t" type="button" data-onb="guide">Ajuda com Claude</button></div>`;
    } else if (nb) nb.remove();
  }
}
function openOnboarding(){
  let ov = document.getElementById('onbOv');
  if (!ov){
    const promptTxt = `Olá Claude! Acabei de abrir esta dashboard de tráfego e vendas (Meta Ads + Leona / Hotmart / Cakto / Checkout) e preciso conectar minhas contas.\nMe ajude passo a passo a:\n1. Pegar o ID da minha conta de anúncios e gerar um token da Meta Ads (ads_read e, se eu quiser pausar/editar orçamento, ads_management).\n2. Conectar minha fonte de vendas: Leona (Token MCP estático em Configurações → Credenciais MCP) OU meu checkout (Hotmart, Cakto ou outro checkout via API/Webhook ou importação CSV/JSON).\n3. Configurar oferta, cotação USD→BRL e testar tudo em Configurações até os dados aparecerem.`;
    ov = document.createElement('div'); ov.id = 'onbOv'; ov.className = 'ov';
    ov.innerHTML = `<div class="modal onb-box" role="dialog" aria-modal="true" aria-label="Primeiros passos">
      <div class="cd-head"><div><h3>Bem-vindo à Dashboard</h3><small>Tudo zerado e isolado no seu navegador — conecte suas próprias contas</small></div><button class="cd-x" type="button" data-onbx aria-label="Fechar">×</button></div>
      <div class="onb-steps">
        <div class="onb-st"><b>1. Conecte o Meta Ads</b><span>Em <b>Configurações → Contas Meta</b>, adicione o ID da sua conta de anúncios e seu token <code>ads_read</code>.</span></div>
        <div class="onb-st"><b>2. Conecte suas Vendas / Checkout</b><span>Em <b>Configurações → Leona</b>, conecte seu token MCP da <b>Leona</b> ou selecione <b>Hotmart</b>, <b>Cakto</b> ou outro checkout (e importe CSV/JSON se preferir).</span></div>
        <div class="onb-st"><b>3. Precisa de ajuda? Peça ao Claude</b><span>Mande o prompt abaixo para o Claude — ele te guia em todo o passo a passo para deixar suas conexões 100% prontas.</span></div>
      </div>
      <div class="onb-pr"><pre id="onbPrompt">${esc(promptTxt)}</pre><button class="t" type="button" id="onbCopy">Copiar prompt para o Claude</button></div>
      <div class="onb-ft"><button class="btn ghost" type="button" data-onbx>Fechar</button><button class="btn" type="button" data-onb="cfg">Ir para Configurações</button></div>
    </div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => {
      if (e.target === ov || e.target.closest('[data-onbx]')){ try { localStorage.setItem('painel-onb-seen-v1', '1'); } catch(_){} ov.classList.remove('on'); return; }
      if (e.target.closest('#onbCopy')){ navigator.clipboard?.writeText(promptTxt).then(() => { const b = ov.querySelector('#onbCopy'); b.textContent = '✓ Prompt copiado!'; setTimeout(() => b.textContent = 'Copiar prompt para o Claude', 2000); }).catch(() => toast('Copie o texto acima')); }
    });
  }
  ov.classList.add('on');
}
const renderConf = () => { renderConc(); renderMan(); renderUn(); renderHeat(); }; /* blocos da tela Conferência */
function renderKpis(){
  const L = VIEW.list, T = L.reduce((t,c)=>addT(t, {...c.m, sp:c.m.sp, sv:c.m.sv}), zero());
  const tm = met({...T, sp:T.sp, sv:T.sv});
  const unV = VIEW.un.reduce((s,x)=>s+x.v,0);
  const noFilter = C.account==='all' && C.objective==='all' && C.status==='all' && !C.product && !(C.q||'').trim();
  const V = VIEW, inv = noFilter ? V.realInv : tm.sp, fat = noFilter ? V.realFat : tm.sv, lu = fat - inv, roi = inv ? fat/inv : null;
  const onlyToday = DATA.r.start === tToday() && DATA.r.end === tToday();
  const src = !noFilter ? 'só o filtrado' : onlyToday ? 'ao vivo (Meta + Leona)' : V.daysAuto === 0 ? 'planilha' : V.daysPlan === 0 ? 'automático (sem lançamento)' : `planilha + ${V.daysAuto} dia(s) automático`;
  const cur = v => { const t = M(v); return t.replace(/^(-?)R\$\s?/, '$1<span class="cur">R$</span> '); };
  const K = [
    ['Lucro', cur(lu), sgn(lu), `<span class="ter">${src}</span>`, 'hero ' + (lu >= 0 ? 'is-pos' : 'is-neg')],
    ['Faturamento', cur(fat), '', `<span class="ter">${I(tm.sn)} vendas rastreadas</span>`, ''],
    ['Gasto', cur(inv), '', `<span class="ter">Meta Ads</span>`, ''],
    ['ROI', ok(roi) ? roi.toFixed(2).replace('.',',') + 'x' : '—', roi>=1?'pos':ok(roi)?'neg':'', `<span class="ter">CPA ${M(tm.cpv)}</span>`, ''],
  ];
  $c('#crKpis').innerHTML = K.map(([t,v,c,d,k]) => `<div class="card kpi ${k}"><small>${t}</small><div class="v ${c}">${v}</div><div class="d">${d}</div></div>`).join('');
  const S2 = [['Conversas', I(tm.cv), 'iniciadas no WhatsApp'], ['Custo / conversa', M(tm.cpc), ''], ['Conversa → venda', P(tm.c2s), ''],
    ['Hook', P(tm.hook), 'views 3s ÷ impressões'], ['CTR', P(tm.ctr,2), 'cliques no link'], ['CPM', M(tm.cpm), '']];
  $c('#crStrip').innerHTML = S2.map(([t,v,s]) => `<div class="card stat"><small>${t}</small><div class="v">${v}</div><div class="s">${s}</div></div>`).join('');
}
function renderConc(){
  const V = VIEW, nm = esc(activeOffer()?.name || 'todas as ofertas');
  const row = (a,b) => `<div class="row"><span>${a}</span><span>${b}</span></div>`;
  const diff = (meta, lanc) => {
    if (!V.ent) return `<div class="row diff"><span>Diferença</span><span class="ter">sem lançamento no período</span></div>`;
    const d = meta - lanc, p = lanc ? d/lanc : null;
    const cl = Math.abs(p||0) <= .03 ? 'pos' : Math.abs(p||0) <= .1 ? 'g-ok' : 'neg';
    return `<div class="row diff"><span>Diferença (fonte − lançado)</span><span class="${cl}">${d>=0?'+':''}${M(d)} · ${p==null?'—':(p>=0?'+':'')+P(p)}</span></div>`;
  };
  const unV = V.un.concat(V.disp).reduce((s,x)=>s+x.v,0);
  const pc = (a, b) => b ? ((a-b)/b) : null;
  const di = pc(V.allSp, V.pInv), df = pc(V.allSv, V.pFat);
  $c('#crConcSum').textContent = V.ent ? `gasto ${di==null?'—':(di>=0?'+':'')+P(di)} · faturamento ${df==null?'—':(df>=0?'+':'')+P(df)} vs. lançado` : 'sem lançamento no período';
  $c('#crConc').innerHTML = `
    <div class="card"><h4>Conciliação · Investido (${nm})</h4>
      ${row('Lançado no painel <span class="ter">(referência)</span>', M(V.pInv))}
      ${row(`Gasto Meta convertido <span class="ter">(todas as contas${C.offer.campInclude||C.offer.campExclude?', filtro de campanha':''})</span>`, M(V.allSp))}
      ${diff(V.allSp, V.pInv)}</div>
    <div class="card"><h4>Conciliação · Faturamento (${nm})</h4>
      ${row('Lançado no painel <span class="ter">(referência)</span>', M(V.pFat))}
      ${row('Leona — todas as vendas do período', M(V.allSv))}
      ${row('<span class="ter">· atribuídas / sem atribuição</span>', `${M(V.allSv-unV)} / ${M(unV)}`)}
      ${diff(V.allSv, V.pFat)}</div>`;
}

function prevStart(r){ const n = daysBetween(r.start, r.end) + 1; return addDays(r.start, -n); }
/* ---------- Resumo: métricas do X1 (leads → vendas) ---------- */
let X1LAST = null;
function renderX1(){
  const el = document.getElementById('rsX1'); if (!el || !DATA) return;
  const r = DATA.r, n = daysBetween(r.start, r.end) + 1, pr = {start:addDays(r.start, -n), end:addDays(r.start, -1)};
  const off = activeOffer();
  const spend = (a, b) => { let t = 0; const iof = iofF(), f0 = DATA.fr.start;
    for (const x of DATA.rows) if (x.d >= a && x.d <= b && x.d >= f0 && rowInOffer(x)) t += x.cur === 'BRL' ? x.sp : x.sp * rateFor(x.d) * iof;
    if (a < f0) S.entries.forEach(e => { if ((!off || e.offerId === off.id) && e.date >= a && e.date <= b && e.date < f0) t += e.inv; }); // dias fora do cache da Meta: usa o lançado
    return t; };
  const sum = (a, b) => { const L = leadsIn(a, b), S = salesIn(a, b), sp = spend(a, b), fat = S.reduce((t, x) => t + x.v, 0);
    return {L:L.length, Lads:L.filter(l => l.s).length, S:S.length, fat, sp, cpl: L.length ? sp / L.length : null, conv: L.length ? S.length / L.length : null, tk: S.length ? fat / S.length : null, cac: S.length ? sp / S.length : null, roas: sp ? fat / sp : null}; };
  const A = sum(r.start, r.end), hasPrev = pr.start >= (NL.from || '9999'), B = hasPrev ? sum(pr.start, pr.end) : null;
  const M = v => v == null ? '—' : 'R$ ' + v.toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2});
  const P = v => v == null ? '—' : (v * 100).toLocaleString('pt-BR', {maximumFractionDigits:1}) + '%';
  const N = v => v == null ? '—' : _nBR.format(v);
  const X = v => v == null ? '—' : v.toFixed(2).replace('.', ',') + 'x';
  const dl = (a, b, good) => { if (!B || a == null || b == null || !b) return '<span class="ter">sem período anterior</span>'; const d = (a - b) / Math.abs(b), up = d >= 0, ok = good === 'up' ? up : !up;
    return `<span class="pill ${Math.abs(d) < .005 ? '' : ok ? 'pos-bg' : 'neg-bg'}">${up ? '↑' : '↓'} ${Math.abs(d * 100).toLocaleString('pt-BR', {maximumFractionDigits:1})}%</span>`; };
  const days = []; for (let d = r.start; d <= r.end; d = addDays(d, 1)) days.push(d);
  const perDay = days.map(d => ({d, ...sum(d, d)}));
  const ext = (k, fmt, lowBad) => { const v = perDay.filter(x => x[k] != null && (k !== 'cpl' || x.L) && (k !== 'conv' || x.L) && (perDay.length < 2 || x.d !== tToday())); if (!v.length) return '—';
    const hi = v.reduce((m, x) => x[k] > m[k] ? x : m), lo = v.reduce((m, x) => x[k] < m[k] ? x : m);
    return `maior ${brShort(hi.d)} <b>${fmt(hi[k])}</b> · menor ${brShort(lo.d)} <b>${fmt(lo[k])}</b>`; };
  const nd = days.length, be = A.tk && A.cpl ? A.cpl / A.tk : null;
  const TIP = {
    'Leads novos': [`média/dia <b>${N(Math.round(A.L / nd))}</b> · ${P(A.L ? A.Lads / A.L : null)} de anúncio`, ext('L', N), B ? `anterior <b>${N(B.L)}</b>` : ''],
    'Custo por lead': [ext('cpl', M), A.tk ? `lead pode custar até <b>${M(A.tk * (A.conv || 0))}</b> no empate (ticket × conversão)` : '', B ? `anterior <b>${M(B.cpl)}</b>` : ''],
    'Vendas': [`média/dia <b>${N(Math.round(A.S / nd * 10) / 10)}</b>`, ext('S', N), B ? `anterior <b>${N(B.S)}</b>` : ''],
    'Conversão': [ext('conv', P), be != null ? `conversão mínima p/ empatar: <b>${P(be)}</b> (custo por lead ÷ ticket)` : '', B ? `anterior <b>${P(B.conv)}</b>` : ''],
    'Ticket médio': [A.S ? `maior venda <b>${M(Math.max(...salesIn(r.start, r.end).map(x => x.v)))}</b>` : '', B ? `anterior <b>${M(B.tk)}</b>` : ''],
    'Custo por venda': [A.tk && A.cac ? `sobra por venda: <b>${M(A.tk - A.cac)}</b> (ticket − custo)` : '', ext('cac', M), B ? `anterior <b>${M(B.cac)}</b>` : ''],
    'ROAS rastreado': [`lucro rastreado <b>${M(A.fat - A.sp)}</b>`, ext('roas', X), B ? `anterior <b>${X(B.roas)}</b>` : ''],
    'Leads por venda': [A.tk && A.cpl ? `máximo tolerável: <b>${N(Math.floor(A.tk / A.cpl * 10) / 10)}</b> leads por venda (ticket ÷ custo por lead)` : '', B && B.S ? `anterior <b>${N(Math.round(B.L / B.S * 10) / 10)}</b>` : ''],
  };
  const card = (t, v, sub, d, tip) => `<div class="card x1c" data-fp="${esc((TIP[t] || []).filter(Boolean).join('<br>'))}"><small>${t}</small><div class="v">${v}</div><div class="s">${sub}</div><div class="d">${d}</div></div>`;
  const loading = !NL.from && !A.L;
  // tráfego (Meta) do período e do anterior, a partir dos dias de cada criativo
  const tsum = (a, b) => { const t = zero(); (VIEW?.list || []).forEach(c => addT(t, sumDays(c, a, b))); return t; };
  const Ta = met(tsum(r.start, r.end)), Tb = pr.start >= DATA.fr.start ? met(tsum(pr.start, pr.end)) : null;
  const cpcL = t => t && t.cl ? t.sp / t.cl : null;
  const tile = (t, v, d, fp) => `<div class="mt" data-fp="${esc(fp || '')}"><small>${t}</small><b>${v}</b><span>${d}</span></div>`;
  const dT = (a, b, g) => !Tb ? '' : dl(a, b, g);
  X1LAST = {A, B, Ta, Tb, cpcL:cpcL(Ta)};
  el.innerHTML = `<div class="x1-h"><h3>Métricas principais</h3><span class="ter">${loading ? 'carregando leads…' : 'variação vs período anterior'}</span></div>
  <div class="mtg"><div class="mt-row"><span class="mt-cat">Tráfego</span>` +
    tile('CTR', P(Ta.ctr, 2), dT(Ta.ctr, Tb?.ctr, 'up'), `cliques no link ${N(Ta.cl)} de ${N(Ta.im)} impressões`) +
    tile('CPM', M(Ta.cpm), dT(Ta.cpm, Tb?.cpm, 'down'), `gasto ${M(Ta.sp)}`) +
    tile('CPC', M(cpcL(Ta)), dT(cpcL(Ta), cpcL(Tb), 'down'), `${N(Ta.cl)} cliques no link`) +
    tile('Custo/conversa', M(Ta.cpc), dT(Ta.cpc, Tb?.cpc, 'down'), `${N(Ta.cv)} conversas iniciadas`) +
    tile('Conversas', N(Ta.cv), dT(Ta.cv, Tb?.cv, 'up'), `${Ta.cl ? P(Ta.cv / Ta.cl) : '—'} dos cliques viraram conversa`) +
    tile('Hook', P(Ta.hook), dT(Ta.hook, Tb?.hook, 'up'), 'views de 3s ÷ impressões') +
  `</div><div class="mt-row"><span class="mt-cat">Vendas X1</span>` +
    tile('Leads', N(A.L), dl(A.L, B?.L, 'up'), (TIP['Leads novos'] || []).filter(Boolean).join('<br>')) +
    tile('Custo/lead', M(A.cpl), dl(A.cpl, B?.cpl, 'down'), (TIP['Custo por lead'] || []).filter(Boolean).join('<br>')) +
    tile('Vendas', N(A.S), dl(A.S, B?.S, 'up'), (TIP['Vendas'] || []).filter(Boolean).join('<br>')) +
    tile('Conversão', P(A.conv), dl(A.conv, B?.conv, 'up'), (TIP['Conversão'] || []).filter(Boolean).join('<br>')) +
    tile('CPA', M(A.cac), dl(A.cac, B?.cac, 'down'), (TIP['Custo por venda'] || []).filter(Boolean).join('<br>')) +
    tile('Ticket', M(A.tk), dl(A.tk, B?.tk, 'up'), (TIP['Ticket médio'] || []).filter(Boolean).join('<br>')) +
  `</div></div>`;
  // estados (DDD): leads, vendas e conversão
  const st = document.getElementById('rsUF');
  if (st){
    const m = {};
    leadsIn(r.start, r.end).forEach(l => { const u = ufOf(l.p); if (!u) return; (m[u] ||= {L:0, S:0, v:0}).L++; });
    salesIn(r.start, r.end).forEach(x => { const u = ufOf(x.ln); if (!u) return; const o = (m[u] ||= {L:0, S:0, v:0}); o.S++; o.v += x.v; });
    const rows = Object.entries(m).sort((a, b) => b[1].L - a[1].L || b[1].S - a[1].S).slice(0, 8);
    const mx = Math.max(1, ...rows.map(([, o]) => o.L));
    st.innerHTML = `<h3>Estados</h3><p class="rs-note">pelo DDD do WhatsApp · leads, vendas e conversão</p>` + (rows.length ? rows.map(([u, o]) =>
      `<div class="uf"><b>${u}</b><span class="uf-bar"><i style="width:${o.L / mx * 100}%"></i></span><span class="uf-n">${o.L} leads · ${o.S} venda${o.S === 1 ? '' : 's'}</span><span class="uf-c ${o.L && o.S / o.L >= (A.conv || 0) ? 'pos' : 'ter'}">${o.L ? P(o.S / o.L) : '—'}</span></div>`).join('') : '<p class="ter">sem leads no período</p>');
  }
}
/* ---------- Resumo: card "Agora" (sempre hoje) + composição do dinheiro ---------- */
const N = v => v == null ? '—' : _nBR.format(Number(v));
/* gasto e faturamento de hoje da oferta da tela (ou de todas): antes era sempre o da principal, com os contatos e vendas da outra */
function hojeDe(t){
  const off = activeOffer(); let inv = 0, fat = 0;
  for (const id of off ? [off.id] : [...S.offers.map(o => o.id), PEND.id]){ const lv = liveDay(id, t), e = S.entries.find(x => x.offerId === id && x.date === t); inv += Math.max(e?.inv || 0, lv?.inv || 0); fat += Math.max(e?.fat || 0, lv?.fat || 0); }
  return {inv, fat};
}
function metaDia(){
  if (activeOffer() && !isMain(activeOffer())) return {v:0, auto:true}; /* a meta é da principal */
  if (+C.metaDia > 0) return {v:+C.metaDia, auto:false};
  const off = panelOffer(), t = tToday(), a = addDays(t, -14);
  const E = off ? S.entries.filter(e => e.offerId === off.id && e.date >= a && e.date < t) : [];
  const v = E.length ? E.reduce((x, e) => x + e.fat - e.inv, 0) / E.length : 0;
  return {v:Math.max(0, Math.round(v)), auto:true};
}
function ring(pct, label, sub, tone){
  const p = Math.max(0, Math.min(1, pct || 0)), R = 22, C2 = 2 * Math.PI * R;
  return `<div class="ring ${tone || ''}"><svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="${R}" class="rg-bg"/><circle cx="28" cy="28" r="${R}" class="rg-fg" stroke-dasharray="${C2}" stroke-dashoffset="${C2 * (1 - p)}"/></svg><b>${pct == null ? '—' : Math.round(pct * 100) + '%'}</b><span>${label}</span><small>${sub}</small></div>`;
}
function renderNow(){
  const el = document.getElementById('rsNow'); if (!el || !DATA) return;
  const t = tToday(), {inv, fat} = hojeDe(t), lu = fat - inv;
  const L = leadsIn(t, t).length, Sv = salesIn(t, t), nS = Sv.length, cpl = L ? inv / L : null, conv = L ? nS / L : null;
  const tk7 = (() => { const S7 = salesIn(addDays(t, -7), addDays(t, -1)); return S7.length ? S7.reduce((a, x) => a + x.v, 0) / S7.length : null; })();
  const convMin = cpl && tk7 ? cpl / tk7 : null, md = metaDia(), hh = tzParts(new Date()).hour;
  const box = (k, v, cls) => `<div class="nb"><small>${k}</small><b class="${cls || ''}">${v}</b></div>`;
  const pills = (VIEW?.list || []).filter(c => Object.keys(c.ads).some(id => isOn(ADS[id])))
    .sort((a, b) => ((b.w3?.roi) || 0) - ((a.w3?.roi) || 0)).slice(0, 14)
    .map(c => `<button class="cp" data-rsgo="${esc(c.key)}" data-fp="${esc(`<b>${c.label}</b><br>3 dias: gasto ${M(c.w3?.sp || 0)} · ${nv(c.w3?.sn || 0)}${c.w3?.sn ? ' · ROI ' + X(c.w3.roi || 0) : ''}`)}"><i></i>${esc(c.label)}${c.w3?.sn ? `<span>${X(c.w3.roi || 0)}</span>` : ''}</button>`).join('');
  el.innerHTML = `<div class="now-h"><h3>Agora</h3><span class="ter">hoje até ${String(hh).padStart(2, '0')}h · ao vivo (Meta + Leona + lançado)</span></div>
    <div class="now-g"><div class="nbs">
      ${box('Lucro hoje', M(lu), lu >= 0 ? 'pos' : 'neg')}${box('Gasto', M(inv))}${box('Faturamento', M(fat))}
      ${box('Vendas', N(nS))}${box('Leads', N(L))}${box('Custo por lead', cpl == null ? '—' : M(cpl))}
    </div><div class="rings">
      ${ring(md.v ? lu / md.v : null, 'meta do dia', `${M(lu)} de ${M(md.v)}${md.auto ? ' (média 14d)' : ''}`, lu >= md.v && md.v ? 'ok' : '')}
      ${ring(convMin && conv != null ? conv / convMin / 2 : null, 'conversão', conv == null ? 'sem leads' : `${P(conv)} · mínima ${convMin ? P(convMin) : '—'}`, conv != null && convMin && conv >= convMin ? 'ok' : 'bad')}
      ${ring(inv ? fat / inv / 2 : null, 'ROAS hoje', inv ? `${X(fat / inv)} · empate 1,00x` : 'sem gasto', inv && fat >= inv ? 'ok' : 'bad')}
    </div></div>
    ${pills ? `<div class="cps"><small class="ter">criativos ativos · ROI 3 dias</small><div class="cpr">${pills}</div></div>` : ''}`;
}
function renderMix(){
  const el = document.getElementById('rsMix'); if (!el || !VIEW) return;
  let ok = 0, bad = 0, none = 0, sv = 0;
  VIEW.list.forEach(c => { const sp = c.t.sp; sv += c.t.sv; if (!c.t.sn) none += sp; else if (c.t.sv >= sp) ok += sp; else bad += sp; });
  const tot = ok + bad + none || 1, seg = (v, cl) => v > 0 ? `<i class="${cl}" style="width:${v / tot * 100}%"></i>` : '';
  el.innerHTML = `<div class="mx-h"><h3>Para onde foi o dinheiro</h3><span class="ter">gasto do período por resultado do criativo · lucro rastreado <b class="${sv - tot >= 0 ? 'pos' : 'neg'}">${M(sv - (ok + bad + none))}</b></span></div>
    <div class="mx-bar">${seg(ok, 'g')}${seg(bad, 'y')}${seg(none, 'r')}</div>
    <div class="mx-l"><span><i class="g"></i>em criativos no lucro <b>${M(ok)}</b> · ${P(ok / tot)}</span><span><i class="y"></i>vendendo no prejuízo <b>${M(bad)}</b> · ${P(bad / tot)}</span><span><i class="r"></i>sem nenhuma venda <b>${M(none)}</b> · ${P(none / tot)}</span></div>`;
}
/* ---------- Resumo: blocos que dependem de Meta + Leona ---------- */
function renderResumo(){
  if (document.getElementById('legacy')?.hidden) return void setTimeout(() => { try { window.renderCockpit?.(); } catch(e){ console.warn('ck', e); } }, 0); /* os cartões antigos ficam sempre escondidos: não montar */
  try { renderX1(); } catch(e){ console.warn('x1', e); }
  try { renderNow(); } catch(e){ console.warn('now', e); }
  try { renderMix(); } catch(e){ console.warn('mix', e); }
  setTimeout(() => { try { window.renderCockpit?.(); } catch(e){ console.warn('ck', e); } }, 0);
  const box = id => document.getElementById(id); if (!box('rsFunnel') || !VIEW) return;
  const T = VIEW.list.reduce((t,c)=>addT(t, c.t), zero()), m = met(T);
  const r = DATA.r, per = r.start === r.end ? br(r.start) : `${br(r.start)} a ${br(r.end)}`;
  if (box('rsSub')) box('rsSub').textContent = `${per} · totais da planilha; funil e criativos de ${activeOffer()?.name || 'todas as ofertas'} (Meta + vendas)`;
  // funil
  const steps = [['Impressões', T.im], ['Cliques no link', T.cl], ['Conversas no WhatsApp', T.cv], ['Vendas rastreadas', T.sn]];
  const mx = Math.max(1, T.im);
  const rate = (a, b) => a ? P(b / a, a > 1000 ? 2 : 1) : '—';
  box('rsFunnel').innerHTML = `<h3>Funil do período</h3><p class="rs-note">onde a venda se perde: anúncio, conversa ou pagamento</p>
    <div class="fun">${steps.map(([l,v],i) => `<div class="fun-r"><div class="fun-l"><span>${l}</span><b>${I(v)}</b></div>
      <div class="fun-b"><i style="width:${Math.max(2, Math.sqrt(v / mx) * 100)}%"></i></div>
      ${i ? `<small>${rate(steps[i-1][1], v)} da etapa anterior</small>` : `<small>CPM ${M(m.cpm)}</small>`}</div>`).join('')}</div>
    <div class="rs-kv"><span>Custo por conversa</span><b>${M(m.cpc)}</b><span>Custo por venda</span><b>${M(m.cpv)}</b></div>`;
  // vendas por hora
  const list = salesIn(r.start, r.end), hrs = Array(24).fill(0), hv = Array(24).fill(0);
  list.forEach(s => { hrs[s.h]++; hv[s.h] += s.v; });
  const hm = Math.max(1, ...hrs), best = hrs.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]).slice(0,3).filter(x=>x[0]).map(x=>`${x[1]}h`);
  const nowH = tzParts(new Date()).hour, isToday = r.end === tToday();
  box('rsHours').innerHTML = `<h3>Vendas por hora</h3><p class="rs-note">${list.length ? `picos: ${best.join(', ')}` : 'sem vendas no período'}</p>
    <div class="hrs">${hrs.map((v,i) => `<div class="hr${isToday && i===nowH ? ' now' : ''}" title="${i}h: ${nv(v)} · ${M(hv[i])}"><i style="height:${v ? Math.max(6, v / hm * 100) : 0}%"></i></div>`).join('')}</div>
    <div class="hrs-x"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>23h</span></div>`;
  // saúde do rastreio
  const pf = VIEW.pFat, ps = VIEW.pInv, cov = pf ? VIEW.allSv / pf : null, sp = ps ? VIEW.allSp / ps : null;
  const tone = v => !ok(v) ? '' : v >= .95 ? 'pos' : v >= .85 ? 'g-ok' : 'neg';
  box('rsHealth').innerHTML = `<h3>Confiabilidade dos números</h3><p class="rs-note">quanto do lançado a Meta e a Leona conseguem explicar</p>
    <div class="hl"><div><small>Faturamento rastreado pela Leona</small><b class="${tone(cov)}">${ok(cov) ? P(Math.min(cov, 9.99), 0) : '—'}</b><span class="ter">${M(VIEW.allSv)} de ${M(pf)} lançados</span></div>
    <div><small>Gasto da Meta × lançado</small><b class="${sp && Math.abs(sp-1) <= .05 ? 'pos' : 'g-ok'}">${ok(sp) ? P(sp, 0) : '—'}</b><span class="ter">${M(VIEW.allSp)} na Meta · ${M(ps)} lançados</span></div>
    <div><small>Vendas sem criativo</small><b class="${VIEW.un.length ? 'neg' : 'pos'}">${VIEW.un.length}</b><span class="ter">${VIEW.un.length ? M(VIEW.un.reduce((s,x)=>s+x.v,0)) + ' a conferir' : 'tudo ligado a um anúncio'}${VIEW.disp.length ? ` · fora ${VIEW.disp.length} de disparo (${M(VIEW.disp.reduce((s,x)=>s+x.v,0))})` : ''}</span></div></div>`;
  // melhores criativos
  const top = [...VIEW.list].filter(x => x.m.sn > 0).sort((a,b) => b.m.lu - a.m.lu).slice(0, 5);
  const row = (x, right) => `<button class="rk" data-rsgo="${esc(x.key)}"><span class="thumb" style="${x.thumb?`background-image:url('${esc(x.thumb)}')`:''}"></span><span class="rk-n"><b>${esc(x.label)}</b><small>3 dias: gasto ${M(x.w3.sp)} · ${nv(x.w3.sn)}</small></span>${right}</button>`;
  box('rsTop').innerHTML = `<h3>Criativos que mais lucraram</h3><p class="rs-note">lucro rastreado no período</p>` +
    (top.length ? top.map(x => row(x, `<span class="rk-v"><b class="${sgn(x.m.lu)}">${M(x.m.lu)}</b><small>ROI ${X(x.m.roi)} · ${x.m.sn} vendas</small></span>`)).join('') : '<div class="empty">Nenhuma venda rastreada no período.</div>');
}

/* ---------- tabela estilo gerenciador: nível, colunas escolhíveis, total ---------- */
const NA = '<span class="na">N/A</span>';
const nz = f => v => ok(v) ? f(v) : NA;
/* ---------- balões do mouse da tabela, da Análise e do Resumo (dica.js) ----------
   Dias de cada linha: soma dos dias de cada anúncio dela (VIEW.AD), a mesma base da tabela. */
let LCRE = [];
const diaBal = p => ({t:p.tt, r:[['Lucro', M(p.m.lu), sgn(p.m.lu)], ['Gasto', M(p.m.sp)], ['Faturamento', M(p.m.sv)], ['Vendas', I(p.m.sn)], ['ROI', p.m.sp ? X(p.m.roi) : ''], ['Custo por Venda', p.m.sn && p.m.sp ? M(p.m.cpv) : '']]});
function somaBal(ids, a, b){ const t = zero(); for (const id of ids){ const D = VIEW.AD[id]; if (D) for (const d in D) if (d >= a && d <= b) addT(t, D[d]); } return met(t); }
/* de qual linha é este pedaço da tela: campanha, conjunto, anúncio, criativo ou o total embaixo. dias(a, b) = métricas dela entre dois dias */
function linhaBal(el){
  const art = el.closest('[data-cdet]')?.dataset.cdet || (el.closest('.d-pil,.cr-kpis') && detailKey), c = el.closest('#crTable') ? null : art && VIEW.list.find(x => x.key === art);
  if (c) return {nm:c.label, m:c.m, c, ids:Object.keys(c.ads), dias:(a, b) => met(sumDays(c, a, b))};
  if (el.closest('.cg-tot')) return {nm:`${LCRE.length} criativos`, m:met(LCRE.reduce((t, r) => addT(t, r.c.t), zero())), tot:1, dias:(a, b) => met(LCRE.reduce((t, r) => addT(t, sumDays(r.c, a, b)), zero()))};
  const tr = el.closest('tr'), L = tr?.classList.contains('tot') ? LASTL : [LASTL.find(r => r.key === tr?.querySelector('[data-sel]')?.dataset.sel)].filter(Boolean); if (!L.length) return null;
  const um = !tr.classList.contains('tot'), ids = [...new Set(L.flatMap(r => r.ids || Object.keys(r.c?.ads || {})))], t = L.reduce((q, r) => addT(q, r.kind === 'cre' ? r.c.t : r.t), zero());
  return {nm:um ? L[0].name : tr.textContent.match(/\d+ (?:campanhas?|conjuntos?|anúncios?|criativos?)/i)?.[0] || 'Total', m:met(t), r:um ? L[0] : null, tot:!um, ids, bud:L.reduce((a, r) => a + (r.bud?.v || 0), 0), dias:(a, b) => somaBal(ids, a, b)};
}
const curtoNm = n => String(n).match(/ctv\s*\d+/i)?.[0] || (n.length > 26 ? n.slice(0, 25) + '…' : n);
const BXC = new Set(['cpv', 'cpcl', 'cplpv', 'cpl', 'cpic', 'cpc', 'cpm']), OA = new Set(['sp', 'sn', 'sv', 'lu', 'roi', 'cpv']);
const valBal = (k, v) => !ok(v) ? '' : k === 'cl' ? I(v) : k === 'roi' ? X(v) : COLS.find(c => c.k === k)?.f?.(v) ?? '';
const temDia = x => x.sp > 0 || x.sn > 0 || x.im > 0;
/* ontem até este minuto, só do que está na linha: gasto por hora da campanha + vendas com horário. Só vale se a linha tem a campanha inteira */
function ontemAgora(q){ if (C.product || !q.ids?.length || q.at !== undefined) return q.at || null; q.at = null; const t = tToday(), y = addDays(t, -1); if (DATA.r.end !== t) return null; const st = CR.sameTimePrev(S.ui.offer); if (!st || st.loading) return null;
  const ids = new Set(q.ids), cid = new Set(q.ids.map(i => ADS[i]?.cid).filter(Boolean)); if (!cid.size || q.ids.some(i => VIEW.AD[i]?.[y] && !ADS[i]?.cid)) return null; for (const i in VIEW.AD) if (!ids.has(i) && VIEW.AD[i][y] && cid.has(ADS[i]?.cid)) return null;
  const n = tzParts(new Date()), ag = n.hour * 60 + n.min, x = zero(), rt = rateFor(y) * iofF(); let leu = 0;
  for (const a of C.accounts){ const H = MEM[hrKey(a, y)]; if (!H) continue; for (const h of H.rows) if (cid.has(h.cid)){ leu = 1; if (h.h <= n.hour) x.sp += (h.cur === 'BRL' ? h.sp : h.sp * rt) * (h.h < n.hour ? 1 : (n.min + 1) / 60); } }
  if (!leu && q.ids.some(i => VIEW.AD[i]?.[y]?.sp > 0)) return null;
  for (const s of Object.values(SALES)) if (s.d === y && !C.excludedProducts.includes(s.pr) && ids.has(attrib(s)?.ad) && s.h * 60 + (s.m ?? 0) <= ag){ x.sn++; x.sv += s.v; }
  return q.at = {l:st.label, m:met(x)}; }
/* os mesmos números hoje e ontem: mostra se está melhorando, sem trocar o período da tela */
function janelasBal(q, k){ if (C.product && q.ids && !q.c) return []; const t = tToday(), {fr} = DATA; if (fr.end < t) return []; const {r} = DATA, f = (a, b) => a < fr.start || a === r.start && b === r.end /* já é o número da tela */ ? '' : valBal(k, q.dias(a, b)[k]), y = addDays(t, -1), o = OA.has(k) ? ontemAgora(q) : null;
  return [['Hoje', f(t, t)], o && [o.l, valBal(k, o.m[k]) || (k === 'cpv' ? 'Sem Venda' : '')], [o ? 'Ontem, Dia Todo' : 'Ontem', f(y, y)], ...ontemBal(q, k)]; }
/* lucro e ROI de ontem em todo número da tabela (pedido dele, 28/12); os últimos 3 e 7 dias saíram: "isso nao precisa" */
function ontemBal(q, k){ const y = addDays(tToday(), -1); if (y < DATA.fr.start || C.product && q.ids && !q.c) return []; const m = q.dias(y, y); return m.sp > 0 || m.sn ? [k === 'lu' ? null : ['Lucro de Ontem', M(m.lu), sgn(m.lu)], k === 'roi' || !(m.sp > 0) ? null : ['ROI de Ontem', X(m.roi), m.roi >= 1 ? 'pos' : 'neg']] : []; }

DC.on('col', k => { const c = COLS.find(x => x.k === k), l = C.limits || {}, r = k === 'roi' ? [['Verde', `${X((l.roi || [1.5])[0])} ou mais`, 'pos'], ['Vermelho', `abaixo de ${X((l.roi || [0, 1])[1])}`, 'neg']] : k === 'cpv' ? [['Bom', `até ${M((l.cpv || [0, 30])[1])}`]] : []; return DC.card({t:c.t, r, n:EXP[k]}); });
DC.on('cel', (k, el) => naVida(() => balCel(k, el)) || '');
function balCel(k, el){ if (!VIEW || !DATA) return ''; const q = linhaBal(el), col = COLS.find(c => c.k === k); if (!q || !col) return ''; const nm = esc(curtoNm(q.nm)), m = q.m;
  if (k === 'bud'){ if (!q.bud) return ''; const g = q.dias(tToday(), tToday()).sp, v = toBRL(q.bud), dia = !q.r || q.r.bud?.kind === 'Diário'; return DC.card({t:'Orçamento', s:nm, r:dia ? [['Gastou Hoje', M(g)], ['Usado', v ? P(g / v, 0) : ''], g < v ? ['Ainda Pode Gastar', M(v - g)] : null] : [], n:el.dataset.wbud ? 'Clique para mudar.' : ''}); }
  if (k === 'accs') return q.r?.accs ? DC.card({t:'Conta', s:nm, n:esc(q.r.accs)}) : '';
  if (k === 'r25') return ok(m.r25) ? DC.card({t:'Retenção', s:nm, r:[['25% do Vídeo', P(m.r25)], ['50%', P(m.r50)], ['75%', P(m.r75)], ['Até o Fim', P(m.r100)], ['Tempo Médio', ok(m.avgT) ? SECS(m.avgT) : '']], n:'De quem passou dos 3 segundos.'}) : '';
  if (k === 'rc' || k === 'freq') return ok(m[k]) ? DC.card({t:col.t, s:nm, n:EXP[k]}) : ''; /* alcance não se soma por dia */
  const v = m[k], mostra = ok(v) && !(k === 'cpv' && !(m.sp > 0)); if (!mostra && !m.sp) return '';
  const r = janelasBal(q, k).filter(x => x?.[1]); if (!q.tot && MEDC.has(k)){ const T = met(LASTL.reduce((a, x) => addT(a, x.kind === 'cre' ? x.c.t : x.t), zero())); if (LASTL.length > 1 && ok(T[k])) r.push(['Média de Todas', valBal(k, T[k])]); }
  if (k === 'sn'){ const u = ultVenda(q); if (u) r.push(['Última Venda', u]); } if (k === 'lu' && m.sn) r.push(['Lucro por Venda', M(m.lu / m.sn), sgn(m.lu)]); if (k === 'sn' && m.sg) r.push(['Só Prováveis', I(m.sg)]);
  return DC.card({t:col.t, s:nm, r, n:k === 'cpv' && !m.sn && m.sp ? `Já gastou ${M(m.sp)} sem vender.` : ''}); }
const MEDC = new Set(['roi', 'cpv', 'tk', 'ctr', 'ctrAll', 'cpcl', 'cpm', 'cpc', 'c2s', 'hook', 'hold', 'cplpv', 'c2lpv', 'cpl', 'cpic', 'avgT']);
const haTempo = m => m < 1 ? 'agora' : m < 60 ? `há ${Math.round(m)} min` : m < 1440 ? `há ${Math.floor(m / 60)} h` : `há ${Math.round(m / 1440)} ${Math.round(m / 1440) === 1 ? 'dia' : 'dias'}`;
const vendasDe = q => { const ids = new Set(q.ids || []); return salesIn(addDays(tToday(), -29), tToday()).filter(s => { const a = attrib(s); return a && (a.ad ? ids.has(a.ad) : q.c && a.k === baseK(q.c.key)); }); };
function ultVenda(q){ if (q.tot || !q.ids) return ''; const u = vendasDe(q).reduce((a, s) => !a || (s.at || '') > (a.at || '') ? s : a, null); return u?.at ? haTempo((Date.now() - new Date(u.at)) / 6e4) : ''; }
/* resumo do criativo ou da campanha: passar o mouse no nome */
function resumoBal(q, naTabela){ const m = q.m, t = tToday(), oa = ontemAgora(q), c = q.c || (q.ids?.length && VIEW.list.find(x => q.ids.some(i => x.ads[i]))) || null, vd = c && vidaDe(c), {r} = DATA, V = q.tot ? [] : vendasDe(q);
  const H = Array(24).fill(0); V.forEach(s => H[s.h]++); const pk = H.indexOf(Math.max(...H));
  return DC.card({t:esc(q.nm), r:[r.start === t && oa ? ['Lucro ' + oa.l, M(oa.m.lu), sgn(oa.m.lu)] : null, ...(naTabela ? [] : [['Gasto', M(m.sp)], ['Vendas', I(m.sn)], ['ROI', m.sp ? X(m.roi) : ''], ['Custo por Venda', m.sn && m.sp ? M(m.cpv) : '']]), ...ontemBal(q), ['Última Venda', ultVenda(q)], V.length >= 8 ? ['Hora que Mais Vende', `${pk}h · ${H[pk]} em 30 dias`] : null, vd ? ['Criativo no Ar', `${vd.n}${vd.inteira ? '' : '+'} ${vd.n === 1 ? 'dia' : 'dias'}, desde ${brShort(vd.ini)}`] : null], n:vd?.on && vd.cansa ? `Cansando: ROI ${X(vd.cansa.de)} na 1ª semana, ${X(vd.cansa.para)} agora.` : ''}); }
DC.on('lin', (_, el) => naVida(() => { const q = VIEW && DATA && linhaBal(el); return q ? resumoBal(q, 1) : ''; }) || '');
DC.on('cre', k => { const c = VIEW?.list.find(x => x.key === k); return c ? resumoBal({nm:c.label, m:met(c.t), c, ids:Object.keys(c.ads), dias:(a, b) => met(sumDays(c, a, b))}) : ''; });
/* uma venda: de onde veio, quanto demorou e se a cliente já tinha comprado */
DC.on('venda', id => { const s = SALES[id]; if (!s) return ''; const at = attrib(s), L = LEADS[s.ln], of = offerForSale(s)?.id, ant = s.ln ? Object.values(SALES).filter(x => x.ln === s.ln && x.id !== s.id && (x.at || x.d) < (s.at || s.d) && offerForSale(x)?.id === of) : [];
  const h = L?.c && s.at ? (new Date(s.at) - new Date(L.c)) / 36e5 : null, levou = h == null || h < 0 ? '' : h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} dias`;
  return DC.card({t:esc(String(s.nm || '').trim().split(/\s+/)[0] || 'Cliente'), s:`${brShort(s.d)} às ${String(s.h).padStart(2, '0')}:${String(s.m ?? 0).padStart(2, '0')}`, r:[at && provavel(s) ? ['Criativo', esc(at.l) + ' (provável)'] : null, L?.c ? ['Contato Chegou', (p => `${brShort(p.date)} às ${String(p.hour).padStart(2, '0')}:${String(p.min).padStart(2, '0')}`)(tzParts(new Date(L.c)))] : null, ['Estado', ufOf(s.ln) || ''], ['Do Contato à Compra', levou], ant.length ? ['Já Tinha Comprado', `${ant.length}x · ${M(ant.reduce((a, x) => a + x.v, 0))}`] : null, s.pr ? ['Produto', esc(s.pr.length > 30 ? s.pr.slice(0, 29) + '…' : s.pr)] : null], n:s.o === 'manual' ? 'Registrada à mão.' : ''}); });
const roiCls = v => { const [hi, lo] = C.limits?.roi || [1.5, 1]; return v >= hi ? 'roi-opt' : v >= lo ? 'roi-ok' : 'roi-bad'; };
const cpaCls = v => { const [, lo] = C.limits?.cpv || [20, 30]; return v <= lo ? 'cpa-ok' : 'cpa-bad'; };
const COLS = [
  {k:'bud', t:'Orçamento'},
  {k:'sp', t:'Gastos', f:nz(M)},
  {k:'sn', t:'Vendas', f:nz(I)},
  {k:'sv', t:'Faturamento', f:nz(M)},
  {k:'lu', t:'Lucro', f:nz(M), cls:sgn, pill:1},
  {k:'roi', t:'ROI', f:v=>ok(v)?v.toFixed(2).replace('.',','):NA, cls:roiCls, pill:1},
  {k:'cpv', t:'CPA', f:nz(M), cls:cpaCls, pill:1},
  {k:'cl', t:'Cliques'},
  {k:'clt', t:'Cliques (Todos)', f:nz(I)},
  {k:'ob', t:'Cliques de Saída', f:nz(I)},
  {k:'cpcl', t:'CPC', f:nz(M)},
  {k:'ctr', t:'CTR', f:nz(v=>P(v,2))},
  {k:'ctrAll', t:'CTR (Todos)', f:nz(v=>P(v,2))},
  {k:'lpv', t:'Visualizações de Página', f:nz(I)},
  {k:'cplpv', t:'Custo / Vis. Página', f:nz(M)},
  {k:'c2lpv', t:'Connect Rate', f:nz(v=>P(v,1))},
  {k:'ld', t:'Leads (Meta)', f:nz(I)},
  {k:'cpl', t:'CPL', f:nz(M)},
  {k:'ic', t:'Initiate Checkout', f:nz(I)},
  {k:'cpic', t:'Custo / IC', f:nz(M)},
  {k:'cpc', t:'Custo / Conversa', f:nz(M)},
  {k:'cpm', t:'CPM', f:nz(M)},
  {k:'hook', t:'Hook', f:nz(v=>P(v,2))},
  {k:'cv', t:'Conversas', f:nz(I)},
  {k:'c2s', t:'Conversa → Venda', f:nz(P)},
  {k:'hold', t:'Hold', f:nz(v=>P(v,2))},
  {k:'tk', t:'Ticket Médio', f:nz(M)},
  {k:'im', t:'Impressões', f:nz(I)},
  {k:'rc', t:'Alcance', f:nz(I)},
  {k:'freq', t:'Frequência', f:nz(D2)},
  {k:'avgT', t:'Tempo Médio Vídeo', f:nz(SECS)},
  {k:'r25', t:'Retenção 25/50/75/100'},
  {k:'accs', t:'Conta'},
];
const EXP = {bud:'Quanto a campanha pode gastar por dia, já em reais pela cotação de hoje.',sp:'Quanto a Meta cobrou por este anúncio no período, em reais.',sn:'Vendas que vieram deste anúncio.',sv:'Soma das vendas que vieram deste anúncio.',lu:'Faturamento menos o gasto.',roi:'Quanto volta para cada R$ 1 gasto. Acima de 1,00 dá lucro.',cpv:'Quanto de anúncio cada venda custou.',cl:'Pessoas que clicaram para falar com você ou abrir a página.',clt:'Todo clique no anúncio, até em foto, perfil ou “ver mais”.',ob:'Cliques que levaram a pessoa para fora do Facebook e do Instagram.',cpcl:'Quanto custou cada clique no link. Alto costuma ser público errado.',ctr:'De cada 100 vezes que o anúncio aparece, quantas viram clique no link. Baixo costuma ser criativo fraco.',ctrAll:'De cada 100 vezes que o anúncio aparece, quantas recebem qualquer clique.',lpv:'Vezes que a página de venda abriu de verdade depois do clique.',cplpv:'Quanto custou cada página aberta.',c2lpv:'De cada 100 cliques, quantos abriram a página. Baixo costuma ser site lento.',ld:'Contatos ou conversas que a Meta contou.',cpl:'Quanto custou cada contato que a Meta contou.',ic:'Pessoas que chegaram à tela de pagamento.',cpic:'Quanto custou cada pessoa que chegou ao pagamento.',cpc:'Quanto custou cada conversa iniciada no WhatsApp.',cpm:'Custo para aparecer mil vezes. Sobe com público pequeno ou muita concorrência.',hook:'De cada 100 vezes que o vídeo aparece, quantas passam dos 3 segundos.',cv:'Conversas iniciadas no WhatsApp a partir do anúncio.',c2s:'De cada 100 conversas, quantas viram venda.',hold:'De cada 100 vezes que o vídeo aparece, quantas ficam 15 segundos ou vão até o fim.',tk:'Valor médio de cada venda.',im:'Vezes que o anúncio apareceu na tela de alguém.',rc:'Pessoas diferentes que viram o anúncio no período.',freq:'Quantas vezes a mesma pessoa viu o anúncio. Alta demais cansa o público.',avgT:'Tempo médio que cada pessoa assiste do vídeo.',r25:'De quem passou dos 3 segundos, quantos em cada 100 chegaram a 25, 50, 75 e 100% do vídeo.'};
const DEF_COLS = ['bud','sp','sn','sv','lu','roi','cpv','tk','im','cl','ctr','cpcl','cpm','cv','cpc','c2s','hook','hold','r25','freq'];
const LEVELS = [['camp','Campanhas'],['set','Conjuntos'],['ad','Anúncios']];
const PRESETS = [['all','Todas',DEF_COLS],['cus','Minhas Colunas',null]];
const visCols = () => { const useCus = C.preset === 'cus' && C.cols && C.cols.length; const ks = (useCus ? C.cols : DEF_COLS).filter(k => COLS.some(c=>c.k===k)); return ks.map(k => COLS.find(c=>c.k===k)); };
const money0 = v => M(v/100 * (rateFor(tToday()) || 0) * iofF()); // orçamento vem em centavos de dólar → R$ do dia
function setBud(adIds){ const A = ADS[adIds.find(i => ADS[i]?.ab || ADS[i]?.abl)]; return A ? {v:A.ab || A.abl, kind:A.ab ? 'Diário' : 'Total'} : (budgetOf(adIds) ? {...budgetOf(adIds), kind:'Campanha'} : null); }
function budgetOf(adIds){
  const camp = {}, sets = {};
  const anyAct = adIds.some(id => ADS[id]?.cst === 'ACTIVE');
  for (const id of adIds){ const a = ADS[id]; if (!a) continue; if (anyAct && a.cst !== 'ACTIVE') continue;
    if (a.cid && (a.cb || a.cbl)) camp[a.cid] = a.cb ? [a.cb,'Diário'] : [a.cbl,'Total'];
    else if (a.sid2 && (a.ab || a.abl)) sets[a.sid2] = a.ab ? [a.ab,'Diário'] : [a.abl,'Total']; }
  const all = [...Object.values(camp), ...Object.values(sets)]; if (!all.length) return null;
  const v = all.reduce((s,[x])=>s+x, 0), kind = all.every(([,k])=>k==='Diário') ? 'Diário' : all.every(([,k])=>k==='Total') ? 'Total' : 'Misto';
  return {v, kind};
}
function cellsFor(m, cols, r, isSub){
  return cols.map(col => {
    const dc = isSub ? '' : `data-dc="cel:${col.k}" data-dc-espera="320"`;
    if (col.k==='r25') return `<td ${dc}>${ok(m.r25) ? [m.r25,m.r50,m.r75,m.r100].map(v=>ok(v)?Math.round(v*100):'—').join(' / ') : NA}</td>`;
    if (col.k==='accs') return `<td>${r?.accs || NA}</td>`;
    if (col.k==='bud'){ const b = r?.bud, ed = WR.ok && !isSub && b && b.kind === 'Diário' && ((r?.kind === 'camp' && campOf(r)?.cb) || (r?.kind === 'set' && /^\d+$/.test(r.key))); return `<td class="bud ${ed ? 'bud-ed' : ''}" ${isSub ? '' : 'data-dc="cel:bud" data-dc-espera="320"'} ${ed ? `data-wbud="${esc(r.key)}" ` : ''}>${b ? `${money0(b.v)}${b.kind ? `<small>${b.kind}</small>` : ''}` : NA}</td>`; }
    if (col.k==='cl') return `<td ${dc}>${m.cl ? I(m.cl) : (m.im ? '0' : NA)}</td>`;
    const v = col.k==='cpcl' ? (m.cl ? m.sp/m.cl : null) : (col.k==='cpv' && !(m.sp>0)) ? null : m[col.k];
    const cl = (col.cls && ok(v) && (col.pill || (!isSub && Math.abs(v) >= 0.005))) ? col.cls(v) : '';
    const out = col.f(v);
    return col.pill && cl ? `<td ${dc}><span class="cr-m ${cl}">${out}</span></td>` : `<td class="${cl}" ${dc}>${out}</td>`;
  }).join('');
}
/* ---------- edição limitada na Meta (liga/desliga + orçamento diário) via /api/meta ---------- */
const WR = {ok:false, info:null, err:''};
const WLOG = 'painel-meta-log';
/* venda do WhatsApp que ganhou o anúncio depois: a Leona avisou a Meta sem o clique e o anúncio ficou sem a compra.
   Reenvia pelo servidor (/api/zap), uma vez só. A Meta não tira repetida aqui, então a marca é gravada ANTES do envio:
   número = hora em que a Meta recebeu · '?' = sem resposta, não insiste · 'x' = não é caso de reenviar. */
const ZK = 'painel-zap-v1', ZPG = '1124438724094804', ZOF = '84gv1oe7';
async function zapApi(body){
  const h = {'Content-Type':'application/json'}; if (SEC.panelKey) h['x-painel-key'] = SEC.panelKey; if (SEC.leona) h['x-leona-token'] = SEC.leona;
  const r = await fetch('/api/zap', {method:body ? 'POST' : 'GET', headers:h, body:body ? JSON.stringify(body) : undefined, signal:AbortSignal.timeout(55000)});
  const j = await r.json().catch(() => null); if (!r.ok || !j) throw Object.assign(new Error(j?.error || 'HTTP ' + r.status), {status:r.status, antes:[400, 401, 503].includes(r.status) && !!j}); return j;
}
function zapDeve(v){
  const de = addDays(tToday(), -6);
  return Object.values(SALES).filter(s => { const lk = C.links.sale[s.id], A = ADS[lk?.ad];
    return s.o === 'api' && s.d >= de && !s.sid && lk?.auto === 1 && !lk.z && !v[s.id] && A && !A.miss && A.pg === ZPG && saleOffer(s)?.id === ZOF && !isDisparo(s); });
}
async function zapEnvia(){
  if (!SEC.panelKey || !navigator.locks?.request) return;
  await navigator.locks.request('dash-zap', {ifAvailable:true}, async tem => { /* duas abas abertas: só uma envia */
    if (!tem) return;
    const Z = jget(ZK) || {}; Z.v ||= {}; if (Date.now() < (Z.ate || 0)) return;
    const L = zapDeve(Z.v).slice(0, 5); if (!L.length) return;
    L.forEach(s => { Z.v[s.id] = '?'; }); if (!jset(ZK, Z)) return; /* sem conseguir anotar, não envia */
    let j;
    try { j = await zapApi({itens:L.map(s => ({id:s.id, d:s.d, ad:C.links.sale[s.id].ad}))}); }
    catch(e){ if (e.antes) L.forEach(s => { delete Z.v[s.id]; }); Z.ate = Date.now() + 3600e3; jset(ZK, Z); return; } /* recusado antes de enviar: volta para a fila */
    for (const r of j.itens || []){
      const s = SALES[r.id]; if (!(r.id in Z.v)) continue;
      if (r.r === 'ok'){ Z.v[r.id] = Date.now(); if (C.links.sale[r.id]) C.links.sale[r.id].z = 1;
        if (s) window.NT?.push?.({k:'ok', offer:offTag(offerForSale(s)), title:`Venda de ${M(s.v)} enviada à Meta`, body:`O anúncio chegou depois; agora a Meta recebeu a compra com ele: <b>${esc(C.links.sale[r.id]?.l || '')}</b>`, plain:'Venda enviada à Meta', sub:s.nm || ''}, {silent:true}); }
      else if (r.r === 'fora' && !/sem o clique|não achad/.test(r.motivo || '')) Z.v[r.id] = 'x';
      else if (r.r !== 'duvida'){ delete Z.v[r.id]; Z.ate = Date.now() + 3600e3; Z.m = r.motivo || ''; }
    }
    jset(ZK, Z); saveC();
  });
}
async function metaW(method, body){
  const h = {'Content-Type':'application/json'}; if (SEC.panelKey) h['x-painel-key'] = SEC.panelKey;
  const ord = method === 'POST' ? 1 : 0; window.__envios = (window.__envios || 0) + ord; /* ordem indo para a Meta: a recarga automática espera */
  let r, j; try { r = await fetch('/api/meta' + (method === 'GET' ? '?op=ping' : ''), {method, headers:h, body: body ? JSON.stringify(body) : undefined}); j = await r.json().catch(() => ({})); } finally { window.__envios -= ord; }
  if (!r.ok) { const e = new Error(j.error || ('HTTP ' + r.status)); e.cfg = j.configured === false; throw e; } return j;
}
/* a Vercel aceita 50 itens por pedido e calava o resto: manda em blocos. Bloco sem resposta volta como falha, item por item */
/* alterar gasta mais cota (3 pontos + 1 de leitura): a leitura cede a vez */
const anotaEdit = (it, dry) => { for (const x of it){ const A = ADS[idsDe(String(x.id))[0]], a = C.accounts.find(q => q.id === A?.a); if (a) anota(actId(a), dry ? 1 : 4); } };
async function metaLote(b){
  const out = []; for (let i = 0; i < b.items.length; i += 20){ const it = b.items.slice(i, i + 20);
    anotaEdit(it, b.dry);
    try { const r = (await metaW('POST', {...b, items:it})).results || []; it.forEach(x => out.push(r.find(y => String(y.id) === String(x.id)) || {id:String(x.id), ok:false, error:'a Meta não respondeu por este item'})); }
    catch(e){ it.forEach(x => out.push({id:String(x.id), ok:false, error:e.message})); } }
  return {op:b.op, dry:!!b.dry, results:out, at:new Date().toISOString()};
}
/* falhou ou não respondeu: a ordem pode ter valido mesmo assim. Lê a Meta de novo antes de afirmar. Devolve id → true (aplicou), false (não) ou null (não deu para saber) */
async function wConfere(op, fs, value){
  await new Promise(r => setTimeout(r, 2500));
  /* pergunta à Meta só deste item e sempre de novo: uma leitura que já estava a caminho traz o estado de antes da ordem */
  const ler = async r => { const id = String(r.id), k = idsDe(id)[0], A = ADS[k], tk = A && SEC.tokens[A.a]; if (!tk) return [id, null];
    let j; try { j = await (await fto(G(id, {fields:op === 'status' ? 'status,effective_status' : 'daily_budget', _:Date.now()}, tk))).json(); } catch(_){ return [id, null]; }
    if (!j || j.error || (op === 'status' ? !j.status : !j.daily_budget)) return [id, null];
    const v = op !== 'status' ? +j.daily_budget : !j.effective_status || (j.effective_status === 'IN_PROCESS' && ADS[id] === undefined) ? j.status : j.effective_status; FEITO[id + (op === 'status' ? 's' : 'b')] = {v, at:Date.now()};
    for (const x of idsDe(id)){ const a = ADS[x]; a.lt = Date.now(); if (String(a.cid) === id) a[op === 'status' ? 'cst' : 'cb'] = v; else if (String(a.sid2) === id) a[op === 'status' ? 'sst' : 'ab'] = v; else if (op === 'status') a.st = v; }
    return [id, op === 'status' ? j.status === value : v === r.quer]; };
  const out = {}; for (let i = 0; i < fs.length; i += 5) for (const [id, ok] of await Promise.all(fs.slice(i, i + 5).map(ler))) out[id] = ok;
  saveAds(); LVV++; VIEW && render(); return out;
}
const wDiz = (ok, nome, erro, op, value) => ok === true ? ['warn', 'A Meta demorou, mas aplicou', nome] : ok === false ? ['warn', 'A Meta não aplicou', `${nome}: ${erro}. ${op === 'status' ? (value === 'PAUSED' ? 'Continua ligada.' : 'Continua pausada.') : 'O orçamento continua o mesmo.'}`]
  : ['warn', 'Não sei se a Meta aplicou', `${nome}: ${erro}. Confira no Gerenciador antes de decidir.`];
async function wPing(){
  if (!SEC.panelKey){ WR.ok = false; WR.err = 'Sem chave do painel.'; return WR; }
  try { const j = await metaW('GET'); WR.info = j; WR.ok = !!j.canWrite; WR.err = j.canWrite ? '' : 'O token não tem a permissão ads_management.'; }
  catch(e){ WR.ok = false; WR.err = e.message; }
  VIEW && renderTable(); return WR;
}
setTimeout(wPing, 2500);
/* curva de retenção: toda etapa sobre as impressões (r25… vêm sobre as views de 3s; misturar as bases fazia a curva subir) */
const retCurve = (m, lb) => [m.hook, m.r25, m.r50, m.r75, m.r100].map((v, i) => [lb[i], !i ? v : ok(v) && ok(m.hook) ? v * m.hook : NaN]);
const campOf = r => { const id = r?.ids?.find(i => ADS[i]?.cid === r.key) || r?.ids?.[0]; return id ? ADS[id] : null; };
const rowByKey = k => LASTL.find(r => r.key === k);
const brl = v => M(v);
const toBRL = cents => cents / 100 * (rateFor(tToday()) || 0) * iofF();
const toUSDc = brlV => Math.round(brlV / ((rateFor(tToday()) || 0) * iofF()) * 100);
function wConfirm(title, lines, okTxt, onOk){
  let m = document.getElementById('wConf'); if (!m){ m = document.createElement('div'); m.id = 'wConf'; m.className = 'ov'; document.body.appendChild(m); }
  m.innerHTML = `<div class="card modal wc" role="dialog" aria-modal="true"><h3>${title}</h3><div class="wc-l">${lines}</div>
    <p class="wc-n">A alteração vai direto pra Meta. Ela fica registrada em Configurações → Edição na Meta.</p>
    <div class="wc-a"><button class="btn ghost" data-wc="x">Cancelar</button><button class="btn" data-wc="ok">${okTxt}</button></div></div>`;
  m.classList.add('on');
  m.onclick = async e => { const a = e.target.closest('[data-wc]')?.dataset.wc; if (e.target === m || a === 'x'){ m.classList.remove('on'); return; }
    if (a === 'ok'){ const b = e.target; b.disabled = true; b.textContent = 'Enviando…'; try { await onOk(); } finally { m.classList.remove('on'); } } };
}
function wLog(j){ try { const L = JSON.parse(localStorage.getItem(WLOG) || '[]'); j.results.forEach(r => L.unshift({at:j.at, op:j.op, id:r.id, n:r.name, b:r.before, a:r.after, ok:r.ok && !r.skip, err:r.error || ''})); localStorage.setItem(WLOG, JSON.stringify(L.slice(0, 300))); } catch(_){} setTimeout(() => window.FE?.verba?.(), 0); }
function wTargets(keys, kind){
  const lv = C.level || 'camp';
  return keys.map(k => { const r = rowByKey(k); if (!r) return null;
    if (lv === 'ad') return {id:k, name:r.name};
    if (lv === 'set'){ const A = ADS[r.ids?.[0]]; return /^\d+$/.test(k) ? {id:k, name:r.name, cb:A?.ab || 0} : null; }
    const a = campOf(r); return a?.cid ? {id:a.cid, name:r.name, cb:a.cb} : null; }).filter(Boolean);
}
/* aplica direto (1 item, a pedido: sem janela de confirmação). O servidor valida tudo igual à prévia. */
const accTokensMap = () => { const m = {}; (C.accounts || []).forEach(a => { const id = actId(a).replace(/^act_/, ''); if (id && SEC.tokens?.[a.id]) m[id] = SEC.tokens[a.id]; }); return m; };
async function wApply(op, items, value){
  const b = {op, items, value, tokens:accTokensMap()}, j = op === 'rename' ? await metaW('POST', b) : await metaLote(b);
  wLog(j); const done = j.results.filter(r => r.ok); marca(op, done);
  done.forEach(r => { const rid = String(r.id); for (const id in ADS){ const a = ADS[id];
    if (op === 'status'){ if (String(a.cid) === rid) a.cst = r.after; if (String(a.sid2) === rid) a.sst = r.after; if (String(id) === rid) a.st = stNovo(a.st, r.after); }
    else if (op === 'rename'){ if (String(a.cid) === rid && (!REN_AT[rid] || REN_AT[rid].n === items[0].name)) a.c = r.after; }
    else { if (String(a.cid) === rid) a.cb = r.after; if (String(a.sid2) === rid) a.ab = r.after; } } });
  try { localStorage.setItem(AK, JSON.stringify(ADS)); } catch(_){}
  LVV++; VIEW && render();
  return j;
}
const idsDe = id => Object.keys(ADS).filter(x => x === String(id) || String(ADS[x]?.cid) === String(id) || String(ADS[x]?.sid2) === String(id));
const campNome = id => { const A = ADS[idsDe(id)[0]]; return A ? (String(A.cid) === String(id) ? A.c : String(A.sid2) === String(id) ? A.sn2 : A.n) || '' : ''; };
/* campanha ligada não quer dizer anúncio no ar (20/12) */
function semRodar(ids){
  const T = ids.map(id => ADS[id]).filter(A => A && !A.miss && A.st), V = T.filter(A => A.st !== 'DELETED' && A.st !== 'ARCHIVED'), st = V.map(adSt); if (V.some(isOn) || !T.length) return '';
  if (!st.length) return 'o anúncio dela foi apagado ou arquivado';
  if (V.some((A, i) => /^(ACTIVE|CAMPAIGN_PAUSED|ADSET_PAUSED)$/.test(st[i]))) return 'a campanha ou o conjunto acima está em pausa';
  return st.some(x => /^(PENDING_REVIEW|IN_PROCESS|PREAPPROVED)$/.test(x)) ? 'o anúncio ainda está em análise na Meta' : st.includes('DISAPPROVED') ? 'o anúncio foi reprovado pela Meta' : st.includes('WITH_ISSUES') ? 'a Meta acusa problema no anúncio' : 'nenhum anúncio dela está rodando';
}
async function wRun(op, items, value, labelOf, mudo){ /* mudo: várias em sequência, quem chamou avisa uma vez só; falha avisa sempre */
  if (items.length === 1){
    const it = items[0], prev = [];
    if (op === 'budget'){
      for (const id in ADS){ const a = ADS[id];
        if (a.cid === it.id){ prev.push([id,'cb',a.cb]); a.cb = it.cents; }
        if (a.sid2 === it.id){ prev.push([id,'ab',a.ab]); a.ab = it.cents; }
      }
      LVV++; VIEW && render();
    }
    try { const j = await wApply(op, items, value), r = j.results[0] || {};
      const okN = (title, body) => mudo ? 0 : window.NT?.push ? NT.push({k:'ok', title, body, sub:r.name || ''}) : toast(title);
      if (!r.ok){
        prev.forEach(([id,f,v]) => { if (ADS[id]) ADS[id][f] = v; });
        LVV++; VIEW && render(); /* o botão volta ao estado de antes: só muda com a Meta confirmando */
        toast('A Meta não confirmou. Conferindo lá…');
        const c = await wConfere(op, [{id:it.id, quer:it.cents}], value), [k, title, body] = wDiz(c[String(it.id)], r.name || campNome(it.id), r.error || 'sem resposta', op, value);
        window.NT?.push ? NT.push({k, title, body:esc(body)}) : toast(title + '. ' + body);
      }
      else if (op === 'status'){ const al = r.after === 'ACTIVE' ? semRodar(idsDe(it.id)) : ''; okN(r.after === 'ACTIVE' ? 'Ativada na Meta' : 'Pausada na Meta', esc(r.name || '') + (al ? `. Atenção: ${al}` : '')); }
      else okN('Orçamento atualizado', r.skip ? `Já estava em ${brl(toBRL(r.after))}` : `${brl(toBRL(r.before))} → ${brl(toBRL(r.after))}`);
    } catch(e){
      prev.forEach(([id,f,v]) => { if (ADS[id]) ADS[id][f] = v; });
      if (prev.length){ LVV++; VIEW && render(); }
      toast('Meta: ' + e.message);
    }
    return;
  }
  let dry; try { dry = await metaLote({op, items, value, dry:true, tokens:accTokensMap()}); } catch(e){ return toast('Meta: ' + e.message); }
  const okR = dry.results.filter(r => r.ok && !r.skip), bad = dry.results.filter(r => !r.ok), same = dry.results.filter(r => r.skip);
  const lines = okR.map(r => `<div class="wc-r"><span>${esc(r.name || r.id)}</span><b>${labelOf(r)}</b></div>`).join('')
    + bad.map(r => `<div class="wc-r err"><span>${esc(r.name || r.id)}</span><b>${esc(r.error)}</b></div>`).join('')
    + (same.length ? `<div class="wc-r mut"><span>${same.length} já ${same.length > 1 ? 'estão' : 'está'} assim</span><b>sem mudança</b></div>` : '');
  if (!okR.length) return wConfirm('Nada pra alterar', lines || '<p class="wc-n">Nenhum item válido.</p>', 'Fechar', async () => {});
  wConfirm(`Confirmar ${okR.length} alteraç${okR.length > 1 ? 'ões' : 'ão'}`, lines, 'Confirmar na Meta', async () => {
    const send = items.filter(i => okR.some(r => r.id === String(i.id)));
    const prev = [];
    send.forEach(it => { for (const id in ADS){ const a = ADS[id];
      if (op === 'status'){
        if (a.cid === String(it.id)){ prev.push([id,'cst',a.cst]); a.cst = value; }
        if (a.sid2 === String(it.id)){ prev.push([id,'sst',a.sst]); a.sst = value; }
        if (id === String(it.id)){ prev.push([id,'st',a.st]); a.st = stNovo(a.st, value); }
      } else {
        if (a.cid === String(it.id)){ prev.push([id,'cb',a.cb]); a.cb = it.cents; }
        if (a.sid2 === String(it.id)){ prev.push([id,'ab',a.ab]); a.ab = it.cents; }
      } } });
    LVV++; VIEW && render();
    try {
      const j = await metaLote({op, items:send, value, tokens:accTokensMap()});
      wLog(j); marca(op, j.results); const done = j.results.filter(r => r.ok && !r.skip), fail = j.results.filter(r => !r.ok);
      fail.forEach(r => prev.forEach(([id,f,v]) => { const a = ADS[id]; if (a && (a.cid === r.id || a.sid2 === r.id || id === r.id)) a[f] = v; }));
      if (fail.length){ LVV++; VIEW && render(); }
      try { localStorage.setItem(AK, JSON.stringify(ADS)); } catch(_){}
      const msg = fail.length ? `${done.length} aplicada(s), ${fail.length} sem confirmação. Conferindo na Meta…` : `${done.length} alteraç${done.length > 1 ? 'ões aplicadas' : 'ão aplicada'}`;
      if (fail.length){ const c = await wConfere(op, fail.map(r => ({id:r.id, quer:send.find(x => String(x.id) === String(r.id))?.cents})), value);
        const L = fail.map(r => { const x = c[String(r.id)]; return `${esc(r.name || campNome(r.id))}: ${x === true ? 'aplicou' : x === false ? 'não aplicou (' + esc(r.error || 'erro') + ')' : 'não deu para saber, confira no Gerenciador'}`; }), body = `${done.length} aplicada(s) na hora.<br>` + L.join('<br>');
        return window.NT?.push ? NT.push({k:'warn', title:'Nem tudo foi confirmado pela Meta', body, plain:`${fail.length} sem confirmação`}) : toast(`${fail.length} sem confirmação da Meta`); }
      const al = op === 'status' && value === 'ACTIVE' ? done.map(r => [r, semRodar(idsDe(r.id))]).filter(x => x[1]).map(([r, t]) => `<br>Atenção, ${esc(r.name || '')}: ${t}`).join('') : '';
      window.NT?.push ? NT.push({k:al?'warn':'ok', title:op==='status'?'Status atualizado':'Orçamento atualizado', body:msg + al}) : toast(msg);
    } catch(e){
      prev.forEach(([id,f,v]) => { if (ADS[id]) ADS[id][f] = v; });
      LVV++; VIEW && render();
      toast('Meta: ' + e.message);
    }
  });
}
function wStatus(keys, value){
  const t = wTargets(keys); if (!t.length) return toast('Nada selecionado que dê pra alterar.');
  return wRun('status', t.map(x => ({id:x.id})), value, r => r.after === 'ACTIVE' ? 'Ligar' : 'Pausar');
}
function wBudgetAsk(keys, anchor){
  const t = wTargets(keys).filter(x => x.cb); if (!t.length) return toast('Sem orçamento diário nesse nível (pode estar na campanha ou no conjunto).');
  const cur = t.length === 1 ? toBRL(t[0].cb) : null;
  const presets = [8, 20, 40, 60, 80, 100, 150, 200, 300, 500];
  let m = document.getElementById('wConf'); if (!m){ m = document.createElement('div'); m.id = 'wConf'; m.className = 'ov'; document.body.appendChild(m); }
  m.innerHTML = `<div class="card modal wc" role="dialog" aria-modal="true" style="max-width:420px;padding:22px;border-radius:20px;background:rgba(16,17,20,.96);border:1px solid rgba(255,255,255,.09);box-shadow:0 24px 60px rgba(0,0,0,.65)">
    <div class="wc-hd" style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:14px">
      <div>
        <h3 style="margin:0;font-size:16px;font-weight:600;letter-spacing:-.01em">Orçamento diário${t.length > 1 ? ` · ${t.length} itens` : ''}</h3>
        ${t.length === 1 ? `<p class="wc-n" style="margin:4px 0 0;font-size:12px;color:var(--sec)">${esc(t[0].name)} · atual <b style="color:#fff">${brl(cur)}</b></p>` : `<p class="wc-n" style="margin:4px 0 0;font-size:12px;color:var(--sec)">Aplicar novo valor diário para ${t.length} selecionados</p>`}
      </div>
      <button class="cd-x" type="button" data-wc="x" aria-label="Fechar" style="width:28px;height:28px;border-radius:8px;flex-shrink:0">×</button>
    </div>
    <div class="wc-in" style="display:flex;align-items:center;gap:8px;padding:12px 16px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);margin-bottom:14px">
      <span style="font-size:16px;font-weight:500;color:var(--sec)">R$</span>
      <input id="wcV" inputmode="decimal" value="${cur ? String(cur.toFixed(2)).replace('.', ',') : ''}" placeholder="20,00" style="width:100%;background:none;border:0;outline:0;color:#fff;font-size:28px;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums">
    </div>
    <div class="wc-sug" style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:16px">${presets.map(p => `<button type="button" data-wcp="${p}" style="padding:7px 4px;border-radius:10px;font-size:12px;font-weight:500;cursor:pointer;transition:.15s">R$ ${p}</button>`).join('')}</div>
    <div class="wc-meta" style="display:flex;align-items:center;justify-content:space-between;font-size:12px;color:var(--sec);padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.025);margin-bottom:18px"><span id="wcU"></span></div>
    <div class="wc-a" style="display:flex;gap:8px;justify-content:flex-end">
      <button class="btn ghost" data-wc="x" style="flex:1;padding:10px 14px;border-radius:12px">Cancelar</button>
      <button class="btn" data-wc="go" style="flex:1.4;padding:10px 14px;border-radius:12px;font-weight:600">${t.length === 1 ? 'Aplicar' : 'Revisar'}</button>
    </div>
  </div>`;
  m.classList.add('on');
  const inp = m.querySelector('#wcV');
  const upd = () => {
    const v = num(inp.value);
    m.querySelector('#wcU').textContent = v > 0 ? `≈ US$ ${(toUSDc(v) / 100).toFixed(2)}/dia na Meta` : '';
    m.querySelectorAll('[data-wcp]').forEach(b => b.classList.toggle('on', Math.abs(v - (+b.dataset.wcp)) < 0.01));
  };
  inp.addEventListener('input', upd); upd(); setTimeout(() => { inp.focus(); inp.select(); }, 60);
  const go = () => { const v = num(inp.value); if (!(v > 0)) return; const c = toUSDc(v); m.classList.remove('on'); wRun('budget', t.map(x => ({id:x.id, cents:c})), null, r => `${brl(toBRL(r.before))} → ${brl(toBRL(r.after))}`); };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); if (e.key === 'Escape') m.classList.remove('on'); });
  m.onclick = e => {
    const p = e.target.closest('[data-wcp]');
    if (p){ inp.value = String((+p.dataset.wcp).toFixed(2)).replace('.', ','); upd(); inp.focus(); return; }
    const a = e.target.closest('[data-wc]')?.dataset.wc;
    if (e.target === m || a === 'x') m.classList.remove('on');
    if (a === 'go') go();
  };
}
document.addEventListener('click', async e => {
  if (e.target.closest('#wPingB')){ const b = e.target.closest('#wPingB'); b.textContent = 'Testando…'; await wPing(); const el = document.getElementById('wSt');
    if (el) el.innerHTML = WR.ok ? `<b class="ok">● Conectado</b> · ${esc(WR.info?.name || '')} · ${(WR.info?.accounts || []).length} conta(s) liberada(s)` : `<b>○ Não conectado</b> · ${esc(WR.err)}`; b.textContent = 'Testar conexão'; return; }
  const s = e.target.closest('[data-wst]'); if (s){ e.stopPropagation(); const r = rowByKey(s.dataset.wst); s.classList.toggle('on'); const on = s.classList.contains('on'); s.title = on ? 'Ativo · clique para pausar' : 'Pausado · clique para ativar'; s.setAttribute('aria-label', on ? 'Ativo' : 'Pausado'); s.classList.add('busy'); return Promise.resolve(wStatus([s.dataset.wst], r?.active ? 'PAUSED' : 'ACTIVE')).finally(() => s.classList.remove('busy')); }
  const b = e.target.closest('[data-wbud]'); if (b){ e.stopPropagation(); return wBudgetAsk([b.dataset.wbud]); }
}, true);

/* ---------- trocar o nome da campanha na própria linha ----------
   lápis ou dois cliques no nome: Enter ou clicar fora salva, Esc cancela. O nome muda na hora e volta se a Meta recusar. */
let REN = null;
const canRen = r => WR.ok && r?.kind === 'camp' && /^\d+$/.test(r.key);
function renStart(key){
  const r = rowByKey(key), box = $c('#crTable').querySelector(`[data-ren="${key}"]`)?.closest('.cr-name'), w = box?.querySelector('.nmw');
  if (REN || !canRen(r) || !w) return;
  const inp = document.createElement('input'); inp.className = 'ren-in'; inp.value = r.name; inp.maxLength = 200; inp.spellcheck = false; inp.setAttribute('aria-label', 'Nome da campanha');
  const hint = document.createElement('small'); hint.className = 'ren-h'; hint.textContent = 'Enter salva · Esc cancela';
  REN = {key, inp}; box.classList.add('ren'); w.replaceWith(inp); inp.after(hint); inp.focus(); inp.select(); inp.scrollLeft = 0;
  const end = save => {
    if (REN?.inp !== inp) return;
    const n = inp.value.replace(/\s+/g, ' ').trim(), go = save && n && n !== r.name, dirty = REN.dirty; REN = null;
    const t = w.querySelector('.nmt'); if (go){ t.textContent = n; }
    hint.remove(); inp.replaceWith(w); box.classList.remove('ren');
    if (go) renSave(key, r.name, n); else if (dirty) setTimeout(() => VIEW && renderTable(), 250);
  };
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter'){ e.preventDefault(); end(true); } else if (e.key === 'Escape'){ e.preventDefault(); end(false); } });
  inp.addEventListener('blur', () => { if (document.activeElement !== inp) end(true); }); /* trocar de janela para copiar um nome não fecha */
}
async function renSave(cid, old, n){
  const ids = Object.keys(ADS).filter(id => String(ADS[id]?.cid) === cid), offs = () => ids.map(id => adOffer(id)?.id), back = msg => { if (REN_AT[cid] && REN_AT[cid].n !== n) return; /* já trocou de novo: vale o último */ delete REN_AT[cid]; put(old); if (pin){ delete C.pinOffer[pin]; saveC(); } LVV++; VIEW && render(); toast('O nome não mudou: ' + msg); };
  const put = v => { ids.forEach(id => ADS[id].c = v); LVV++; };
  let pin = '';
  if (passCamp(old) && !passCamp(n)) return back('com ele a campanha sumiria da lista, por causa do filtro de nomes em Configurações.');
  const was = offs(); REN_AT[cid] = {n, at:Date.now()}; put(n);
  /* a oferta nunca depende do nome: se o novo nome mudasse a oferta, fica presa pelo ID */
  const i = offs().findIndex((o, j) => o !== was[j]);
  const to = i < 0 ? '' : [was[i], offs()[i]].find(x => S.offers.some(o => o.id === x)); /* sem oferta antes: vale a do nome novo, para o histórico todo */
  if (to && !C.pinOffer?.['ca:' + cid]){ pin = 'ca:' + cid; (C.pinOffer ||= {})[pin] = to; saveC(); LVV++; }
  try {
    const j = await wApply('rename', [{id:cid, name:n}]), r = j.results[0] || {};
    if (!r.ok) return back(r.error || 'erro na Meta');
    if (REN_AT[cid]?.n === n) REN_AT[cid] = {n:r.after, at:Date.now()};
    window.NT?.push ? NT.push({k:'ok', title:'Nome da campanha alterado', body:esc(r.after), sub:'antes: ' + old}) : toast('Nome da campanha alterado');
  } catch(e){ back(e.message); }
}
document.addEventListener('click', e => { const b = e.target.closest('button[data-ren]'); if (b){ e.stopPropagation(); renStart(b.dataset.ren); } }, true);
document.addEventListener('dblclick', e => { const k = e.target.closest('.cr-table td.nm .nmt')?.closest('.cr-name').querySelector('[data-ren]')?.dataset.ren; if (k){ e.preventDefault(); renStart(k); } });

/* ---------- seleção múltipla ---------- */
/* a seleção fica guardada por aba: campanhas marcadas filtram Conjuntos e Anúncios (como no Gerenciador) */
const PICK = {camp:new Set(), set:new Set(), ad:new Set()}; let SEL = PICK.camp, LASTL = [], LAST_SEL = null;
function byParent(rows, lv){
  const ups = (lv === 'set' ? ['camp'] : lv === 'ad' ? ['camp', 'set'] : []).filter(u => PICK[u].size);
  if (!ups.length) return rows;
  const at = {};
  for (const c of VIEW.list) for (const a of Object.values(c.ads)) at[a.ad] = [a.acc, a.camp, a.set];
  const of = id => at[id] || [ADS[id]?.a, ADS[id]?.c, ADS[id]?.sn2];
  if (ups.length === 2){ /* conjunto marcado de uma campanha que saiu da seleção deixa de valer */
    const ok = new Set([...new Set([...Object.keys(at), ...Object.keys(ADS)])].filter(id => PICK.camp.has(lvKey('camp', id, ...of(id)))).map(id => lvKey('set', id, ...of(id))));
    for (const k of [...PICK.set]) if (!ok.has(k)) PICK.set.delete(k);
    if (!PICK.set.size) ups.pop();
  }
  return rows.filter(r => r.ids.some(id => { const x = of(id);
    return ups.every(u => PICK[u].has(lvKey(u, id, ...x))); }));
}
function syncSelUI(){
  document.querySelectorAll('[data-sel]').forEach(c => { const on = SEL.has(c.dataset.sel); c.checked = on; c.closest('tr')?.classList.toggle('sel', on); });
  const all = document.querySelector('[data-selall]'); if (all) all.checked = !!(LASTL.length && LASTL.every(r => SEL.has(r.key)));
  bulkBar(); levelTabs();
}
function levelTabs(){
  const el = $c('#crLevel'), lv = C.level || 'camp'; if (el) el.innerHTML = LEVELS.map(([v,t]) => `<button data-clevel="${v}" class="${v===lv?'on':''}">${t}${PICK[v].size ? `<i class="lv-n" data-lvclr="${v}" title="Limpar seleção">${PICK[v].size} ✕</i>` : ''}</button>`).join('');
}
function selectRange(fromKey, toKey, on){
  const i1 = LASTL.findIndex(r => r.key === fromKey), i2 = LASTL.findIndex(r => r.key === toKey);
  if (i1 < 0 || i2 < 0) return false;
  for (let i = Math.min(i1, i2); i <= Math.max(i1, i2); i++){ on ? SEL.add(LASTL[i].key) : SEL.delete(LASTL[i].key); }
  return true;
}
function bulkBar(){
  const b = $c('#crBulk'); if (!b) return; const n = SEL.size, lv = C.level || 'camp';
  b.classList.toggle('on', !!n); b.closest('.ut-box')?.classList.toggle('bulk', !!n); if (!n) return;
  const rows = LASTL.filter(r => SEL.has(r.key)), link = amLinkMany(lv, rows);
  b.innerHTML = `<span class="bk-n"><b>${n}</b> selecionad${n > 1 ? 'os' : 'o'}</span><span class="bk-sep"></span>
    <button data-bk="tag"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12l-8 8-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.2"/></svg>Marcar Tag</button>
    <button data-bk="untag">Tirar Tags</button>
    ${WR.ok && ['camp', 'set', 'ad'].includes(lv) ? `<span class="bk-sep"></span><button data-bk="on"><i class="bk-dot on"></i>Ligar</button><button data-bk="off"><i class="bk-dot"></i>Pausar</button>${lv === 'camp' || lv === 'set' ? '<button data-bk="bud">Orçamento</button>' : ''}` : ''}
    ${link ? `<a href="${link}" target="_blank" rel="noopener" class="bk-a"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>Editar no Gerenciador</a>` : ''}
    <button data-bk="clr" class="bk-x" title="Limpar seleção">✕</button>`;
}
function amLinkMany(lv, rows){
  const byAct = {};
  rows.forEach(r => { (r.ids || (r.c ? Object.keys(r.c.ads) : [])).forEach(id => { const a = ADS[id]; if (!a) return; const act = (C.accounts.find(x => x.id === a.a)?.act || '').replace(/^act_/, ''); if (!act) return;
    const v = lv === 'camp' ? a.cid : lv === 'set' ? a.sid2 : id; if (v) (byAct[act] ||= new Set()).add(v); }); });
  const acts = Object.keys(byAct); if (acts.length !== 1) return acts.length ? '' : '';
  const ids = [...byAct[acts[0]]].join(','), base = 'https://adsmanager.facebook.com/adsmanager/manage/';
  return lv === 'camp' ? `${base}campaigns?act=${acts[0]}&selected_campaign_ids=${ids}` : lv === 'set' ? `${base}adsets?act=${acts[0]}&selected_adset_ids=${ids}` : `${base}ads?act=${acts[0]}&selected_ad_ids=${ids}`;
}
document.addEventListener('change', e => {
  const c = e.target.closest?.('[data-sel]'); if (c){ c.checked ? SEL.add(c.dataset.sel) : SEL.delete(c.dataset.sel); LAST_SEL = c.dataset.sel; syncSelUI(); return; }
  if (e.target.matches?.('[data-selall]')){ if (e.target.checked) LASTL.forEach(r => SEL.add(r.key)); else SEL.clear(); LAST_SEL = null; VIEW && renderTable(); }
});
document.addEventListener('click', e => {
  const ck = e.target.closest?.('[data-sel]');
  if (ck && e.shiftKey && LAST_SEL != null){
    e.stopPropagation();
    selectRange(LAST_SEL, ck.dataset.sel, ck.checked);
    LAST_SEL = ck.dataset.sel;
    syncSelUI();
    window.getSelection?.()?.removeAllRanges?.();
    return;
  }
  if (e.target.closest('td.ck,th.ck')){ e.stopPropagation(); return; }
  if ((e.shiftKey || e.ctrlKey || e.metaKey) && !e.target.closest('button,a,input,select,.sw')){
    const tr = e.target.closest('tr');
    const c = tr?.querySelector('[data-sel]');
    if (c){
      e.preventDefault(); e.stopPropagation();
      const k = c.dataset.sel;
      if (e.shiftKey && LAST_SEL != null) selectRange(LAST_SEL, k, true);
      else SEL.has(k) ? SEL.delete(k) : SEL.add(k);
      LAST_SEL = k;
      syncSelUI();
      window.getSelection?.()?.removeAllRanges?.();
      return;
    }
  }
  const b = e.target.closest('[data-bk]'); if (!b) return; const lv = C.level || 'camp';
  if (b.dataset.bk === 'clr'){ SEL.clear(); return VIEW && renderTable(); }
  if (b.dataset.bk === 'untag'){ [...SEL].forEach(k => delete (C.tags ||= {})[lv + ':' + k]); saveC(); return VIEW && renderTable(); }
  if (b.dataset.bk === 'tag'){ e.stopPropagation(); tagPop(b, [...SEL]); }
  if (b.dataset.bk === 'on' || b.dataset.bk === 'off'){ e.stopPropagation(); wStatus([...SEL], b.dataset.bk === 'on' ? 'ACTIVE' : 'PAUSED'); }
  if (b.dataset.bk === 'bud'){ e.stopPropagation(); wBudgetAsk([...SEL]); }
}, true);

/* ---------- tags locais (só no painel; não mexe na Meta) ---------- */
const TAG_PRE = ['Teste Novo', 'Testando', 'Vencedor', 'Escalar', 'Escalar Depois', 'Religar', 'Observar', 'Pausar'];
const tagsOf = (lv, key) => (C.tags || {})[lv + ':' + baseK(key)] || [];
const TGI = {Testando:'<path d="M9 3h6M10 3v6L5 18a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3L14 9V3"/><path d="M7.5 15h9"/>', Religar:'<path d="M12 3v8"/><path d="M6.4 7.4a8 8 0 1 0 11.2 0"/>'};
const tagMini = t => `<span class="tg t-${tagCls(t)}">${esc(t)}</span>`; /* tag escrita e colorida (a pedido 06/12: nada de ícone) */
const tagCls = t => ({'Teste Novo':'tes', 'Testando':'tes', 'Vencedor':'esc', 'Escalar':'esc', 'Escalar Depois':'esc', 'Religar':'rel', 'Observar':'obs', 'Pausar':'rel'})[t] || 'oth';
const amLink = (lv, r) => {
  const id = r.ids?.[0] || (r.c ? Object.keys(r.c.ads)[0] : null), a = id && ADS[id]; if (!a) return '';
  const act = (C.accounts.find(x => x.id === a.a)?.act || '').replace(/^act_/, ''); if (!act) return '';
  const base = 'https://adsmanager.facebook.com/adsmanager/manage/';
  if (lv === 'camp' && a.cid) return `${base}campaigns?act=${act}&selected_campaign_ids=${a.cid}`;
  if (lv === 'ad') return `${base}ads?act=${act}&selected_ad_ids=${id}`;
  if (lv === 'set' && a.sid2) return `${base}adsets?act=${act}&selected_adset_ids=${a.sid2}`;
  return `${base}ads?act=${act}&selected_ad_ids=${(r.c ? Object.keys(r.c.ads) : [id]).join(',')}`;
};
function tagPop(btn, key){
  const lv = C.level || 'camp', keys = (Array.isArray(key) ? key : [key]).filter(Boolean);
  if (!keys.length) return;
  const cur = keys.length === 1 ? tagsOf(lv, keys[0]) : TAG_PRE.concat(Object.values(C.tags || {}).flat()).filter(t => keys.every(k => tagsOf(lv, k).includes(t)));
  const all = [...new Set([...TAG_PRE, ...Object.values(C.tags || {}).flat()])];
  let p = document.getElementById('tgPop'); if (!p){ p = document.createElement('div'); p.id = 'tgPop'; document.body.appendChild(p); }
  p.innerHTML = `<h5>Tags${keys.length > 1 ? ` · ${keys.length} itens` : ''}</h5>${all.map(t => `<label class="tgp-i"><input type="checkbox" value="${esc(t)}" ${cur.includes(t)?'checked':''}><span class="tg t-${tagCls(t)}">${esc(t)}</span></label>`).join('')}
    <input class="tgp-n" placeholder="Nova tag e Enter" maxlength="24">`;
  p.classList.add('on');
  if (btn?.isConnected){
    const z = parseFloat(document.documentElement.style.zoom) || 1, r = btn.getBoundingClientRect();
    let x = r.left / z, y = r.bottom / z + 6;
    x = Math.max(8, Math.min(x, innerWidth / z - 240));
    if (y + (p.offsetHeight || 280) > innerHeight / z) y = Math.max(8, r.top / z - (p.offsetHeight || 280) - 6);
    p._pos = { x, y };
  }
  if (p._pos){ p.style.left = p._pos.x + 'px'; p.style.top = p._pos.y + 'px'; }
  const set = (t, on) => { C.tags ||= {}; keys.forEach(kk => { const k = lv + ':' + baseK(kk), ts = new Set(C.tags[k] || []); on ? ts.add(t) : ts.delete(t); if (ts.size) C.tags[k] = [...ts]; else delete C.tags[k]; }); saveC(); VIEW && renderTable(); };
  p.onchange = e => { if (e.target.type === 'checkbox') set(e.target.value, e.target.checked); };
  p.querySelector('.tgp-n').onkeydown = e => {
    if (e.key === 'Escape'){ p.classList.remove('on'); return; }
    if (e.key === 'Enter' && e.target.value.trim()){
      const t = e.target.value.trim().replace(/\s+/g, ' ').replace(/\b\p{L}/gu, m => m.toUpperCase());
      set(t, true); tagPop(null, keys); p.querySelector('.tgp-n')?.focus();
    }
  };
}
document.addEventListener('click', e => {
  if (e.target.closest('a.nm-b')){ e.stopPropagation(); return; }
  const a = e.target.closest('[data-tgadd]'); if (a){ e.stopPropagation(); return tagPop(a, a.dataset.tgadd); }
  const f = e.target.closest('[data-tgf]'); if (f){ C.tagF = f.dataset.tgf === C.tagF ? '' : f.dataset.tgf; saveC(); return VIEW && renderTable(); }
  const p = document.getElementById('tgPop'); if (p && p.classList.contains('on') && !p.contains(e.target) && !e.target.closest('[data-bk="tag"],[data-tgadd]')) p.classList.remove('on');
}, true);
/* lembrete 1x por dia das campanhas marcadas "Religar" */
function tagReminder(){
  const n = Object.entries(C.tags || {}).filter(([k, ts]) => k.startsWith('camp:') && ts.includes('Religar')).length;
  const day = new Date().toLocaleDateString('sv-SE'), K = 'painel-tag-lembrete';
  if (!n || localStorage.getItem(K) === day || !window.NT) return;
  localStorage.setItem(K, day);
  window.NT.push({k:'warn', title:'Campanhas pra religar', body:`<b>${n}</b> campanha${n > 1 ? 's' : ''} marcada${n > 1 ? 's' : ''} com a tag Religar`, plain:`${n} campanha(s) com a tag Religar`});
}
setTimeout(tagReminder, 6000);
/* níveis: camp | set | ad */
/* anúncio apagado na Meta perde o ID da campanha no catálogo, mas o gasto do dia guarda: sem isto a campanha se partia em duas linhas e
   campanhas diferentes com o mesmo nome viravam uma só (20/12). Liga por ID, nome é o último recurso. */
let CIDR = {};
const lvKey = (lv, adId, acc, camp, set) => { const A = ADS[adId] || {};
  return lv === 'ad' ? adId : lv === 'set' ? (A.sid2 || (acc||'') + '|' + (camp||'') + '|' + (set||'')) : (A.cid || CIDR[adId] || (acc||'') + '|' + (camp || '(sem campanha)')); };
const lvName = (lv, A, n, camp, set) => lv === 'ad' ? n : lv === 'set' ? (A?.sn2 || set || '(sem conjunto)') : (camp || '(sem campanha)');
const lvOn = (lv, A) => { if (!A) return false; const s = lv === 'ad' ? adSt(A) : lv === 'set' ? (setSt(A) || A.st) : (A.cst || A.st); return s ? s === 'ACTIVE' : null; /* null = desconhecido */ };
const lvSub = (lv, A, camp) => lv === 'set' ? (camp || A?.c || '') : lv === 'ad' ? [A?.c, A?.sn2].filter(Boolean).join(' · ') : '';

/* ---------- análise individual do criativo ---------- */
const CMP = new Set();
const CN_IC = Object.fromEntries(Object.entries({
  alerta:'<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/>',
  disparo:'<path d="M4 12l16-7-6 16-3-6.5z"/>',
  campanha:'<path d="M9 15l6-6M10.5 6.5l1.2-1.2a4.2 4.2 0 0 1 6 6l-1.2 1.2M13.5 17.5l-1.2 1.2a4.2 4.2 0 0 1-6-6l1.2-1.2"/>',
  provavel:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.3-2.4 3.6M12 16.8v.01"/>',
  filtro:'<path d="M4 5h16l-6 7.5V19l-4-2v-4.5z"/>'
}).map(([k, p]) => [k, `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`]));
function diagCreative(c){
  const m = c.m, L = C.limits;
  const a = c.l3 || {}, b = c.p3 || {};
  const ctrD = b.ctr && ok(a.ctr) ? (a.ctr - b.ctr) / b.ctr : null;
  let trend = null;
  if (ok(ctrD) && Math.abs(ctrD) >= .08){
    trend = {lbl:`CTR ${ctrD > 0 ? '+' : '−'}${Math.round(Math.abs(ctrD) * 100)}% 3d`, cls:ctrD > 0 ? 'pos' : 'neg'};
  } else if (ok(m.freq) && m.freq >= C.rules.fadigaFreq){
    trend = {lbl:`Freq ${D2(m.freq)}`, cls:'warn'};
  } else if (ok(a.roi) && a.sp > 0){
    trend = {lbl:`ROI 3d ${X(a.roi)}`, cls:a.roi >= 1 ? 'pos' : 'neg'};
  }
  const vd = vidaDe(c), can = vd?.on && vd.cansa;
  if (can) trend = {lbl:can.ja ? 'Cansou' : 'Cansando', cls:'warn'};
  let bottleneck = ok(c.w3?.roi) && c.w3.sn ? `ROI dos últimos 3 dias ${X(c.w3.roi)}` : `${nv(c.w3?.sn || 0)} nos últimos 3 dias`;
  if (!m.im && !m.sp) bottleneck = 'Sem veiculação suficiente no período';
  else if (can) bottleneck = `Na 1ª semana o ROI foi ${X(can.de)}, nos últimos 7 dias ${X(can.para)}: hora de um vídeo novo`;
  else if (ok(m.hook) && m.hook * 100 < L.hook[1]) bottleneck = 'Gancho fraco nos primeiros 3s — testar nova abertura';
  else if (ok(m.hold) && m.hold * 100 < L.hold[1]) bottleneck = 'Retenção cai antes do meio — melhorar ritmo do vídeo';
  else if (ok(m.ctr) && m.ctr * 100 < L.ctr[1]) bottleneck = 'Retém atenção, mas clique baixo — fortalecer CTA';
  else if (ok(m.c2s) && m.c2s * 100 < L.c2s[1]) bottleneck = 'Gera conversas, mas baixa conversão — revisar funil X1';
  else if (ok(m.roi) && m.roi >= 1) bottleneck = 'Operando no lucro';
  return {trend, bottleneck, vd};
}
/* de cada ponto do vídeo: quantos chegaram e quantos saíram desde o ponto anterior */
function retBal(L, i, m){
  const [lb, v] = L[i], a = i ? L[i - 1][1] : null; if (!ok(v)) return DC.card({t:lb, n:'Sem dado de vídeo neste período.'});
  return DC.card({t:i ? `Chegaram a ${lb} do vídeo` : 'Passaram dos 3 segundos', r:[['% das Vezes', P(v)], ['Vezes', m.im ? I(v * m.im) : ''], i && ok(a) && a > 0 ? ['Saíram Desde ' + (i > 1 ? L[i - 1][0] : '3s'), P(1 - v / a, 0)] : null, ok(m.avgT) ? ['Tempo Médio Assistido', SECS(m.avgT)] : null]});
}
/* ---------- tela de Criativos: lista à esquerda, ficha do escolhido à direita (cria.css) ---------- */
let xcK = '', xcS = 'todos', xcQ = '', xcW = '', xcN = 30;
/* ---------- a tela de Criativos vive fora do período ----------
   Mesma conta do resto (compute), mas com TODOS os dias desde o 1º gasto e sem os filtros das outras telas. Fica pronta guardada e só refaz
   quando chega dado novo ou troca a oferta. comVida(f) põe esses dados no lugar enquanto f roda e devolve os do período no fim. */
let LV = null;
const XCF = {account:'all', status:'all', product:'', q:'', objective:'all', adjust:false, tagF:'', campQ:''};
function comFiltro(F, f){ const o = {}; for (const k in F){ o[k] = C[k]; if (k in C) C[k] = F[k]; } try { return f(); } finally { for (const k in o) if (o[k] !== undefined) C[k] = o[k]; } }
function vidaView(){
  if (!VIEW || !DATA?.fr) return LV;
  const of = activeOffer()?.id || '', m = vidas(), pronto = Object.keys(m).length > 0;
  if (!pronto) return LV?.of === of ? LV : null; /* histórico ainda abrindo: segura o último */
  if (LV && LV.m === m && LV.of === of) return LV;
  const A = [DATA, VIEW, CIDR], r = {start:inicio(), end:DATA.fr.end};
  try {
    const D = {...DATA, rows:[...HIS.rows, ...DATA.rows], reach:{}, r, fr:r}; DATA = D; LVM = m; const V = comFiltro(XCF, compute);
    LV = {m, of, D, V, I:CIDR};
  } finally { [DATA, VIEW, CIDR] = A; LVM = null; }
  return LV;
}
function comVida(f){
  const L = vidaView(); if (!L) return null; if (VIEW === L.V) return f();
  const A = [DATA, VIEW, CIDR]; [DATA, VIEW, CIDR] = [L.D, L.V, L.I]; LVM = L.m;
  try { return comFiltro(XCF, f); } finally { [DATA, VIEW, CIDR] = A; LVM = null; }
}
/* certo = lucro com 3 vendas ou mais; pouco = gastou menos de R$ 15 (a mesma linha dos Ganchos) ou lucrou com 1 ou 2 vendas (sorte ainda não é prova); nao = o resto */
const xcTipo = m => m.lu > 0 && m.sn >= 3 ? 'certo' : m.lu > 0 || m.sp < 15 ? 'pouco' : 'nao';
const XCS = [['todos','Todos',() => true], ['certo','Deram Certo',r => xcTipo(r.m) === 'certo'], ['nao','Não Deram',r => xcTipo(r.m) === 'nao'], ['pouco','Pouco Teste',r => xcTipo(r.m) === 'pouco'], ['ar','No Ar',r => r.active === true], ['cansa','Cansando',r => r.active === true && !!vidaDe(r.c)?.cansa]];
const XCC = [['name','Criativo'], ['','Lucro por Semana'], ['ini','Estreia'], ['dias','Dias'], ['hook','Abertura'], ['sp','Gasto'], ['sn','Vendas'], ['cpv','CPA'], ['roi','ROI'], ['lu','Lucro']];
/* quem não tem o número vai sempre para o fim, nas duas direções */
function xcOrdem(L, k, dir){
  if (k === 'name') return [...L].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', {numeric:true}) * dir);
  const n = r => k === 'ini' ? Date.parse(r.x?.ini || '') : k === 'dias' ? r.x?.dias : r.m[k];
  return [...L].sort((a, b) => { const x = n(a), y = n(b); return ok(x) && ok(y) ? (x - y) * dir : ok(x) ? -1 : ok(y) ? 1 : 0; });
}
/* números da operação: acerto só conta quem foi testado de verdade */
function xcPlacar(L){
  const g = {certo:[], nao:[], pouco:[]}; L.forEach(r => g[xcTipo(r.m)].push(r));
  const lu = l => l.reduce((a, r) => a + r.m.lu, 0), n = g.certo.length + g.nao.length, d = g.certo.map(r => r.x?.dias || 0).sort((a, b) => a - b), perda = -lu(L.filter(r => r.m.lu < 0)); /* tudo que ficou no prejuízo, até o que mal rodou: é o preço de testar */
  return {...g, n, taxa:n ? g.certo.length / n : null, ganho:lu(g.certo), perda, achar:g.certo.length ? perda / g.certo.length : null, dura:d.length ? d[d.length >> 1] : null};
}
const xcSeg = d => addDays(d, -((parseISO(d).getDay() + 6) % 7));
/* criativos pela semana em que estrearam */
function xcSafras(L){
  const G = {}; for (const r of L) if (r.x?.ini){ const k = xcSeg(r.x.ini), g = G[k] ||= {k, L:[], certo:0, nao:0, pouco:0, lu:0}; g.L.push(r); g[xcTipo(r.m)]++; g.lu += r.m.lu; }
  return Object.values(G).sort((a, b) => a.k < b.k ? -1 : 1);
}
/* régua da ficha: soma dos OUTROS criativos no lucro com 3 vendas ou mais; sem nenhum, soma dos outros */
function xcRegua(L, r){
  const o = L.filter(x => x.key !== r.key && x.m.im >= 500), g = o.filter(x => xcTipo(x.m) === 'certo'), u = g.length ? g : o; if (!u.length) return null;
  return {m:met(u.reduce((t, x) => addT(t, x.c.t), zero()), VIEW.fs, VIEW.fv), bom:g.length > 0, n:u.length};
}
/* passos do anúncio até a venda. min = tamanho de amostra para poder apontar o passo fraco */
function xcPassos(m){
  const wa = m.cv > 0, c = (a, b) => b > 0 ? a / b : NaN;
  return [['hook','Param para Ver', m.hook, P, 1, m.im >= 1000], ['hold','Assistem 15s', m.hold, P, 1, m.im >= 1000], ['ctr','Clicam', m.ctr, v => P(v, 2), 1, m.im >= 1000],
    ...(wa ? [['','Clique Vira Conversa', c(m.cv, m.cl), v => P(v, 0), 1, m.cl >= 20], ['c2s','Conversa Vira Venda', c(m.sn, m.cv), P, 1, m.cv >= 15]]
      : m.lpv > 0 ? [['','Clique Abre a Página', c(m.lpv, m.cl), v => P(v, 0), 1, m.cl >= 20], ['','Página Vira Venda', c(m.sn, m.lpv), P, 1, m.lpv >= 30]] : [])];
}
/* passo mais abaixo da régua, só com amostra e pelo menos 20% pior */
function xcPior(A, B){ let p = -1, q = .8; A.forEach((a, i) => { const b = B?.[i]; if (a[5] && b && ok(a[2]) && ok(b[2]) && b[2] > 0 && a[2] / b[2] < q){ q = a[2] / b[2]; p = i; } }); return p; }
function xcDias(c){
  const S7 = (vidaDe(c)?.sem || []).slice(-14), mx = Math.max(1, ...S7.map(w => Math.abs(w.lu)));
  return S7.map(w => `<i class="${w.lu >= 0 ? 'p' : 'n'}" style="--h:${Math.max(2, Math.sqrt(Math.abs(w.lu) / mx) * 15).toFixed(1)}px" data-fp="${esc(DC.card({t:`${w.n}ª Semana de Vida`, r:[['Lucro', M(w.lu), sgn(w.lu)], ['Gasto', M(w.sp)], ['Vendas', I(w.sn)], ['ROI', X(w.roi)]]}))}"></i>`).join('');
}
const xcGan = c => { const of = activeOffer()?.id; return of && window.GAN?.ganchoDe ? GAN.ganchoDe(of, {k:baseK(c.key), ads:Object.keys(c.ads)}, C.gan) : ''; };
const xcSn = m => m.sp > 0 ? (m.roi >= 1 ? 'pos' : 'neg') : 'mut';
function xcFicha(r, all){
  if (!r) return '<div class="xc-0">Nenhum criativo aqui.</div>';
  const {c, m} = r, dg = diagCreative(c), v = dg.vd, G = xcRegua(all, r), A = xcPassos(m), B = G && xcPassos({...G.m, cv:m.cv > 0 ? G.m.cv : 0}), pi = G ? xcPior(A, B) : -1, gan = xcGan(c), can = v?.cansa;
  const big = Object.keys(c.ads).map(id => ADS[id]?.thg).find(Boolean) || '', img = big || r.thumb;
  const lei = !m.im ? 'Ainda não rodou.' : can ? `Está cansando: o ROI era ${X(can.de)} na 1ª semana e está em ${X(can.para)} nos últimos 7 dias. Hora de um vídeo novo.`
    : pi >= 0 ? `O ponto fraco é “${A[pi][1].toLowerCase()}”: ${A[pi][3](A[pi][2])}, contra ${A[pi][3](B[pi][2])} ${G.bom ? 'dos que deram certo' : 'dos outros'}.`
    : m.im < 1000 ? 'Apareceu pouco ainda para dizer onde perde.' : m.lu > 0 ? 'Deu lucro e nenhum passo fica bem abaixo dos que deram certo.' : 'Nenhum passo fica bem abaixo dos outros.';
  const R = retCurve(m, ['3s','25%','50%','75%','Fim']), R2 = G ? retCurve(G.m, ['','','','','']) : [], vid = R.filter(x => ok(x[1])).length > 1, mx = Math.max(.01, ...R.map(x => ok(x[1]) ? x[1] : 0), ...R2.map(x => ok(x[1]) ? x[1] : 0));
  const pt = Q => Q.map((x, i) => `${i * 50},${(90 - (ok(x[1]) ? x[1] : 0) / mx * 84).toFixed(1)}`).join(' ');
  const W = v ? v.sem.slice(-6) : [], wm = Math.max(1, ...W.map(w => ok(w.roi) ? w.roi : 0));
  return `<div class="xc-c">${img ? `<img class="ft ${big ? '' : 'pq'}" src="${esc(img)}" data-mini="${esc(r.thumb || '')}" alt="">` : ''}<div><h3>${esc(r.name)}</h3><p>${r.x.ini ? `Estreou em ${br(r.x.ini)}` : ''}<br>${r.active === true ? 'No ar' : r.active === null ? 'Situação não lida' : 'Pausado'}${v ? `, ${v.n} dia${v.n === 1 ? '' : 's'} rodando` : ''}${gan ? `<br>${esc(gan)}` : ''}</p></div></div>
    <p class="xc-v">${esc(lei)}</p>
    <div class="xc-s"><div class="xc-p cb"><span>Do Anúncio até a Venda</span><span>Este</span><span>${!G ? '' : G.bom ? 'Os Bons' : 'Outros'}</span></div>
      ${A.map((a, i) => `<div class="xc-p ${i === pi ? 'pior' : ''}" ${a[0] ? `data-dc="cel:${a[0]}"` : ''}><span>${a[1]}${i === pi ? '<i>Mais fraco</i>' : ''}</span><b>${a[3](a[2])}</b><span>${B?.[i] ? B[i][3](B[i][2]) : '—'}</span></div>`).join('')}</div>
    ${vid ? `<div class="xc-s"><h4>Quem Continua Assistindo<span>${ok(m.avgT) ? `Média de ${SECS(m.avgT)}` : ''}</span></h4><svg class="xc-g" viewBox="0 0 200 92" preserveAspectRatio="none"><polygon class="a" points="0,92 ${pt(R)} 200,92"/>${G && R2.filter(x => ok(x[1])).length > 1 ? `<polyline class="r" points="${pt(R2)}"/>` : ''}<polyline class="l" points="${pt(R)}"/></svg><div class="xc-x">${R.map((x, i) => `<span data-fp="${esc(retBal(R, i, m))}"><b>${P(x[1], 0)}</b>${x[0]}</span>`).join('')}</div></div>` : ''}
    ${W.length ? `<div class="xc-s"><h4>ROI por Semana de Vida<span>${v.sem.length > 6 ? `${v.sem.length} semanas` : ''}</span></h4><div class="xc-w">${W.map(w => `<div data-fp="${esc(DC.card({t:`${w.n}ª Semana`, r:[['Lucro', M(w.lu), sgn(w.lu)], ['Gasto', M(w.sp)], ['Vendas', I(w.sn)], ['Dias Rodando', I(w.dias)]]}))}"><b class="${w.roi >= 1 ? 'pos' : 'neg'}">${ok(w.roi) ? w.roi.toFixed(2).replace('.', ',') : '—'}</b><i class="${w.roi >= 1 ? 'p' : ''}" style="height:${Math.max(3, (w.roi || 0) / wm * 46).toFixed(0)}px"></i>${w.n}ª</div>`).join('')}</div></div>` : ''}
    <div class="xc-b"><button type="button" class="pr" data-xcver="${esc(r.key)}">Ver Tudo</button><button type="button" data-cmp="${esc(r.key)}" class="${CMP.has(r.key) ? 'on' : ''}">${CMP.has(r.key) ? 'Comparando' : 'Comparar'}</button><button type="button" data-tgadd="${esc(r.key)}">Etiqueta</button></div>`;
}
let XCL = [], XCA = [];
function xcEscolhe(k){
  const h = $c('#vAnalise'), r = XCL.find(x => x.key === k); if (!h || !r) return; xcK = k;
  h.querySelectorAll('.xc-r.it').forEach(e => e.classList.toggle('on', e.dataset.xc === k));
  const f = h.querySelector('.xc-f'); if (f){ f.dataset.cdet = k; comVida(() => { f.innerHTML = xcFicha(r, XCA); }); }
}
function creGallery(L, all, nota){
  XCL = LCRE = L; XCA = all;
  if (!L.length) return '<div class="xc-l"><div class="xc-0">Nenhum criativo aqui.</div></div>';
  const s = C.creSort || {k:'lu', dir:-1}, sel = L.find(r => r.key === xcK) || L[0], t = met(L.reduce((a, r) => addT(a, r.c.t), zero())), P0 = L.slice(0, xcN); xcK = sel.key;
  const cel = m => `<span data-dc="cel:hook">${P(m.hook)}</span><span data-dc="cel:sp">${M(m.sp)}</span><span data-dc="cel:sn">${I(m.sn)}</span><span data-dc="cel:cpv">${M(m.cpv)}</span><span data-dc="cel:roi" class="${xcSn(m)}">${X(m.roi)}</span><span data-dc="cel:lu" class="${sgn(m.lu)}">${M(m.lu)}</span>`;
  const linha = r => { const tg = [nota[r.key], ...tagsOf('cre', r.key)].filter(Boolean), g = xcGan(r.c);
    return `<div class="xc-r it ${r.key === sel.key ? 'on' : ''}" data-xc="${esc(r.key)}" data-cdet="${esc(r.key)}" tabindex="0"><div class="xc-n">${r.thumb ? `<img src="${esc(r.thumb)}" alt="" loading="lazy">` : '<span class="sf"></span>'}<div><b data-dc="lin:">${esc(r.name)}${r.active === true ? '<u>No Ar</u>' : ''}</b><small>${tg.length ? `<em>${esc(tg.join(', '))}</em>` : esc(g || 'Sem gancho marcado')}</small></div></div><div class="xc-d">${xcDias(r.c)}</div><span>${r.x.ini ? brShort(r.x.ini) : '—'}</span><span>${r.x.dias || '—'}</span>${cel(r.m)}</div>`; };
  return `<div class="xc"><div class="xc-l"><div class="xc-r xc-h">${XCC.map(([k, l]) => k ? `<button type="button" data-xso="${k}" class="${s.k === k ? 'on' : ''}">${l}${s.k === k ? (s.dir < 0 ? ' ↓' : ' ↑') : ''}</button>` : `<span class="e">${l}</span>`).join('')}</div>${P0.map(linha).join('')}${L.length > P0.length ? `<button type="button" class="xc-m" data-xmais>Mostrar Mais ${Math.min(60, L.length - P0.length)} de ${L.length - P0.length}</button>` : ''}<div class="xc-r xc-t cg-tot"><span>${L.length} criativo${L.length === 1 ? '' : 's'}</span><span></span><span></span><span></span>${cel(t)}</div></div><aside class="xc-f" data-cdet="${esc(sel.key)}">${xcFicha(sel, all)}</aside></div>`;
}
/* ---------- Como Estão Agora: cada criativo no ar em Hoje, 2, 3 e 7 dias (contando hoje, igual aos botões de período) ---------- */
const XCJ = [[1,'Hoje'], [2,'2 Dias'], [3,'3 Dias'], [7,'7 Dias']];
let xcA = 7, xcAT = false;
/* ritmo: lucro de cada R$ 1 nos últimos 3 dias contra os 4 dias antes deles. Sem gasto ou venda suficiente, não opina */
function xcRitmo(a, b){
  if (!(b.sp >= 15)) return ['novo', 'Estreou Há Pouco']; if (a.sn + b.sn < 3 || !(a.sp >= 10)) return ['pouco', 'Poucas Vendas'];
  const q = a.roi / b.roi; return !(b.roi > 0) || q >= 1.15 ? ['sobe', 'Melhorando'] : q <= .85 ? ['cai', 'Piorando'] : ['firme', 'Igual'];
}
function xcAgoraHTML(all){
  const t = tToday(), no = all.filter(r => r.active === true); if (!no.length) return '';
  const so = (L, a, b) => met(L.reduce((z, r) => addT(z, sumDays(r.c, a, b)), zero()));
  const R = no.map(r => ({r, w:XCJ.map(([n]) => so([r], addDays(t, 1 - n), t)), rt:xcRitmo(so([r], addDays(t, -2), t), so([r], addDays(t, -6), addDays(t, -3)))}));
  const i = XCJ.findIndex(x => x[0] === xcA); R.sort((a, b) => b.w[i].lu - a.w[i].lu);
  const T = XCJ.map(([n]) => so(no, addDays(t, 1 - n), t)), rt = k => R.filter(x => x.rt[0] === k).length, bons = R.filter(x => x.w[i].lu > 0).length;
  const cel = (m, n, l) => `<span class="w ${xcA === n ? 'on' : ''}" data-fp="${esc(DC.card({t:n === 1 ? 'Hoje' : `Últimos ${n} Dias`, r:[['Lucro', M(m.lu), sgn(m.lu)], ['Gasto', M(m.sp)], ['Faturamento', M(m.sv)], ['Vendas', I(m.sn)], ['ROI', m.sp ? X(m.roi) : ''], ['Custo por Venda', m.sn && m.sp ? M(m.cpv) : '']]}))}"><b class="${m.sp || m.sn ? sgn(m.lu) : 'mut'}">${m.sp || m.sn ? M(m.lu) : '—'}</b><small>${m.sn ? `${nv(m.sn)}, ${X(m.roi)}` : m.sp ? 'sem venda' : 'não rodou'}</small></span>`;
  const V = xcAT ? R : R.slice(0, 8), fr = [rt('sobe') && `${rt('sobe')} melhorando`, rt('cai') && `${rt('cai')} piorando`].filter(Boolean).join(' e ');
  return `<section class="xc-p1 xc-ag"><h3>Como estão agora: ${bons} de ${no.length} no lucro ${xcA === 1 ? 'hoje' : `nos últimos ${xcA} dias`}${fr ? `, ${fr}` : ''}</h3>
    <div class="ln cb"><span>No Ar</span>${XCJ.map(([n, l]) => `<button type="button" data-xag="${n}" class="${xcA === n ? 'on' : ''}" title="Ordenar por ${l}">${l}${xcA === n ? ' ↓' : ''}</button>`).join('')}<span title="Retorno dos últimos 3 dias contra os 4 dias antes">Ritmo</span></div>
    ${V.map(({r, w, rt}) => `<div class="ln it" data-xcver="${esc(r.key)}"><div class="xc-n">${r.thumb ? `<img src="${esc(r.thumb)}" alt="" loading="lazy">` : '<span class="sf"></span>'}<div><b>${esc(r.name)}</b><small>${r.x.dias ? `${r.x.dias} dia${r.x.dias === 1 ? '' : 's'} rodando` : 'acabou de subir'}</small></div></div>${w.map((m, j) => cel(m, XCJ[j][0])).join('')}<span class="rt ${rt[0]}">${rt[1]}</span></div>`).join('')}
    ${R.length > 8 ? `<button type="button" class="xc-m" data-xagt>${xcAT ? 'Mostrar Menos' : `Mostrar os Outros ${R.length - 8}`}</button>` : ''}
    <div class="ln tt"><span>Todos no ar</span>${T.map((m, j) => cel(m, XCJ[j][0])).join('')}<span></span></div></section>`;
}
/* semanas de lançamento: quantos estrearam e quantos deram certo. Clicar mostra só os daquela semana */
function xcSafraHTML(L){
  const G = xcSafras(L).slice(-14), mx = Math.max(1, ...G.map(g => g.certo + g.nao)); if (!G.length) return '';
  const jul = G.filter(g => g.certo + g.nao >= 3), top = [...jul].sort((a, b) => b.certo - a.certo || a.nao - b.nao)[0], at = xcSeg(tToday());
  const fim = k => brShort(addDays(k, 6));
  return `<section class="xc-p1"><h3>${top && top.certo ? `A leva que mais trouxe bons foi a de ${brShort(top.k)} a ${fim(top.k)}: ${top.certo} de ${top.certo + top.nao} deram certo` : 'Quantos deram certo em cada semana de estreia'}</h3><div class="xc-sf">${G.map(g => { const h = n => (n / mx * 104).toFixed(1), bons = g.L.filter(r => xcTipo(r.m) === 'certo').sort((a, b) => b.m.lu - a.m.lu);
    return `<button type="button" data-xsw="${g.k}" class="${xcW === g.k ? 'on' : xcW ? 'ap' : ''}" data-fp="${esc(DC.card({t:`Estrearam de ${brShort(g.k)} a ${fim(g.k)}`, r:[['Criativos', I(g.L.length)], ['Deram Certo', I(g.certo)], ['Não Deram', I(g.nao)], g.pouco ? ['Pouco Teste', I(g.pouco)] : null, ['Lucro da Leva', M(g.lu), sgn(g.lu)]], n:bons.length ? 'Os melhores: ' + bons.slice(0, 3).map(r => esc(r.name)).join(', ') : ''}))}"><b>${g.certo}<i>/${g.certo + g.nao}</i></b><span class="b">${g.nao ? `<i class="n" style="height:${h(g.nao)}px"></i>` : ''}${g.certo ? `<i class="c" style="height:${h(g.certo)}px"></i>` : ''}</span><small>${g.k === at ? 'Esta' : brShort(g.k)}</small></button>`; }).join('')}</div><p class="xc-lg"><i class="c"></i>Deram Certo<i class="n"></i>Não Deram</p></section>`;
}
/* média dos que deram certo contra os que não deram, passo a passo */
function xcSeparaHTML(p){
  if (p.certo.length < 3 || p.nao.length < 3) return '';
  const som = l => met(l.reduce((t, r) => addT(t, r.c.t), zero())), A = xcPassos(som(p.certo)), B = xcPassos(som(p.nao)); if (A.length !== B.length) return '';
  let pi = -1, q = 1.05; A.slice(0, -1).forEach((a, i) => { const z = a[2] / B[i][2]; if (ok(z) && z > q){ q = z; pi = i; } });
  return `<section class="xc-p1"><h3>${pi >= 0 ? `Antes da venda, o que mais separa os bons é “${A[pi][1].toLowerCase()}”` : 'Até a conversa, bons e ruins são quase iguais. A diferença está em virar venda'}</h3><div class="xc-se"><div class="cb"><span></span><span>Deram Certo</span><span>Não Deram</span></div>${A.map((a, i) => { const m = Math.max(a[2] || 0, B[i][2] || 0) || 1, w = v => Math.max(2, (v || 0) / m * 100).toFixed(1); return `<div class="${i === pi ? 'on' : ''}"><span>${a[1]}</span><span class="c"><i style="width:${w(a[2])}%"></i><b>${a[3](a[2])}</b></span><span class="n"><i style="width:${w(B[i][2])}%"></i><b>${B[i][3](B[i][2])}</b></span></div>`; }).join('')}</div></section>`;
}
/* Melhor ROI: 3 vendas ou mais e gasto de pelo menos metade da média dos criativos que venderam no período. Antes bastava 1 venda e ganhava sempre quem quase não gastou (31/12) */
function melhorRoi(L){
  const v = L.filter(r => r.m.sn >= 1 && r.m.sp > 0 && ok(r.m.roi)), med = v.reduce((a, r) => a + r.m.sp, 0) / (v.length || 1);
  return v.filter(r => r.m.sn >= 3 && r.m.sp >= med / 2).sort((a, b) => b.m.roi - a.m.roi)[0];
}
let anV = 'cre'; /* Criativos ou Ganchos; abre sempre em Criativos */
/* mesma lista da tabela (conta e produto valem), com os pausados: o placar precisa de tudo que já rodou */
const ganLista = () => creFiltered().map(c => ({key:c.key, k:baseK(c.key), l:c.label, th:c.thumb, ads:Object.keys(c.ads), on:Object.keys(c.ads).some(id => isOn(ADS[id])), sp:c.m.sp || 0, sv:c.m.sv || 0, sn:c.m.sn || 0}));
function renderAnalise(){
  const host = $c('#vAnalise'); if (!host) return;
  const gan = anV === 'gan' && window.GAN, foco = document.activeElement?.id === 'anQ' ? document.activeElement.selectionStart : null;
  const nav = `<nav class="xc-nav"><button type="button" data-anv="cre" class="${gan ? '' : 'on'}">Criativos</button><button type="button" data-anv="gan" class="${gan ? 'on' : ''}">Ganchos</button></nav>`;
  const h = comVida(() => {
    const all = levelRows('cre').map(r => { const v = vidaDe(r.c); return {...r, x:{ini:v?.ini || Object.keys(r.c.days).sort()[0] || '', dias:v?.n || 0}}; });
    if (gan) return GAN.html(activeOffer()?.id, ganLista(), C.gan, VIEW.un.length);
    const p = xcPlacar(all), nota = {}, poe = (r, t) => { if (r) nota[r.key] = nota[r.key] ? nota[r.key] + ' e ' + t.replace('Melhor ', '') : t; };
    poe(all.filter(r => r.m.lu > 0).sort((a, b) => b.m.lu - a.m.lu)[0], 'Maior lucro'); poe(melhorRoi(all), 'Melhor ROI'); poe(all.filter(r => r.m.im >= 5000 && ok(r.m.hook)).sort((a, b) => b.m.hook - a.m.hook)[0], 'Melhor abertura');
    for (const k in nota) if (nota[k].split(' e ').length === 3) nota[k] = 'Melhor em tudo';
    const q = xcQ.trim().toLowerCase(), base = all.filter(r => (!q || r.name.toLowerCase().includes(q) || xcGan(r.c).toLowerCase().includes(q)) && (!xcW || r.x.ini && xcSeg(r.x.ini) === xcW)), cont = XCS.map(([k, l, f]) => [k, l, base.filter(f)]);
    if (!cont.find(x => x[0] === xcS)?.[2].length) xcS = 'todos';
    const s = C.creSort || {k:'lu', dir:-1}, L = xcOrdem(cont.find(x => x[0] === xcS)[2], s.k, s.dir);
    const num = (l, v, sub, c = '') => `<div><small>${l}</small><b class="${c}">${v}</b><small>${sub}</small></div>`;
    return `<div class="xc-pl">${num('Criativos Testados', I(p.n), p.pouco.length ? `mais ${p.pouco.length} com pouco teste` : 'todos com gasto de verdade')}${num('Deram Certo', I(p.certo.length), p.taxa ? `${Math.round(p.taxa * 100)}% dos testados` : 'nenhum ainda')}${num('Lucro dos que Deram Certo', M(p.ganho), p.certo.length ? `${M(p.ganho / p.certo.length)} cada` : '', 'pos')}${num('Perdido em Testes', M(p.perda), 'todos que ficaram no prejuízo', p.perda > 0 ? 'neg' : '')}${num('Custo para Achar um Bom', M(p.achar), 'perda dividida pelos que deram certo')}${num('Quanto Dura um Bom', p.dura ? `${p.dura} dias` : '—', 'metade roda mais que isso')}</div>
      ${xcAgoraHTML(all)}
      <div class="xc-2">${xcSafraHTML(all)}${xcSeparaHTML(p)}</div>
      <div class="xc-top"><div class="xc-sit">${cont.filter(x => x[0] === 'todos' || x[2].length).map(([k, l, z]) => `<button type="button" data-xsi="${k}" class="${k === xcS ? 'on' : ''}">${l}<i>${z.length}</i></button>`).join('')}</div>${xcW ? `<button type="button" class="chip" data-xsw="${xcW}">Leva de ${brShort(xcW)} ×</button>` : ''}<span class="xc-esp"></span><label class="ut-f in"><span>Buscar</span><input id="anQ" value="${esc(xcQ)}" placeholder="Nome ou gancho" autocomplete="off"></label></div>
      ${creGallery(L, all, nota)}`;
  });
  host.innerHTML = nav + (h ?? '<div class="xc-l"><div class="xc-0">Abrindo o histórico da operação…</div></div>');
  if (foco != null){ const i = $c('#anQ'); if (i){ i.focus(); i.setSelectionRange(foco, foco); } }
  if (document.body.dataset.screen === 'sec-analise') renderCmpBar();
}
/* dá para avisar agora? dado de agora, sem atualização nem ligação de venda em andamento, e a fonte das vendas respondeu */
const firme = () => !!DATA && !DATA.stale && !busy && !AUN && Date.now() - DATA.at < 20 * 60e3 && !errs.some(e => ['Leona', 'Cakto', 'Câmbio', 'Erro'].includes(e[0]));
/* Análise: a conta e o produto marcados valem também para o criativo (antes o botão "C2" ficava marcado e somava todas as contas) */
function creFiltered(){
  const sel = accSel(), {fs, fv} = VIEW;
  return VIEW.list.map(c => {
    if (sel === 'none') return null;
    if (sel !== 'all' && [...c.accs].some(a => !accOn(a, sel))){
      const ads = Object.fromEntries(Object.entries(c.ads).filter(([, a]) => accOn(a.acc, sel))), ids = Object.keys(ads);
      if (!ids.length) return null;
      const t = zero(), days = {}; Object.values(ads).forEach(a => addT(t, a.t)); /* venda ligada sem anúncio não tem conta: só entra com todas as contas do criativo marcadas */
      for (const id of ids) for (const [d, x] of Object.entries(VIEW.AD[id] || {})) addT(days[d] ||= zero(), x);
      c = {...c, ads, t, days, accs:new Set(Object.values(ads).map(a => a.acc)), sales:Object.values(ads).flatMap(a => a.sales)};
      finishC(c, fs, fv);
    }
    if (C.product){ const ps = c.sales.filter(x => x.pr === C.product); if (!ps.length) return null; c = {...c, sales:ps, m:met({...c.t, sn:ps.length, sv:ps.reduce((a, x) => a + x.v, 0)}, fs, fv)}; }
    return c;
  }).filter(Boolean);
}
let _lvCache = { key:'', out:null, v:null }; /* v = VIEW de onde saiu: trocar de oferta/período gera outro VIEW e nunca reaproveita linhas de outra oferta */
let LVH = {n:0, sp:0}; /* gasto que o filtro de produto esconde */
function levelRows(forceLv){
  const {fs, fv} = VIEW, lv = forceLv || C.level || 'camp';
  const mKey = [DATA?.at, DATA?.r?.start, DATA?.r?.end, Array.isArray(C.account) ? C.account.join(',') : C.account, C.status, C.product, C.q, C.tagF, C.adjust, lv, S.entries.length, LVV, Object.keys(SALES).length, VIEW?.list?.length, forceLv || ''].join('|');
  if (_lvCache.key === mKey && _lvCache.v === VIEW && _lvCache.out) return _lvCache.out.slice();
  let out;
  if (lv === 'cre') out = creFiltered().map(c => ({key:c.key, kind:'cre', name:c.label, thumb:c.thumb, m:c.m,
    active:Object.keys(c.ads).some(id=>isOn(ADS[id])), accs:[...c.accs].map(accLabel).sort().join(', '), bud:budgetOf(Object.keys(c.ads)), c})).filter(o => C.status === 'active' ? o.active : C.status === 'paused' ? !o.active : true);
  else {
    const g = {}, sel = accSel();
    for (const c of VIEW.list) for (const a of Object.values(c.ads)){
      if (!accOn(a.acc, sel)) continue;
      const A = ADS[a.ad], key = lvKey(lv, a.ad, a.acc, a.camp, a.set);
      const o = g[key] ||= {key, kind:lv, name:lvName(lv, A, a.n, a.camp, a.set), sub:lvSub(lv, A, a.camp), thumb:A?.th||'', t:zero(), accs:new Set(), act:false, ids:[]};
      if (C.product){
        const ps = (a.sales || []).filter(s => s.pr === C.product);
        const clone = {...a.t, sn:ps.length, sv:ps.reduce((s, x) => s + x.v, 0)};
        addT(o.t, clone);
      } else {
        addT(o.t, a.t);
      }
      if (a.acc) o.accs.add(accLabel(a.acc)); o.ids.push(a.ad);
      { const lv_ = lvOn(lv, A); if (lv_ === true) o.act = true; else if (lv_ === null && o.act !== true) o.act = null; }
      if (!o.thumb) o.thumb = A?.th || '';
      if (lv === 'camp' && A?.cid && A.c) o.name = A.c; /* nome atual da campanha vence o antigo */
    }
    for (const id in ADS){
      const A = ADS[id]; if (!A || A.miss || !A.a || accFora(A) || !adInOffer(id)) continue;
      if (!accOn(A.a, sel)) continue;
      const key = lvKey(lv, id, A.a, A.c, A.sn2), on = lvOn(lv, A);
      if (on === false && !tagsOf(lv, key).length) continue;
      if (!g[key]) g[key] = {key, kind:lv, name:lvName(lv, A, A.n, A.c, A.sn2), sub:lvSub(lv, A, A.c), thumb:A.th||'', t:zero(), accs:new Set([accLabel(A.a)]), act:on, ids:[id], idle:true};
      else if (!g[key].ids.includes(id)) g[key].ids.push(id);
    }
    /* campanha ativa sem gasto ainda (acabou de subir) também aparece: antes sumia até gastar o 1º centavo (300 almoços, 14/12) */
    LVH = {n:0, sp:0}; if (C.product) for (const o of Object.values(g)) if (!o.t.sn && o.t.sp > 0){ LVH.n++; LVH.sp += o.t.sp; }
    out = Object.values(g).filter(o => (C.product ? o.t.sn > 0 : (o.t.sp>0 || o.t.sn>0 || o.idle || o.act === true))).map(o => ({...o, m:met(o.t, fs, fv), active:o.act, accs:[...o.accs].join(', '), bud:lv === 'set' ? setBud(o.ids) : budgetOf(o.ids)}));
    out.forEach(o => { o.alerta = lv !== 'ad' && o.active === true ? semRodar(o.ids) : ''; });
    if (!C.tagF){
      if (C.status==='active') out = out.filter(o => o.active === true);
      if (C.status==='paused') out = out.filter(o => o.active === false);
    }
  }
  if (C.tagF && !forceLv) out = out.filter(o => tagsOf(lv, o.key).includes(C.tagF));
  const q = (C.q||'').trim().toLowerCase();
  if (q) out = out.filter(o => o.name.toLowerCase().includes(q));
  _lvCache = { key: mKey, out, v: VIEW };
  return out.slice();
}
/* tabela termina exatamente --pg-y acima do dock (rola por dentro), em qualquer tela/zoom */
function fitTable(){
  const tw = $c('#crTable'), lg = document.querySelector('#vCriativos .cr-legend'); if (!tw || !tw.offsetParent) return;
  for (const [v, s] of [['--th', 'thead th'], ['--tf', 'tfoot td']]){ const h = tw.querySelector(s)?.offsetHeight; if (h) tw.style.setProperty(v, h + 'px'); } /* a linha se apaga ao chegar no cabeçalho e no Total (mtm.css) */
  if (tw.closest('.ut-box')?.classList.contains('is-cre')){ tw.style.maxHeight = ''; return; }
  const r = tw.getBoundingClientRect(), k = r.width / (tw.offsetWidth || 1) || 1, cs = getComputedStyle(document.documentElement);
  const dock = parseFloat(cs.getPropertyValue('--dock-space')) || 92, pg = parseFloat(cs.getPropertyValue('--pg-y')) || 20;
  const lgH = lg ? lg.offsetHeight + (parseFloat(getComputedStyle(lg).marginTop) || 0) : 0;
  const top = (r.top + scrollY) / k, avail = innerHeight / k - top - dock - pg - lgH;
  tw.style.setProperty('max-height', Math.max(320, Math.floor(avail)) + 'px', 'important');
  /* 2ª passada: mede onde a caixa terminou de verdade e corrige a diferença */
  const box = tw.closest('.ut-box') || tw, end = (lg && lg.getBoundingClientRect().bottom > box.getBoundingClientRect().bottom ? lg : box).getBoundingClientRect().bottom;
  const target = innerHeight - (dock + pg) * k, diff = (target - end) / k;
  if (Math.abs(diff) > 1 && tw.scrollHeight > tw.clientHeight + 2) tw.style.setProperty('max-height', Math.max(320, Math.floor(avail + diff)) + 'px', 'important');
}
addEventListener('resize', () => { clearTimeout(fitTable._t); fitTable._t = setTimeout(fitTable, 150); });
new MutationObserver(() => requestAnimationFrame(fitTable)).observe(document.body, {attributes:true, attributeFilter:['data-screen']});
function renderTable(){
  if (REN){ if (REN.inp.isConnected){ REN.dirty = true; return; } REN = null; } /* digitando o nome: atualização espera, para não apagar o que ele escreveu */
  if (!['camp','set','ad'].includes(C.level)){ C.level = 'camp'; saveC(); }
  const lv = C.level || 'camp', cols = visCols();
  SEL = PICK[lv];
  if (!C.sort || (!COLS.some(c=>c.k===C.sort.k) && !['name','st'].includes(C.sort.k))) C.sort = {k:'lu', dir:-1};
  const {k, dir} = C.sort;
  let L = byParent(levelRows(), lv);
  const val = r => k==='name' ? r.name.toLowerCase() : k==='st' ? (r.active?0:1) : k==='bud' ? (r.bud?.v ?? -Infinity) : k==='cpcl' ? (r.m.cl ? r.m.sp/r.m.cl : -Infinity) : (ok(r.m[k]) ? r.m[k] : -Infinity);
  L.sort((a,b) => { const A = val(a), B = val(b); return (A<B?-1:A>B?1:0) * dir; });
  const nm = {camp:'campanha', set:'conjunto', ad:'anúncio'}[lv], NMU = {camp:'CAMPANHA', set:'CONJUNTO', ad:'ANÚNCIO'}[lv];
  $c('#crCount').textContent = `${L.length} ${nm}${L.length===1?'':'s'}`;
  $c('#crAdjNote').textContent = C.adjust && VIEW.adjDays ? '· valores ajustados à planilha nos dias fechados (estimativa)' : '· valores rastreados (Meta + Leona) · o total real está no Resumo';
  $c('#crQLbl').textContent = 'Buscar';
  $c('#crStaLbl').textContent = 'Status';
  { const used = {}; Object.entries(C.tags || {}).forEach(([k, ts]) => { if (k.startsWith(lv + ':')) ts.forEach(t => used[t] = (used[t] || 0) + 1); });
    if (C.tagF && !used[C.tagF]) C.tagF = '';
    $c('#crTagF').innerHTML = Object.keys(used).length ? `<span class="tgf-l">Tags</span>` + Object.entries(used).map(([t, n]) => `<button data-tgf="${esc(t)}" class="tg t-${tagCls(t)} ${C.tagF===t?'on':''}">${esc(t)} <i>${n}</i></button>`).join('') + (C.tagF ? `<button class="tgf-x" data-tgf="">Limpar</button>` : '') : ''; }
  $c('#crPreset').innerHTML = ''; $c('#crPreset').hidden = true;
  levelTabs();
  /* vendas que contam no total e não cabem em nenhuma linha: chips discretos embaixo da barra, o detalhe aparece ao passar o mouse */
  const so = l => M(l.reduce((a, x) => a + x.v, 0)), qual = l => [...new Set(l.map(s => attrib(s)?.l))].filter(Boolean).join(', '), pl = (n, a, b) => n > 1 ? b : a;
  const bal = (t, v, n) => DC.card({t, r:[['Valor', v]], n});
  const chip = (ic, n, txt, v, fp, cls = '') => `<span class="cn on ${cls}" data-fp="${esc(fp)}">${CN_IC[ic]}<b>${n}</b>${txt}${v ? `<i>${v}</i>` : ''}</span>`;
  const un = VIEW.un.length, bd = $c('#crUnBadge');
  bd.innerHTML = un ? `${CN_IC.alerta}<b>${un}</b>${pl(un, 'sem criativo', 'sem criativo')}<i>${so(VIEW.un)}</i><span class="cn-a">Conferir</span>` : ''; bd.classList.toggle('on', !!un);
  bd.dataset.fp = un ? bal(`${un} ${pl(un, 'venda', 'vendas')} sem criativo`, so(VIEW.un), 'Contam no faturamento, mas não sabemos de qual anúncio vieram. Clique para ligar cada uma ao criativo certo.') : '';
  const dn = VIEW.disp.length, na = VIEW.noAd.length, np = VIEW.prov.length;
  $c('#crDisp').innerHTML = [
    dn && chip('disparo', dn, pl(dn, 'de disparo', 'de disparo'), so(VIEW.disp), bal(`${dn} ${pl(dn, 'venda', 'vendas')} de disparo`, so(VIEW.disp), 'Vieram de mensagem para a base, não de anúncio. Entram no faturamento e não dão crédito a nenhuma campanha.')),
    na && chip('campanha', na, pl(na, 'sem campanha certa', 'sem campanha certa'), so(VIEW.noAd), bal(`${na} ${pl(na, 'venda', 'vendas')} sem campanha certa`, so(VIEW.noAd), `Sabemos o criativo (${esc(qual(VIEW.noAd))}), mas ele roda em mais de uma campanha. Conta no total e fica fora das linhas para não chutar.`)),
    np && chip('provavel', np, pl(np, 'provável', 'prováveis'), so(VIEW.prov), bal(`${np} ${pl(np, 'venda', 'vendas')} só ${pl(np, 'provável', 'prováveis')}`, so(VIEW.prov), `${pl(np, 'Ligada', 'Ligadas')} a ${esc(qual(VIEW.prov))} pelo horário, sem prova do anúncio. Já está na linha dele e pode mudar se a prova chegar.`)),
    C.product && LVH.n && chip('filtro', LVH.n, ' escondidas pelo filtro', M(LVH.sp), bal('Filtro de Produto', M(LVH.sp), `Escondeu ${LVH.n} com gasto e sem venda deste produto. A etiqueta continua contando todos os produtos.`), 'cn-s')
  ].filter(Boolean).join('');

  avisoProva();
  $c('#vCriativos .ut-box')?.classList.remove('is-cre');
  if (!L.length){
    LASTL = []; SEL.clear(); bulkBar();
    $c('#crTable').innerHTML = `<div class="empty">${DATA.rows.length ? 'Nada com esses filtros.' : 'Sem dados da Meta no período. Confira as contas em Configurações.'}</div>`;
    return;
  }
  const info = c => EXP[c.k] ? `<i class="ut-i" data-dc="col:${c.k}">i</i>` : '';
  const arrow = c => c===k ? `<span class="ar">${dir<0?'↓':'↑'}</span>` : '';
  const cw = key => { const w = C.colW?.[key]; return w ? `style="width:${w}px;min-width:${w}px;max-width:${w}px"` : ''; };
  const rsz = key => `<span class="col-rsz" data-rsz="${key}" title="Arraste para redimensionar · duplo clique para resetar"></span>`;
  const th = `<th class="ck"><input type="checkbox" data-selall ${L.length && L.every(r => SEL.has(r.key)) ? 'checked' : ''} aria-label="Selecionar todos"></th><th class="stc" data-csort="st" ${cw('st')}>Status${arrow('st')}${rsz('st')}</th><th class="nm" data-csort="name" ${cw('nm')}>${{cre:'Criativo', camp:'Campanha', set:'Conjunto', ad:'Anúncio'}[lv]}${arrow('name')}${rsz('nm')}</th>` +
    cols.map(c => `<th data-csort="${c.k}" class="${c.k===k?'on':''}" ${cw(c.k)}>${c.t}${info(c)}${arrow(c.k)}${rsz(c.k)}</th>`).join('');
  const body = L.map(r => {
    const ex = r.kind==='cre' && expanded.has(r.key);
    const stLabel = r.active === true ? 'Ativo' : r.active === null ? '?' : 'Pausado';
    const stCls = r.active === true ? 'on' : r.active === null ? 'unk' : '';
    const st = ['camp', 'set', 'ad'].includes(lv) ? `<button class="wsw ${stCls}" data-wst="${esc(r.key)}" title="${r.active===null?'Status desconhecido — atualize':stLabel+' · clique para '+(r.active?'pausar':'ativar')}" aria-label="${stLabel}"><i></i></button>` : `<span class="pill ${r.active===true?'on':r.active===null?'unk':'off'}">${stLabel}</span>`;
    let h = `<tr class="cr-row ${SEL.has(r.key)?'sel':''}" ${r.kind==='cre' ? `data-cdet="${esc(r.key)}"` : ''}>
      <td class="ck"><input type="checkbox" data-sel="${esc(r.key)}" ${SEL.has(r.key)?'checked':''} aria-label="Selecionar"></td><td class="stc">${st}</td>
      <td class="nm"><div class="cr-name">${r.kind==='cre' ? `<button class="exp ${ex?'on':''}" data-cexp="${esc(r.key)}" aria-label="Abrir por conta e anúncio">▶</button>` : ''}${r.kind==='ad' && r.thumb ? `<span class="thumb" style="background-image:url('${esc(r.thumb)}')"></span>` : ''}<span class="nmw"><span class="nmt" data-dc="lin:" data-dc-espera="320">${esc(r.name)}</span>${r.sub ? `<small class="nms">${esc(r.sub)}</small>` : ''}${r.alerta ? `<small class="nms alr">Ligada, mas ${esc(r.alerta)}</small>` : ''}</span>${r.kind !== 'cre' ? `<span class="nm-pre">${tagsOf(lv, r.key).map(tagMini).join('')}</span>` : ''}<span class="nm-act">${canRen(r) ? `<button class="nm-b" data-ren="${esc(r.key)}" title="Trocar o nome" aria-label="Trocar o nome da campanha"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M14.5 7.5l3 3"/></svg></button>` : ''}<button class="nm-b" data-tgadd="${esc(r.key)}" title="Marcar com tag"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12l-8 8-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.2"/></svg></button>${amLink(lv, r) ? `<a class="nm-b" href="${amLink(lv, r)}" target="_blank" rel="noopener" title="Abrir no Gerenciador de Anúncios"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></a>` : ''}</span></div></td>${cellsFor(r.m, cols, r)}</tr>`;
    if (ex) h += subRows(r.c, cols);
    return h;
  }).join('');
  const T = zero(); L.forEach(r => addT(T, r.kind==='cre' ? r.c.t : r.t));
  const tb = L.reduce((a,r)=> r.bud ? a + r.bud.v : a, 0);
  const foot = `<tr class="tot"><td class="ck"></td><td class="stc">Total</td><td class="nm">${L.length} ${{cre:'Criativo', camp:'Campanha', set:'Conjunto', ad:'Anúncio'}[lv]}${L.length===1?'':'s'}</td>${cellsFor(met(T, VIEW.fs, VIEW.fv), cols, {bud: tb ? {v:tb, kind:''} : null, accs:''})}</tr>`;
  LASTL = L; for (const k of [...SEL]) if (!L.some(r => r.key === k)) SEL.delete(k); bulkBar();
  $c('#crTable').innerHTML = `<table class="cr-table ut-table"><thead><tr>${th}</tr></thead><tbody>${body}</tbody><tfoot>${foot}</tfoot></table>`;
  if (C.colW?.nm){ const w = C.colW.nm + 'px'; $c('#crTable').querySelectorAll('td.nm').forEach(td => { td.style.width = td.style.minWidth = td.style.maxWidth = w; }); }
  fitTable();
}
function openCols(keep){
  const box = $c('#crColsBox'), prevScroll = box.querySelector('.cols-l')?.scrollTop || 0;
  const vis = visCols().map(c=>c.k), rest = COLS.filter(c => !vis.includes(c.k)).map(c=>c.k);
  const UP = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>', DN = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
  const GRIP = '<svg class="col-grip" viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/></svg>';
  const row = (k, on) => { const c = COLS.find(x=>x.k===k); if (!c) return ''; return `<div class="col-r ${on?'on':''}" ${on ? `draggable="true" data-coldrag="${k}"` : ''}><label>${on ? GRIP : ''}<input type="checkbox" data-colk="${k}" ${on?'checked':''}><i></i><span title="${esc(c.t)}">${c.t}</span></label>${on ? `<span class="col-mv"><button type="button" data-colmv="${k}|-1" title="Subir">${UP}</button><button type="button" data-colmv="${k}|1" title="Descer">${DN}</button></span>` : ''}</div>`; };
  box.innerHTML = `<div class="cols-h"><b>Colunas</b><button class="lnk" type="button" data-coldef>Restaurar Padrão</button></div><div class="cols-l">` +
    vis.map(k => row(k, true)).join('') + (rest.length ? `<div class="cols-sep">Ocultas</div>` + rest.map(k => row(k, false)).join('') : '') + '</div>';
  const list = box.querySelector('.cols-l');
  if (keep && list) list.scrollTop = prevScroll;
  let dragK = null;
  list?.addEventListener('dragstart', e => { const r = e.target.closest('[data-coldrag]'); if (!r) return; dragK = r.dataset.coldrag; r.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; });
  list?.addEventListener('dragend', () => { dragK = null; list.querySelectorAll('.col-r').forEach(x => x.classList.remove('dragging', 'drag-over')); });
  list?.addEventListener('dragover', e => { const r = e.target.closest('[data-coldrag]'); if (!r || !dragK || r.dataset.coldrag === dragK) return; e.preventDefault(); list.querySelectorAll('.drag-over').forEach(x => x.classList.remove('drag-over')); r.classList.add('drag-over'); });
  list?.addEventListener('drop', e => {
    const r = e.target.closest('[data-coldrag]'); if (!r || !dragK || r.dataset.coldrag === dragK) return;
    e.preventDefault();
    const a = visCols().map(c=>c.k), from = a.indexOf(dragK), to = a.indexOf(r.dataset.coldrag);
    if (from < 0 || to < 0) return;
    a.splice(to, 0, a.splice(from, 1)[0]);
    C.preset = 'cus'; C.cols = a; saveC(); openCols(true); VIEW && renderTable();
  });
  if (!keep) box.classList.toggle('on');
}
function groupByAcc(c){
  const g = {};
  Object.values(c.ads).forEach(a => { const k = a.acc || '—'; addT(g[k] ||= zero(), a.t); });
  return g;
}
function subRows(c, cols){
  const {fs, fv} = VIEW; let h = '';
  const g = groupByAcc(c);
  Object.entries(g).sort().forEach(([acc, t]) => {
    h += `<tr class="sub"><td class="ck"></td><td class="stc"></td><td class="nm"><b>${esc(accLabel(acc))}</b> · conta</td>${cellsFor(met(t,fs,fv), cols, {accs:accLabel(acc)}, true)}</tr>`;
  });
  Object.values(c.ads).sort((a,b)=>b.t.sp-a.t.sp).forEach(a => {
    const st = isOn(ADS[a.ad]) ? 'ACTIVE' : '';
    h += `<tr class="sub"><td class="ck"></td><td class="stc"><span class="pill ${st==='ACTIVE'?'on':'off'}">${st==='ACTIVE'?'Ativo':'Pausado'}</span></td><td class="nm" title="${esc(a.camp)}">${esc(a.n)}<small class="ter" style="display:block">${esc(a.camp||'')}</small></td>${cellsFor(met(a.t,fs,fv), cols, {accs:accLabel(a.acc), bud:budgetOf([a.ad])}, true)}</tr>`;
  });
  const man = c.sales.filter(s => { const at = attrib(s); return at?.manual && !at.ad; }); /* com anúncio conhecido a venda já está na linha dele */
  if (man.length) h += `<tr class="sub"><td class="ck"></td><td class="stc"></td><td class="nm">vínculo manual</td><td colspan="${cols.length}" style="text-align:left">${nv(man.length)} · ${M(man.reduce((s,x)=>s+x.v,0))}</td></tr>`;
  return h;
}

/* sem atribuição */
function creativeOptions(){
  const m = {};
  Object.values(ADS).forEach(a => { if (a.k) m[a.k] = a.l; });
  VIEW.list.forEach(c => m[c.key] = c.label);
  return Object.entries(m).sort((a,b)=>a[1].localeCompare(b[1], 'pt-BR', {numeric:true}));
}
/* ---------- vendas manuais: só somam no faturamento (sem campanha/criativo) ---------- */
function renderMan(){
  const box = $c('#crMan'); if (!box) return;
  const list = Object.values(SALES).filter(x => x.o === 'manual').sort((a, b) => b.at < a.at ? -1 : 1);
  $c('#crManSum').textContent = list.length ? `${nv(list.length)} · ${M(list.reduce((a, x) => a + x.v, 0))}` : 'Nenhuma';
  box.innerHTML = `<p class="note">Para Pix que chegou sem passar pela Leona (ex.: outra pessoa pagou, sem comprovante). Você escolhe a oferta e, se souber, o criativo.</p>
    <button class="btn" type="button" data-manadd>Registrar Venda</button>
    ${list.length ? `<div class="man-l">${list.map(x => `<div class="man-r"><span>${br(x.d)} ${String(x.h).padStart(2, '0')}h</span><span>${esc(x.nm || '—')}${offerForSale(x) ? ` · ${esc(offerForSale(x).name)}` : ''}</span><b>${M(x.v)}</b><button class="t" data-mandel="${esc(x.id)}" title="Remover">✕</button></div>`).join('')}</div>` : ''}`;
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-manadd]')) return quickSale();
  const del = e.target.closest('[data-mandel]');
  if (del){ const s = SALES[del.dataset.mandel]; if (!s || s.o !== 'manual') return; if (!confirm(`Remover a venda manual de ${M(s.v)}?`)) return;
    manDel(del.dataset.mandel); delete SALES[del.dataset.mandel]; saveSales(); render(); try { window.renderMain?.(); } catch(_){} toast('Venda manual removida'); }
});
function renderUn(){
  const U = [...VIEW.un].sort((a,b)=>a.at<b.at?1:-1), MAN = [...VIEW.man].sort((a,b)=>a.at<b.at?1:-1);
  const box = $c('#crUn');
  $c('#crUnSum').textContent = U.length ? `${nv(U.length)} · ${M0(U.reduce((s,x)=>s+x.v,0))}` : 'nenhuma';
  if (!U.length && !MAN.length){ box.innerHTML = `<h3>Sem atribuição</h3><div class="empty" style="padding:20px">Todas as vendas do período estão ligadas a um criativo.</div>`; return; }
  const opts = creativeOptions().map(([k,l]) => `<option value="${esc(k)}">${esc(l)}</option>`).join('');
  const sug = s => {
    const L = LEADS[s.ln]; if (!L || L.none) return '';
    const id = [L.u, L.a, L.s].find(x => x && x!==s.sid && ADS[x]?.k);
    return id ? `<span class="sug" data-csug="${esc(s.id)}" data-k="${esc(ADS[id].k)}" data-l="${esc(ADS[id].l)}" title="Anúncio registrado no contato da Leona">usar ${esc(ADS[id].l)}?</span>` : '';
  };
  const row = (s, linked) => `<tr><td>${brShort(s.d)} <span class="ter">${String(s.h).padStart(2,'0')}h</span></td><td>${M(s.v)}</td><td style="text-align:left">${esc(s.nm||'—')}</td><td><code class="ter">${esc(s.sid||'—')}</code></td><td class="ter">${esc(s.src)}</td>
    <td>${linked ? `${esc(attrib(s).l)} <button class="lnk" data-cunlink="${esc(s.id)}">desvincular</button>`
      : `${sug(s)} <select data-clink="${esc(s.id)}" aria-label="Vincular a um criativo"><option value="">vincular a…</option>${opts}</select>`}</td></tr>`;
  const unV = U.reduce((t,x)=>t+x.v,0);
  box.innerHTML = `<div class="ch-head"><h3>Sem atribuição <span class="ter" style="font-weight:400">· ${nv(U.length)} · ${M(unV)}</span></h3>
      <div class="r" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
        <label class="cr-tog"><input type="checkbox" id="crLinkSrc"> aplicar a todas com o mesmo source_id</label>
        ${U.length ? `<button class="lnk" id="crLeadSug">buscar anúncio no contato da Leona</button>` : ''}</div></div>
    <div class="tw"><table class="ua"><tr><th>Data</th><th>Valor</th><th style="text-align:left">Cliente</th><th>source_id</th><th>Origem</th><th>Criativo</th></tr>
    ${U.map(s=>row(s,false)).join('')}${MAN.length ? `<tr><td colspan="6" class="ter" style="text-align:left;padding-top:18px">Vinculadas à mão (${MAN.length})</td></tr>` + MAN.map(s=>row(s,true)).join('') : ''}</table></div>`;
}

/* mapa de calor dia da semana × hora */
function renderHeat(){
  const {r} = DATA, list = salesIn(r.start, r.end), g = Array.from({length:7}, () => Array(24).fill(0));
  const gv = Array.from({length:7}, () => Array(24).fill(0));
  list.forEach(s => { g[s.w][s.h]++; gv[s.w][s.h] += s.v; });
  const DSM = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const max = Math.max(1, ...g.flat()), order = [1,2,3,4,5,6,0];
  let h = `<span></span>` + Array.from({length:24}, (_,i)=>`<span class="h">${i%3===0?i:''}</span>`).join('');
  order.forEach(w => {
    h += `<span class="d">${WDN[w]}</span>`;
    for (let i=0; i<24; i++){
      const n = g[w][i], a = n ? .12 + .88*(n/max) : 0;
      h += `<span class="c" style="${n?`background:rgba(74,222,128,${a.toFixed(3)})`:''}" data-fp="${n ? esc(DC.card({t:`${DSM[w]}, ${i}h às ${(i + 1) % 24}h`, r:[['Vendas', n], ['Faturamento', M(gv[w][i])], n > 1 ? ['Ticket Médio', M(gv[w][i] / n)] : null, ['Das Vendas do Período', P(n / list.length, n / list.length < .1 ? 1 : 0)]]})) : esc(DC.card({t:`${DSM[w]}, ${i}h às ${(i + 1) % 24}h`, n:'Nenhuma venda neste horário.'}))}"></span>`;
    }
  });
  $c('#crHeat').innerHTML = `<div class="ch-head"><h3>Vendas por dia da semana × hora</h3><span class="ter" style="font-size:14px">${list.length} vendas no período · fuso de São Paulo</span></div>
    <div style="position:relative" id="crHm"><div class="hm">${h}</div></div>
    <div class="hm-scale">menos ${[.12,.34,.56,.78,1].map(a=>`<i style="background:rgba(74,222,128,${a})"></i>`).join('')} mais <span style="margin-left:8px">máx. ${nv(max)} numa célula</span></div>`;
}

/* ---------- gráficos (SVG, mesmo estilo do painel; um eixo por gráfico) ---------- */
const shortN = v => { const a = Math.abs(v); return (v<0?'-':'') + (a>=1000 ? (a/1000).toFixed(1).replace('.',',')+'k' : a>=10 || a===0 ? a.toFixed(0) : a.toFixed(1).replace('.',',')); };
function frame(el){ const W = Math.max(220, Math.round(el.clientWidth || 460)), H = Math.max(90, Math.round(el.clientHeight || 190)); return {W, H}; }
function chartBars(el, pts, series, o={}){
  const {W, H} = frame(el), pl = 40, pr = 4, pt = 8, pb = o.noX ? 6 : 20, iw = W-pl-pr, ih = H-pt-pb;
  let max = 0, min = 0; pts.forEach(p => series.forEach(s => { const v = p.v[s.k]||0; max = Math.max(max, v); min = Math.min(min, v); }));
  if (max===min) max = 1; max *= 1.08;
  const y = v => pt + (max-v)/(max-min)*ih, z = y(0), n = pts.length, bw = iw/n, gap = Math.min(6, bw*.3), sw = (bw-gap)/series.length;
  const fa = o.fmtAxis || shortN, step = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw/48))));
  let g = '';
  [max, max/2].forEach(v => g += `<line x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}" stroke="rgba(255,255,255,.035)"/><text x="${pl-8}" y="${y(v)+4}" text-anchor="end">${fa(v)}</text>`);
  g += `<line x1="${pl}" x2="${W-pr}" y1="${z}" y2="${z}" stroke="rgba(255,255,255,.09)"/>`;
  pts.forEach((p,i) => {
    series.forEach((s,j) => {
      const v = p.v[s.k]||0; if (!v) return;
      const x0 = pl + i*bw + gap/2 + j*sw, w = Math.max(1, sw - (series.length>1 ? 2 : 0)), h = Math.max(1, Math.abs(y(v)-z));
      g += `<path d="${barPath(x0, v>=0 ? z-h : z, w, h, v>=0)}" fill="${s.c}" opacity="${p.ctx ? .35 : .92}"/>`;
    });
    if (!o.noX && i%step===0) g += `<text x="${pl+i*bw+bw/2}" y="${H-4}" text-anchor="middle">${p.x}</text>`;
  });
  pts.forEach((p,i) => g += `<rect x="${pl+i*bw}" y="${pt}" width="${bw}" height="${ih}" fill="transparent" data-i="${i}"/>`);
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${g}</svg>`;
  hoverTip(el, pts, o.tip);
}
function chartLine(el, pts, k, color, o={}){
  const {W, H} = frame(el), pl = 40, pr = 6, pt = 8, pb = o.noX ? 6 : 20, iw = W-pl-pr, ih = H-pt-pb;
  const vals = pts.map(p => p.v[k]).filter(ok);
  let max = Math.max(o.ref ?? -Infinity, ...vals, 0), min = 0; if (max===min) max = 1; max *= 1.1;
  const n = pts.length, cx = i => pl + (n===1 ? iw/2 : i*iw/(n-1)), y = v => pt + (max-v)/(max-min)*ih;
  const fa = o.fmtAxis || shortN, step = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw/48))));
  let g = '';
  [max, max/2, 0].forEach(v => g += `<line x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}" stroke="rgba(255,255,255,${v?'.035':'.09'})"/><text x="${pl-8}" y="${y(v)+4}" text-anchor="end">${fa(v)}</text>`);
  if (o.ref!=null) g += `<line x1="${pl}" x2="${W-pr}" y1="${y(o.ref)}" y2="${y(o.ref)}" stroke="rgba(255,255,255,.25)" stroke-dasharray="3 4"/><text x="${W-pr}" y="${y(o.ref)-5}" text-anchor="end">${o.refLabel||''}</text>`;
  let d = '', pen = false;
  pts.forEach((p,i) => { const v = p.v[k]; if (!ok(v)){ pen = false; return; } d += `${pen?'L':'M'}${cx(i)},${y(v)}`; pen = true; });
  g += `<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
  pts.forEach((p,i) => { const v = p.v[k]; if (ok(v) && (n<=20 || i===n-1)) g += `<circle cx="${cx(i)}" cy="${y(v)}" r="${n<=20?2.5:3.5}" fill="${color}" stroke="#111113" stroke-width="1.5"/>`; });
  if (!o.noX) pts.forEach((p,i) => { if (i%step===0) g += `<text x="${cx(i)}" y="${H-4}" text-anchor="middle">${p.x}</text>`; });
  const hw = n>1 ? iw/(n-1) : iw;
  pts.forEach((p,i) => g += `<rect x="${cx(i)-hw/2}" y="${pt}" width="${hw}" height="${ih}" fill="transparent" data-i="${i}"/>`);
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${g}</svg>`;
  hoverTip(el, pts, o.tip);
}
function hoverTip(el, pts, cardFn){
  if (!cardFn) return; const svg = el.querySelector('svg'); let at = null;
  svg.onmousemove = e => { const i = e.target.dataset?.i; if (i == null){ at = null; DC.some(); return; } if (i === at) return; at = i; const k = cardFn(pts[i]), [t, s] = String(k.t).split(' · '); DC.mostra(DC.card({...k, t, s:s ? {dom:'Domingo', seg:'Segunda', ter:'Terça', qua:'Quarta', qui:'Quinta', sex:'Sexta', 'sáb':'Sábado'}[s] || s : ''}), e.target); };
  svg.onmouseleave = () => { at = null; DC.some(); };
}

/* ---------- detalhe do criativo ---------- */
/* ---------- comparador lado a lado + detalhe do criativo ---------- */
const renderCmpBar = hide => { if (hide || !CMP.size || naVida(() => (barraCmp(), 1)) !== 1) barraCmp(true); };
function barraCmp(hide){
  let bar = document.getElementById('crCmpBar');
  if (hide || !CMP.size || document.body.dataset.screen !== 'sec-analise'){ if (bar) bar.classList.remove('on'); return; }
  if (!bar){
    bar = document.createElement('div'); bar.id = 'crCmpBar'; bar.className = 'cg-cmpbar';
    document.body.appendChild(bar);
    bar.addEventListener('click', e => {
      const rm = e.target.closest('[data-cmprm]'); if (rm){ CMP.delete(rm.dataset.cmprm); renderAnalise(); return; }
      if (e.target.closest('[data-cmpclr]')){ CMP.clear(); renderAnalise(); return; }
      if (e.target.closest('[data-cmpgo]')){ openCompare(); }
    });
  }
  const items = [...CMP].map(k => VIEW?.list?.find(x => x.key === k)).filter(Boolean);
  if (!items.length){ CMP.clear(); bar.classList.remove('on'); return; }
  bar.innerHTML = `<span class="cmp-n"><b>${items.length}</b>/3</span>` +
    items.map(c => `<span class="cmp-ch">${esc(c.label)}<button type="button" data-cmprm="${esc(c.key)}" aria-label="Remover">×</button></span>`).join('') +
    `<button type="button" class="cmp-go" data-cmpgo ${items.length < 2 ? 'disabled' : ''}>Comparar</button>` +
    `<button type="button" class="cmp-clr" data-cmpclr>Limpar</button>`;
  bar.classList.add('on');
}
const openCompare = () => naVida(abreCmp);
function abreCmp(){
  const list = [...CMP].map(k => VIEW?.list?.find(x => x.key === k)).filter(Boolean);
  if (list.length < 2) return toast('Selecione pelo menos 2 criativos para comparar');
  const rows = [
    ['Gasto', c => c.m.sp, M, 'low'], ['Vendas', c => c.m.sn, I, 'high'], ['Faturamento', c => c.m.sv, M, 'high'],
    ['Lucro', c => c.m.lu, M, 'high'], ['ROI', c => c.m.roi, X, 'high'], ['CPA', c => c.m.cpv, M, 'low'],
    ['Ticket Médio', c => c.m.tk, M, 'high'], ['Hook 3s', c => c.m.hook, P, 'high'], ['Hold (ThruPlay)', c => c.m.hold, P, 'high'],
    ['Retenção 25%', c => c.m.r25, P, 'high'], ['Retenção 50%', c => c.m.r50, P, 'high'], ['Retenção 100%', c => c.m.r100, P, 'high'],
    ['Tempo Médio', c => c.m.avgT, SECS, 'high'], ['CTR Link', c => c.m.ctr, v => P(v, 2), 'high'],
    ['Conversas', c => c.m.cv, I, 'high'], ['Custo / Conversa', c => c.m.cpc, M, 'low'],
    ['Conv → Venda', c => c.m.c2s, P, 'high'], ['Frequência', c => c.m.freq, D2, 'low'],
  ];
  const trs = rows.map(([lb, fn, fmt, dir]) => {
    const vals = list.map(c => fn(c)), valid = vals.filter(ok);
    const best = valid.length >= 2 ? (dir === 'low' ? Math.min(...valid) : Math.max(...valid)) : null;
    return `<tr><th>${lb}</th>${vals.map(v => `<td class="${best != null && ok(v) && v === best ? 'best' : ''}">${fmt(v)}</td>`).join('')}</tr>`;
  }).join('');
  $c('#crCmpBox').innerHTML = `
    <div class="m-head"><h3>Comparativo de Criativos (${list.length})</h3><button class="m-x" data-close aria-label="Fechar">×</button></div>
    <div class="tw"><table class="cmp-t"><thead><tr><th>Métrica</th>${list.map(c => `<th><div class="cmp-hd"><span class="thumb" style="${c.thumb?`background-image:url('${esc(c.thumb)}')`:''}"></span><div><b>${esc(c.label)}</b></div></div></th>`).join('')}</tr></thead><tbody>${trs}</tbody></table></div>`;
  $c('#crCmp').classList.add('on');
}

let detVida = false;
const naVida = f => document.body.dataset.screen === 'sec-analise' ? comVida(f) : f();
function openDetail(key, keep){
  if (!keep) detVida = document.body.dataset.screen === 'sec-analise';
  return detVida ? comVida(() => abreDet(key, keep)) : abreDet(key, keep);
}
function abreDet(key, keep){
  const c = VIEW.list.find(x=>x.key===key); if (!c) return;
  detailKey = key;
  const {r, fr} = DATA, {fs, fv} = VIEW;
  let ds = r.start, ctxFrom = r.start;
  if (daysBetween(r.start, r.end) < 6){ ds = fr.start; }
  const pts = [];
  for (let d = ds; d <= r.end; d = addDays(d,1)){
    const m = met(c.days[d] || zero(), fs, fv), wd = WDN[parseISO(d).getDay()];
    pts.push({x:brShort(d), tt:`${br(d)} · ${wd}`, ctx:d<ctxFrom, v:{sp:m.sp, sv:m.sv, roi:m.sp?m.roi:null, hook:m.hook, hold:m.hold, ctr:m.ctr, cpm:m.cpm}, m});
  }
  const m = c.m, dg = diagCreative(c), a3 = c.l3 || {}, p3 = c.p3 || {};
  const g = groupByAcc(c);
  const accRows = Object.entries(g).map(([a,t]) => { const x = met(t,fs,fv); return `<tr><td>${esc(accLabel(a))}</td><td>${M(x.sp)}</td><td>${I(x.cv)}</td><td>${I(x.sn)}</td><td class="blue">${M(x.sv)}</td><td class="${sgn(x.lu)}">${M(x.lu)}</td><td class="${grade('roi',x.roi)}">${X(x.roi)}</td></tr>`; }).join('');
  const adRows = Object.values(c.ads).sort((a,b)=>b.t.sp-a.t.sp).map(a => { const x = met(a.t,fs,fv), st = isOn(ADS[a.ad]) ? 'ACTIVE' : (ADS[a.ad]?.st || '');
    return `<tr><td title="${esc(a.ad)}">${esc(a.n)}<span class="st-dot" style="background:${st==='ACTIVE'?'var(--green)':'var(--ter)'}" title="${esc(st)}"></span><small class="ter" style="display:block">${esc(accLabel(a.acc))} · ${esc(a.camp||'')}</small></td><td>${M(x.sp)}</td><td class="${grade('hook',x.hook)}">${P(x.hook)}</td><td class="${grade('ctr',x.ctr)}">${P(x.ctr,2)}</td><td>${I(x.cv)}</td><td>${I(x.sn)}</td><td class="${sgn(x.lu)}">${M(x.lu)}</td><td class="${grade('roi',x.roi)}">${X(x.roi)}</td></tr>`; }).join('');
  // funil individual do criativo
  const fSteps = [['Impressões', m.im], ['Views 3s', m.v3], ['Cliques no link', m.cl], ['Conversas', m.cv], ['Vendas', m.sn]];
  const fMx = Math.max(1, m.im);
  const fHTML = fSteps.map(([lb, val], i) => {
    const prev = i ? fSteps[i-1][1] : 0, rate = i && prev ? P(val / prev, i === 2 ? 2 : 1) : '';
    return `<div class="df-r"><div class="df-t"><span>${lb}</span><b>${I(val)}</b></div><div class="df-b"><i style="width:${val ? Math.max(4, Math.sqrt(val / fMx) * 100) : 0}%"></i></div><small>${i ? (rate ? rate + ' da etapa anterior' : '—') : `CPM ${M(m.cpm)}`}</small></div>`;
  }).join('');
  // curva de retenção do vídeo
  const rSteps = retCurve(m, ['Hook (3s)', '25% vídeo', '50% vídeo', '75% vídeo', '100% vídeo']);
  const rHTML = ok(m.hook) || ok(m.r25)
    ? rSteps.map(([lb, v]) => `<div class="hb"><span>${lb}</span><div class="bar"><i style="width:${ok(v)?Math.min(100, v*100):0}%;background:linear-gradient(90deg,#71717a,#f4f4f5)"></i></div><span>${P(v)}</span></div>`).join('') + `<div class="ter" style="font-size:12.5px;margin-top:8px">Tempo médio assistido: <b>${SECS(m.avgT)}</b> · Frequência: <b>${D2(m.freq)}</b></div>`
    : '<div class="ter">Sem dados de retenção de vídeo para este criativo no período.</div>';
  // tendência 3d vs 3d anteriores
  const dlt = (v1, v0, fmt, lower) => {
    if (!ok(v1) || !ok(v0) || !v0) return '<span class="ter">—</span>';
    const d = (v1 - v0) / Math.abs(v0), good = lower ? d <= 0 : d >= 0;
    return `<span class="${Math.abs(d)<.03?'ter':good?'pos':'neg'}">${d>=0?'+':''}${Math.round(d*100)}%</span>`;
  };
  const trRows = [
    ['Gasto 3d', M(a3.sp), M(p3.sp), dlt(a3.sp, p3.sp, M, true)],
    ['Vendas 3d', I(a3.sn), I(p3.sn), dlt(a3.sn, p3.sn, I)],
    ['ROI 3d', X(a3.roi), X(p3.roi), dlt(a3.roi, p3.roi, X)],
    ['Hook 3d', P(a3.hook), P(p3.hook), dlt(a3.hook, p3.hook, P)],
    ['CTR 3d', P(a3.ctr, 2), P(p3.ctr, 2), dlt(a3.ctr, p3.ctr, P)],
  ].map(([lb, cur, prv, dl]) => `<tr><td>${lb}</td><td><b>${cur}</b></td><td class="ter">${prv}</td><td>${dl}</td></tr>`).join('');
  // vida do criativo: semana a semana desde o primeiro dia, ao lado dos outros criativos da mesma oferta
  const vd = dg.vd, outros = vd ? IDADE.curva(Object.values(vidas()).filter(v => v.of === vd.of && v !== vd)) : [];
  const vdHTML = vd ? `<div class="d-box full"><h4>Vida do criativo <span>${diasTx(vd)} desde ${br(vd.ini)}${vd.inteira ? '' : ' ou antes'} · cada semana = 7 dias gastando</span></h4><div class="tw"><table class="tr-t"><tr><th>Semana</th><th>Gastou</th><th>Vendas</th><th>Lucro</th><th>ROI</th><th title="ROI dos outros criativos da oferta nessa mesma semana de vida">ROI dos Outros</th></tr>${vd.sem.map((s, i) => `<tr><td>${vd.inteira ? `${s.n}ª` : `desde ${brShort(s.de)}`}${s.dias < 7 ? ` <small class="ter">${s.dias} dia${s.dias > 1 ? 's' : ''}</small>` : ''}</td><td>${M(s.sp)}</td><td>${I(s.sn)}</td><td class="${sgn(s.lu)}">${M(s.lu)}</td><td><b>${X(s.roi)}</b></td><td class="ter">${vd.inteira && outros[i]?.sp >= 100 ? X(outros[i].roi) : '—'}</td></tr>`).join('')}</table></div></div>` : '';
  // distribuição de valores
  const B = [['R$ 10',10],['R$ 20',20],['R$ 25',25],['R$ 29,90',29.9],['R$ 40',40]], bc = {}; let oth = 0;
  c.sales.forEach(s => { const b = B.find(([,v]) => Math.abs(s.v - v) < .01); b ? bc[b[0]] = (bc[b[0]]||0) + 1 : oth++; });
  const dist = [...B.map(([l]) => [l, bc[l]||0]), ['outros', oth]], dmax = Math.max(1, ...dist.map(d=>d[1]));
  const hours = Array(24).fill(0); c.sales.forEach(s => hours[s.h]++);
  const st = c.sales.length ? leadStats(c.sales) : null;
  const html = `
    <div class="m-head"><div class="cr-name"><span class="thumb" style="width:54px;height:54px;${c.thumb?`background-image:url('${esc(c.thumb)}')`:''}"></span>
      <span><h3>${esc(c.label)}</h3><span class="ter" style="font-size:13.5px">${br(r.start)} a ${br(r.end)} · ${[...c.accs].map(accLabel).join(', ')}</span></span></div>
      <button class="m-x" data-close aria-label="Fechar">×</button></div>
    <div class="det-diag"><b>Diagnóstico:</b> ${esc(dg.bottleneck)}${dg.trend ? `<span class="cg-tr ${dg.trend.cls}">${dg.trend.lbl}</span>` : ''}</div>
    <div class="det-pillars">
      <div class="d-pil"><span>Atenção</span><div data-dc="cel:hook"><b>${P(m.hook)}</b><small>Hook 3s</small></div><div data-dc="cel:hold"><b>${P(m.hold)}</b><small>Hold</small></div><div data-dc="cel:avgT"><b>${SECS(m.avgT)}</b><small>Tempo médio</small></div></div>
      <div class="d-pil"><span>Tráfego</span><div data-dc="cel:ctr"><b>${P(m.ctr,2)}</b><small>CTR</small></div><div data-dc="cel:cpc"><b>${M(m.cpc)}</b><small>Custo/Conv.</small></div><div data-dc="cel:cpm"><b>${M(m.cpm)}</b><small>CPM</small></div></div>
      <div class="d-pil"><span>Caixa</span><div data-dc="cel:sn"><b>${I(m.sn)}</b><small>Vendas</small></div><div data-dc="cel:cpv"><b>${M(m.cpv)}</b><small>CPA</small></div><div data-dc="cel:roi"><b class="${grade('roi',m.roi)}">${X(m.roi)}</b><small>ROI</small></div></div>
    </div>
    <div class="cr-kpis" style="grid-template-columns:repeat(6,1fr)">${[
      ['Gasto', M(m.sp), '', 'sp'], ['Faturamento', M(m.sv), 'blue', 'sv'], ['Lucro', M(m.lu), sgn(m.lu), 'lu'], ['ROI', X(m.roi), grade('roi',m.roi), 'roi'], ['Vendas', I(m.sn), '', 'sn'], ['Custo/venda', M(m.cpv), grade('cpv',m.cpv), 'cpv']
    ].map(([t,v,cl,k]) => `<div class="card stat" data-dc="cel:${k}"><small>${t}</small><div class="v ${cl}">${v}</div></div>`).join('')}</div>
    <div class="d-grid">
      <div class="d-box"><h4>Funil do criativo</h4>${fHTML}</div>
      <div class="d-box"><h4>Retenção do vídeo</h4>${rHTML}</div>
      <div class="d-box full"><h4>Tendência recente <span>últimos 3 dias × 3 dias anteriores</span></h4><div class="tw"><table class="tr-t"><tr><th>Métrica</th><th>Últimos 3d</th><th>3d anteriores</th><th>Variação</th></tr>${trRows}</table></div></div>
      ${vdHTML}
      <div class="d-box full"><h4>Gasto × faturamento por dia <span><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:var(--c-spend);margin-right:6px"></i>Gasto &nbsp; <i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:var(--c-rev);margin-right:6px"></i>Faturamento</span></h4><div class="cr-chart" id="dBars"></div></div>
      <div class="d-box full"><h4>ROI por dia <span>linha tracejada = 1,0x (empate)</span></h4><div class="cr-chart sm" id="dRoi"></div></div>
      <div class="d-box full"><h4>Evolução diária <span>hook · hold · CTR · CPM</span></h4><div class="mini4">
        ${[['hook','Hook rate',P],['hold','Hold rate',P],['ctr','CTR link',v=>P(v,2)],['cpm','CPM',M]].map(([k,t,f]) => `<div><div class="t"><span>${t}</span><b>${f(m[k])}</b></div><div class="cr-chart sm" id="dm-${k}"></div></div>`).join('')}</div></div>
      <div class="d-box"><h4>Por conta</h4><div class="tw"><table><tr><th>Conta</th><th>Gasto</th><th>Conv.</th><th>Vendas</th><th>Fat.</th><th>Lucro</th><th>ROI</th></tr>${accRows || '<tr><td colspan="7" class="ter">—</td></tr>'}</table></div></div>
      <div class="d-box"><h4>Valores das vendas <span>${nv(c.sales.length)} · ticket ${M(m.tk)}</span></h4>
        ${dist.map(([l,n]) => `<div class="hb"><span>${l}</span><div class="bar"><i style="width:${n/dmax*100}%;background:var(--c-rev)"></i></div><span>${n} · ${c.sales.length?P(n/c.sales.length,0):'—'}</span></div>`).join('')}</div>
      <div class="d-box full"><h4>Anúncios com este criativo</h4><div class="tw"><table><tr><th>Anúncio</th><th>Gasto</th><th>Hook</th><th>CTR</th><th>Conv.</th><th>Vendas</th><th>Lucro</th><th>ROI</th></tr>${adRows || '<tr><td colspan="8" class="ter">—</td></tr>'}</table></div></div>
      <div class="d-box"><h4>Vendas por hora do dia</h4><div class="cr-chart sm" id="dHours"></div></div>
      <div class="d-box"><h4>Tempo do lead até a venda</h4><div id="dLead">${leadHTML(st, c.sales.length)}</div></div>
    </div>`;
  const box = $c('#crDetailBox'); box.innerHTML = html;
  if (!keep) $c('#crDetail').classList.add('on');
  setTimeout(() => {
    chartBars($c('#dBars'), pts, [{k:'sp', c:'#d4d4d8'}, {k:'sv', c:'#16a34a'}], {tip:diaBal});
    chartLine($c('#dRoi'), pts, 'roi', '#a1a1aa', {ref:1, refLabel:'1,0x', fmtAxis:v=>v.toFixed(1).replace('.',',')+'x', tip:p => ({t:p.tt, r:[['ROI', ok(p.v.roi) ? X(p.v.roi) : 'Sem Gasto'], ['Gasto', M(p.m.sp)], ['Faturamento', M(p.m.sv)], ['Lucro', M(p.m.lu), sgn(p.m.lu)]]})});
    [['hook',P,'#e4e4e7'],['hold',P,'#e4e4e7'],['ctr',v=>P(v,2),'#e4e4e7'],['cpm',M,'#e4e4e7']].forEach(([k,f,col]) =>
      chartLine($c('#dm-'+k), pts, k, col, {noX:false, fmtAxis:k==='cpm'?shortN:v=>(v*100).toFixed(v<.1?1:0).replace('.',',')+'%', tip:p => ({t:p.tt, r:[[{hook:'Hook', hold:'Hold', ctr:'CTR', cpm:'CPM'}[k], ok(p.v[k]) ? f(p.v[k]) : 'Sem Dados'], ['Impressões', I(p.m.im)], k === 'ctr' ? ['Cliques no Link', I(p.m.cl)] : ['Gasto', M(p.m.sp)]]})}));
    chartBars($c('#dHours'), hours.map((n,i) => ({x:i%3===0?i+'h':'', v:{n}, i})), [{k:'n', c:'#16a34a'}], {tip:p => ({t:`${p.i}h às ${(p.i + 1) % 24}h`, r:[['Vendas', p.v.n || 'Nenhuma'], p.v.n && c.sales.length ? ['Das Vendas do Período', P(p.v.n / c.sales.length, 0)] : null]})});
  });
}
function leadStats(sales){
  const ds = [];
  sales.forEach(s => { const L = LEADS[s.ln]; if (!L || !L.c) return; const d = (new Date(s.at) - new Date(L.c))/36e5; if (d >= 0 && d < 24*90) ds.push(d); });
  if (!ds.length) return {n:0, asked:sales.every(s => !s.ln || LEADS[s.ln])};
  ds.sort((a,b)=>a-b);
  const mid = ds.length>>1, med = ds.length%2 ? ds[mid] : (ds[mid-1]+ds[mid])/2;
  return {n:ds.length, avg:ds.reduce((a,b)=>a+b,0)/ds.length, med, p24:ds.filter(d=>d<=24).length/ds.length, asked:sales.every(s => !s.ln || LEADS[s.ln])};
}
const hrs = h => h < 1 ? Math.round(h*60) + ' min' : h < 48 ? h.toFixed(1).replace('.',',') + ' h' : (h/24).toFixed(1).replace('.',',') + ' dias';
function leadHTML(st, n){
  if (!n) return `<div class="ter">Sem vendas no período.</div>`;
  const btn = `<button class="t" data-clead style="height:34px;padding:0 12px;border-radius:9px;background:var(--fill);color:var(--mut);font-size:14.5px">${st && st.n ? 'Atualizar' : 'Calcular'} (busca o contato de cada venda na Leona)</button>`;
  if (!st || !st.n) return `<div class="ter" style="font-size:14px;margin-bottom:10px">${st?.asked ? 'A Leona não devolveu data de entrada para esses contatos.' : 'Usa a data de criação do contato na Leona (≈ primeira mensagem).'}</div>${btn}`;
  return `<div class="conc" style="grid-template-columns:1fr 1fr 1fr;margin-bottom:10px">
      <div><small class="mut" style="font-size:14px">Mediana</small><div style="font-size:20px;font-weight:600">${hrs(st.med)}</div></div>
      <div><small class="mut" style="font-size:14px">Média</small><div style="font-size:20px;font-weight:600">${hrs(st.avg)}</div></div>
      <div><small class="mut" style="font-size:14px">Em até 24h</small><div style="font-size:20px;font-weight:600">${P(st.p24,0)}</div></div></div>
    <div class="ter" style="font-size:13.5px;margin-bottom:10px">${st.n} de ${n} vendas com data de entrada do contato. Contato antigo que voltou a comprar puxa a média — prefira a mediana.</div>${btn}`;
}

/* ---------- configurações ---------- */
function openCfg(keep){
  if (!keep && document.body.dataset.screen !== 'sec-config'){
    history.replaceState(null, '', '#sec-config');
    window.showScreen?.('sec-config');
    return;
  }
  const accs = C.accounts.map(a => {
    const t = SEC.tokens[a.id];
    const of = accOffer(a) === SHARED ? 'várias (por produto)' : (accOffer(a) || 'todas');
    return `<div class="acc-row" data-accrow="${a.id}">
      <div class="acc-hd">
        <div class="acc-id">
          <span class="acc-badge">${esc(a.label || a.id.toUpperCase())}</span>
          <span class="acc-meta">${esc(a.bm || 'Sem BM')} · Oferta: <b>${esc(of)}</b></span>
          <span class="acc-tok ${t ? 'ok' : 'miss'}">${t ? '● Token salvo ••••' + esc(t.slice(-4)) : '○ Sem token'}</span>
        </div>
        <div class="acc-btns">
          <button class="t" type="button" data-acctest="${a.id}">Testar</button>
          <button class="t rm" type="button" data-accrm="${a.id}" title="Remover conta">✕</button>
        </div>
      </div>
      <div class="acc-g1">
        <div class="f"><label>Rótulo</label><input data-af="label" value="${esc(a.label)}"></div>
        <div class="f"><label>BM</label><input data-af="bm" value="${esc(a.bm||'')}" placeholder="Ex.: BM Principal"></div>
        <div class="f"><label>Oferta</label><select data-af="offer"><option value="" ${accOffer(a)===''?'selected':''}>todas</option><option value="*" ${accOffer(a)===SHARED?'selected':''}>várias (separar por produto)</option>${S.offers.map(o => `<option ${sameOffer(o.name, accOffer(a))?'selected':''}>${esc(o.name)}</option>`).join('')}</select></div>
      </div>
      <div class="acc-g2">
        <div class="f"><label>ID da conta</label><input data-af="act" value="${esc(a.act||'')}" placeholder="act_123… ou só números"></div>
        <div class="f"><label>Token (ads_read)</label><div class="tokw"><input data-af="token" type="password" autocomplete="off" placeholder="${t ? 'salvo ••••' + esc(t.slice(-4)) + ' — cole para trocar' : 'cole o token ads_read'}"><button class="t paste" type="button" data-paste title="Cola o token que você copiou e salva">Colar</button></div></div>
      </div>
      <div class="acc-st" id="accst-${a.id}"></div></div>`;
  }).join('');
  const prods = [...new Set(Object.values(SALES).map(s=>s.pr).filter(Boolean))].sort();
  const n = Object.keys(SALES).length, ds = Object.values(SALES).map(s=>s.d).sort();
  const Lm = C.limits;
  const inp = (id, label, v, ph='') => `<div class="f"><label for="${id}">${label}</label><input id="${id}" inputmode="decimal" value="${v ?? ''}" placeholder="${ph}"></div>`;
  const pairRow = (k, label, unit, lower) => `<div class="lm-row">
    <div class="lm-n"><b>${label}</b><small>${lower ? 'menor é melhor' : 'maior é melhor'}</small></div>
    <div class="f"><label for="lm-${k}-0"><i class="sdot escalar"></i>Bom ${lower?'≤':'≥'} (${unit})</label><input id="lm-${k}-0" inputmode="decimal" value="${String(Lm[k][0]).replace('.',',')}"></div>
    <div class="f"><label for="lm-${k}-1"><i class="sdot fadiga"></i>Ok ${lower?'≤':'≥'} (${unit})</label><input id="lm-${k}-1" inputmode="decimal" value="${String(Lm[k][1]).replace('.',',')}"></div>
  </div>`;
  const cfgHost = $c('#vConfig') || $c('#crCfgBox');
  cfgHost.innerHTML = `
    <div class="m-head"><div><h3>Configurações</h3><small class="cfg-sub">Contas, integrações, regras e limites do painel</small></div><button class="t" type="button" id="cfgOnbBtn">Guia & Prompt Claude</button></div>
    <div class="cfg">
      <h4>Contas Meta</h4>
      <div class="note">Somente leitura (GET). Os tokens ficam salvos apenas neste navegador e não vão para o código ou backup.</div>
      <div id="cfgAccs">${accs}</div>
      <button class="t cfg-add" type="button" id="cfgAddAcc">+ Adicionar conta Meta</button>

      <h4>Leona</h4>
      <div class="note">Integração via servidor MCP da Leona ou conexão com seu checkout (Hotmart, Cakto ou outro).</div>
      <div class="cfg-card">
        <div class="cfg-ch">Fonte de Vendas & Checkout</div>
        <div class="grid">
          <div class="f"><label for="cfgChkType">Plataforma / Checkout</label><select id="cfgChkType">
            <option value="leona" ${(C.checkout?.type||'leona')==='leona'?'selected':''}>Leona (MCP / WhatsApp)</option>
            <option value="hotmart" ${C.checkout?.type==='hotmart'?'selected':''}>Hotmart</option>
            <option value="cakto" ${C.checkout?.type==='cakto'?'selected':''}>Cakto</option>
            <option value="outro" ${C.checkout?.type==='outro'?'selected':''}>Outro checkout (API / CSV / JSON)</option>
          </select></div>
          <div class="f"><label for="cfgChkUrl">Endpoint / Webhook do checkout (opcional)</label><input id="cfgChkUrl" value="${esc(C.checkout?.url||'')}" placeholder="https://..."></div>
          <div class="f" style="grid-column:span 2"><label for="cfgChkTok">Token / API Key do checkout (Hotmart, Cakto ou outro)</label><div class="tokw"><input id="cfgChkTok" type="password" autocomplete="off" placeholder="${SEC.checkoutToken ? 'salvo ••••' + esc(SEC.checkoutToken.slice(-4)) : 'cole seu token de API / Hotmart / Cakto'}"><button class="t paste" type="button" data-paste title="Cola o token que você copiou e salva">Colar</button></div></div>
        </div>
        <div class="cfg-hint">Para <b>Hotmart</b>, <b>Cakto</b> ou outro checkout, você pode colar seu token aqui, importar exportações CSV/JSON abaixo ou pedir ao <b>Claude</b> (no botão <i>Guia & Prompt Claude</i>) para conectar o endpoint automático.</div>
      </div>
      <div class="cfg-card">
        <div class="cfg-ch">Credenciais & Proxy</div>
        <div class="grid">
          <div class="f" style="grid-column:span 2"><label for="cfgProxy">URL do proxy</label><input id="cfgProxy" value="${esc(C.leona.proxy)}" placeholder="${esc(proxyUrl())}"></div>
          <div class="f"><label for="cfgLeona">Token MCP da Leona</label><div class="tokw"><input id="cfgLeona" type="password" autocomplete="off" placeholder="${SEC.leona ? 'salvo ••••' + esc(SEC.leona.slice(-4)) : 'cole o token'}"><button class="t paste" type="button" data-paste title="Cola o token que você copiou e salva">Colar</button></div></div>
          <div class="f"><label for="cfgCkId">Cakto · client_id (vendas LATAM)</label><input id="cfgCkId" autocomplete="off" placeholder="${SEC.caktoId ? 'salvo ••••' + esc(SEC.caktoId.slice(-4)) : 'Integrações → Cakto API'}"></div>
          <div class="f"><label for="cfgCkSec">Cakto · client_secret</label><input id="cfgCkSec" type="password" autocomplete="off" placeholder="${SEC.caktoSecret ? 'salvo ••••' : 'cole o secret'}"></div>
          <div class="f"><label for="cfgPKey">Chave do painel (Vercel / Edição)</label><input id="cfgPKey" type="password" autocomplete="off" placeholder="${SEC.panelKey ? 'salva ••••' : 'mesma PAINEL_KEY da Vercel'}"></div>
        </div>
        <details class="cfg-how"><summary>Onde pegar o token MCP?</summary><div class="note">Na Leona: <b>Configurações → Credenciais MCP → token estático</b>. Local: <code>node leona-proxy.js</code>. Na Vercel: <code>/api/leona</code>. A <b>Chave do painel</b> é a mesma variável <code>PAINEL_KEY</code> usada na Edição na Meta.</div></details>
      </div>
      <div class="cfg-card">
        <div class="cfg-ch">Base de vendas <span class="cfg-pill">${nv(n)}${n ? ` · ${br(ds[0])} a ${br(ds[ds.length-1])}` : ''}</span></div>
        <div class="cfg-acts">
          <button class="t" type="button" id="cfgLTest">Testar Leona</button>
          <button class="t" type="button" id="cfgImport">Importar vendas (CSV/JSON)</button><input type="file" id="cfgFile" accept=".csv,.json,.txt" hidden>
          <button class="t" type="button" id="cfgClrSales">Apagar vendas salvas</button>
          <span class="ter" id="cfgLSt"></span>
        </div>
        ${prods.length ? `<div class="cfg-sublbl">Produtos considerados nos cálculos</div><div class="pchk">${prods.map(p => `<label class="cr-tog"><input type="checkbox" data-prod="${esc(p)}" ${C.excludedProducts.includes(p)?'':'checked'}> ${esc(p)}</label>`).join('')}</div>` : ''}
      </div>

      <h4>Câmbio (gasto da Meta em USD → R$)</h4>
      <div class="note">Conversão automática dos gastos em dólar das contas internacionais para Real.</div>
      <div class="cfg-card">
        <div class="grid">
          ${inp('cfgRate', 'Cotação USD → BRL', C.fx.rate ? String(C.fx.rate).replace('.',',') : '', '5,50')}
          ${inp('cfgIof', 'IOF / taxas (%)', String(C.fx.iof).replace('.',','), '3,5')}
          <div class="f"><label>Atualização</label><label class="cr-tog" style="height:38px"><input type="checkbox" id="cfgAuto" ${C.fx.auto?'checked':''}> Cotação automática</label></div>
          <div class="f"><label>&nbsp;</label><button class="t" type="button" id="cfgFx" style="width:100%">Buscar cotação agora</button></div>
        </div>
        <div class="cfg-hint">Fórmula: <b>Gasto em R$ = USD × cotação × (1 + IOF)</b>${C.fx.src ? ' · Última: ' + esc(C.fx.src) : ''}. Digitar manualmente desativa a cotação automática.</div>
      </div>

      <h4>Oferta</h4>
      <div class="note">Define qual oferta do painel recebe a conciliação, filtros de campanha e custos para cálculo de lucro líquido real.</div>
      <div class="cfg-card">
        <div class="grid g3">
          <div class="f"><label for="cfgOffer">Oferta principal (conciliação)</label><select id="cfgOffer">${S.offers.map(o => `<option ${o.id===panelOffer()?.id?'selected':''}>${esc(o.name)}</option>`).join('')}</select></div>
          <div class="f"><label for="cfgCInc">Campanha contém (vírgula)</label><input id="cfgCInc" value="${esc(C.offer.campInclude)}" placeholder="vazio = todas"></div>
          <div class="f"><label for="cfgCExc">Campanha NÃO contém</label><input id="cfgCExc" value="${esc(C.offer.campExclude)}" placeholder="ex.: Teste"></div>
          ${inp('cfgGwFee', 'Taxa gateway (%)', String(C.offer.gwFee ?? 4.99).replace('.',','), '4,99')}
          ${inp('cfgGwFix', 'Taxa fixa por venda (R$)', String(C.offer.gwFixed ?? 1).replace('.',','), '1,00')}
          ${inp('cfgTax', 'Imposto sobre receita (%)', String(C.offer.taxPct ?? 0).replace('.',','), '6,0')}
        </div>
        <div class="cfg-hint">Break-even ROAS estimado: <b>${(1 / Math.max(0.1, 1 - ((+C.offer.gwFee||0) + (+C.offer.taxPct||0))/100)).toFixed(2).replace('.',',')}x</b>. Use <b>Campanha NÃO contém</b> se rodar outra oferta na mesma conta.</div>
      </div>

      <h4>Cores dos números (verde / amarelo / vermelho)</h4>
      <div class="note">Limites usados para colorir métricas nos cards, tabela e dossiê. Abaixo do valor “Ok” fica vermelho.</div>
      <div class="cfg-card lm-list">
        ${pairRow('hook','Hook 3s','%')}${pairRow('hold','Hold','%')}${pairRow('ctr','CTR link','%')}${pairRow('c2s','Conversa → venda','%')}${pairRow('roi','ROI','x')}${pairRow('cpc','Custo / conversa','R$',1)}${pairRow('cpv','Custo / venda','R$',1)}
      </div>

      <h4>Edição na Meta</h4>
      <div class="note">Pausar, ativar ou ajustar orçamento diário direto pelo painel com confirmação prévia. O token fica protegido no servidor da Vercel.</div>
      <div class="cfg-card w-card ${WR.ok ? 'is-ok' : 'is-off'}">
        <div class="w-top">
          <div class="w-st" id="wSt">${WR.ok ? `<b class="ok">● Conectado</b> · ${esc(WR.info?.name || '')} · ${(WR.info?.accounts || []).length} conta(s) · limite R$ ${WR.info?.maxDaily}/dia` : `<b>○ Não conectado</b> · ${esc(WR.err || 'verificando…')}`}</div>
          <button class="t" id="wPingB" type="button">Testar conexão</button>
        </div>
        ${!WR.ok ? `<div class="w-chk">
          <span><b>1.</b> Preencha a <b>Chave do painel</b> na aba <b>Leona</b> (mesma <code>PAINEL_KEY</code>).</span>
          <span><b>2.</b> Configure <code>META_WRITE_TOKEN</code>, <code>META_ACCOUNTS</code> e <code>PAINEL_KEY</code> na Vercel e faça <b>Redeploy</b>.</span>
        </div>` : ''}
      </div>
      <details class="cfg-how"><summary>Passo a passo completo (Meta Business + Vercel)</summary><ol>
        <li>No Gerenciador de Negócios: <b>Configurações do negócio → Usuários do sistema</b> → crie um usuário <b>Admin</b>.</li>
        <li>Atribua as contas de anúncio com permissão <b>Gerenciar campanhas</b> e as <b>Páginas do Facebook</b> dos anúncios com permissão <b>Anúncios</b> (sem a Página, anúncio de WhatsApp não pausa).</li>
        <li><b>Gerar token</b> → escolha seu app → marque <b>ads_management</b>, <b>ads_read</b>, <b>pages_show_list</b>, <b>pages_read_engagement</b> e <b>pages_manage_ads</b> → validade: <b>Nunca</b>.</li>
        <li>Na Vercel (<code>dashboard-lt</code> → Settings → Environment Variables), crie <b>META_WRITE_TOKEN</b>, <b>META_ACCOUNTS</b> (IDs separados por vírgula) e <b>PAINEL_KEY</b>. Depois faça <b>Redeploy</b>.</li>
      </ol></details>
      <div class="cfg-card w-log">${(() => { let L = []; try { L = JSON.parse(localStorage.getItem(WLOG) || '[]'); } catch(_){}
        return L.length ? '<div class="cfg-ch">Histórico de alterações</div>' + L.slice(0, 40).map(x => `<div class="wl-r ${x.ok ? '' : 'err'}"><span>${new Date(x.at).toLocaleString('pt-BR', {day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit'})}</span><span>${esc(x.n || x.id)}</span><b>${x.err ? esc(x.err) : x.op === 'status' ? (x.a === 'ACTIVE' ? 'Ligou' : 'Pausou') : x.op === 'rename' ? 'Nome trocado · antes: ' + esc(x.b) : `${brl(toBRL(x.b))} → ${brl(toBRL(x.a))}`}</b></div>`).join('') : '<div class="cfg-hint" style="margin:0">Nenhuma alteração feita pelo painel ainda.</div>'; })()}</div>

      ${NUV.url() ? `<h4>Nuvem</h4>
      <div class="note">Guarda gasto, vendas e contatos 24 horas, mesmo com o computador desligado, e uma cópia diária da Dashboard fora daqui. Só lê: não mexe em campanha nem em venda.</div>
      <div class="cfg-card"><div class="w-top"><div class="w-st" id="nvSt">Verificando…</div><span style="display:flex;gap:8px;flex:none"><button class="t" type="button" id="nvComp">Comparar 7 dias</button><button class="t" type="button" id="nvLiga">Ligar</button></span></div>
        <div class="cfg-hint" id="nvOut"></div></div>` : ''}
      <h4>Avançado</h4>
      <div class="note">Versão da Graph API, Meta CAPI (Pixel/Dataset), backup de tokens e limpeza de vínculos manuais.</div>
      <div class="cfg-card">
        <div class="grid">
          <div class="f"><label for="cfgVer">Versão da Graph API</label><input id="cfgVer" value="${esc(C.apiVersion)}"></div>
          <div class="f"><label for="cfgPix">Pixel / Dataset ID (Meta CAPI)</label><input id="cfgPix" value="${esc(C.pixelId || '')}" placeholder="Ex.: 123456789012345"></div>
          <div class="f"><label>Segurança do backup</label><label class="cr-tog" style="height:38px"><input type="checkbox" id="cfgBkTok" ${C.backupTokens?'checked':''}> Incluir tokens no "Exportar backup"</label></div>
          <div class="f"><label>Vínculos</label><button class="t" type="button" id="cfgClrLinks" style="width:100%">Limpar ${Object.keys(C.links.sale).length + Object.keys(C.links.source).length} vínculo(s)</button></div>
          <div class="f"><label for="cfgCop">Cópia automática (uma por dia)</label><select id="cfgCop"><option value="">Carregando…</option></select></div>
          <div class="f"><label>Voltar para essa cópia</label><button class="t" type="button" id="cfgCopBt" style="width:100%" disabled>Restaurar</button></div>
        </div>
      </div>
    </div>
    <div class="mrow"><span></span><div class="r"><button class="btn" id="cfgSave">Salvar alterações</button></div></div>`;
  cfgTabs(cfgHost); if (NUV.url()) nuvemTela();
  COPIA.dias().then(L => { const s = $c('#cfgCop'); if (!s) return; s.innerHTML = L.length ? L.map(k => `<option value="${esc(k)}">${esc(brShort(k.slice(0, 10)) + k.slice(10))}</option>`).join('') : '<option value="">Nenhuma ainda</option>'; $c('#cfgCopBt').disabled = !L.length; }).catch(() => {});
}
async function nuvemTela(){
  const st = $c('#nvSt'), bt = $c('#nvLiga'); if (!st) return;
  try {
    const e = await NUV.pede('/estado'), agora = Date.now(); if (!$c('#nvSt')) return;
    const ruim = e.tarefas.filter(x => x.falhas > 1), ult = Math.max(0, ...e.tarefas.map(x => x.ok || 0)), n = e.vendas.reduce((a, x) => a + x.n - x.sumiu, 0), min = Math.round((agora - ult) / 60e3);
    st.innerHTML = !e.ligada ? '<b>○ Desligada</b>' : `<b class="${ruim.length || min > 20 ? '' : 'ok'}">● Ligada</b> · ${ult ? `lida há ${min} min` : 'primeira leitura em andamento'} · ${n.toLocaleString("pt-BR")} vendas · ${(+e.contatos || 0).toLocaleString("pt-BR")} contatos · ${e.copias.length} cópia(s)${ruim.length ? `<br>${esc(ruim[0].k)}: ${esc(ruim[0].erro)}` : ''}`;
    bt.textContent = e.ligada ? 'Atualizar chaves' : 'Ligar';
  } catch(x){ st.innerHTML = `<b>○ Sem resposta</b> · ${esc(x.message)}`; }
}
const CFG_IC = {'Nuvem':'M17.5 19a4.5 4.5 0 0 0 .5-9 6 6 0 0 0-11.6 1.5A3.8 3.8 0 0 0 7 19z', 'Edição na Meta':'M12 20h9M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z', 'Contas Meta':'M3 7h18v12H3zM3 7l3-3h12l3 3', 'Leona':'M21 12a9 9 0 1 1-4-7.5L21 3v6h-6', 'Câmbio':'M7 7h13l-3-3M17 17H4l3 3', 'Oferta':'M20 12l-8 8-9-9V3h8z', 'Regras':'M4 6h16M4 12h10M4 18h6', 'Cores':'M12 3a9 9 0 1 0 9 9c0-1.5-1.5-1.5-3-1.5h-2a2 2 0 0 1 0-4h1c1 0 2-1 1-2A9 9 0 0 0 12 3z', 'Avançado':'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3'};
let cfgSec = 0;
function cfgTabs(box){
  const cfg = box.querySelector('.cfg'); if (!cfg) return;
  const secs = []; let cur = null;
  [...cfg.childNodes].forEach(n => { if (n.nodeType === 1 && n.tagName === 'H4'){ cur = document.createElement('section'); cur.className = 'cfg-s'; secs.push([n.textContent.trim(), cur]); } if (cur) cur.appendChild(n); else n.remove?.(); });
  const short = t => t.split(' (')[0].replace('Regras de classificação', 'Regras').replace(/^Cores.*/, 'Cores');
  if (cfgSec >= secs.length) cfgSec = 0;
  const nav = document.createElement('nav'); nav.className = 'cfg-nav';
  nav.innerHTML = secs.map(([t], i) => { const k = short(t), d = CFG_IC[k] || CFG_IC['Avançado']; return `<button type="button" data-cfgs="${i}" class="${i===cfgSec?'on':''}"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>${esc(k)}</button>`; }).join('');
  const body = document.createElement('div'); body.className = 'cfg-b';
  secs.forEach(([, el], i) => { el.hidden = i !== cfgSec; body.appendChild(el); });
  cfg.innerHTML = ''; cfg.classList.add('cfg2'); cfg.append(nav, body);
  nav.addEventListener('click', e => { const b = e.target.closest('[data-cfgs]'); if (!b) return; cfgSec = +b.dataset.cfgs;
    nav.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); secs.forEach(([, el], i) => el.hidden = i !== cfgSec); body.scrollTop = 0; });
}
function readCfg(){
  const rows = [...document.querySelectorAll('[data-accrow]')];
  C.accounts = rows.map(r => {
    const id = r.dataset.accrow, g = f => r.querySelector(`[data-af="${f}"]`).value.trim();
    const t = g('token'); if (t) SEC.tokens[id] = t;
    const of = g('offer'), oo = of ? findOfferByName(of) : null;
    return {id, label:g('label') || id.toUpperCase(), bm:g('bm'), act:g('act'), offer:of, ...(oo ? {offerId:oo.id} : {})};
  });
  for (const id in SEC.tokens) if (!C.accounts.some(a=>a.id===id)) delete SEC.tokens[id];
  if (Array.isArray(C.account)){ C.account = C.account.filter(id => C.accounts.some(a => a.id === id)); if (!C.account.length) C.account = 'all'; }
  else if (!['all','none'].includes(C.account) && !C.accounts.some(a=>a.id===C.account)) C.account = 'all';
  C.leona.proxy = $c('#cfgProxy').value.trim();
  const lt = $c('#cfgLeona').value.trim(); if (lt) SEC.leona = lt;
  C.checkout = { type: $c('#cfgChkType')?.value || 'leona', url: $c('#cfgChkUrl')?.value.trim() || '' };
  const ct = $c('#cfgChkTok')?.value.trim(); if (ct) SEC.checkoutToken = ct;
  const pk = $c('#cfgPKey').value.trim(); if (pk) SEC.panelKey = pk;
  { const ci = $c('#cfgCkId')?.value.trim(), cs = $c('#cfgCkSec')?.value.trim(); if (ci) SEC.caktoId = ci; if (cs) SEC.caktoSecret = cs; }
  const rate = num($c('#cfgRate').value), auto = $c('#cfgAuto').checked;
  if (!isNaN(rate) && rate>0 && rate !== C.fx.rate){ C.fx.rate = rate; C.fx.auto = auto && false; } else C.fx.auto = auto;
  const iof = num($c('#cfgIof').value); if (!isNaN(iof)) C.fx.iof = iof;
  C.offer.panelName = $c('#cfgOffer').value || C.offer.panelName;
  { const po = S.offers.find(o => o.name === C.offer.panelName); if (po) C.offer.panelId = po.id; }
  { const g1 = num($c('#cfgGwFee')?.value); if (!isNaN(g1)) C.offer.gwFee = g1;
    const g2 = num($c('#cfgGwFix')?.value); if (!isNaN(g2)) C.offer.gwFixed = g2;
    const g3 = num($c('#cfgTax')?.value); if (!isNaN(g3)) C.offer.taxPct = g3; }
  linkOffers();
  C.offer.campInclude = $c('#cfgCInc').value; C.offer.campExclude = $c('#cfgCExc').value;
  C.excludedProducts = [...document.querySelectorAll('[data-prod]')].filter(x=>!x.checked).map(x=>x.dataset.prod);
  for (const k in C.limits) [0,1].forEach(i => { const v = num($c(`#lm-${k}-${i}`).value); if (!isNaN(v)) C.limits[k][i] = v; });
  C.apiVersion = /^v\d+\.\d+$/.test($c('#cfgVer').value.trim()) ? $c('#cfgVer').value.trim() : C.apiVersion;
  C.pixelId = $c('#cfgPix').value.replace(/\D/g, '');
  C.backupTokens = $c('#cfgBkTok').checked;
  saveC(); saveSec();
}

/* ---------- eventos ---------- */
function wire(){
  const v = $c('#vCriativos');
  /* Conferência fica fora da tela Campanhas: sem escutar as duas, "vincular a…", "desvincular" e "Ajustar à planilha" não faziam nada */
  const telas = [v, document.getElementById('vConf')].filter(Boolean), ouvir = (ev, fn) => telas.forEach(x => x.addEventListener(ev, fn));
  ouvir('click', e => {
    const t = e.target.closest('[data-cper],[data-cacc],[data-cobj],[data-csta],[data-csort],[data-cmp],[data-cexp],[data-cdet],[data-cunlink],[data-csug],#crCreDir,#crCfgBtn,#crLeadSug');
    if (!t) return;
    const d = t.dataset;
    if (d.cper){ C.period = d.cper; saveC(); if (d.cper==='custom' && !(C.custom.start && C.custom.end)){ render(); return; } return quickPeriod(); }
    if (d.cacc){ C.account = d.cacc; saveC(); return render(); }
    if (d.cobj){ C.objective = d.cobj; saveC(); return render(); }
    if (d.csta){ C.status = d.csta; saveC(); return render(); }
    if (d.csort){ if (_justResized) return; C.sort = C.sort.k===d.csort ? {k:d.csort, dir:-C.sort.dir} : {k:d.csort, dir:['name','cls'].includes(d.csort)?1:-1}; saveC(); return renderTable(); }
    if (t.id === 'crCreDir'){ C.creSort = {...(C.creSort||{k:'lu',dir:-1}), dir:-(C.creSort?.dir||-1)}; saveC(); return renderTable(); }
    if (d.cmp){ e.stopPropagation(); if (CMP.has(d.cmp)) CMP.delete(d.cmp); else if (CMP.size >= 3) toast('Máximo 3 criativos na comparação'); else CMP.add(d.cmp); return renderTable(); }
    if (d.cexp){ e.stopPropagation(); expanded.has(d.cexp) ? expanded.delete(d.cexp) : expanded.add(d.cexp); return renderTable(); }
    if (d.cdet){ if (e.target.closest('select,button')) return; return openDetail(d.cdet); }
    if (d.cunlink){ delete C.links.sale[d.cunlink]; const s = SALES[d.cunlink]; if (s?.sid && C.links.source[s.sid] && !C.links.sale[d.cunlink]) delete C.links.source[s.sid]; saveC(); toast('Vínculo removido'); return render(); }
    if (d.csug){ return link(d.csug, d.k, d.l); }
    if (t.id==='crCfgBtn') return openCfg();
    if (t.id==='crLeadSug'){ t.textContent = 'buscando…'; loadLeads(VIEW.un).then(()=>{ renderUn(); toast('Contatos consultados'); }).catch(e=>{ toast(e.message); renderUn(); }); }
  });
  ouvir('change', e => {
    const t = e.target;
    if (t.id==='crCreSort'){ C.creSort = {k:t.value, dir:t.value==='cpv'?1:-1}; saveC(); return renderAnalise(); }
    if (t.dataset.clink && t.value){ const opt = t.options[t.selectedIndex]; return link(t.dataset.clink, t.value, opt.textContent); }
    if (t.id==='crAdj'){ C.adjust = t.checked; saveC(); return render(); }
    if (t.id==='crCs' || t.id==='crCe'){ C.custom = {start:$c('#crCs').value, end:$c('#crCe').value}; saveC(); if (C.custom.start && C.custom.end) loadCached(); }
  });
  const va = $c('#vAnalise');
  if (va){
    let aqt;
    va.addEventListener('click', e => {
      const av = e.target.closest('[data-anv]'); if (av){ anV = av.dataset.anv; return renderAnalise(); }
      if (window.GAN?.clique(e, renderAnalise)) return;
      const cm = e.target.closest('[data-cmp]'); if (cm){ e.stopPropagation(); if (CMP.has(cm.dataset.cmp)) CMP.delete(cm.dataset.cmp); else if (CMP.size >= 3) toast('Máximo 3 criativos na comparação'); else CMP.add(cm.dataset.cmp); return renderAnalise(); }
      const ver = e.target.closest('[data-xcver]'); if (ver) return openDetail(ver.dataset.xcver);
      const so = e.target.closest('[data-xso]'); if (so){ const k = so.dataset.xso, a = C.creSort || {k:'lu', dir:-1}; C.creSort = {k, dir:a.k === k ? -a.dir : k === 'cpv' || k === 'name' ? 1 : -1}; saveC(); return renderAnalise(); }
      const si = e.target.closest('[data-xsi]'); if (si){ xcS = si.dataset.xsi; xcN = 30; return renderAnalise(); }
      const sw = e.target.closest('[data-xsw]'); if (sw){ xcW = xcW === sw.dataset.xsw ? '' : sw.dataset.xsw; xcN = 30; return renderAnalise(); }
      const ag = e.target.closest('[data-xag]'); if (ag){ xcA = +ag.dataset.xag; return renderAnalise(); }
      if (e.target.closest('[data-xagt]')){ xcAT = !xcAT; return renderAnalise(); }
      if (e.target.closest('[data-xmais]')){ xcN += 60; return renderAnalise(); }
      const xl = e.target.closest('[data-xc]'); if (xl) return xcEscolhe(xl.dataset.xc);
      const dt = e.target.closest('[data-cdet]'); if (dt && !dt.classList.contains('xc-f')){ if (e.target.closest('select,button:not([data-cdet])')) return; return openDetail(dt.dataset.cdet); }
    });
    va.addEventListener('dblclick', e => { const x = e.target.closest('[data-xc]'); if (x) openDetail(x.dataset.xc); });
    va.addEventListener('keydown', e => { const x = e.target.closest?.('[data-xc]'); if (!x) return; const n = e.key === 'ArrowDown' ? x.nextElementSibling : e.key === 'ArrowUp' ? x.previousElementSibling : null; if (n?.dataset.xc){ e.preventDefault(); n.focus(); xcEscolhe(n.dataset.xc); } else if (e.key === 'Enter') openDetail(x.dataset.xc); });
    va.addEventListener('error', e => { const i = e.target; if (i.dataset?.mini && i.src !== i.dataset.mini){ i.src = i.dataset.mini; i.classList.add('pq'); i.dataset.mini = ''; } }, true); /* foto grande vencida: volta para a pequena */
    va.addEventListener('input', e => { if (e.target.id === 'anQ'){ xcQ = e.target.value; xcN = 30; clearTimeout(aqt); aqt = setTimeout(() => { renderAnalise(); }, 150); } });
    va.addEventListener('change', e => {
      const t = e.target;
      if (window.GAN?.troca(e)) return;
    });
  }
}
function link(saleId, k, l){
  const s = SALES[saleId]; if (!s) return;
  if (k !== baseK(k)){ k = baseK(k); if (/^ctv /.test(k)) l = k; }
  const all = $c('#crLinkSrc')?.checked && s.sid;
  if (all) C.links.source[s.sid] = {k, l}; else C.links.sale[saleId] = {k, l};
  saveC(); toast(all ? `Todas com source_id ${s.sid} → ${l}` : `Venda vinculada a ${l}`); render();
}
function wireModals(){
  document.body.insertAdjacentHTML('beforeend', `
    <div class="ov" id="crDetail"><div class="card modal wide" id="crDetailBox" role="dialog" aria-modal="true" aria-label="Detalhe do criativo"></div></div>
    <div class="ov" id="crCmp"><div class="card modal wide" id="crCmpBox" role="dialog" aria-modal="true" aria-label="Comparativo de criativos"></div></div>
    <div class="ov" id="crCfg"><div class="card modal mid" id="crCfgBox" role="dialog" aria-modal="true" aria-label="Configurações dos criativos"></div></div>`);
  ['#crDetail','#crCmp','#crCfg'].forEach(s => $c(s).addEventListener('mousedown', e => { if (e.target===$c(s)) $c(s).classList.remove('on'); }));
  $c('#crDetailBox').addEventListener('click', e => {
    if (!e.target.closest('[data-clead]')) return;
    const acha = () => VIEW.list.find(x => x.key === detailKey), c = detVida ? comVida(acha) : acha(); if (!c) return;
    $c('#dLead').innerHTML = '<div class="ter">Consultando contatos na Leona…</div>';
    loadLeads(c.sales).then(()=>{ $c('#dLead').innerHTML = leadHTML(leadStats(c.sales), c.sales.length); })
      .catch(err => { $c('#dLead').innerHTML = `<div class="neg" style="font-size:14px;margin-bottom:8px">${esc(err.message)}</div>` + leadHTML(leadStats(c.sales), c.sales.length); });
  });
  const box = $c('#vConfig') || $c('#crCfgBox');
  box.addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.hasAttribute('data-paste')){
      const inp = t.parentElement.querySelector('input');
      let v = '';
      try { v = (await navigator.clipboard.readText() || '').trim(); } catch(_) { toast('O navegador bloqueou a leitura — clique no campo e aperte Ctrl+V'); inp.focus(); return; }
      if (!v || /\s/.test(v) || v.length < 20){ toast('A área de transferência não tem um token. Clique em Copiar no token primeiro.'); return; }
      inp.value = v; readCfg(); saveSec(); saveC();
      for (const k in MEM) if (k.startsWith('meta|')) delete MEM[k]; saveMem();
      t.textContent = '✓ Salvo'; inp.value = ''; inp.placeholder = 'salvo ••••' + v.slice(-4);
      toast('Token colado e salvo'); return;
    }
    if (t.id==='cfgSave'){ readCfg(); $c('#crCfg')?.classList.remove('on'); toast('Configurações salvas'); for (const k in MEM) if (k.startsWith('meta|')) delete MEM[k]; saveMem(); return loadCached(); }
    if (t.id==='cfgAddAcc'){
      const id = 'a' + uid(); C.accounts.push({id, label:'C' + (C.accounts.length+1), bm:'', act:'', offer:''});
      const keep = [...document.querySelectorAll('[data-accrow]')].map(r => [r.dataset.accrow, Object.fromEntries([...r.querySelectorAll('[data-af]')].map(i=>[i.dataset.af, i.value]))]);
      openCfg(true); keep.forEach(([rid, vals]) => { const r = document.querySelector(`[data-accrow="${rid}"]`); if (r) for (const f in vals) r.querySelector(`[data-af="${f}"]`).value = vals[f]; });
      return;
    }
    if (t.dataset.accrm){ if (!confirm('Remover esta conta do painel? (não mexe em nada na Meta)')) return; t.closest('[data-accrow]').remove(); return; }
    if (t.dataset.acctest){
      const r = t.closest('[data-accrow]'), id = t.dataset.acctest, st = $c('#accst-'+id);
      const act = actId({act:r.querySelector('[data-af="act"]').value}), tk = r.querySelector('[data-af="token"]').value.trim() || SEC.tokens[id];
      if (!act || !tk){ st.innerHTML = '<span class="neg">Informe o ID da conta e o token.</span>'; return; }
      st.textContent = 'Testando…';
      try {
        const j = await gget(G(act, {fields:'name,currency,timezone_name,account_status'}, tk), 'teste');
        const perm = await gget(G('me/permissions', {}, tk), 'teste').catch(()=>null);
        const extra = perm ? (perm.data||[]).filter(p=>p.status==='granted').map(p=>p.permission) : [];
        const write = extra.filter(p => p==='ads_management' || p==='business_management');
        st.innerHTML = `<span class="pos">OK</span> · ${esc(j.name)} · moeda ${esc(j.currency)} · fuso ${esc(j.timezone_name)}${j.account_status!==1?' · <span class="neg">conta não ativa</span>':''}` +
          (write.length ? ` · <span class="g-ok">atenção: o token também tem ${write.join(', ')} — para o painel basta ads_read</span>` : '') +
          (j.timezone_name && j.timezone_name!==TZ ? ` · <span class="g-ok">fuso da conta ≠ São Paulo: os dias da Meta seguem o fuso da conta</span>` : '');
      } catch(err){ st.innerHTML = `<span class="neg">${esc(err.message)}</span>`; }
      return;
    }
    if (t.id==='cfgLTest'){
      const s = $c('#cfgLSt'); s.textContent = 'Testando…';
      try {
        const j = await leona({op:'ping'}, {url:$c('#cfgProxy').value.trim() || proxyUrl(), token:$c('#cfgLeona').value.trim() || SEC.leona, key:$c('#cfgPKey').value.trim() || SEC.panelKey});
        s.innerHTML = `<span class="pos">Leona OK</span>${j.account ? ' · ' + esc(j.account) : ''}`;
      } catch(err){ s.innerHTML = `<span class="neg">${esc(err.message)}</span>`; }
      return;
    }
    if (t.id==='cfgImport') return $c('#cfgFile').click();
    if (t.id==='cfgClrSales'){ if (!confirm('Apagar as vendas salvas neste navegador? (não mexe na Leona)')) return; SALES = {}; saveSales(); for (const k in MEM) if (k.startsWith('leona|')) delete MEM[k]; saveMem(); $c('#cfgLSt').textContent = '0 venda(s) salvas'; return; }
    if (t.id==='cfgFx'){ C.fx.auto = true; await fetchFx(true); $c('#cfgRate').value = C.fx.rate ? String(C.fx.rate).replace('.',',') : ''; $c('#cfgAuto').checked = true; toast(C.fx.rate ? `Cotação ${D2(C.fx.rate)}` : 'Cotação indisponível'); return; }
    if (t.id==='nvLiga'){
      if (!confirm('Enviar as chaves de leitura (Meta, Leona e Cakto) para o seu servidor na nuvem? Elas ficam cifradas lá.')) return;
      t.disabled = true; NUV.ligar().then(r => toast(`Nuvem ligada: ${r.contas.length} conta(s)`)).catch(x => toast('Não ligou: ' + x.message)).finally(() => { t.disabled = false; nuvemTela(); }); return;
    }
    if (t.id==='nvComp'){
      t.disabled = true; $c('#nvOut').textContent = 'Comparando…';
      NUV.compara().then(r => { $c('#nvOut').innerHTML = `<b>${r.ok ? 'Tudo bate.' : 'Ainda não bate.'}</b> Gasto igual em ${r.g} de ${r.gt} dias de conta. Vendas: ${r.v} iguais, ${r.soAqui.length} só aqui, ${r.soLa.length} só na nuvem, ${r.valor.length} com valor diferente.` + r.dif.slice(0, 6).map(x => `<br>${esc(x.c)} ${brShort(x.d)}: aqui ${D2(x.aqui)}, nuvem ${x.la == null ? 'sem leitura' : D2(x.la)}`).join(''); })
        .catch(x => { $c('#nvOut').textContent = 'Não deu para comparar: ' + x.message; }).finally(() => { t.disabled = false; }); return;
    }
    if (t.id==='cfgCopBt'){
      const k = $c('#cfgCop').value; if (!k || !confirm(`Voltar ofertas, lançamentos, vendas e ajustes para a cópia de ${brShort(k.slice(0, 10))}? O estado de agora fica guardado como "antes".`)) return;
      t.disabled = true; COPIA.voltar(k).then(() => location.reload()).catch(x => { t.disabled = false; toast('Não deu para restaurar: ' + x.message); }); return;
    }
    if (t.id==='cfgClrLinks'){ if (!confirm('Remover todos os vínculos manuais?')) return; C.links = {sale:{}, source:{}}; saveC(); t.textContent = 'Limpar 0 vínculo(s)'; return; }
  });
  box.addEventListener('change', async e => {
    if (e.target.id==='cfgRate') $c('#cfgAuto').checked = false;
    if (e.target.id!=='cfgFile') return;
    const f = e.target.files[0]; if (!f) return;
    try { const r = importSales(await f.text(), f.name); toast(`${nv(r.add)} a mais, ${r.upd} ${r.upd === 1 ? 'atualizada' : 'atualizadas'}`); $c('#cfgLSt').textContent = `${nv(Object.keys(SALES).length)} salvas`; if (DATA) render(); }
    catch(err){ toast('Não deu pra importar: ' + err.message); }
    e.target.value = '';
  });
}

/* ---------- abas ---------- */
function setTab(t){
  try { localStorage.setItem('painel-tab', t); } catch(e){}
  document.querySelectorAll('#tabs [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab===t));
  $c('#vPainel').hidden = t!=='painel'; $c('#vCriativos').hidden = t!=='criativos';
  if (t==='painel'){ renderMain(); return; }
  if (!$c('#crKpis')) shell();
  const r = crRange();
  if (!DATA || DATA.r.start!==r.start || DATA.r.end!==r.end) loadCached(); else render();
}
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (detailKey && $c('#crDetail')?.classList.contains('on')) openDetail(detailKey, true); }, 150); });


/* ---------- auto-preenchimento dos lançamentos (Meta + Leona, só leitura) ---------- */
async function autoFor(date, offerId){
  const off = S.offers.find(o => o.id === offerId); if (!off || !date) return null;
  const accs = accsForOffer(off).filter(a => SEC.tokens[a.id]);
  const isPanel = isMain(off);
  const fr = {start:date, end:date}, iof = iofF();
  const offAccs = accSetOf(off);
  let inv = 0, metaOk = accs.length > 0, errs = [];
  for (const a of accs){
    try {
      const res = await loadAccount(a, fr, fr, false, true);
      for (const x of res.rows) if (x.d === date && rowMine(x, off, offAccs)) inv += x.cur === 'BRL' ? x.sp : x.sp * rateFor(x.d) * iof;
    } catch(e){ metaOk = false; errs.push(a.label + ': ' + (e.message || e)); }
  }
  const leonaOk = !!(SEC.leona || SEC.panelKey || true);
  let fat = 0, n = 0;
  for (const s of Object.values(SALES)){
    if (s.d !== date || C.excludedProducts.includes(s.pr)) continue;
    if (saleMine(s, off, offAccs, isPanel)){ fat += s.v; n++; }
  }
  for (const m of medDe(date, date, off.id)) fat -= m.v;
  return {inv: Math.round(inv*100)/100, fat: Math.round(fat*100)/100, n, accs: accs.map(a => a.label), metaOk, leonaOk, errs, partial: date === tToday()};
}


/* ---------- visão por hora (Hoje / Ontem): gasto + tráfego Meta por hora + vendas Leona por hora ---------- */
/* por campanha (e não pela conta inteira) para separar ofertas que dividem a mesma conta */
const hrKey = (a, date) => `hr3|${actId(a)}|${date}`;
async function hourRows(a, date, novo){
  const t = tToday(), key = hrKey(a, date), h = MEM[key];
  if (h && !(novo && date === t) && (date < t && h.at > fimDia(date) || Date.now() - h.at < LIVE_TTL)) return {rows:h.rows, ok:true}; /* lido ainda durante o dia não vale como dia fechado */
  try {
    const list = await gall(urlHora(actId(a), date, SEC.tokens[a.id]), a.label);
    const rows = list.map(x => ({
      h: parseInt(String(x.hourly_stats_aggregated_by_advertiser_time_zone || '0').slice(0, 2), 10) || 0,
      cid: x.campaign_id || '', camp: x.campaign_name || '',
      sp: +x.spend || 0, im: +x.impressions || 0,
      cl: Math.max(+x.inline_link_clicks || 0, av(x.actions, 'link_click'), avSum(x.outbound_clicks)),
      cv: av(x.actions, CONV), cur: x.account_currency || 'USD'
    }));
    MEM[key] = {at: Date.now(), rows}; saveMem();
    return {rows, ok:true};
  } catch(e){ return {rows: h ? h.rows : [], ok:false}; }
}
async function hourly(date, offerId){
  const isAll = !offerId || offerId === 'all';
  const off = isAll ? null : S.offers.find(o => o.id === offerId);
  if (!isAll && !off) return null;
  const accs = (isAll ? C.accounts : accsForOffer(off)).filter(a => actId(a) && SEC.tokens[a.id]);
  const isPanel = isAll || isMain(off), t = tToday(), iof = iofF();
  const inv = Array(24).fill(0), fat = Array(24).fill(0), n = Array(24).fill(0), im = Array(24).fill(0), cl = Array(24).fill(0), cv = Array(24).fill(0);
  const accIds = isAll ? null : accSetOf(off);
  let ok = true;
  for (const a of accs){
    const hr = await hourRows(a, date); if (!hr.ok) ok = false; const rows = hr.rows;
    for (const x of rows){
      if (!isAll && !rowMine({...x, acc:a.id}, off, accIds)) continue;
      inv[x.h] += x.cur === 'BRL' ? x.sp : x.sp * rateFor(date) * iof;
      im[x.h] += x.im || 0; cl[x.h] += x.cl || 0; cv[x.h] += x.cv || 0;
    }
  }
  for (const sl of Object.values(SALES)){
    if (sl.d !== date || C.excludedProducts.includes(sl.pr)) continue;
    if (isAll || saleMine(sl, off, accIds, isPanel)){ fat[sl.h] += sl.v; n[sl.h]++; }
  }
  for (const m of medDe(date, date, off?.id)) fat[m.h] -= m.v;
  return {inv, fat, n, im, cl, cv, ok, nowH: date === t ? tzParts(new Date()).hour : 23};
}

/* ---------- Ritmo de Hoje: lucro somado hora a hora, hoje contra a média dos 7 dias antes ----------
   O gasto por hora de dia fechado é lido uma vez e fica no banco local (chave hr|conta|dia). Falhou: usa os dias que vieram e tenta de novo em 10 min. */
const RTH = {}, RTI = new Map(); let rtP = null, rtErr = 0;
const rtKey = (a, d) => `hr|${actId(a)}|${d}`;
async function rtLe(accs, dias){
  const t = tToday(); let mudou = 0, falhou = 0;
  await Promise.all(accs.map(async a => {
    const ks = dias.filter(d => !RTH[rtKey(a, d)]), have = await IDB.getMany(ks.map(d => rtKey(a, d))).catch(() => ({}));
    for (const d of ks.reverse()){
      const k = rtKey(a, d); let r = have[k]?.rows;
      if (!r){ const m = MEM[hrKey(a, d)]; let rows = m?.at > fimDia(d) ? m.rows : null;
        if (!rows) try { rows = (await gall(urlHora(actId(a), d, SEC.tokens[a.id]), a.label)).map(x => ({h:parseInt(String(x.hourly_stats_aggregated_by_advertiser_time_zone || '0').slice(0, 2), 10) || 0, cid:x.campaign_id || '', camp:x.campaign_name || '', sp:+x.spend || 0, cur:x.account_currency || 'USD'})); } catch(_){ falhou = 1; break; }
        r = rows.filter(x => x.sp > 0).map(({h, cid, camp, sp, cur}) => ({h, cid, camp, sp, cur}));
        if (Date.now() > fimDia(d)) await IDB.putMany({[k]:{at:Date.now(), rows:r}}).catch(() => {}); }
      RTH[k] = r; mudou = 1;
    }
    if (!MEM[hrKey(a, t)]){ if ((await hourRows(a, t)).ok) mudou = 1; else falhou = 1; }
  }));
  if (falhou) rtErr = Date.now();
  return mudou;
}
function ritmoLucro(offerId){
  const all = !offerId || offerId === 'all', off = all ? null : S.offers.find(o => o.id === offerId); if (!all && !off) return null;
  const t = tToday(), dias = dayList(addDays(t, -7), addDays(t, -1)), accs = (all ? C.accounts : accsForOffer(off)).filter(a => actId(a) && SEC.tokens[a.id]), ids = all ? null : accSetOf(off), pn = all || isMain(off);
  const falta = accs.some(a => !MEM[hrKey(a, t)] || dias.some(d => !RTH[rtKey(a, d)])), espera = Date.now() - rtErr < 10 * 60e3;
  if (falta && !rtP && !espera) rtP = rtLe(accs, dias).catch(() => { rtErr = Date.now(); }).then(() => { rtP = null; window.WG?.renderAll?.(); });
  if (falta && !espera) return {loading:true};
  if (accs.some(a => !MEM[hrKey(a, t)])) return {erro:true};
  const gasto = (d, linhas) => { const inv = Array(24).fill(0), rt = rateFor(d) * iofF(); for (const a of accs) for (const x of linhas(a)) if (all || rowMine({...x, acc:a.id}, off, ids)) inv[x.h] += x.cur === 'BRL' ? x.sp : x.sp * rt; return inv; };
  const V = {}, bons = dias.filter(d => accs.every(a => RTH[rtKey(a, d)])), usa = new Set([...bons, t]);
  for (const s of Object.values(SALES)) if (usa.has(s.d) && !C.excludedProducts.includes(s.pr) && (all || saleMine(s, off, ids, pn))) (V[s.d] ||= []).push([s.h * 60 + (s.m || 0), s.v]);
  for (const d of usa) for (const m of medDe(d, d, off?.id)) (V[d] ||= []).push([m.h * 60 + (m.m || 0), -m.v]);
  const I = {}; for (const d of bons){ const k = [offerId || 'all', d, off?.ids?.length || 0, rateFor(d) * iofF()].join('|'); if (!RTI.has(k)) RTI.set(k, gasto(d, a => RTH[rtKey(a, d)])); I[d] = RTI.get(k); }
  I[t] = gasto(t, a => MEM[hrKey(a, t)].rows);
  const n = tzParts(new Date()), ag = n.hour * 60 + n.min, vale = bons.filter(d => V[d] || I[d].some(v => v > 0));
  const ate = (d, m) => (V[d] || []).reduce((a, x) => a + (x[0] < m ? x[1] : 0), 0) - I[d].reduce((a, v, h) => a + v * Math.max(0, Math.min(1, (m - h * 60) / 60)), 0);
  const med = m => vale.length ? vale.reduce((a, d) => a + ate(d, m), 0) / vale.length : null, hoje = ate(t, 1440);
  return {H:Array.from({length:25}, (_, h) => ({h, n:med(h * 60), x:h * 60 <= ag ? ate(t, h * 60) : null})), ag, h0:n.hour, dias:vale.length, hoje, normal:med(ag + 1)};
}

/* ---------- Saúde dos dados: a Dashboard confere sozinha com as fontes ----------
   Roda no fim de cada Atualizar. Meta: pede o total de cada conta por dia (45 dias) e compara com a soma dos anúncios guardados;
   dia diferente é baixado de novo na hora. Vendas, contatos, ofertas e dólar: mostra o que falta e o motivo. Nada some calado. */
const CFK = 'painel-conferencia-v2', CF_DIAS = 45;
let CF = jget(CFK), cfP = null;
const somaDia = h => (h?.rows || []).reduce((a, x) => a + x.sp, 0);
const diaDif = (have, real, act, days) => days.filter(d => { const h = have[act + '|' + d]; return h && Math.abs(somaDia(h) - (real[d] || 0)) > Math.max(.05, (real[d] || 0) * .002); });
async function confMeta(acc){
  const act = actId(acc), tk = SEC.tokens[acc.id], t = tToday(), from = addDays(t, 1 - CF_DIAS), days = dayList(from, addDays(t, -1)), keys = days.map(d => act + '|' + d), out = [];
  const tot = await gall(G(act + '/insights', {level:'account', time_increment:1, time_range:JSON.stringify({since:from, until:t}), fields:'spend,account_currency', limit:100}, tk), acc.label), real = {}, cur = tot[0]?.account_currency === 'BRL' ? 'R$' : 'US$';
  tot.forEach(x => { real[x.date_start] = +x.spend || 0; });
  let have = await IDB.getMany(keys), bad = diaDif(have, real, act, days); const n0 = bad.length;
  if (n0){
    const velho = {}; for (const d of bad) velho[act + '|' + d] = {...have[act + '|' + d], at:0}; await IDB.putMany(velho);
    await loadAccount(acc, {start:bad[0], end:bad[bad.length - 1]}, DATA.r);
    have = await IDB.getMany(keys); bad = diaDif(have, real, act, days);
  }
  const ok1 = days.filter(d => have[act + '|' + d]).length, dif = bad.reduce((a, d) => a + (real[d] || 0) - somaDia(have[act + '|' + d]), 0);
  out.push({k:'meta:' + acc.id, st:bad.length ? 'err' : n0 ? 'fix' : 'ok', t:'Gasto da ' + acc.label,
    s:bad.length ? `${bad.length} dia${bad.length > 1 ? 's' : ''} com ${dif >= 0 ? 'menos' : 'mais'} gasto aqui do que na Meta (${cur} ${Math.abs(dif).toFixed(2).replace('.', ',')}): ${bad.slice(0, 5).map(brShort).join(', ')}`
      : n0 ? `${n0} dia${n0 > 1 ? 's estavam diferentes' : ' estava diferente'} da Meta e já foi corrigido` : `${ok1} dias conferidos, iguais à Meta`});
  const z = await fusoDe(acc); if (z && z !== TZ && z !== 'America/Bahia' && z !== 'America/Fortaleza') out.push({k:'tz:' + acc.id, st:'warn', t:'Horário da ' + acc.label, s:`a conta usa o fuso ${z}: o dia dela vira em outra hora que a das vendas`});
  return {out, fix:n0 - bad.length};
}
/* por que esta venda está sem anúncio */
function semAnuncioPq(s){
  if (s.sid) return 'veio de um anúncio que não está nas contas ligadas';
  if (s.o === 'cakto') return s.lk ? 'o link do anúncio não leva o ID dele' : 'chegou à página sem passar por anúncio';
  if (!s.ln) return s.o === 'manual' ? 'registrada à mão sem criativo' : 'a venda veio sem telefone';
  return 'a Leona não mandou o anúncio deste contato';
}
function confLocal(){
  const t = tToday(), out = [], d30 = addDays(t, -29), pl = (n, a, b) => n === 1 ? a : b;
  /* vendas */
  const V = Object.values(SALES).filter(s => s.d >= d30 && !C.excludedProducts.includes(s.pr)), L = jget(VRK) || {};
  for (const [o, n] of [['api', 'Vendas da Leona'], ['cakto', 'Vendas da Cakto']]){
    if (o === 'cakto' ? !caktoOn() : !(SEC.leona || SEC.panelKey)) continue;
    const q = V.filter(s => s.o === o), v = L[o], mud = v ? [v.add && `${v.add} atrasada${v.add > 1 ? 's' : ''} ${pl(v.add, 'entrou', 'entraram')}`, v.rem && `${v.rem} cancelada${v.rem > 1 ? 's' : ''} ${pl(v.rem, 'saiu', 'saíram')}`].filter(Boolean).join(' e ') : '';
    const at = v?.at || (o === 'api' ? +localStorage.getItem(SWK) : 0) || 0, velho = Date.now() - at > 36 * 3600e3;
    out.push({k:'v:' + o, st:!at || velho ? 'warn' : mud ? 'fix' : 'ok', t:n, s:`${q.length} em 30 dias, ${M(q.reduce((a, s) => a + s.v, 0))}. ` + (at ? `45 dias relidos na fonte ${brShort(tzParts(new Date(at)).date)} às ${hhmm(new Date(at))}${mud ? ': ' + mud : ''}` : 'Ainda não foram relidas na fonte')});
  }
  /* vendas sem anúncio */
  const N = V.filter(s => !isDisparo(s)), un = N.filter(s => !attrib(s)).sort((a, b) => b.d.localeCompare(a.d) || b.h - a.h), pu = N.length ? un.length / N.length : 0;
  out.push({k:'un', st:pu > .1 ? 'warn' : 'ok', t:'Vendas sem anúncio', s:`${un.length} de ${N.length} em 30 dias (${P(pu, 0)})`, l:un.slice(0, 15).map(s => `${brShort(s.d)} · ${M(s.v)} · ${semAnuncioPq(s)}`)});
  const pv = N.filter(s => provavel(s) && attrib(s));
  if (pv.length) out.push({k:'prov', st:'ok', t:'Vendas só prováveis', s:`${pv.length} em 30 dias (${M(pv.reduce((a, s) => a + s.v, 0))}): a cliente não trouxe o anúncio e o criativo saiu do horário ou das compras da Meta`, l:pv.slice(0, 15).map(s => `${brShort(s.d)} · ${M(s.v)} · ${attrib(s)?.l || ''}`)});
  /* produto vendido para quem já era cliente e fora da lista de disparo: está contando para o anúncio antigo dela */
  const dp = {}; for (const s of V){ const c = LEADS[s.ln]?.c; if (s.o !== 'api' || !s.pid || !c || isDisparo(s) || s.d < addDays(t, -13)) continue; const q = dp[s.pid] ||= {n:0, x:0, v:0, pr:s.pr || s.pid}; q.n++; if (new Date(s.at) - new Date(c) > 7 * 864e5){ q.x++; q.v += s.v; } }
  const dq = Object.values(dp).filter(q => q.x >= 2 && q.x / q.n >= .5);
  if (dq.length) out.push({k:'disp', st:'err', t:'Disparo contando como anúncio', s:dq.map(q => `${q.pr}: ${q.x} de ${q.n} vendas são de cliente antiga (${M(q.v)})`).join(' · ') + '. As campanhas antigas estão levando essa venda'});
  const sobre = (a, b) => { const u = x => { const p = String(x || '').trim().split(/\s+/); return p.length > 1 ? firstName(p[p.length - 1]) : ''; }, x = u(a), y = u(b); return !x || !y || x === y; }; /* sobrenomes diferentes: outra pessoa */
  const rp = N.filter(m => m.o === 'manual' && ult8(m.ln) && manName(m)).map(m => [m, N.find(a => a.o !== 'manual' && ult8(a.ln) && ult8(a.ln) !== ult8(m.ln) && Math.abs(a.v - m.v) < 0.011 && firstName(a.nm) === manName(m) && sobre(a.nm, m.nm) && Math.abs(Date.parse(a.at) - Date.parse(m.at)) <= 12 * 3600e3)]).filter(x => x[1]);
  if (rp.length) out.push({k:'rep', st:'warn', t:'Possível venda repetida', s:`${rp.length} venda${rp.length > 1 ? 's' : ''} à mão com mesmo nome e valor de outra, mas telefone diferente. Confira no banco`, l:rp.map(([m, a]) => `${brShort(m.d)} · ${M(m.v)} · ${m.nm} (à mão) e ${a.nm}`)});
  const tv = V.filter(m => m.o === 'manual' && m.d >= addDays(t, -2)).map(m => [m, manTalvez(m)]).filter(x => x[1]);
  if (tv.length) out.push({k:'talvez', st:'warn', t:'Venda à mão que pode ser repetida', s:`${tv.length} venda${tv.length > 1 ? 's' : ''} à mão sem nome, e depois entrou outra de mesmo valor. As duas estão contando. Se no banco for uma só, tire a feita à mão`, l:tv.map(([m, a]) => `${brShort(m.d)} · ${M(m.v)} · à mão às ${hhmm(new Date(m.at))} e ${a.nm || 'sem nome'} às ${hhmm(new Date(a.at))}`)});
  /* contatos que a Leona entrega sem anúncio */
  const LR = leadsReais(), tx = (a, b) => { const l = LR.filter(x => x.d >= a && x.d <= b); return {n:l.length, p:l.length ? l.filter(x => !adLead(x)).length / l.length : 0}; };
  const ini = addDays(t, -36), pr = presos();
  const a7 = tx(addDays(t, -6), t), a30 = tx(ini > NLA ? ini : NLA, addDays(t, -7));
  if (a7.n >= 20) out.push({k:'nl', st:presoMuito(pr) ? 'warn' : 'ok', t:'Contatos sem anúncio', s:`${P(a7.p, 0)} dos ${a7.n} contatos dos últimos 7 dias (antes: ${P(a30.p, 0)}). ` + (presoMuito(pr) ? `${pr.n} das últimas 24 h ainda esperam: abra o WhatsApp no celular da Rose por 1 minuto` : 'Nas últimas 24 h está normal')});
  /* tudo tem oferta? */
  const so = V.filter(s => !offerForSale(s)), cs = {}, iof = iofF();
  for (const x of DATA?.rows || []) if (x.sp > 0 && x.d >= d30){ const o = rowOffer(x); if (o ? o === PEND : !S.offers.some(f => accSetOf(f).has(x.acc))) cs[x.camp] = (cs[x.camp] || 0) + (x.cur === 'BRL' ? x.sp : x.sp * rateFor(x.d) * iof); }
  const cp = Object.entries(cs).sort((a, b) => b[1] - a[1]);
  out.push({k:'of', st:so.length || cp.length ? 'warn' : 'ok', t:'Tudo dentro de uma oferta', s:so.length || cp.length ? [so.length && `${so.length} ${pl(so.length, 'venda', 'vendas')} sem oferta`, cp.length && `${cp.length} ${pl(cp.length, 'campanha', 'campanhas')} sem oferta`].filter(Boolean).join(' e ') + '. Aparece só em Todas' : 'toda venda e todo gasto têm oferta',
    l:[...so.slice(0, 8).map(s => `${brShort(s.d)} · ${M(s.v)} · ${s.pr || 'sem produto'}`), ...cp.slice(0, 8).map(([n, v]) => `${n} · ${M(v)}`)]});
  out.push(isolamento());
  /* dólar, status dos anúncios e gravação no navegador */
  if (C.fx.auto){ const h = (Date.now() - (C.fx.fetchedAt || 0)) / 36e5; out.push({k:'fx', st:h > 24 ? 'warn' : 'ok', t:'Dólar', s:`R$ ${(+C.fx.rate || 0).toFixed(4).replace('.', ',')}${h > 24 ? ', sem atualizar há mais de 1 dia' : ', dias passados com a cotação de fechamento'}`}); }
  const cat = C.accounts.filter(a => SEC.tokens[a.id] && Date.now() - (C._catAt?.[a.id] || 0) > 3 * 3600e3).map(a => a.label);
  if (cat.length || C._lkErr) out.push({k:'cat', st:'warn', t:'Nome e status dos anúncios', s:cat.length ? 'sem resposta da Meta há mais de 3 h: ' + cat.join(', ') : C._lkErr});
  if (CHEIO.size) out.push({k:'disk', st:'err', t:'Memória do navegador cheia', s:'parte dos dados não está sendo guardada'});
  return out;
}
/* ---------- vigia do isolamento: cada real pertence a UMA oferta ----------
   1) nenhuma venda em duas ofertas; 2) soma das ofertas + sem oferta = total da Meta e das vendas;
   3) conta ligada a oferta que não existe; 4) campanha que trocou de oferta sem ele mandar (compara pelo ID da campanha). */
const DNK = 'painel-dono-v1';
function donos(){ const m = {}; for (const x of DATA?.rows || []) if (x.sp > 0 && x.cid && !m[x.cid]){ const o = rowOffer(x) || S.offers.find(f => accSetOf(f).has(x.acc)); m[x.cid] = {o:o && o !== PEND ? o.id : '', c:x.camp || ''}; } return m; }
function isolamento(){
  const L = [], nm = id => offerName(id) || 'sem oferta', r2 = v => Math.round(v * 100) / 100; let bad = 0;
  const sets = S.offers.map(o => [o, accSetOf(o), isMain(o)]), V = Object.values(SALES).filter(s => !C.excludedProducts.includes(s.pr));
  const two = V.filter(s => sets.filter(([o, a, p]) => saleMine(s, o, a, p)).length > 1); if (two.length){ bad++; L.push(`${nv(two.length)} em duas ofertas ao mesmo tempo`); }
  if (DATA?.rows?.length){
    const iof = iofF(), tot = DATA.rows.reduce((a, x) => a + (x.cur === 'BRL' ? x.sp : x.sp * rateFor(x.d) * iof), 0), dias = [...S.offers.map(o => o.id), PEND.id].flatMap(id => Object.values(liveDaysOf(id) || {}));
    const soma = dias.reduce((a, d) => a + d.inv, 0), fat = dias.reduce((a, d) => a + d.fat, 0) - V.reduce((a, s) => a + s.v, 0) + medDe('', '~').reduce((a, m) => a + (offerOf(m.of) ? m.v : 0), 0); /* devolução do banco não é venda perdida */
    if (Math.abs(fat) > .05){ bad++; L.push('a soma das vendas por oferta difere do total em ' + M(Math.abs(r2(fat)))); }
    if (Math.abs(tot - soma) > .05){ bad++; L.push('a soma das ofertas difere do total em ' + M(Math.abs(r2(tot - soma)))); }
  }
  for (const a of C.accounts) if (a.offerId && !offerOf(a.offerId)){ bad++; L.push('a conta ' + a.label + ' está ligada a uma oferta que não existe'); }
  const old = jget(DNK) || {}, now = donos(), {ids, prod} = autoRules(); let sv = 0;
  for (const x of V) if (x.pr && prod?.[x.pr]) now['pr:' + x.pr] ||= {o:prod[x.pr], c:'O produto ' + x.pr}; /* 23/12: as 4 vendas do gnomo trocaram de oferta e este vigia, que só olhava campanha, disse que estava tudo separado */
  for (const cid in now){ const p = old[cid], o = now[cid].o; if (!p){ old[cid] = {o, c:now[cid].c, at:tToday()}; sv = 1; continue; }
    if (p.o === o) continue;
    if (p.o && !ids[cid] && !isManual(offerOf(o))) p.mud = {de:p.o, pa:o, at:tToday()}; /* escolhido por ele não é aviso */
    p.o = o; p.c = now[cid].c; sv = 1; }
  if (sv) jset(DNK, old);
  const d3 = addDays(tToday(), -3), mv = Object.entries(old).filter(([, p]) => p.mud && p.mud.at >= d3 && p.mud.pa === p.o);
  if (mv.length){ bad++; mv.slice(0, 8).forEach(([, p]) => L.push(`${p.c} passou de ${nm(p.mud.de)} para ${nm(p.mud.pa)} em ${brShort(p.mud.at)}`)); }
  return {k:'iso', st:bad ? 'err' : 'ok', t:'Ofertas separadas', s:bad ? 'Algo pode estar na oferta errada' : 'cada gasto e cada venda em uma oferta só, e a soma bate com o total', l:L};
}
function conferir(force){
  if (cfP) return cfP;
  if (!DATA || Date.now() - (CF?.at || 0) < (force ? 3 * 60e3 : 6 * 3600e3)) return Promise.resolve(CF);
  return cfP = (async () => {
    const it = [...new Map(errs.map(([s, m]) => [s, {k:'src:' + s, st:'err', t:s, s:m}])).values()], m = {}; let fix = 0;
    for (const a of C.accounts.filter(a => actId(a) && SEC.tokens[a.id])){
      const bom = (CF?.it || []).filter(x => x.k === 'meta:' + a.id || x.k === 'tz:' + a.id);
      if (bom[0]?.st === 'ok' && Date.now() - (CF.m?.[a.id] || 0) < 30 * 60e3){ it.push(...bom); m[a.id] = CF.m[a.id]; continue; } /* 45 dias fechados que já bateram: não relê a cada clique */
      try { const r = await confMeta(a); it.push(...r.out); fix += r.fix; m[a.id] = Date.now(); } catch(e){ it.push({k:'meta:' + a.id, st:'err', t:'Gasto da ' + a.label, s:'não deu para conferir agora: ' + e.message}); }
    }
    if (fix) await loadCached(); /* dia corrigido já aparece na tela */
    it.push(...confLocal().map(x => ({...x, loc:1})));
    const antes = new Set((CF?.it || []).filter(x => x.st === 'err').map(x => x.k)), novos = it.filter(x => x.st === 'err' && !x.k.startsWith('src:') && !antes.has(x.k));
    CF = {at:Date.now(), it, m}; jset(CFK, CF); renderSaude();
    if (novos.length) window.NT?.push?.({k:'warn', title:'Um dado não bate com a fonte', body:novos.map(x => `<b>${esc(x.t)}</b>: ${esc(x.s)}`).join(' · '), plain:novos[0].t});
    else if (fix) window.NT?.push?.({k:'ok', title:`${fix} dia${fix > 1 ? 's' : ''} de gasto corrigido${fix > 1 ? 's' : ''}`, body:'Estava diferente da Meta; baixei de novo.', plain:'Gasto corrigido'}, {quiet:true});
    return CF;
  })().finally(() => { cfP = null; });
}
/* a parte que não depende de baixar nada da Meta é refeita a cada cálculo da tela: ficava até 6 horas com o resultado velho (20/12) */
function saudeLocal(){
  if (!CF || cfP || !DATA) return;
  const loc = confLocal().map(x => ({...x, loc:1})), antes = new Set(CF.it.filter(x => x.st === 'err').map(x => x.k)), novos = loc.filter(x => x.st === 'err' && !antes.has(x.k));
  CF.it = [...CF.it.filter(x => !x.loc), ...loc]; jset(CFK, CF);
  if (novos.length) window.NT?.push?.({k:'warn', title:'Um dado precisa de conferência', body:novos.map(x => `<b>${esc(x.t)}</b>: ${esc(x.s)}`).join(' · '), plain:novos[0].t});
}
function renderSaude(){
  const el = document.getElementById('crSaude'); if (!el) return;
  if (!CF){ el.innerHTML = '<div class="sd-h"><b>Saúde dos dados</b><span class="ter">Clique em Atualizar para conferir com as fontes</span></div>'; return; }
  const IT = PRV ? [{k:'prova', st:PRV.er.length ? 'err' : PRV.aj ? 'warn' : 'ok', t:'Linha por linha', s:PRV.er.length ? provaTxt(PRV.er[0]) : PRV.aj ? 'A tabela está ajustada à planilha, então o faturamento por campanha é uma divisão, não a venda real. Desligue o ajuste para conferir' : `${PRV.camps} campanhas e ${PRV.n} vendas de ${brShort(PRV.de)} a ${brShort(PRV.ate)} refeitas do zero, iguais à tabela`, l:PRV.er.slice(1, 12).map(provaTxt)}, ...CF.it] : CF.it;
  const n = IT.filter(x => x.st === 'err').length, w = IT.filter(x => x.st === 'warn').length;
  el.innerHTML = `<div class="sd-h"><b>Saúde dos dados</b><span class="ter">${n ? `${n} ${n > 1 ? 'erros' : 'erro'}` : w ? `${w} ${w > 1 ? 'pontos' : 'ponto'} de atenção` : 'nenhum erro nestes itens'} · gasto conferido na Meta ${brShort(tzParts(new Date(CF.at)).date)} às ${hhmm(new Date(CF.at))}</span></div>`
    + IT.map(x => { const r = `<i class="sd-d sd-${x.st}"></i><b>${esc(x.t)}</b><span>${esc(x.s)}</span>`; return x.l?.length ? `<details class="sd-x"><summary class="sd-r">${r}</summary><ul>${x.l.map(y => `<li>${esc(y)}</li>`).join('')}</ul></details>` : `<div class="sd-r">${r}</div>`; }).join('');
}

/* ---------- leads novos (contatos da Leona) ---------- */
let nlP = null;
/* leads da Leona: (1) novos do topo, rápido e aguardado; (2) antigos em segundo plano, retomando de onde parou,
   com pausa entre páginas e nova tentativa quando a Leona limita requisições (só leitura). */
async function leonaRetry(params, tries = 4){
  for (let k = 0; ; k++){
    try { return await leona(params); }
    catch(e){ if (k >= tries) throw e; await sleep(2500 * 2 ** k); }
  }
}
/* anúncio do contato: o campo do fluxo é gravado no início da conversa, muitas vezes antes de o anúncio chegar (fica o texto "{source_id}");
   o da Leona (s) é preenchido quando chega, até 1 dia depois */
const adLead = l => [l.a, l.s].map(x => String(x || '')).find(x => /^\d{6,}$/.test(x)) || null;
const NLA = '2026-11-28'; /* antes disso o anúncio do contato não era guardado */
function addLeads(list){
  let oldest = null, allKnown = true, achou = false;
  for (const l of list || []){
    if (!l.c) continue;
    const p = tzParts(new Date(l.c));
    NL.by[l.id] = {d:p.date, h:p.hour, m:p.min, s:l.s ? 1 : 0, a:adLead(l), p:l.p || '', ...(NL.cx?.[l.id] && doNumero(l.id, p.date) ? {o:NL.cx[l.id]} : {})};
    if (l.id <= (NL.max || 0)) achou = true; else allKnown = false;
    NL.maxSeen = Math.max(NL.maxSeen || 0, l.id);
    if (!oldest || p.date < oldest) oldest = p.date;
  }
  return {oldest, allKnown, achou};
}
/* oferta com número próprio de WhatsApp (offer.cx = [{id: conexão da Leona, de: dia em que o número passou a ser dela}]):
   o contato que chegou por ele, mesmo sem anúncio, é dela. Antes todo contato sem anúncio contava na principal. */
/* contato que já existia antes de o número ser desta oferta continua onde estava, mesmo que a lista dele só carregue depois */
const doNumero = (id, d) => { const o = NL.cx?.[id]; return !!o && (offerOf(o)?.cx || []).some(x => d >= x.de); };
/* número de WhatsApp fora do ar na Leona: ninguém é atendido e comprovante não chega (27/12: a Ana ficou horas assim com anúncio rodando).
   Só avisa na 2ª leitura seguida, para uma queda de segundos não incomodar; repete a cada 30 min enquanto durar */
const NUMK = 'painel-numeros-v2', numLe = () => { const x = jget(NUMK) || {}; return {at:x.at || 0, n:x.n || {}}; }; /* sempre do navegador: vale igual para todas as abas abertas */
const donoNum = id => S.offers.find(o => (o.cx || []).some(x => String(x.id) === String(id))) || panelOffer();
/* 01/01, "enchendo o saco, e inútil agora": número de oferta sem campanha ligada fica calado, no aviso e na faixa. Ligou campanha, volta a avisar. A principal avisa sempre */
const numRoda = o => !o || isMain(o) || Object.keys(ADS).some(id => ADS[id] && isOn(ADS[id]) && !ADS[id].miss && adOffer(id)?.id === o.id);
function vereNumeros(l, NUM, now = Date.now(), roda = () => true){
  const av = [];
  for (const x of l){
    const n = NUM[x.id] ||= {}, o = donoNum(x.id); n.nm = (o?.name || x.n) + ' (final ' + x.f + ')';
    if (x.on){ if (n.av) av.push({k:'ok', title:'WhatsApp de ' + n.nm + ' voltou', body:'O número está conectado na Leona de novo.'}); delete n.off; delete n.av; delete n.mudo; continue; }
    if (!roda(o)){ n.off ||= now; n.mudo = 1; delete n.av; continue; } delete n.mudo;
    if (!n.off){ n.off = now; continue; }
    if (n.av && now - n.av < 30 * 60e3) continue; n.av = now;
    av.push({k:'warn', title:'WhatsApp de ' + n.nm + ' desconectado', body:'Ninguém está sendo atendido e comprovante não chega. Reconecte na Leona, em <b>Conexões</b>.', plain:'Reconecte na Leona, em Conexões'});
  }
  return av;
}
async function olhaNumeros(){
  if (!(SEC.leona || SEC.panelKey)) return;
  const a = numLe(); if (Date.now() - a.at < (Object.values(a.n).some(n => n.off && !n.av && !n.mudo) ? 45e3 : 3 * 60e3)) return;
  jset(NUMK, {...a, at:Date.now()}); /* reserva a vez: outra aba não lê junto */
  const r = await leona({op:'conexoes'}); if (!r.cx?.length) return;
  const b = numLe(), av = vereNumeros(r.cx, b.n, Date.now(), numRoda); for (const id in b.n) if (!r.cx.some(x => x.id === id)) delete b.n[id];
  jset(NUMK, {at:Date.now(), n:b.n}); av.forEach(n => window.NT?.push?.(n)); if (!busy) renderAlert();
}
/* comprovante sem venda (31/12): foto ou PDF depois da chave do Pix e nenhuma venda daquele telefone no dia. Só aponta: não lança venda, não escolhe criativo, não manda mensagem.
   Cada conversa só é aberta de novo quando tem mensagem nova */
const COMPK = 'painel-comp-v1', COMPCX = '69236', fim8 = t => String(t || '').replace(/\D/g, '').slice(-8);
let compP = null;
/* foto de ontem ou hoje; figurinha e imagem de bom dia só contam se ela falou em pagamento */
const semVenda = (c, vs) => (c.f || []).find(f => !f.ok && tzParts(new Date(f.at)).date >= addDays(tToday(), -1) && (f.pg || !(c.e || []).includes('Respondeu figurinha')) && !vs.some(s => fim8(s.ln) === fim8(c.p) && s.d >= tzParts(new Date(f.at)).date)) || null;
const leComp = (from, max = 60) => compP ||= (async () => {
  const m = jget(COMPK) || {}, c = {}, l = [], er = [], vs = Object.values(SALES).filter(s => s.d >= from); let n = 0;
  for (let page = 1; page <= 5; page++){
    const r = await leona({op:'conversas', cx:COMPCX, from, page}); l.push(...r.l);
    const u = r.l.at(-1); if (!r.has_more || !u || m[u.id]?.at === u.at) break; /* a última não mudou: as de trás também não */
  }
  for (const x of l) c[x.id] = m[x.id]?.at === x.at ? m[x.id] : {nm:x.nm, p:x.p, e:x.e, at:x.at, f:null};
  for (const k in m) if (!c[k] && tzParts(new Date(m[k].at)).date >= from) c[k] = m[k];
  const abre = Object.keys(c).filter(k => !c[k].f && !vs.some(s => fim8(s.ln) === fim8(c[k].p))).sort((a, b) => c[a].at < c[b].at ? 1 : -1), tot = abre.length; abre.splice(max);
  try { for (let i = 0; i < abre.length; i += 4){ const r = await leona({op:'fotos', ids:abre.slice(i, i + 4).join(',')}); r.l.forEach(x => { if (x.er) er.push(x.er); else { c[x.id].f = x.f; n++; } }); if (er.length) break; /* a Leona aceita umas 60 leituras por minuto, e as vendas têm preferência */ await sleep(600); } }
  finally { for (const k in c) if (!c[k].f) delete c[k]; jset(COMPK, c); }
  return {conversas:l.length, abertas:n, faltam:tot - n, er};
})().finally(() => { compP = null; });
const listaComp = () => { const vs = Object.values(SALES); return Object.entries(jget(COMPK) || {}).map(([id, c]) => { const f = semVenda(c, vs); return f && {id, nm:c.nm, p:c.p, at:f.at, pg:f.pg, doc:f.doc, e:c.e}; }).filter(Boolean).sort((a, b) => a.at < b.at ? 1 : -1); };
/* de 3 em 3 minutos, poucas conversas por vez. O aviso só sai 5 min depois da foto: dá tempo de a Rose ler sozinha */
let compAt = 0;
async function olhaComp(){
  if (!(SEC.leona || SEC.panelKey) || !S.offers.some(o => o.id === '84gv1oe7')) return null;
  if (Date.now() - compAt < 180e3 || busy) return null; compAt = Date.now();
  await leComp(addDays(tToday(), -1), 12);
  return listaComp().filter(x => Date.now() - Date.parse(x.at) > 3e5);
}
const faixaNum = () => Object.values(numLe().n).filter(n => n.av).map(n => { const p = tzParts(new Date(n.off)), dia = p.date === tToday() ? '' : p.date.slice(8) + '/' + p.date.slice(5, 7) + ' '; return {k:'num|' + n.nm + '|' + n.off, h:`<b>WhatsApp de ${esc(n.nm)} desconectado.</b> Visto ${dia}às ${p.hour}:${String(p.min).padStart(2, '0')}. Ninguém está sendo atendido. <a href="https://app.leonasolutions.io/connections" target="_blank" rel="noopener">Abrir a Leona</a>`}; });
const numDesde = x => { const at = NL.cxAt?.[x.id], rec = at ? addDays(tzParts(new Date(at)).date, -1) : ''; return rec > x.de ? rec : x.de; }; /* desde a última leitura: dias sem abrir a Dashboard não deixam buraco */
async function leNumeros(){
  let n = 0;
  for (const o of S.offers) for (const x of o.cx || []){
    const from = numDesde(x);
    for (let page = 1; page <= 5; page++){
      const r = await leona({op:'numero', cx:x.id, from, page}); NL.cx ||= {};
      for (const id of r.ids || []){ const l = NL.by[id]; if (l && l.d < x.de) continue; /* já era contato antes de o número ser desta oferta */
        if (NL.cx[id] !== o.id){ NL.cx[id] = o.id; n++; } if (l && doNumero(id, l.d)) l.o = o.id; }
      if (!r.has_more) break;
    }
    (NL.cxAt ||= {})[x.id] = Date.now();
  }
  if (n) saveNL(); return n;
}
/* anúncio que chegou atrasado no contato já conhecido: lido depois que a tela mudou, no máximo 1 vez por minuto. Entra no próximo Atualizar, sem mexer na tela sozinho.
   A venda não depende disto: o contato de quem comprou é lido um a um em adiantaVinculo */
let reAt = 0;
async function releAnuncios(page, falta){
  if (Date.now() - reAt < 60e3) return; reAt = Date.now();
  await sleep(300); while (busy || nlP) await sleep(300);
  for (; page <= 5; page++){
    const r = await leonaRetry({op:'leads', page}, 1), {oldest} = addLeads(r.leads);
    if (!r.has_more || !oldest || oldest < falta) break;
  }
  saveNL(); avisaPresos();
}
async function fetchNewLeads(start){
  while (nlP) { try { await nlP; } catch(_){} }
  let done; nlP = new Promise(r => done = r);
  try {
    const de = addDays(tToday(), -2), falta = Object.values(NL.by).filter(l => l.d >= de && !adLead(l)).map(l => l.d).sort()[0]; /* relê até o mais antigo que ainda espera o anúncio */
    /* quantas páginas vão ser precisas dá para saber antes: vão juntas. Uma esperando a outra era o que segurava o Atualizar (3 páginas, 3,4 s) */
    const parado = Date.now() - (NL.lt || 0) > 30 * 60e3; /* meia hora sem ler: podem ser várias páginas de gente nova, vão juntas como antes */
    const lote = !NL.max || !falta || !parado ? 1 : Math.min(5, Math.floor(Object.values(NL.by).filter(l => l.d >= falta).length / 100) + 1);
    const pre = Array.from({length:lote}, (_, i) => { const p = leonaRetry({op:'leads', page:i + 1}, 1); p.catch(() => {}); return p; });
    let resto = 0; for (let page = 1; page <= 60; page++){
      const r = await (pre[page - 1] || leonaRetry({op:'leads', page}, 1));
      const {oldest, allKnown, achou} = addLeads(r.leads);
      if (!NL.from && oldest) NL.from = oldest;
      if (!r.has_more || !r.leads?.length){ NL.from = '2000-01-01'; break; }
      /* chegou em quem já era conhecido: gente nova acabou. O que falta é só o anúncio atrasado dos antigos, e isso é lido depois, sem segurar a tela */
      if (achou && NL.max && !parado){ if (falta && oldest >= falta && page < 5) resto = page + 1; break; }
      if (allKnown && NL.max && (!falta || oldest < falta || page >= 5)) break;
      if (!NL.max && oldest && oldest < start){ NL.from = addDays(oldest, 1); NL.dp = page; break; }
      if (!NL.max) NL.dp = page;
    }
    NL.max = Math.max(NL.max || 0, NL.maxSeen || 0); NL.lt = Date.now(); saveNL();
    if (resto) releAnuncios(resto, falta).catch(() => {}); else setTimeout(avisaPresos, 0);
  } finally { const d0 = done; nlP = null; d0(); }
  if (NL.from > start) backfillLeads(start); else fullPhones();
}
/* contato que NÓS subimos na Leona para um disparo (lista importada): entra todo no mesmo minuto e sem anúncio. Não é lead de anúncio.
   Medido: 50 num minuto em 19/12 contra no máximo 7 por minuto de contato normal (09/11). Quem clicar num anúncio depois volta a contar. */
const LOTE = 15;
const loteK = l => l.m == null ? null : l.d + ' ' + l.h + ':' + l.m;
/* quantos contatos sem anúncio entraram em cada minuto */
function lotes(){
  const n = {}; for (const l of Object.values(NL.by)) if (!adLead(l) && loteK(l)) n[loteK(l)] = (n[loteK(l)] || 0) + 1;
  return n;
}
function leadsReais(){
  const n = lotes(); return Object.values(NL.by).filter(l => adLead(l) || !(n[loteK(l)] >= LOTE));
}
/* anúncio preso no celular: a 1ª mensagem só abre quando o WhatsApp do celular responde, e aí todos chegam juntos (medido em 17/12: lotes de 3 a 12 no mesmo instante; nenhum depois de 25 h) */
function presos(now = Date.now()){
  const t = tzParts(new Date(now)), y = tzParts(new Date(now - 864e5)), q = leadsReais().filter(l => !l.o).filter(l => l.d === t.date || (l.d === y.date && l.h >= t.hour));
  return {n:q.filter(l => !adLead(l)).length, de:q.length};
}
const presoMuito = p => p.n >= 4 && p.n / p.de > .12;
function avisaPresos(){
  const p = presos(); if (!presoMuito(p) || Date.now() - (NL.pa || 0) < 4 * 3600e3 || !window.NT?.push) return;
  NL.pa = Date.now(); saveNL();
  NT.push({k:'warn', title:`${p.n} contatos esperando o anúncio`, body:'Abra o <b>WhatsApp no celular da Rose</b> por 1 minuto: os anúncios presos chegam juntos. Depois clique em Atualizar.', plain:'Abra o WhatsApp no celular da Rose'});
}
/* uma vez só: relê os contatos guardados com o telefone cortado e grava o número inteiro (segundo plano, retoma da página NL.fp) */
let fpP = null;
function fullPhones(){
  if (NL.full === 2 || fpP || blP) return; /* 2: também o anúncio que chegou depois */
  if (NL.full === 1){ NL.full = 0; delete NL.fp; }
  const cut = Object.values(NL.by).filter(l => (l.p && !l.p.startsWith('+')) || (l.d >= NLA && !adLead(l))).map(l => l.d).sort()[0];
  if (!cut){ NL.full = 2; return saveNL(); }
  fpP = (async () => {
    try {
      for (let page = NL.fp || 1, n = 0; n < 400; page++, n++){
        await sleep(900); while (busy || nlP) await sleep(1500);
        const r = await leonaRetry({op:'leads', page});
        if (r.leads?.some(l => l.p && !l.p.startsWith('+'))) return; /* servidor antigo: tenta na próxima */
        const {oldest} = addLeads(r.leads);
        NL.fp = page;
        if (!r.has_more || !r.leads?.length || (oldest && oldest < cut)){ NL.full = 2; delete NL.fp; break; }
        if (n % 10 === 9){ saveNL(); pintaResumo(); }
      }
    } catch(e){ console.warn('telefone dos contatos', e.message); }
    finally { saveNL(); fpP = null; pintaResumo(); }
  })();
}
let blP = null;
function backfillLeads(start){
  if (blP) { blP.start = start < blP.start ? start : blP.start; return; }
  blP = {start};
  (async () => {
    try {
      let page = Math.max(1, (NL.dp || Math.floor(Object.keys(NL.by).length / 100)) - 2), n = 0;
      while (NL.from > blP.start && n++ < 400){
        await sleep(900); while (busy || nlP) await sleep(1500); /* cede a vez para a atualização e para as vendas */
        const r = await leonaRetry({op:'leads', page});
        const {oldest} = addLeads(r.leads);
        NL.dp = page;
        if (!r.has_more || !r.leads?.length){ NL.from = '2000-01-01'; break; }
        if (oldest){ const f = addDays(oldest, 1); if (f < NL.from) NL.from = f; }
        if (n % 10 === 0){ saveNL(); pintaResumo(); }
        page++;
      }
    } catch(e){ console.warn('leads antigos', e.message); }
    finally { saveNL(); blP = null; pintaResumo(); }
  })();
}
const DDD_UF = {11:'SP',12:'SP',13:'SP',14:'SP',15:'SP',16:'SP',17:'SP',18:'SP',19:'SP',21:'RJ',22:'RJ',24:'RJ',27:'ES',28:'ES',31:'MG',32:'MG',33:'MG',34:'MG',35:'MG',37:'MG',38:'MG',41:'PR',42:'PR',43:'PR',44:'PR',45:'PR',46:'PR',47:'SC',48:'SC',49:'SC',51:'RS',53:'RS',54:'RS',55:'RS',61:'DF',62:'GO',64:'GO',63:'TO',65:'MT',66:'MT',67:'MS',68:'AC',69:'RO',71:'BA',73:'BA',74:'BA',75:'BA',77:'BA',79:'SE',81:'PE',87:'PE',82:'AL',83:'PB',84:'RN',85:'CE',88:'CE',86:'PI',89:'PI',91:'PA',93:'PA',94:'PA',92:'AM',97:'AM',95:'RR',96:'AP',98:'MA',99:'MA'};
/* estado pelo DDD. Telefone inteiro (contato novo vem com "+") não tem dúvida. Contato antigo foi guardado só com os 11
   últimos dígitos: celular sem o nono dígito (55 + DDD + 8) virou "5" + DDD + 8 e caía todo no RS. "549…" pode ser
   DDD 54 (RS) ou 49 (SC): fica sem estado até fullPhones() trazer o número inteiro. */
const ufOf = ph => {
  const t = String(ph || ''), d = t.replace(/\D/g, ''), uf = n => DDD_UF[+n] || null;
  if (d.startsWith('55') && (d.length === 12 || d.length === 13)) return uf(d.slice(2, 4));
  if (t.startsWith('+') || d.length > 11 || d.length < 10) return null; /* outro país ou número incompleto */
  if (d.length === 10) return uf(d.slice(0, 2));
  if (d[2] !== '9') return d[0] === '5' ? uf(d.slice(1, 3)) : null;
  if (d.startsWith('54')) return null;
  return uf(d.slice(0, 2)) || (d[0] === '5' ? uf(d.slice(1, 3)) : null);
};
/* contato → oferta do anúncio dele, ou da conta do anúncio; sem anúncio conhecido, a do número em que falou (l.o); senão a principal */
function leadsFor(a, b, off){
  const L = leadsReais().filter(l => l.d >= a && l.d <= b); if (!off) return L;
  const own = {}, main = panelOffer(); for (const o of S.offers) for (const c of accSetOf(o)) own[c] ||= o;
  return L.filter(l => { const A = l.a && ADS[l.a]; return (A && !A.miss ? adOffer(l.a) || own[A.a] || PEND : (l.o && offerOf(l.o)) || main)?.id === off.id; });
}
/* dentro de um desenho (lendo), estas contas são feitas uma vez só: mesma lista e mesma ordem */
{ const ro = ruleOffer, so = saleOffer, lr = leadsReais, lt = lotes, lf = leadsFor, si = salesIn;
  ruleOffer = (cid, cname) => lembra('o|' + (cid || '') + '|' + (cname || ''), () => ro(cid, cname));
  saleOffer = s => lembra(s, () => so(s));
  leadsReais = () => lembra('lr', lr);
  lotes = () => lembra('lt', lt);
  const corta = (k, f, a, b) => { const tudo = () => lembra(k, () => f('', '~')); return a === b ? [...(lembra('d' + k, () => porDia(tudo()))[a] || [])] : tudo().filter(x => x.d >= a && x.d <= b); };
  leadsFor = (a, b, off) => LEM ? corta('l|' + (off?.id || ''), (x, y) => lf(x, y, off), a, b) : lf(a, b, off);
  salesIn = (a, b) => LEM ? corta('v|' + (activeOffer()?.id || ''), si, a, b) : si(a, b); }
const leadsIn = (a, b) => leadsFor(a, b, activeOffer());

/* lançamento salvo antes do fim do dia = parcial (não é o fechamento) */
function isPartial(e){
  if (!e) return false;
  if (e.savedAt) return e.savedAt < Date.parse(e.date + 'T23:59:59-03:00');
  return e.date >= addDays(tToday(), -1); // lançamentos antigos sem horário: hoje e ontem contam como parciais
}
/* desempenho: liveDay é chamado ~1000x por clique (dia × oferta). Calcula todos os dias de uma oferta
   numa passada só e guarda até o fim da tarefa atual (ou até mudar dados/vendas/vínculos) — mesmos números. */
let LDC = null;
/* dinheiro que o banco devolveu (MED, 29/12): sai do faturamento e do lucro da oferta no dia, e não mexe em venda, ticket, CPA nem criativo */
const medDe = (a, b, of) => (S.med || []).filter(m => m.d >= a && m.d <= b && (!of || m.of === of));
/* o que não é de nenhuma oferta: entra em "Todas", para o total nunca ficar menor que a Meta e as vendas */
function liveSem(){
  const own = new Set(S.offers.flatMap(o => [...accSetOf(o)])), iof = iofF(), by = {}, day = d => by[d] ||= {inv:0, fat:0, rows:0};
  for (const x of DATA.rows){ const r = rowOffer(x); if (r ? r !== PEND : own.has(x.acc)) continue; const b = day(x.d); b.rows++; b.inv += x.cur === 'BRL' ? x.sp : x.sp * rateFor(x.d) * iof; }
  for (const s of Object.values(SALES)) if (!C.excludedProducts.includes(s.pr) && !offerForSale(s)) day(s.d).fat += s.v;
  return by;
}
function liveDaysOf(offerId){
  if (offerId === PEND.id) return liveSem();
  const off = S.offers.find(o => o.id === offerId); if (!off) return null;
  const accs = accSetOf(off);
  const isPanel = isMain(off), iof = iofF(), by = {};
  const day = d => by[d] ||= {inv:0, fat:0, rows:0};
  for (const x of DATA.rows) if (rowMine(x, off, accs)){ const b = day(x.d); b.rows++; b.inv += x.cur === 'BRL' ? x.sp : x.sp * rateFor(x.d) * iof; }
  for (const sl of Object.values(SALES)){
    if (C.excludedProducts.includes(sl.pr)) continue;
    if (saleMine(sl, off, accs, isPanel)) day(sl.d).fat += sl.v;
  }
  for (const m of medDe('', '~', off.id)) day(m.d).fat -= m.v;
  return accs.size || Object.keys(by).length ? by : null; /* oferta ligada só por campanha ou página também soma: antes dava zero e o dinheiro sumia de Todas */
}
function liveDay(offerId, d){
  if (!DATA || !DATA.fr || DATA.fr.end < d || DATA.fr.start > d) return null;
  if (!LDC || LDC.D !== DATA || LDC.sv !== SV || LDC.lv !== LVV){ const me = LDC = {D:DATA, sv:SV, lv:LVV, m:new Map()}; setTimeout(() => { if (LDC === me) LDC = null; }, 0); }
  let by = LDC.m.get(offerId);
  if (by === undefined){ by = liveDaysOf(offerId); LDC.m.set(offerId, by); }
  if (!by) return null;
  const b = by[d];
  return b ? {inv: Math.round(b.inv*100)/100, fat: Math.round(b.fat*100)/100, rows: b.rows} : {inv:0, fat:0, rows:0};
}
/* ---------- Lucro este mês, no topo (premios.js): gasto e faturamento deste mês e do passado, de todas as ofertas ----------
   Dentro do período carregado usa DATA (igual à tela); fora dele, os dias guardados neste navegador. Dia lançado à mão vale no lugar do automático, como no Resumo. */
/* 8 semanas atrás ou o começo do mês passado, o que for mais longe (os Melhores Dias usam 8 semanas) */
const totDe = () => { const t = tToday(), a = PR.mes(t).ant, s = addDays(t, -62); return a < s ? a : s; };
let TH = null, thKey = '', thPede = '';
async function leTotais(key){
  if (thKey === key) return; thKey = key;
  const t = tToday(), days = dayList(totDe(), t), rows = [], buraco = [];
  for (const a of C.accounts.filter(a => actId(a) && SEC.tokens[a.id])){ const act = actId(a), have = await IDB.getMany(days.map(d => act + '|' + d)), f = [];
    for (const d of days){ const h = have[act + '|' + d]; if (h) for (const x of h.rows) rows.push({...x, acc:a.id}); else f.push(d); }
    if (f.length) buraco.push([a, f]); }
  if (thKey !== key) return;
  TH = {rows, falta:[...new Set(buraco.flatMap(x => x[1]).filter(d => !DATA?.fr || d < DATA.fr.start || d > DATA.fr.end))]};
  if (!JUNTO){ window.PR?.pinta?.(); window.RZ?.semana?.(); }
  if (TH.falta.length && thPede !== t){ thPede = t; tapaTotais(buraco).catch(e => console.warn('metas', e.message)); }
}
/* navegador novo ou muito tempo sem abrir: busca uma vez por dia o que falta, uma conta por vez e sem insistir */
async function tapaTotais(buraco){
  for (let i = 0; busy && activeRefresh && i < 5; i++) await activeRefresh.catch(() => {});
  for (const [a, f] of buraco) for (const c of chunks(f)) await loadAccount(a, c, crRange());
  const sd = dayList(totDe(), addDays(tToday(), -1)).filter(d => !SDONE[d]); if (sd.length && SEC.leona) await fetchSales({start:sd[0], end:sd[sd.length - 1]}, false);
  thKey = ''; window.PR?.pinta?.();
}
/* ao vivo (27/12): o que entrou depois do último Atualizar. Só o Lucro este mês, no topo, lê isto; a tela continua mudando só no clique.
   Vendas: as mesmas que o aviso já lê a cada minuto. Gasto: 1 leitura pequena por conta a cada 2 min (insights, fora dos 35 pontos), só com a página na frente.
   Guardado no navegador para todas as abas mostrarem o mesmo número e só uma perguntar. */
const VIVOK = 'painel-vivo-v1', GASTO_A_CADA = 110e3;
const vivo = () => { const v = jget(VIVOK) || {}, t = tToday(), y = addDays(t, -1); return {s:(v.s || []).filter(s => s.d >= y), vt:v.vt || 0, d:t, g:v.d === t ? v.g || {} : {}, gt:v.d === t ? v.gt || 0 : 0}; };
/* a venda que ele já registrou à mão não conta de novo */
const jaManual = s => Object.values(SALES).some(m => { if (m.o !== 'manual') return false; const fm = manName(m); return (m.ex || fm) && !(m.ex || []).includes(s.id) && manFits(m, s, fm) && manSameOffer(m, s, fm); });
async function vivoGasto(){
  if (busy || JUNTO || !DATA || document.hidden || Date.now() - vivo().gt < GASTO_A_CADA) return; const t = tToday(); jset(VIVOK, {...vivo(), gt:Date.now()}); /* reserva a vez */
  const g = {}; await Promise.all(C.accounts.map(async a => { const k = SEC.tokens[a.id], act = actId(a); if (!act || !k || contaParada(a.id)) return;
    try { const x = (await gget1(G(act + '/insights', {level:'account', time_range:JSON.stringify({since:t, until:t}), fields:'spend,account_currency'}, k))).data?.[0]; if (x) g[a.id] = {sp:+x.spend || 0, cur:x.account_currency || 'USD'}; } catch(_){} }));
  if (t === tToday() && Object.keys(g).length){ const v = vivo(); jset(VIVOK, {...v, g:{...v.g, ...g}}); }
}
async function vivoLe(voltou){
  if (!DATA || document.hidden) return; vivoCamps(voltou === true).catch(() => {});
  await Promise.all([Date.now() - vivo().vt > 150e3 ? CR.peekSales().catch(() => {}) : 0, vivoGasto().catch(() => {})]);
  if (!busy && !JUNTO) window.PR?.pinta?.();
}
/* pede a leitura guardada e diz se já está na mão */
function temTot(){
  if (!DATA?.fr || !window.PR) return false;
  const fr = DATA.fr, t = tToday(), key = [t, fr.start, fr.end, fr.end < t ? DATA.at : '', ...C.accounts.map(a => a.id + (SEC.tokens[a.id] ? 1 : 0))].join('|');
  if (thKey !== key) leTotais(key).catch(e => { thKey = ''; console.warn('metas', e.message); });
  return !!TH;
}
function totais(){
  if (!temTot()) return null;
  const fr = DATA.fr, t = tToday(), iof = iofF(), rt = {}, G = {}, F = {}, L = {}, valor = x => x.cur === 'BRL' ? x.sp : x.sp * (rt[x.d] ??= rateFor(x.d)) * iof, dentro = d => d >= fr.start && d <= fr.end;
  const gastos = DATA.rows.filter(x => dentro(x.d)).concat(TH.rows.filter(x => !dentro(x.d))), vendas = Object.values(SALES).filter(s => !C.excludedProducts.includes(s.pr));
  const V = vivo(); for (const s of V.s) if (!SALES[s.id] && !C.excludedProducts.includes(s.pr) && !jaManual(s)) vendas.push(s);
  for (const a in V.g){ const x = V.g[a], mais = x.sp - gastos.reduce((n, q) => n + (q.acc === a && q.d === t ? q.sp : 0), 0); if (mais > .004) gastos.push({d:t, acc:a, sp:mais, cur:x.cur}); }
  for (const e of S.entries) if (S.offers.some(o => o.id === e.offerId)) (L[e.date] ||= []).push({e, off:S.offers.find(o => o.id === e.offerId), g:0, f:0}); else { G[e.date] = (G[e.date] || 0) + e.inv; F[e.date] = (F[e.date] || 0) + e.fat; }
  for (const l of Object.values(L).flat()){ l.accs = accSetOf(l.off); l.main = isMain(l.off); }
  for (const x of gastos){ const v = valor(x); G[x.d] = (G[x.d] || 0) + v; for (const l of L[x.d] || []) if (rowMine(x, l.off, l.accs)) l.g += v; }
  for (const s of vendas){ F[s.d] = (F[s.d] || 0) + s.v; for (const l of L[s.d] || []) if (saleMine(s, l.off, l.accs, l.main)) l.f += s.v; }
  for (const m of medDe('', '~')){ F[m.d] = (F[m.d] || 0) - m.v; for (const l of L[m.d] || []) if (l.off.id === m.of) l.f -= m.v; }
  for (const [d, q] of Object.entries(L)) for (const l of q){ const p = d === t || isPartial(l.e); G[d] = (G[d] || 0) - l.g + (p ? Math.max(l.g, l.e.inv) : l.e.inv); F[d] = (F[d] || 0) - l.f + (p ? Math.max(l.f, l.e.fat) : l.e.fat); }
  const o = PR.soma(G, F, t, TH.falta), falta = TH.falta.filter(d => d >= o.ini).length, a0 = PR.mes(t).ant;
  return {...o, falta, faltaAnt:TH.falta.filter(d => d >= a0 && d < o.ini).length, em:Math.max(V.vt, V.gt)};
}

/* Melhores Dias: gasto, faturamento e vendas de cada dia das últimas 8 semanas, da oferta aberta (ou de todas). Mesmas regras do Resumo: linha e venda da oferta, devolução do banco e dia lançado à mão */
function semana(oid){
  if (!window.DSEM) return null; const t = tToday(), q = diario(oid, addDays(t, -62), addDays(t, -1));
  return q && DSEM.calc({...q, falta:TH.falta}, t);
}
/* gasto, faturamento e vendas de cada dia, da oferta aberta ou de todas: Melhores Dias e o feed do Resumo leem daqui */
function diario(oid, de, ate){
  if (!temTot()) return null;
  const fr = DATA.fr, iof = iofF(), rt = {}, G = {}, F = {}, N = {}, dentro = d => d >= fr.start && d <= fr.end, vale = d => d >= de && d <= ate;
  const offs = oid && oid !== 'all' ? S.offers.filter(o => o.id === oid) : null; if (offs && !offs.length) return null;
  const rows = DATA.rows.filter(x => dentro(x.d)).concat(TH.rows.filter(x => !dentro(x.d))).filter(x => vale(x.d)), vs = Object.values(SALES).filter(s => vale(s.d) && !C.excludedProducts.includes(s.pr));
  const val = x => x.cur === 'BRL' ? x.sp : x.sp * (rt[x.d] ??= rateFor(x.d)) * iof, mais = (o, d, v) => { o[d] = (o[d] || 0) + v; };
  const conta = off => { const a = off && accSetOf(off), m = off && isMain(off), g = {}, f = {};
    for (const x of rows) if (!off || rowMine(x, off, a)) mais(g, x.d, val(x));
    for (const s of vs) if (!off || saleMine(s, off, a, m)){ mais(f, s.d, s.v); if (!off || offs) mais(N, s.d, 1); }
    for (const q of medDe('', '~', off ? off.id : '')) if (vale(q.d)) mais(f, q.d, -q.v);
    return {g, f}; };
  const troca = (g, f, e) => { const p = isPartial(e); return [p ? Math.max(g, e.inv) - g : e.inv - g, p ? Math.max(f, e.fat) - f : e.fat - f]; };
  const tot = conta(offs?.[0]); Object.assign(G, tot.g); Object.assign(F, tot.f);
  const por = {}; for (const e of S.entries){ if (!vale(e.date) || (offs && e.offerId !== oid)) continue; const off = S.offers.find(o => o.id === e.offerId); if (!off) continue;
    if (!offs) por[off.id] ||= conta(off); const b = offs ? {g:tot.g, f:tot.f} : por[off.id], [dg, df] = troca(b.g[e.date] || 0, b.f[e.date] || 0, e); mais(G, e.date, dg); mais(F, e.date, df); }
  return {G, F, N};
}
/* ---------- backup (chamado pelo index.html) ---------- */

/* ---------- Venda rápida: registrar uma venda que não entrou sozinha (só faturamento) ---------- */
function addManual(v, d, h, n, cre, meta){
  const id = 'manual-' + d + '-' + h.replace(':', '') + '-' + Math.round(v * 100) + '-' + Date.now().toString(36);
  const s = normSale({id, amount:v, sold_at:`${d}T${h}:00-03:00`, customer_name:n || 'Venda manual', product_name:'', source:'manual'}, 'manual');
  if (!s) return null;
  if (meta?.phone) s.ln = meta.phone;
  if (meta?.sid) s.sid = meta.sid;
  if (meta?.of) s.of = meta.of;
  s.ex = Object.values(SALES).filter(x => x.o !== 'manual' && Math.abs(Date.parse(x.at) - Date.parse(s.at)) <= 12 * 3600e3).map(x => x.id); /* vendas reais que já existiam: nunca conciliam com esta */
  SALES[s.id] = s;
  if (cre?.k){ const k = baseK(cre.k); C.links.sale[s.id] = {k, l:k !== cre.k && /^ctv /.test(k) ? k : cre.l || k}; saveC(); }
  saveSales(); VIEW && render(); try { window.renderMain?.(); } catch(_){}
  return s;
}
/* criativos de uma oferta para a lista da janela: os mais recentes primeiro, depois os que mais gastaram */
function offCres(off){
  const accs = accSetOf(off), by = {};
  for (const x of DATA?.rows || []){ if (!rowMine(x, off, accs)) continue; const k = ckey(x.n), c = by[k.k] ||= {k:k.k, l:k.l, d:'', sp:0}; if (x.d > c.d) c.d = x.d; c.sp += x.sp || 0; }
  return Object.values(by).sort((a, b) => a.d === b.d ? b.sp - a.sp : a.d < b.d ? 1 : -1).slice(0, 60);
}
const adOwner = id => { const o = id && (adOffer(id) || S.offers.find(f => accSetOf(f).has(ADS[id]?.a))); return o && offerOf(o.id) || null; };
function quickSale(){
  document.getElementById('qs')?.remove();
  const now = new Date(), pad = x => String(x).padStart(2, '0');
  const d0 = tToday(), h0 = pad(now.getHours()) + ':' + pad(now.getMinutes());
  const el = document.createElement('div'); el.id = 'qs'; el.className = 'qs-ov';
  const today = () => Object.values(SALES).filter(x => x.o === 'manual' && x.d === tToday()).sort((a, b) => a.at < b.at ? 1 : -1);
  let sel = activeOffer()?.id || (S.offers.length === 1 ? S.offers[0].id : ''); /* em "Todas" ele escolhe; nunca vai sozinha para o crochê */
  const creOpts = () => `<option value="">Criativo (opcional · só faturamento)</option>` + (sel ? offCres(offerOf(sel)) : []).map(c => `<option value="${esc(c.k)}">${esc(c.l)}</option>`).join('');
  const dot = o => `<i style="background:${esc(o?.color || '#a1a1aa')}"></i>`;
  const offs = () => S.offers.filter(o => !o.hide || o.id === sel).map(o => `<button type="button" role="radio" data-qso="${esc(o.id)}" aria-checked="${o.id === sel}">${dot(o)}${esc(o.name)}</button>`).join('');
  const list = () => today().map(x => {
    const lk = attrib(x), o = offerForSale(x), tv = manTalvez(x);
    return `<div class="qs-r"><span title="${esc(o?.name || 'Sem oferta')}">${dot(o)}${esc(x.nm || 'Venda manual')}${o ? ` · ${esc(o.name)}` : ''}${lk?.l ? ` · <em class="ter">${esc(lk.l)}</em>` : ''}${tv ? ` · <em class="ter">pode ser a de ${esc((tv.nm || 'outra venda').split(' ')[0])}</em>` : ''}</span><b>${M(x.v)}</b><button data-qsdel="${esc(x.id)}" aria-label="Remover">×</button></div>`;
  }).join('');
  el.innerHTML = `<div class="qs" role="dialog" aria-modal="true" aria-label="Registrar Venda">
    <div class="qs-h">Registrar Venda<small>Manual no painel</small><button class="cd-x" type="button" id="qsX" aria-label="Fechar">×</button></div>
    <div class="qs-o" id="qsO" role="radiogroup" aria-label="Oferta da venda">${offs()}</div>
    <label class="qs-v"><span>R$</span><input id="qsV" inputmode="decimal" placeholder="0,00" autocomplete="off"></label>
    <div class="qs-c">${[20, 25, 29.9, 30, 40, 47].map(v => `<button type="button" data-qsv="${v}" aria-pressed="false">${M(v)}</button>`).join('')}</div>
    <div class="qs-m"><input id="qsN" placeholder="Nome ou telefone" autocomplete="off"><input id="qsD" type="date" value="${d0}"><input id="qsH" type="time" value="${h0}"></div>
    <select class="qs-cre" id="qsC" aria-label="Vincular a criativo">${creOpts()}</select>
    <div class="qs-hint" id="qsHint" aria-live="polite" hidden></div>
    <div class="qs-who" id="qsWho" role="group" aria-label="Qual cliente?" hidden></div>
    ${C.pixelId ? `<label class="qs-capi" id="qsCapiL"><input type="checkbox" id="qsCapi" checked> Enviar Purchase para Meta Ads (CAPI)</label>` : ''}
    <button class="qs-ok" id="qsOk">Registrar</button>
    <div class="qs-l" id="qsL">${list()}</div></div>`;
  document.body.appendChild(el);
  const $q = sel => el.querySelector(sel), close = () => { el.removeAttribute('id'); el.classList.add('sai'); setTimeout(() => el.remove(), 150); }; /* sai com o mesmo tempo das outras janelas */
  let matched = null, findT = null, findSeq = 0, wait = '', people = [], found = null;
  const say = t => { const h = $q('#qsHint'); h.hidden = !t; h.textContent = t || ''; };
  const reset = () => { matched = null; found = null; wait = ''; people = []; $q('#qsWho').hidden = true; $q('#qsWho').innerHTML = ''; say(''); if ($q('#qsC').dataset.auto){ $q('#qsC').value = ''; delete $q('#qsC').dataset.auto; } };
  const fim = p => p ? '••' + p.slice(-4) : 'sem telefone';
  const when = t => { if (!t) return ''; const p = tzParts(new Date(t)); return p.date === tToday() ? 'hoje ' + hhmm(new Date(t)) : brShort(p.date); };
  /* várias com o mesmo nome: ele escolhe pelo final do telefone; nada é ligado a um criativo antes disso */
  const ask = more => { wait = 'pick'; const w = $q('#qsWho');
    say(`${people.length}${more ? '+' : ''} clientes com esse nome. Qual delas pagou?`);
    w.innerHTML = people.map((p, i) => `<button type="button" data-qsp="${i}"><span>${esc(p.name || 'Sem nome')}</span><b>${fim(p.phone)}</b><small>${esc(when(p.last))}</small></button>`).join('') + '<button type="button" data-qsp="x"><span>Nenhuma dessas</span></button>';
    w.hidden = false; };
  const pick = async p => {
    const seq = ++findSeq; $q('#qsWho').hidden = true; matched = {name:p.name, phone:p.phone, sid:''}; wait = 'cre';
    const who = `${p.name || 'Cliente'} · ${fim(p.phone)}`; say(`${who} · procurando o criativo...`);
    const r = await creativeOf(p.phone).catch(() => null);
    if (seq !== findSeq || !el.isConnected) return;
    wait = ''; found = {p, r, who, of:adOwner(r?.ad || r?.sid)};
    if (!sel && found.of) setOff(found.of.id); else apply();
  };
  /* liga a cliente ao criativo só quando o anúncio dela é da oferta escolhida */
  const apply = () => {
    if (!found) return;
    const {p, r, who, of} = found, cSel = $q('#qsC');
    if (of && sel && of.id !== sel){
      matched = {name:p.name, phone:'', sid:''}; if (cSel.dataset.auto){ cSel.value = ''; delete cSel.dataset.auto; }
      return say(`${who} · veio de um anúncio da oferta ${of.name}${r?.l ? ` (${r.l})` : ''}. Se a venda for de lá, troque a oferta acima.`);
    }
    matched = {name:p.name, phone:p.phone, sid:r?.sid || ''};
    if (r?.k && (!cSel.value || cSel.dataset.auto)){
      if (![...cSel.options].some(o => o.value === r.k)) cSel.add(new Option(r.l, r.k));
      cSel.value = r.k; cSel.dataset.auto = '1';
    }
    say(!r ? `${who} · não consegui ver o criativo agora` : r.k ? `${who} · ${r.l}${r.how === 'horario' ? ' (pelo horário em que chegou)' : ''}`
      : r?.cands?.length ? `${who} · sem anúncio salvo. Prováveis: ${r.cands.slice(0, 4).join(', ')}${r.cands.length > 4 ? '…' : ''}`
      : `${who} · sem anúncio salvo na Leona`);
  };
  const capiOk = () => !!C.pixelId && sel === panelOffer()?.id; /* o pixel salvo é o da oferta principal: venda de outra não vai para ele */
  const setOff = id => {
    sel = id; $q('#qsO').classList.remove('falta');
    for (const b of el.querySelectorAll('[data-qso]')) b.setAttribute('aria-checked', b.dataset.qso === id);
    const cSel = $q('#qsC'); cSel.innerHTML = creOpts(); cSel.value = ''; delete cSel.dataset.auto;
    if ($q('#qsCapiL')) $q('#qsCapiL').hidden = !capiOk();
    apply();
  };
  if ($q('#qsCapiL')) $q('#qsCapiL').hidden = !capiOk();
  $q('#qsC').addEventListener('change', () => { delete $q('#qsC').dataset.auto; });
  $q('#qsN').addEventListener('input', () => {
    clearTimeout(findT); const seq = ++findSeq; reset();
    const q = $q('#qsN').value.trim(), dig = q.replace(/\D/g, ''), tel = dig.length >= 8 && !/[a-z]/i.test(q);
    if (q.length < 3 || (!SEC.leona && !SEC.panelKey)) return;
    wait = 'find'; say('Procurando na Leona...');
    findT = setTimeout(async () => {
      try {
        const query = tel ? dig : q;
        const r = await leona({op:'findChats', query}).catch(async () => ({chats:((await leona({op:'findLead', query})).customers || []).map(c => ({name:c.name, phone:c.phone, last:c.created_at}))}));
        if (seq !== findSeq || !el.isConnected) return;
        people = (r.chats || []).filter(p => p.phone); wait = '';
        if (!people.length) return say('Ninguém com esse nome na Leona. A venda entra sem criativo.');
        if (people.length === 1) return pick(people[0]);
        ask(r.has_more);
      } catch(_) { if (seq === findSeq && el.isConnected) reset(); }
    }, 320);
  });
  /* o valor pronto só preenche o campo; a venda entra apenas no botão Registrar */
  const marca = () => { const v = num($q('#qsV').value); for (const b of el.querySelectorAll('[data-qsv]')) b.setAttribute('aria-pressed', +b.dataset.qsv === v); };
  $q('#qsV').addEventListener('input', marca);
  const go = () => { const v = num($q('#qsV').value); if (!(v > 0)) { $q('#qsV').focus(); return; }
    if (!sel){ $q('#qsO').classList.add('falta'); $q('[data-qso]')?.focus(); return toast('Escolha a oferta da venda.'); }
    if (wait){ if (wait === 'pick'){ $q('#qsWho button')?.focus(); return toast('Escolha qual cliente pagou.'); } return toast('Só um instante: procurando a cliente.'); }
    const cSel = $q('#qsC'), cre = cSel?.value ? {k:cSel.value, l:cSel.options[cSel.selectedIndex]?.textContent || cSel.value} : null;
    const typed = $q('#qsN').value.trim(), nm = matched?.name && !/[a-z]/i.test(typed) ? matched.name : typed, meta = {...matched, of:sel}, sendCapi = !!($q('#qsCapi')?.checked && capiOk());
    const s = addManual(v, $q('#qsD').value || d0, $q('#qsH').value || h0, nm, cre, meta);
    if (!s) return toast('Data inválida.');
    if (window.NT?.push){ NT.seen?.(s.id); NT.push({k:'sale', title:'Venda registrada', body:`Valor: <b>${M(v)}</b>`, plain:`Valor: ${M(v)}`, sub:[nm, cre?.l].filter(Boolean).join(' · '), offer:offTag(offerForSale(s))}, {quiet:true}); }
    else toast(`Venda de ${M(v)} registrada`);
    if (sendCapi){
      metaW('POST', {op:'capi', pixelId:C.pixelId, value:v, currency:'BRL', eventId:s.id, phone:meta?.phone || '', name:nm, adId:meta?.sid || ''})
        .then(() => window.NT?.info ? NT.info(`Purchase de ${M(v)} enviado à Meta (CAPI)`, 'ok') : toast('Purchase enviado à Meta (CAPI)'))
        .catch(e => window.NT?.info ? NT.info(`Meta CAPI: ${e.message}`, 'warn') : toast(`Meta CAPI: ${e.message}`));
    }
    findSeq++; reset(); $q('#qsC').value = '';
    $q('#qsV').value = ''; marca(); $q('#qsN').value = ''; $q('#qsL').innerHTML = list(); $q('#qsV').focus(); };
  el.addEventListener('click', e => {
    if (e.target === el || e.target.closest('#qsX')) return close();
    const of = e.target.closest('[data-qso]'); if (of){ setOff(of.dataset.qso); $q('#qsV').focus(); return; }
    const p = e.target.closest('[data-qsp]'); if (p){ if (p.dataset.qsp !== 'x') return pick(people[+p.dataset.qsp]); reset(); return say('A venda entra sem cliente da Leona. Escolha o criativo acima, se souber.'); }
    const c = e.target.closest('[data-qsv]'); if (c){ $q('#qsV').value = (+c.dataset.qsv).toFixed(2).replace('.', ','); return marca(); }
    if (e.target.closest('#qsOk')) return go();
    const del = e.target.closest('[data-qsdel]');
    if (del){ manDel(del.dataset.qsdel); delete SALES[del.dataset.qsdel]; saveSales(); VIEW && render(); try { window.renderMain?.(); } catch(_){} $q('#qsL').innerHTML = list(); }
  });
  el.addEventListener('keydown', e => { if (e.key === 'Escape') close(); if (e.key === 'Enter' && !e.target.closest('button')) e.preventDefault(); });
  setTimeout(() => $q('#qsV').focus(), 30);
}
addEventListener('keydown', e => {
  if ((e.key === 'v' || e.key === 'V') && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') && !document.activeElement?.isContentEditable) { e.preventDefault(); quickSale(); }
});

window.CR = {
  quickSale, addManual, reconcile, creativeOf,
  /* opções do cadastro de oferta: produtos vistos nas vendas e pixels vistos nos conjuntos (com as campanhas que usam) */
  offerSources(draft){
    const R = autoRules(draft), offName = id => offerOf(id)?.name || (draft && draft.id === id ? draft.name : '');
    const isMan = o => isManual(o);
    const prods = {}; for (const x of Object.values(SALES)) if (x.pr) prods[x.pr] = (prods[x.pr] || 0) + 1;
    const pix = {};
    for (const id in ADS){ const A = ADS[id]; if (!A || A.miss || !A.px || accFora(A)) continue; /* conta que saiu não oferece pixel para oferta nova */
      const p = pix[A.px] ||= {id:A.px, camps:new Set(), accs:new Set(), on:false};
      if (A.c) p.camps.add(A.c); if (A.a) p.accs.add(accLabel(A.a)); if ((A.cst || A.st) === "ACTIVE") p.on = true; }
    return {
      prods: Object.entries(prods).sort((a, b) => b[1] - a[1]).map(([n, c]) => ({n, c})),
      pix: Object.values(pix).map(p => ({id:p.id, camps:[...p.camps].slice(0, 3), nc:p.camps.size, accs:[...p.accs], on:p.on})).sort((a, b) => b.on - a.on || b.nc - a.nc),
      /* vínculo automático (com o rascunho da oferta aberta): id da oferta + motivo */
      auto: {prod:R.prod, pix:R.pix, why:R.why, name:offName}, isMan
    };
  },
  /* marca (só no painel) as campanhas que gastaram nas datas dadas: todas = "Testando"; as pausadas também = "Religar" */
  tagByDays(days){
    const cids = {};
    for (const x of DATA?.rows || []) if (days.includes(x.d) && x.sp > 0 && rowInOffer(x)){ const cid = x.cid || ADS[x.ad]?.cid; if (cid) (cids[cid] ||= {n:x.camp, ads:new Set()}).ads.add(x.ad); }
    C.tags ||= {}; const out = [];
    for (const [cid, o] of Object.entries(cids)){
      const on = [...o.ads].some(id => (ADS[id]?.cst || ADS[id]?.st) === 'ACTIVE'), k = 'camp:' + cid, ts = new Set(C.tags[k] || []);
      ts.add('Testando'); if (!on) ts.add('Religar'); C.tags[k] = [...ts]; out.push({n:o.n, on});
    }
    saveC(); VIEW && renderTable(); return out;
  },
  range(){ return DATA?.fr; },
  saude(){ return CF; },
  copias(){ return COPIA.dias(); },
  nuvem:{comparar:n => NUV.compara(n), estado:() => NUV.pede('/estado'), seguidos:() => NUV.seguidos(), ver:d => NUV.ver(d)},
  backup(){
    const b = {config:C, sales:SALES};
    if (C.backupTokens) b.secrets = SEC;
    return b;
  },
  onOfferChange(){ ART = null; if (DATA) render(); try { window.renderMain?.(); } catch(_) {} },
  onScreen(id){
    /* Resumo desenhado enquanto estava escondido sai com medida de reserva (gráfico achatado, lista cortada): redesenha ao aparecer */
    if (id === 'sec-resumo'){ const c = document.getElementById('chart'), v = c?.querySelector('svg')?.viewBox.baseVal; if (v && c.clientWidth && (Math.abs(v.width - c.clientWidth) > 2 || Math.abs(v.height - c.clientHeight) > 2)) window.renderMain?.(); }
    if (id === 'sec-criativos' && VIEW) renderTable();
    if (id === 'sec-conf' && VIEW) renderConf();
    if (id === 'sec-analise'){ renderAnalise(); renderCmpBar(); } else renderCmpBar(true);
    if (id === 'sec-config') openCfg(true);
  },
  setPeriod(p){ if (C.period === p) return; C.period = p; saveC('periodo');
    /* instantâneo: se o período novo cabe no que já foi baixado, recalcula na hora; a busca roda por trás */
    quickPeriod(); if (p === 'all') fillDays().catch(e => console.warn('tudo', e.message)); },
  inicio(){ return inicio(); },
  cov(){ return {leads:NL.from || '9999', meta:DATA?.fr?.start || '9999', metaEnd:DATA?.fr?.end || ''}; },
  openCfg(){ openCfg(); },
  autoFor(d, o){ return autoFor(d, o); },
  hourly(d, o){ return hourly(d, o); },
  ritmo(o){ return ritmoLucro(o); },
  isPartial(e){ return isPartial(e); },
  liveDay(offerId, d){ return liveDay(offerId, d); },
  liveToday(offerId){ return liveDay(offerId, tToday()); },
  totais(){ return totais(); },
  semana(o){ return lendo(() => semana(o)); },
  dias(o){ if (!window.PR) return null; /* premios.js ainda não carregou */ return lendo(() => { const q = diario(o, totDe(), tToday()); return q && {...q, falta:TH.falta}; }); },
  /* para o painel de ofertas: tem dado ligado a ela (então não pode ser excluída)? tem campanha no ar? */
  offerUsed(id){ return S.entries.some(e => e.offerId === id) || C.accounts.some(a => a.offerId === id) || Object.values(C.pinOffer || {}).includes(id) || Object.values(C.learnOffer || {}).some(l => l?.o === id) || C.offer.panelId === id || Object.keys((DATA && liveDaysOf(id)) || {}).length > 0; },
  offerOn(id){ return Object.keys(ADS).some(k => isOn(ADS[k]) && adOwner(k)?.id === id); },
  isolamento(){ return isolamento(); },
  prova(){ return provaTela(); },
  zapCheck(){ return zapApi(); }, zapFila(){ return zapDeve({}).map(s => ({id:s.id, d:s.d, v:s.v, cr:C.links.sale[s.id].l, reg:(jget(ZK)?.v || {})[s.id] || null})); },
  guarda(){ saveC(); },
  async refreshNow(){
    if (JUNTO) return;
    SILENT = false; manualRef = JUNTO = true; window.NT?.segura?.(true);
    try {
      errs = []; loadProg = null; setLoad(true, 0);
      while (busy && activeRefresh) { await activeRefresh.catch(() => {}); await sleep(0); }
      pendingRefresh = false;
      await refresh(true);
    } finally { manualRef = JUNTO = false; window.NT?.segura?.(false); }
  },
  updText(){ return DATA ? ago(DATA.at) : ''; },
  ck(rr){
    if (!DATA || !VIEW) return null;
    const t = tToday(), {inv, fat} = hojeDe(t);
    const Lh = leadsIn(t, t).length, Sh = salesIn(t, t).length, md = metaDia();
    let ok = 0, bad = 0, none = 0; const mixL = {ok:[], bad:[], none:[]}; VIEW.list.forEach(c => { const sp = c.t.sp, q = !c.t.sn ? 'none' : c.t.sv >= sp ? 'ok' : 'bad'; if (q === 'none') none += sp; else if (q === 'ok') ok += sp; else bad += sp; if (sp > 0) mixL[q].push({l:c.label, sp}); }); for (const q in mixL) mixL[q].sort((a, b) => b.sp - a.sp);
    const top = [...VIEW.list].filter(c => c.t.sn > 0 || Object.keys(c.ads).some(id => isOn(ADS[id])))
      .map(c => ({key:c.key, label:c.label, lu:c.t.sv - c.t.sp, roi:c.t.sp ? c.t.sv / c.t.sp : 0, sn:c.t.sn, sp:c.t.sp, w3:c.w3 || null}))
      .sort((a, b) => b.lu - a.lu);
    const r = rr || DATA.r, SL = salesIn(r.start, r.end), hrs = Array.from({length:24}, () => ({n:0, v:0}));
    SL.forEach(x => { hrs[x.h].n++; hrs[x.h].v += x.v; });
    const ufm = {}; leadsIn(r.start, r.end).forEach(l => { const u = ufOf(l.p); if (u) (ufm[u] ||= {L:0, S:0, v:0}).L++; });
    SL.forEach(x => { const u = ufOf(x.ln); if (!u) return; const o = (ufm[u] ||= {L:0, S:0, v:0}); o.S++; o.v += x.v; if (isDisparo(x)) o.D = (o.D || 0) + 1; });
    const uf = Object.entries(ufm).map(([u, o]) => ({u, ...o})).sort((a, b) => b.L - a.L || b.S - a.S);
    const DDI_MAP = [['593','EC'],['591','BO'],['595','PY'],['598','UY'],['506','CR'],['507','PA'],['502','GT'],['503','SV'],['504','HN'],['505','NI'],['351','PT'],['52','MX'],['57','CO'],['54','AR'],['56','CL'],['51','PE'],['58','VE'],['55','BR'],['34','ES'],['1','US']];
    const countryOf = p => { const d = String(p || '').replace(/\D/g, ''); if (!d || d.length < 10) return null; if (/^1(809|829|849)/.test(d)) return 'DO'; const h = DDI_MAP.find(([pre]) => d.startsWith(pre)); return h ? h[1] : null; };
    const ctm = {}; leadsIn(r.start, r.end).forEach(l => { const c = String(l.p || '').startsWith('+') ? countryOf(l.p) : ufOf(l.p) ? 'BR' : null; if (c) (ctm[c] ||= {L:0, S:0, v:0}).L++; });
    SL.forEach(x => { const c = countryOf(x.ln); if (!c) return; const o = (ctm[c] ||= {L:0, S:0, v:0}); o.S++; o.v += x.v; if (isDisparo(x)) o.D = (o.D || 0) + 1; });
    const countries = Object.entries(ctm).map(([u, o]) => ({u, ...o})).sort((a, b) => b.L - a.L || b.S - a.S);
    const cansa = cansados().map(v => ({key:v.key, k:v.k, label:v.l, offer:offTag(S.offers.find(o => o.id === v.of)), de:v.cansa.de, para:v.cansa.para, n:v.n}));
    const feed = [...SL].sort((a, b) => (b.d + String(b.h).padStart(2, '0') + String(b.m ?? 0).padStart(2, '0')).localeCompare(a.d + String(a.h).padStart(2, '0') + String(a.m ?? 0).padStart(2, '0'))).slice(0, 8)
      .map(x => ({id:x.id, d:x.d, h:x.h, m:x.m ?? 0, lv:(h => h >= 0 ? h : null)(LEADS[x.ln]?.c && x.at ? (new Date(x.at) - new Date(LEADS[x.ln].c)) / 36e5 : -1), v:x.v, nm:String(x.nm || '').trim().split(/\s+/)[0] || 'Cliente', cr:crName(x), pr:x.pr || ''}));
    return {firme:firme(), presos:presoMuito(presos()), r, hours:hrs, uf, countries, cansa, feed, nowH:tzParts(new Date()).hour, isToday:r.end === t, hoje:{inv, fat, lu:fat - inv, leads:Lh, vendas:Sh, cpl:Lh ? inv / Lh : null, meta:md}, x1:X1LAST, mix:{ok, bad, none, l:mixL}, top, hour:tzParts(new Date()).hour, offer:activeOffer()?.name || ''};
  },
  /* o que não está escrito na tela, para os balões do Resumo (só leitura, com o que já foi baixado): criativo a criativo, venda a venda, hora a hora e verba */
  fatos(a, b){ return lendo(() => {
    if (!DATA || !VIEW) return null; const off = activeOffer(), t = tToday(), fim8 = p => String(p || '').replace(/\D/g, '').slice(-8), ant = {};
    for (const s of salesIn('', '~')){ const p = fim8(s.ln), q = s.at || s.d; if (p.length === 8) (ant[p] ||= []).push(q); }
    const S0 = salesIn(a, b), vendas = S0.map(s => { const L = LEADS[s.ln], p = fim8(s.ln), h = L?.c && s.at ? (new Date(s.at) - new Date(L.c)) / 36e5 : null, q = s.at || s.d;
      return {d:s.d, h:s.h, m:s.h * 60 + (s.m ?? 0), v:s.v, disp:isDisparo(s), cr:attrib(s)?.l || '', levou:h != null && h >= 0 ? h : null, volta:(ant[p] || []).some(x => x < q)}; });
    const quem = new Set(S0.map(s => fim8(s.ln)).filter(p => p.length === 8)), LD = leadsIn(a, b), leads = LD.map(l => ({d:l.d, h:l.h, m:l.h * 60 + (l.m ?? 0)}));
    const cre = a === DATA.r.start && b === DATA.r.end ? VIEW.list.map(c => ({...met(c.t), l:curtoNm(c.label), key:c.key})) : [];
    let horas = null; if (a === b){ const accs = (off ? accsForOffer(off) : C.accounts).filter(x => actId(x) && SEC.tokens[x.id]), ids = off && accSetOf(off);
      if (accs.length && accs.every(x => MEM[hrKey(x, a)])){ horas = Array.from({length:24}, () => ({sp:0, im:0, cl:0, cv:0})); const rt = rateFor(a) * iofF();
        for (const x of accs) for (const r of MEM[hrKey(x, a)].rows){ if (off && !rowMine({...r, acc:x.id}, off, ids)) continue; const o = horas[r.h]; o.sp += r.cur === 'BRL' ? r.sp : r.sp * rt; o.im += r.im || 0; o.cl += r.cl || 0; o.cv += r.cv || 0; } } }
    /* verba do dia só das ligadas agora; o que cada uma ainda pode gastar é dela, sobra de uma não cobre outra */
    let verba = null; if (b === t){ const G = {}, gasto = {}; for (const id in ADS){ const x = ADS[id]; if (!isOn(x) || x.miss) continue; if (off && !((adOffer(id) || (accSetOf(off).has(x.a) && isMain(off) ? off : null))?.id === off.id)) continue; const k = x.cb ? x.cid : x.ab ? x.sid2 : ''; if (k) G[k] = toBRL(x.cb || x.ab); }
      for (const id in VIEW.AD){ const x = ADS[id], q = VIEW.AD[id][t]; if (x && q) gasto[x.cb ? x.cid : x.sid2] = (gasto[x.cb ? x.cid : x.sid2] || 0) + q.sp; }
      const k = Object.keys(G); if (k.length) verba = {n:k.length, v:k.reduce((s, i) => s + G[i], 0), sobra:k.reduce((s, i) => s + Math.max(0, G[i] - (gasto[i] || 0)), 0)}; }
    return {vendas, leads, semCompra:LD.filter(l => !quem.has(fim8(l.p))).length, cre, espera:!(a === DATA.r.start && b === DATA.r.end), horas, verba}; }); },
  /* criativo que mais deu lucro num dia */
  creDia(d){ if (!VIEW) return null; const L = VIEW.list.map(c => ({l:curtoNm(c.label), q:c.days[d]})).filter(x => x.q?.sn).map(x => ({l:x.l, n:x.q.sn, lu:x.q.sv - x.q.sp})).sort((a, b) => b.lu - a.lu); return L[0] || null; },
  x1For(a, b){
    if (!DATA) return null;
    const off = activeOffer(), iof = iofF(), f0 = DATA.fr.start; let sp = 0;
    for (const x of DATA.rows) if (x.d >= a && x.d <= b && x.d >= f0 && rowInOffer(x)) sp += x.cur === 'BRL' ? x.sp : x.sp * rateFor(x.d) * iof;
    if (a < f0) S.entries.forEach(e => { if ((!off || e.offerId === off.id) && e.date >= a && e.date <= b && e.date < f0) sp += e.inv; });
    const L = leadsIn(a, b), Sv = salesIn(a, b), fat = Sv.reduce((t, x) => t + x.v, 0);
    /* venda de disparo não custou anúncio nem veio de contato novo: fica em Vendas e Faturamento e fora de conversão, CPA, ticket e ROAS (20/12) */
    const Sa = Sv.filter(x => !isDisparo(x)), na = Sa.length, fatA = Sa.reduce((t, x) => t + x.v, 0);
    const A = {L:L.length, S:Sv.length, Sa:na, fat, fatA, sp, cpl:L.length ? sp / L.length : null, conv:L.length ? na / L.length : null, tk:na ? fatA / na : null, cac:na ? sp / na : null, roas:sp ? fatA / sp : null};
    /* leads ainda não baixados até o início do período: taxas por lead usam só a janela coberta */
    const lf = NL.from || '9999';
    if (a < lf && lf <= b){
      let spw = 0; for (const x of DATA.rows) if (x.d >= lf && x.d <= b && x.d >= f0 && rowInOffer(x)) spw += x.cur === 'BRL' ? x.sp : x.sp * rateFor(x.d) * iof;
      if (lf < f0) S.entries.forEach(e => { if ((!off || e.offerId === off.id) && e.date >= lf && e.date <= b && e.date < f0) spw += e.inv; });
      const Sw = salesIn(lf, b).filter(x => !isDisparo(x)).length;
      A.cpl = L.length ? spw / L.length : null; A.conv = L.length ? Sw / L.length : null; A.partialFrom = lf;
    }
    const t = zero(); for (const x of DATA.rows) if (x.d >= a && x.d <= b && x.d >= f0 && rowInOffer(x)) addM(t, x, x.cur === 'BRL' ? x.sp : x.sp * rateFor(x.d) * iof); const Ta = met(t);
    /* frequência: só com o alcance do período exato (não se soma por dia) e só dos anúncios que têm alcance */
    if (a === DATA.r?.start && b === DATA.r?.end){ let im = 0, rc = 0; const R = DATA.reach || {}, vi = new Set(); for (const x of DATA.rows) if (x.d >= a && x.d <= b && R[x.ad] && rowInOffer(x)){ im += x.im || 0; if (!vi.has(x.ad)){ vi.add(x.ad); rc += R[x.ad]; } } Ta.freq = rc ? im / rc : null; }
    return {A, B:null, Ta, Tb:null, cpcL:Ta.cl ? Ta.sp / Ta.cl : null, partial:a < f0};
  },
  lendo,
  sameTimePrev(offerId){ return lembra('st|' + (offerId || 'all'), () => this.sameTimePrev1(offerId)); },
  sameTimePrev1(offerId){
    const isAll = !offerId || offerId === 'all';
    const off = isAll ? null : S.offers.find(o => o.id === offerId);
    if (!isAll && !off) return null;
    const accs = (isAll ? C.accounts : accsForOffer(off)).filter(a => actId(a) && SEC.tokens[a.id]);
    if (!accs.length) return null;
    const now = tzParts(new Date()), nowH = now.hour, nowM = now.min, nowMin = nowH * 60 + nowM;
    const prev = addDays(now.date, -1), iof = iofF(), rate = rateFor(prev);
    const missing = accs.some(a => !(MEM[hrKey(a, prev)]?.at > fimDia(prev)));
    if (missing){
      const fk = `${prev}|${offerId || 'all'}`;
      if (!window._stTried) window._stTried = new Set();
      if (!window._stTried.has(fk)){
        window._stTried.add(fk);
        hourly(prev, offerId).then(() => { if (!JUNTO) window.renderMain?.(); }).catch(() => {});
      }
      return {loading:true};
    }
    const frac = Math.max(1, nowM + 1) / 60;
    let sp = 0, im = 0, cl = 0, cv = 0;
    const accIds = isAll ? null : accSetOf(off), isPanel = isAll || isMain(off);
    for (const a of accs){
      const rows = MEM[hrKey(a, prev)]?.rows || [];
      for (const x of rows){
        if (x.h > nowH) continue;
        if (!isAll && !rowMine({...x, acc:a.id}, off, accIds)) continue;
        const w = x.h < nowH ? 1 : frac;
        sp += (x.cur === 'BRL' ? x.sp : x.sp * rate * iof) * w;
        im += (x.im || 0) * w; cl += (x.cl || 0) * w; cv += (x.cv || 0) * w;
      }
    }
    im = Math.round(im); cl = Math.round(cl); cv = Math.round(cv);
    let fat = 0, sv = 0, fatA = 0, na = 0;
    for (const sl of Object.values(SALES)){
      if (sl.d !== prev || C.excludedProducts.includes(sl.pr)) continue;
      if (!isAll && !saleMine(sl, off, accIds, isPanel)) continue;
      const sm = sl.m != null ? sl.h * 60 + sl.m : (sl.at ? (() => { const p = tzParts(new Date(sl.at)); return p.hour * 60 + p.min; })() : sl.h * 60);
      if (sm <= nowMin){ fat += sl.v; sv++; if (!isDisparo(sl)){ fatA += sl.v; na++; } }
    }
    for (const m of medDe(prev, prev, off?.id)) if (m.h * 60 + m.m <= nowMin) fat -= m.v;
    let L = 0;
    for (const l of leadsFor(prev, prev, off)){
      if (l.m != null){ if (l.h * 60 + l.m <= nowMin) L++; }
      else if (l.h < nowH) L++;
      else if (l.h === nowH) L += frac;
    }
    L = Math.round(L);
    const lu = fat - sp, roi = sp ? fat / sp : 0, mg = fat ? lu / fat : 0;
    const label = `Ontem até ${String(nowH).padStart(2,'0')}:${String(nowM).padStart(2,'0')}`;
    return {
      loading:false, label,
      pa:{inv:sp, fat, l:lu, roi, mg},
      B:{L, S:sv, Sa:na, fat, fatA, sp, cpl:L ? sp / L : null, conv:L ? na / L : null, tk:na ? fatA / na : null, cac:na ? sp / na : null, roas:sp ? fatA / sp : null},
      Tb:{sp, im, cl, cv, cpm:im ? sp / im * 1000 : null, ctr:im ? cl / im : null, cpc:cv ? sp / cv : null}
    };
  },
  salesRecent(){ const t = tToday(), y = addDays(t, -1); return Object.values(SALES).filter(x => x.d >= y && !C.excludedProducts.includes(x.pr)).map(saleNote); },
  /* hoje de cada oferta, para os avisos: gasto, faturamento e vendas sempre da mesma oferta */
  dayByOffer(){
    if (busy || !DATA?.rows || errs.some(([s]) => s === 'Leona' || s === 'Cakto')) return []; /* faltando fonte, não afirma nada */
    const t = tToday(), po = panelOffer(), sn = {};
    for (const s of Object.values(SALES)) if (s.d === t && !C.excludedProducts.includes(s.pr)){ const o = offerForSale(s); if (o) sn[o.id] = (sn[o.id] || 0) + 1; }
    return S.offers.map(o => {
      const lv = liveDay(o.id, t), e = S.entries.find(x => x.offerId === o.id && x.date === t);
      const inv = Math.max(e?.inv || 0, lv?.inv || 0), fat = Math.max(e?.fat || 0, lv?.fat || 0);
      return {id:o.id, offer:offTag(o), inv, fat, lu:fat - inv, vendas:sn[o.id] || 0, meta:po?.id === o.id ? metaDia().v : 0,
        cpa(){ /* 7 dias até ontem, só os dias já baixados */
          let sp = 0; const dias = new Set();
          for (let k = 1; k <= 7; k++){ const d = addDays(t, -k), l = liveDay(o.id, d); if (l && l.inv > 0){ dias.add(d); sp += l.inv; } }
          let n = 0; for (const s of Object.values(SALES)) if (dias.has(s.d) && !C.excludedProducts.includes(s.pr) && !isDisparo(s) && offerForSale(s)?.id === o.id) n++;
          return n ? sp / n : 0; }};
    });
  },
  salesList(a, b, offerId){
    const isAll = !offerId || offerId === 'all';
    const off = isAll ? null : S.offers.find(o => o.id === offerId);
    const accs = off ? accSetOf(off) : null;
    const isPanel = isAll || (off && isMain(off));
    return Object.values(SALES).filter(sl => {
      if (sl.d < a || sl.d > b || C.excludedProducts.includes(sl.pr)) return false;
      if (isAll) return true;
      if (!off) return false;
      return saleMine(sl, off, accs, isPanel);
    }).sort((x, y) => (y.at || y.d).localeCompare(x.at || x.d))
      .map(sl => ({id:sl.id, d:sl.d, h:sl.h, m:sl.m ?? 0, v:sl.v, nm:sl.nm || 'Cliente', pr:(sl.pr || '') + (sl.bp ? ` + ${sl.bp.length} bump${sl.bp.length > 1 ? 's' : ''}` : ''), cr:crName(sl) || '', manual:sl.o === 'manual', src:sl.src || ''}));
  },
  /* vendas da oferta da tela para a lista de Clientes, e as marcações de quem ele já chamou */
  clientesVendas(){ return salesIn('0000', '9999').map(s => ({d:s.d, at:s.at, v:s.v, ln:s.ln, nm:s.nm, pr:s.pr, cr:crName(s) || '', of:activeOffer() ? '' : offerForSale(s)?.name || ''})); },
  rmk(L){ if (L){ C.rmk = L; saveC(); } return C.rmk || []; },
  /* idade e cansaço de todos os criativos, separados por oferta (só leitura) */
  /* widgets do Resumo: rendimento por semana de vida e placar por gancho, com as mesmas contas da Análise */
  idades(o){ const L = Object.values(vidas()).filter(v => !o || o === 'all' || v.of === o); return L.length && window.IDADE ? {n:L.length, curva:IDADE.curva(L)} : HIS.key ? {n:0, curva:[]} : null; },
  /* testes: cada criativo da oferta com os dias dele desde a estreia, e os ligados que ainda não gastaram nada. Só leitura; null = histórico ainda chegando */
  testes(of){
    const m = vidas(), off = S.offers.find(o => o.id === of), tudo = Object.values(m); if (!off) return null; if (!tudo.length) return HIS.key ? {L:[], esp:[]} : null;
    if (TST.m === m && TST.of === of) return TST.r;
    const L = tudo.filter(v => v.of === of).map(v => ({k:v.k, l:curtoNm(v.l), ini:v.ini, inteira:v.inteira, on:v.on, rep:!v.on && [...v.ads].some(id => ADS[id]?.st === 'DISAPPROVED'), days:v.days}));
    const tem = new Set(L.map(v => v.k)), accs = accSetOf(off), main = isMain(off), esp = new Map();
    for (const id in ADS){ const A = ADS[id]; if (!A || A.miss || accFora(A) || A.cst !== 'ACTIVE') continue; if (!isOn(A) && !/^(PENDING_REVIEW|IN_PROCESS|PREAPPROVED)$/.test(A.st)) continue;
      const k = ckey(A.n); if (tem.has(k.k) || (adOffer(id) || (main && accs.has(A.a) ? off : null))?.id !== of) continue; esp.set(k.k, curtoNm(k.l)); }
    TST = {m, of, r:{L, esp:[...esp].map(([k, l]) => ({k, l}))}}; return TST.r;
  },
  /* sugestões de orçamento: campanhas ligadas da oferta, uma por criativo, com a regra de verba.js. Só leitura. velho = conta sem leitura há mais de 3 h: não sugere nada dela */
  verba(of){
    const m = vidas(), off = S.offers.find(o => o.id === of); if (!off || !DATA || !Object.keys(m).length) return null; const t = tToday(), now = Date.now(), G = {}, accs = accSetOf(off), main = isMain(off), velho = new Map(), H3 = 3 * 3600e3;
    if (now - (DATA.at || 0) > H3 || DATA.stale) return {L:[], velho:[], tela:true};
    for (const id in ADS){ const A = ADS[id]; if (!isOn(A) || A.miss || !A.cid || !A.cb || (adOffer(id) || (main && accs.has(A.a) ? off : null))?.id !== of) continue; (G[A.cid] ||= {cid:String(A.cid), a:A.a, cb:A.cb, ks:new Set()}).ks.add(ckey(A.n).k); }
    const cs = Object.values(G), vezes = {}; for (const g of cs) for (const k of g.ks) vezes[k] = (vezes[k] || 0) + 1;
    const log = (jget(WLOG) || []).filter(x => x.ok), L = [], fica = []; let tot = 0, lido = now;
    for (const g of cs){ const orc = toBRL(g.cb), li = Math.max(C._catAt?.[g.a] || 0, C._campAt?.[g.a] || 0), fo = C._orcAt?.[g.cid] /* mudou no Gerenciador */; tot += orc; lido = Math.min(lido, li); if (now - li > H3){ velho.set(g.a, li); continue; }
      const fd = fo && tzParts(new Date(fo.at)).date;
      const k = [...g.ks][0], v = m[of + '|' + k];
      if (g.ks.size !== 1 || vezes[k] !== 1 || !v) continue; /* mais de um criativo na campanha, ou o mesmo em duas: a conta não é só dela */
      const lg = log.filter(x => String(x.id) === g.cid), de = lg.find(x => x.op === 'budget' && x.a < x.b), ds = [de && tzParts(new Date(de.at)).date, fo?.de > fo?.para && fd].filter(Boolean).sort().pop(); /* 30/12: ter mexido hoje não esconde nada, pedido do Rhuan. Só a descida zera a conta do gasto sem venda */
      const ult = Math.max(0, fo ? +new Date(fo.at) : 0, ...lg.filter(x => x.op === 'budget' && x.a !== x.b).map(x => +new Date(x.at))), z = ult && tzParts(new Date(ult)), zm = z && z.hour * 60 + z.min;
      const um = lg.filter(x => x.op === 'budget' && x.a !== x.b).sort((a, b) => +new Date(b.at) - +new Date(a.at))[0], subiu = fo && !(um && +new Date(um.at) >= +new Date(fo.at)) ? !(fo.de > fo.para) : !um || um.a > um.b; /* a = valor novo, b = o de antes */
      const novo = z ? (v.vs || []).reduce((a, [d, h, r]) => a + (d > z.date || (d === z.date && h >= zm) ? r : 0), 0) : 0;
      const r = VERBA.sugere({orc, days:v.days, inteira:v.inteira, desceu:ds, mudou:z ? z.date : '', subiu, novo}, t);
      if (r) L.push({cid:g.cid, k, l:curtoNm(v.l), orc, hj:v.days[t] ? {sp:v.days[t].sp || 0, sv:v.days[t].sv || 0} : null, ...r}); else fica.push(curtoNm(v.l)); }
    return {L, fica, tot, lido, n:cs.length, velho:[...velho].map(([a, at]) => ({c:accLabel(a), at}))};
  },
  /* chamado só pelo clique dele no feed; vai pelo mesmo caminho da tabela de Campanhas (servidor valida, avisa e registra) */
  async aplicaVerba(cid, a, reais, mudo){
    const x = Object.values(ADS).find(q => String(q?.cid) === cid); if (!x || !WR.ok){ toast(WR.ok ? 'Campanha não encontrada' : 'A edição na Meta não está ligada: ' + WR.err); return null; } const era = x.cb;
    if (a === 'pausar' || a === 'ligar'){ const v = a === 'ligar' ? 'ACTIVE' : 'PAUSED'; await wRun('status', [{id:cid}], v, null, mudo); return x.cst === v ? {era} : null; }
    const c = a === 'cents' ? reais : toUSDc(reais); if (!(c >= 100)) return null; await wRun('budget', [{id:cid, cents:c}], null, null, mudo); return x.cb === c ? {era} : null;
  },
  ganchos(){ const of = activeOffer()?.id; return of && VIEW && window.GAN?.monta ? GAN.monta(of, ganLista(), C.gan) : null; },
  vidas(){ return Object.values(vidas()).map(v => ({oferta:S.offers.find(o => o.id === v.of)?.name || '', criativo:v.l, ligado:v.on, dias:v.n, desde:v.ini, inteira:v.inteira, semanas:v.sem.map(s => [Math.round(s.sp), s.sn, +(s.roi || 0).toFixed(2)]), ult7:+(v.r7.roi || 0).toFixed(2), cansando:!!v.cansa})); },
  ganMarca(key, t){ const of = activeOffer()?.id, c = VIEW && naVida(() => ganLista().find(x => x.key === key)); if (!of || !c) return; C.gan = GAN.marca(C.gan, of, c, t); saveC(); renderAnalise(); },
  ganRefaz(){ renderAnalise(); },
  /* devolução do banco (MED): CR.addMed(30, '2026-12-29', '09:00', '84gv1oe7', 'nome') */
  medList(a, b, of){ return medDe(a, b, of && of !== 'all' ? of : ''); },
  addMed(v, d, h, of, nm){
    if (!(v > 0) || !/^\d{4}-\d\d-\d\d$/.test(d) || !/^\d\d:\d\d$/.test(h) || !S.offers.some(o => o.id === of)) return null;
    const m = {id:'med-' + d + '-' + Date.now().toString(36), d, h:+h.slice(0, 2), m:+h.slice(3), v:+v, of, nm:nm || ''};
    (S.med ||= []).push(m); LDC = null; save(); VIEW && render(); try { window.renderMain?.(); window.autoFillRun?.(); } catch(_){} return m;
  },
  delMed(id){ const n = (S.med || []).length; S.med = (S.med || []).filter(m => m.id !== id); if (S.med.length === n) return false; LDC = null; save(); VIEW && render(); try { window.renderMain?.(); window.autoFillRun?.(); } catch(_){} return true; },
  delManual(id){ if (!SALES[id] || SALES[id].o !== 'manual') return false; manDel(id); delete SALES[id]; saveSales(); VIEW && render(); try { window.renderMain?.(); } catch(_){} return true; },
  /* criativo para o aviso de venda: sempre diz um. Provado (vínculo, anúncio da venda ou do contato) sai limpo; pelo horário sai "provável" */
  async criativoDaVenda(id){
    const s = SALES[id] || PEEK.find(x => x.id === id); if (!s) return 'Criativo não identificado';
    if (isDisparo(s)) return 'Disparo';
    const a = attrib(s); if (a?.l) return provavel(s) ? a.l + ' (provável)' : a.l;
    if (s.ln){ const r = await creativeOf(s.ln, saleOffer(s)).catch(() => null);
      if (r?.l) return r.how === 'horario' ? r.l + ' (provável)' : r.l;
      if (r?.cands?.length) return r.cands.slice(0, 2).join(' ou ') + ' (provável)'; }
    return 'Criativo não identificado';
  },
  /* vendas de ontem e hoje só para o aviso automático: não grava e não redesenha nada; o painel só muda ao clicar em Atualizar */
  /* venda que já apareceu no aviso e a busca não trouxe (fonte fora do ar): entra nos números do mesmo jeito. Não desenha */
  usePeek(){ const l = PEEK.filter(s => !SALES[s.id] && !C.excludedProducts.includes(s.pr)); PEEK = []; if (!l.length) return 0;
    l.forEach(s => { SALES[s.id] = s; }); saveSales(); return l.length; },
  olhaNumeros(){ return olhaNumeros(); },
  leComp, listaComp, olhaComp,
  vivoLe(){ return vivoLe(); },
  adianta(){ return adianta().catch(() => false); },
  async peekSales(){
    if (busy) return null;
    const t = tToday(), y = addDays(t, -1), q = {start:addDays(y, -1), end:addDays(t, 1)}, got = []; let veio = true;
    const leo = async () => { if (!(SEC.leona || SEC.panelKey)) return;
      for (let page = 1; page <= 5; page++){ const j = await leona({op:'sales', ...q, page}); (j.sales || []).forEach(x => { const s = normSale(x, 'api'); if (s) got.push(s); }); if (!j.has_more) break; } };
    const cak = async () => { if (caktoOn()) got.push(...caktoSales((await cakto({op:'sales', ...q})).sales, y, t)); };
    await Promise.all([leo().catch(() => { veio = false; }), cak().catch(() => { veio = false; })]);
    const nv = got.filter(s => s.d >= y && !SALES[s.id] && !C.excludedProducts.includes(s.pr)
      && !jaManual(s)) /* a que ele já registrou à mão não avisa de novo */;
    { const v = vivo(), l = veio ? nv : [...nv, ...v.s.filter(s => !nv.some(n => n.id === s.id))]; jset(VIVOK, {...v, s:l, vt:Date.now()}); if (!busy && !JUNTO) window.PR?.pinta?.(); } /* fonte fora do ar: o que já tinha entrado continua */
    PEEK = nv; return nv.map(saleNote);
  },
  /* campanhas ligadas que nenhum sinal liga a uma oferta: o gasto delas fica só em "Todas" até ele escolher (1 clique) */
  pendingList(){
    if (typeof S === 'undefined') return [];
    const R = autoRules(), G2 = {};
    for (const id in ADS){ const A = ADS[id]; if (!A || A.miss || !isOn(A)) continue;
      const k = A.px && R.pend[A.px] ? 'px:' + A.px : (!A.px && A.pg && R.pgPend[A.pg] && !R.byName(A.c) ? 'pg:' + A.pg : !A.px && A.cid && !R.ids[A.cid] && !R.byName(A.c) && R.quase(A.c) ? 'ca:' + A.cid : null); if (!k) continue;
      const g = G2[k] ||= {key:k, pxName:A.px ? (PXN[A.px]?.n || '') : '', camps:new Set(), accs:new Set(), th:''};
      if (A.c) g.camps.add(A.c); g.accs.add(accLabel(A.a)); if (!g.th && A.th) g.th = A.th; }
    return Object.values(G2).map(g => ({...g, camps:[...g.camps], accs:[...g.accs]}));
  },
  pinOffer(key, offerId){ C.pinOffer ||= {}; C.pinOffer[key] = offerId; saveC(); this.syncOffers(); },
  syncOffers(){ ART = null; for (const k in MEM) if (k.startsWith('cakto|')) delete MEM[k]; /* IDs novos: relê a Cakto */ linkOffers(); try { if (!$c('#vCriativos').hidden) render(); } catch(_){} window.renderMain?.(); },
  exportCSV(){
    if (!VIEW) return toast('Sem dados para exportar');
    const rows = byParent(levelRows(), C.level || 'camp'), cols = visCols();
    const hdr = ['Nome','Status',...cols.map(c=>c.t)];
    const escCsv = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const lines = [hdr.map(escCsv).join(';')];
    rows.forEach(r => lines.push([r.name, r.active?'Ativo':'Pausado', ...cols.map(c => c.k==='bud' ? (r.bud?.v ?? '') : (r.m[c.k] ?? ''))].map(escCsv).join(';')));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\n')], {type:'text/csv;charset=utf-8'}));
    a.download = `dashboard-${C.level||'camp'}-${tToday()}.csv`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('CSV exportado');
  },
  fuzz(n = 50){
    const failures = [];
    if (!DATA || !DATA.rows?.length || !VIEW) return { tested:0, failures };
    const ds = [...new Set(DATA.rows.map(x => x.d))].sort();
    if (!ds.length) return { tested:0, failures };
    const orig = {...DATA.r};
    for (let i = 0; i < n; i++){
      const a = ds[Math.floor(Math.random() * ds.length)], b = ds[Math.floor(Math.random() * ds.length)];
      DATA.r = {start: a <= b ? a : b, end: a <= b ? b : a};
      const v = compute();
      const sumCre = v.list.reduce((s, c) => s + c.t.sp, 0);
      const sumDay = v.list.reduce((s, c) => s + sumDays(c, DATA.r.start, DATA.r.end).sp, 0);
      if (Math.abs(sumCre - sumDay) > 0.05) failures.push(`Fuzz[${DATA.r.start}..${DATA.r.end}] sumCre(${sumCre.toFixed(2)}) != sumDay(${sumDay.toFixed(2)})`);
    }
    DATA.r = orig;
    return { tested:n, failures };
  },
  restore(b){
    if (!b || typeof b!=='object') return;
    if (b.config){ C = merge(DEF(), b.config); delete C.q; saveC(); }
    if (b.sales && typeof b.sales==='object'){ Object.assign(SALES, b.sales); saveSales(); }
    if (b.secrets){ SEC = Object.assign({tokens:{}, leona:'', panelKey:''}, b.secrets); saveSec(); }
    for (const k in MEM) delete MEM[k]; saveMem(); DATA = null;
    if (!$c('#vCriativos').hidden) loadCached();
  },
};

/* ---------- início ---------- */
linkOffers();
wireModals();
/* página única: carrega só do cache salvo; só busca na Meta/Leona ao clicar em Atualizar */
(() => { const pmap = {today:'today', yesterday:'yesterday', '2':'2', '3':'3', '7':'7', '14':'14', '30':'30', '60':'60', '90':'90', month:'30', all:'all'};
  try { const st = JSON.parse(localStorage.getItem('painel-lt-v1') || 'null'); const p = st?.ui?.period, v = pmap[p] || (window.perPick?.(p) && p); if (v) { C.period = v; saveC(); } } catch(_) {}
  shell(); loadCached();
  /* busca dados novos ao abrir (sem isso, depois da meia-noite "Hoje" fica zerado até clicar em Atualizar) */
  if (C.accounts.some(a => actId(a) && SEC.tokens[a.id]) || SEC.leona) setTimeout(() => { refresh(false).catch(()=>{}); }, 300);
  /* aba aberta de um dia pro outro: ao voltar pra ela num dia novo, busca de novo */
  let openDay = tToday();
  const virou = () => { if (document.visibilityState !== 'visible') return; const t = tToday(); if (t !== openDay){ openDay = t; refresh(false).catch(()=>{}); } };
  document.addEventListener('visibilitychange', () => { virou(); if (!document.hidden) vivoLe(true); }); addEventListener('focus', () => vivoCamps(true).catch(() => {})); setInterval(vivoLe, 30e3); addEventListener('storage', e => { if (e.key === VIVOK && !document.hidden && !busy && !JUNTO) window.PR?.pinta?.(); });
  setInterval(virou, 60e3); /* tela aberta à meia-noite: "Hoje" continuava sendo ontem (20/12) */
  if (document.body.dataset.screen === 'sec-config') openCfg(true);
  try { if (isUnconfigured() && !localStorage.getItem('painel-onb-seen-v1')) setTimeout(openOnboarding, 250); } catch(_){}
})();
let _justResized = false;
document.addEventListener('pointerdown', e => {
  const h = e.target.closest('.col-rsz'); if (!h) return;
  e.preventDefault(); e.stopPropagation();
  const th = h.closest('th'), key = h.dataset.rsz, x0 = e.clientX, w0 = th.getBoundingClientRect().width;
  h.classList.add('on');
  const move = ev => {
    const w = Math.max(48, Math.round(w0 + (ev.clientX - x0)));
    th.style.width = th.style.minWidth = th.style.maxWidth = w + 'px';
    if (key === 'nm') $c('#crTable')?.querySelectorAll('td.nm').forEach(td => { td.style.width = td.style.minWidth = td.style.maxWidth = w + 'px'; });
  };
  const up = ev => {
    removeEventListener('pointermove', move); removeEventListener('pointerup', up);
    h.classList.remove('on');
    const w = Math.max(48, Math.round(w0 + (ev.clientX - x0)));
    C.colW ||= {}; C.colW[key] = w; saveC();
    _justResized = true; setTimeout(() => _justResized = false, 120);
  };
  addEventListener('pointermove', move); addEventListener('pointerup', up);
});
document.addEventListener('dblclick', e => {
  const h = e.target.closest('.col-rsz'); if (!h) return;
  e.preventDefault(); e.stopPropagation();
  if (C.colW){ delete C.colW[h.dataset.rsz]; saveC(); VIEW && renderTable(); }
});
document.addEventListener('click', e => {
  const t = e.target;
  if (_justResized && t.closest('[data-csort]')) return;
  if (t.closest('#crColsBox')) { /* mantém aberto ao interagir dentro do popover */ }
  const onb = t.closest('[data-onb]'); if (onb){ document.getElementById('onbOv')?.classList.remove('on'); if (onb.dataset.onb === 'cfg') openCfg(); else openOnboarding(); return; }
  if (t.closest('#cfgOnbBtn')) return openOnboarding();
  if (t.closest('#crColsBtn')){ e.stopPropagation(); return openCols(); }
  if (t.closest('[data-coldef]')){ e.stopPropagation(); C.preset = 'cus'; C.cols = [...DEF_COLS]; saveC(); openCols(true); return VIEW && renderTable(); }
  const mv = t.closest('[data-colmv]'); if (mv){ e.stopPropagation(); const [k, d] = mv.dataset.colmv.split('|'); const a = visCols().map(c=>c.k), i = a.indexOf(k), j = i + (+d);
    if (j >= 0 && j < a.length){ [a[i], a[j]] = [a[j], a[i]]; C.preset = 'cus'; C.cols = a; saveC(); openCols(true); VIEW && renderTable(); } return; }
  const pre = t.closest('[data-cpre]'); if (pre){ C.preset = pre.dataset.cpre; saveC(); return VIEW && renderTable(); }
  if (t.closest('#crCsvBtn')){ return CR.exportCSV(); }
  const lvc = t.closest('[data-lvclr]'); if (lvc){ PICK[lvc.dataset.lvclr].clear(); return VIEW && renderTable(); }
  const lvb = t.closest('[data-clevel]'); if (lvb){ LAST_SEL = null; SEL = PICK[lvb.dataset.clevel]; C.level = lvb.dataset.clevel; saveC(); return VIEW && renderTable(); }
  if (!t.closest('#crColsBox')) $c('#crColsBox')?.classList.remove('on');
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-rsgo]'); if (!b) return;
  history.replaceState(null, '', '#sec-analise'); window.showScreen?.('sec-analise'); openDetail(b.dataset.rsgo);
});
document.addEventListener('change', e => {
  const cb = e.target.closest('[data-colk]'); if (!cb) return;
  const vis = visCols().map(c=>c.k), k = cb.dataset.colk;
  C.preset = 'cus'; C.cols = cb.checked ? [...vis.filter(x=>x!==k), k] : vis.filter(x=>x!==k); saveC(); openCols(true); VIEW && renderTable();
});
/* sem atualização automática: os dados só são buscados ao abrir a dash e no botão Atualizar */
})();
