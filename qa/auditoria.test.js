/* node qa/auditoria.test.js — auditoria de 15/12: disparo sem crédito para anúncio, "ctv 1" de ofertas diferentes,
   venda com data antiga e aviso automático que não mexe no painel. Dados inventados. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const s = fs.readFileSync(path.join(__dirname, '..', 'criativos.js'), 'utf8').replace(/\r\n/g, '\n');
const pega = re => { const m = s.match(re); assert.ok(m, 'não achei ' + re); return m[0]; };
const fn = n => pega(new RegExp(`(?:async )?function ${n}\\([\\s\\S]*?\\n\\}`));
const linha = n => pega(new RegExp(`(?:const|let) ${n} = .*`));
/* ---- anúncio x disparo ---- */
const at = new Function('C', 'ADS', 'adIdOf', 'LEADS', 'NL', 'tzParts', [linha('adLead'), linha('LOTE'), linha('loteK'), fn('lotes'), linha('temAd'), linha('importado'), linha('DISPARO'), linha('DISP0'), linha('dispNovo'), linha('isDisparo'), fn('attrib'), linha('crName'), fn('linkAd'), linha('linkOf'), fn('attribAd')].join('\n') + '\nreturn {attrib, attribAd, crName, isDisparo};');
const ADS = {11:{k:'ctv 41', l:'ctv 41', a:'c3'}}, adIdOf = x => x.sid;
let C = {links:{sale:{}, source:{}}}, LEADS = {}, NL = {by:{}}, tz = d => { const x = new Date(+d - 3 * 36e5).toISOString(); return {date:x.slice(0, 10), hour:+x.slice(11, 13), min:+x.slice(14, 16)}; }, T = at(C, ADS, adIdOf, LEADS, NL, tz);
const natal = {id:'1', pid:'36994', sid:'11', v:20, d:'2026-12-14', at:'2026-12-14T15:00:00Z', ln:'5511'}, comum = {id:'2', pid:'16397', sid:'11', v:20};
assert.equal(T.attrib(comum).k, 'ctv 41');
assert.equal(T.attrib(natal), null, 'disparo não dá crédito ao anúncio antigo');
assert.equal(T.attribAd(natal).ad, '11', 'a oferta ainda é achada pelo anúncio original');
assert.equal(T.crName(natal), 'Disparo');
assert.equal(T.attrib({...natal, d:'2026-12-06'}).k, 'ctv 41', 'antes do 1º disparo a venda é do anúncio');
LEADS['5511'] = {c:'2026-12-13T09:00:00Z'}; assert.equal(T.attrib(natal).k, 'ctv 41', 'cliente que acabou de chegar veio do anúncio');
/* lista que nós subimos (15 ou mais sem anúncio no mesmo minuto) comprando logo depois: disparo, sem criativo (21/12) */
const nova = {...natal, id:'9', sid:null, ln:'5599'}, poe = (n, a) => { NL.by = {}; for (let i = 0; i < n; i++) NL.by[i] = {d:'2026-12-13', h:20, m:12, a, s:0}; };
LEADS['5599'] = {c:'2026-12-13T23:12:40Z'}; poe(50);
assert.equal(T.isDisparo(nova), true, 'importada por nós: disparo'); assert.equal(T.crName(nova), 'Disparo'); assert.equal(T.attrib(nova), null);
LEADS['5599'].u = '120250858679300620'; assert.equal(T.isDisparo(nova), false, 'importada que depois clicou num anúncio é do anúncio'); delete LEADS['5599'].u;
assert.equal(T.isDisparo({...nova, sid:'120250858679300620'}), false, 'a venda trouxe o anúncio');
LEADS['5599'].c = '2026-12-13T23:13:10Z'; assert.equal(T.isDisparo(nova), false, 'outro minuto: cliente nova, segue sem criativo e aparece para conferir');
LEADS['5599'].c = '2026-12-13T23:12:40Z'; poe(12); assert.equal(T.isDisparo(nova), false, 'poucos juntos é celular desligado, não lista'); poe(50, '120250858679300620'); assert.equal(T.isDisparo(nova), false, 'muitos de anúncio no mesmo minuto não é lista');
assert.equal(T.isDisparo({...nova, pid:'16397'}), false, 'produto que não é do disparo continua como antes'); NL.by = {}; delete LEADS['5599'];
LEADS['5511'] = {c:'2026-11-20T09:00:00Z'}; assert.equal(T.attrib(natal), null, 'cliente antiga: disparo');
C.links.sale['1'] = {k:'ctv 41', l:'ctv 41', auto:1}; assert.equal(T.attrib(natal), null, 'vínculo automático não vale');
C.links.sale['1'] = {k:'ctv 41', l:'ctv 41'}; assert.equal(T.attrib(natal).k, 'ctv 41', 'escolhido à mão vale');
for (const f of ['saleOffer', 'saleMine']) assert.ok(/attribAd\(s\)/.test(pega(new RegExp(`(?:function|const) ${f}\\b[\\s\\S]*?(?:\\n\\}|\\};)`))), f + ' usa o anúncio original');
assert.ok(/saleMine\(s, off, accs, main\)/.test(linha('salesIn')), 'tabela e topo: a mesma regra de oferta');
/* ---- compute: criativo de mesmo nome em duas ofertas ---- */
const zero = () => ({sp:0, im:0, sn:0, sv:0});
const compute = (ativa, rows, SALES) => new Function('D', `const {DATA, SALES, S, C, ADS, activeOffer, zero} = D;
  const iofF = () => 1, rateFor = () => 1, rowInOffer = () => true, passCamp = () => true, passObj = () => true, panelOffer = () => null, isPartial = () => false, tToday = () => '2026-12-15';
  const addDays = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const addM = (t, x, b) => { t.sp += b; t.im += 1; }, sumDays = () => zero(), met = t => ({...t}), tres = () => null;
  const PEND = {id:'__pend', name:'sem oferta'}, accSetOf = () => new Set(), rowOffer = x => S.offers.find(o => o.id === x.of);
  const offerForSale = s => S.offers.find(o => o.id === s.of), adIdOf = s => s.sid, salesIn = (a, b) => Object.values(SALES).filter(s => s.d >= a && s.d <= b);
  const LEADS = {}, importado = () => false;
  ${[linha('medDe'), linha('DISPARO'), linha('DISP0'), linha('dispNovo'), linha('isDisparo'), linha('provavel'), fn('attrib'), linha('OFK'), linha('baseK'), fn('linkAd'), linha('linkOf'), fn('attribAd'), fn('ckey'), linha('STOPW'), fn('finishC'), fn('compute')].join('\n')}
  let TK; const tickets = () => null;
  return compute();`)({DATA:{r:{start:'2026-12-14', end:'2026-12-14'}, fr:{start:'2026-12-10', end:'2026-12-14'}, rows, reach:{}}, SALES, zero, activeOffer:() => ativa,
  S:{offers:[{id:'A', name:'Crochê'}, {id:'B', name:'Almoços'}], entries:[]}, C:{links:{sale:{}, source:{}}}, ADS:{11:{k:'ctv 1', l:'ctv 1', a:'x'}, 22:{k:'ctv 1', l:'ctv 1', a:'x'}, 33:{k:'ctv 41', l:'ctv 41', a:'x'}}});
const rows = [{ad:'11', n:'ctv 1', d:'2026-12-14', sp:10, cur:'BRL', of:'A'}, {ad:'22', n:'ctv 1', d:'2026-12-14', sp:4, cur:'BRL', of:'B'}, {ad:'33', n:'ctv 41', d:'2026-12-14', sp:7, cur:'BRL', of:'A'}];
const SV = {a:{id:'a', d:'2026-12-14', v:25, sid:'22', of:'B'}, n:{id:'n', d:'2026-12-14', v:20, sid:'33', pid:'36994', of:'A'}, u:{id:'u', d:'2026-12-14', v:9, sid:'', of:'A'}};
const V = compute(null, rows, SV), por = Object.fromEntries(V.list.map(c => [c.label, [c.t.sp, c.t.sv]]));
assert.deepEqual(por, {'ctv 1 · Crochê':[10, 0], 'ctv 1 · Almoços':[4, 25], 'ctv 41':[7, 0]});
assert.equal(V.disp.length, 1); assert.equal(V.un.length, 1, 'disparo não vira "venda sem criativo"');
assert.equal(V.realFat, 54, 'o total da oferta continua somando o disparo'); assert.equal(V.realInv, 21);
assert.deepEqual(compute({id:'A'}, rows.slice(0, 1), {}).list.map(c => c.key), ['ctv 1'], 'dentro de uma oferta o nome não muda');
/* ---- filtro de conta: vale na Análise e nunca esvazia a oferta de outra conta ---- */
{
  const roda = (account, daOferta, extra = '') => new Function('D', `const C = {account:D.account, product:D.product || ''}, offerAccIds = () => D.daOferta, zero = () => ({sp:0, sn:0, sv:0}), addT = (a, b) => { for (const k in b) a[k] += b[k]; return a; }, met = t => ({...t}), finishC = c => { c.m = met(c.t); };
    const VIEW = {AD:{}, list:[{key:'ctv 41', accs:new Set(['c2', 'c3']), sales:[], t:{sp:30, sn:3, sv:60}, m:{sp:30, sn:3, sv:60}, ads:{1:{acc:'c2', t:{sp:10, sn:1, sv:20}, sales:[{pr:'x', v:20}]}, 2:{acc:'c3', t:{sp:20, sn:1, sv:20}, sales:[]}}}, {key:'só c4', accs:new Set(['c4']), sales:[], t:{sp:5, sn:0, sv:0}, m:{sp:5, sn:0, sv:0}, ads:{3:{acc:'c4', t:{sp:5, sn:0, sv:0}, sales:[]}}}]};
    ${[linha('accSel'), linha('accOn'), fn('creFiltered')].join('\n')}\nreturn creFiltered().map(c => [c.key, c.m.sp, c.m.sn]);`)({account, daOferta, product:extra});
  assert.deepEqual(roda('all', ['c2', 'c3', 'c4']), [['ctv 41', 30, 3], ['só c4', 5, 0]]);
  assert.deepEqual(roda(['c2'], ['c2', 'c3', 'c4']), [['ctv 41', 10, 1]], 'C2 marcada mostra só a C2');
  assert.deepEqual(roda(['c2', 'c3'], ['c2', 'c3', 'c4']), [['ctv 41', 30, 3]], 'todas as contas do criativo: igual ao total');
  assert.deepEqual(roda(['c2'], ['c4']).length, 2, 'C2 marcada e oferta da C4 aberta: não esvazia');
  assert.deepEqual(roda(['c2'], ['c2', 'c3'], 'x'), [['ctv 41', 10, 1]]);
  assert.deepEqual(roda('none', ['c2']), []);
}
/* ---- campanha ligada pela Dashboard: o anúncio não pode continuar como pausado ---- */
{
  const on = new Function(`${['ST_OFF', 'setSt', 'adSt', 'accFora', 'isOn'].map(linha).join('\n')}\nreturn isOn;`)();
  const A = (st, sst, cst) => on({st, sst, cst});
  assert.equal(A('CAMPAIGN_PAUSED', 'ACTIVE', 'ACTIVE'), true, 'campanha religada');
  assert.equal(A('CAMPAIGN_PAUSED', 'CAMPAIGN_PAUSED', 'ACTIVE'), true);
  assert.equal(A('ADSET_PAUSED', 'ACTIVE', 'ACTIVE'), true, 'conjunto religado');
  assert.equal(A('ACTIVE', 'ACTIVE', 'ACTIVE'), true);
  assert.equal(A('PAUSED', 'ACTIVE', 'ACTIVE'), false, 'anúncio pausado à mão continua pausado');
  assert.equal(A('CAMPAIGN_PAUSED', 'PAUSED', 'ACTIVE'), false);
  assert.equal(A('ACTIVE', 'ACTIVE', 'PAUSED'), false, 'campanha acabou de ser pausada');
  assert.equal(A('DELETED', 'ACTIVE', 'ACTIVE'), false);
  assert.equal(on(undefined), false);
}
/* ---- venda com data antiga: relê 45 dias depois do clique, no máximo a cada 6 h, e nunca na frente dele ---- */
(async () => {
  const dias = (a, b) => { const o = []; for (let t = Date.parse(a); t <= Date.parse(b); t += 864e5) o.push(new Date(t).toISOString().slice(0, 10)); return o; };
  const roda = async (force, ls, varre) => { const q = []; const SALES = {velha:{id:'velha', d:'2026-11-29', o:'api'}};
    const SDONE = Object.fromEntries(dias('2026-10-01', '2026-12-13').map(d => [d, 1]));
    await new Function('SALES', 'SDONE', 'q', 'localStorage', 'dayList', `const MEM = {}, SDK = '', LIVE_TTL = 1, RECENT_TTL = 1, tToday = () => '2026-12-15', setLoad = () => {}, saveSales = () => {}, saveMem = () => {}, jset = () => {};
      const addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10), SWK = 'v', normSale = x => ({...x, o:'api'});
      const leona = async p => { q.push(p); return {sales:[{id:'velha', d:'2026-11-29'}, {id:'tardia', d:'2026-11-29'}], has_more:false}; };
      const logVarredura = () => {};
      ${linha('rStartOrRecent')}\n${fn('semSumico')}\n${fn('fetchSales')}\nconst SEC = {leona:'x'}, SWC = 'c', caktoOn = () => false, pinta = () => q.push('pinta'); let VRR = false;\n${fn('varreVendas')}\nreturn ${varre ? 'varreVendas()' : `fetchSales({start:'2026-12-09', end:'2026-12-15'}, ${JSON.stringify(force)})`};`)(SALES, SDONE, q, ls, dias);
    return {SALES, q}; };
  const ls = {m:{}, getItem(k){ return this.m[k] ?? null; }, setItem(k, v){ this.m[k] = v; }};
  let r = await roda('p', ls); assert.equal(r.q[0].start, '2026-12-13'); assert.ok(!r.SALES.tardia, 'sem clicar não relê');
  r = await roda(true, ls); assert.equal(r.q[0].start, '2026-12-13', 'o clique lê só os dias abertos'); assert.ok(!r.SALES.tardia);
  r = await roda(true, ls, true); assert.equal(r.q[0].start, '2026-10-30'); assert.ok(r.SALES.tardia && r.SALES.velha, 'venda com data antiga entra'); assert.equal(r.q.at(-1), 'pinta', 'mudou: redesenha');
  assert.ok(r.q[0].end <= '2026-12-14', 'não toca em hoje nem ontem');
  r = await roda(true, ls, true); assert.equal(r.q.length, 0, 'de novo só depois de 6 h');
  /* ---- contatos: as páginas que vão ser precisas saem juntas ---- */
  { let aberto = 0, pico = 0; const ped = [], mk = p => Array.from({length:100}, (_, i) => ({id:1000 - (p - 1) * 100 - i, d: p < 3 ? '2026-12-15' : '2026-12-12'}));
    const by = {}; for (let p = 1; p <= 3; p++) for (const l of mk(p)) by[l.id] = {d:l.d}; by[950].sem = 1; by[805].sem = 1;
    await new Function('NL', 'leonaRetry', `let nlP = null; const addDays = () => '2026-12-13', tToday = () => '', adLead = l => l.sem ? null : '1', addLeads = l => ({oldest:l.at(-1).d, allKnown:true}), saveNL = () => {}, avisaPresos = () => {}, fullPhones = () => {}, backfillLeads = () => {};\n${fn('fetchNewLeads')}\nreturn fetchNewLeads('2026-12-01');`)({by, max:1000, from:'2000-01-01'}, async p => { ped.push(p.page); pico = Math.max(pico, ++aberto); await new Promise(r => setTimeout(r, 5)); aberto--; return {leads:mk(p.page), has_more:true}; });
    assert.deepEqual([ped, pico], [[1, 2, 3], 3], 'três páginas ao mesmo tempo'); }
  /* ---- aviso automático: acha a venda nova sem gravar nada ---- */
  const peek = pega(/  async peekSales\(\)\{[\s\S]*?\n  \},/);
  assert.ok(!/SALES\[[^\]]+\]\s*=|saveSales|saveMem|SDONE|MEM\[|render|refresh\(|notifyOfferDeltas/.test(peek), 'o aviso não grava nem redesenha');
  const now = '2026-12-15T15:00:00Z', SALES = {ja:{id:'ja', d:'2026-12-15', o:'api', v:10, at:now}, m1:{id:'m1', o:'manual', nm:'Maria Silva', v:30, at:now, d:'2026-12-15', ex:[]}};
  const antes = JSON.stringify(SALES);
  const O = new Function('SALES', 'got', `const busy = false, tToday = () => '2026-12-15', addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10), SEC = {leona:'x'}, C = {excludedProducts:['fora']}, caktoOn = () => false, cakto = null, caktoSales = null;
    const leona = async () => ({sales:got, has_more:false}), normSale = x => x, saleNote = x => ({id:x.id, v:x.v}), JUNTO = false, window = {}, VIVOK = 'k', vivo = () => ({s:[], g:{}}), jset = (k, v) => { globalThis.__vivo = v; }; let PEEK;
    ${[linha('firstName'), linha('manName'), linha('ult8'), linha('manFits'), linha('manSameOffer'), linha('jaManual')].join('\n')}\nreturn {${peek}};`);
  const got = [{id:'ja', d:'2026-12-15', v:10, at:now}, {id:'nova', d:'2026-12-15', v:20, at:now, nm:'Ana'}, {id:'manual real', d:'2026-12-15', v:30, at:now, nm:'Maria'}, {id:'velha', d:'2026-12-01', v:5, at:now}, {id:'x', pr:'fora', d:'2026-12-15', v:5, at:now}];
  assert.deepEqual(await O(SALES, got).peekSales(), [{id:'nova', v:20}]); assert.deepEqual(globalThis.__vivo.s.map(s => s.id), ['nova'], 'as barras do topo recebem só a venda nova');
  assert.equal(JSON.stringify(SALES), antes, 'as vendas do painel ficam iguais');
  const nt = fs.readFileSync(path.join(__dirname, '..', 'notif.js'), 'utf8'), w = nt.match(/function watchSales\(\)\{[\s\S]*?\n  \}/)[0];
  assert.ok(/peekSales/.test(w) && /60e3/.test(w) && !/refresh|render/.test(w), 'a cada minuto, só o aviso');
  const ix = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(!/abaixo da média/.test(ix), 'dia em andamento nunca vira "abaixo da média"');
  /* venda sem anúncio: o contato é reconsultado a cada Atualizar, não uma vez por página aberta */
  let agora = 1e12; const rk = new Function('Date', `${linha('REL')}\n${linha('relOk')}\nreturn relOk;`)({now:() => agora});
  assert.equal(rk('1'), true); assert.equal(rk('1'), false, 'no máximo 1 vez a cada 5 min'); agora += 6 * 60e3; assert.equal(rk('1'), true, 'procura de novo');
  const un = fn('autoUn1').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(/porDica\(s\)\)\)\]\)\]/.test(linha('porLigar') + s.match(/const porLigar[\s\S]*?\n[^\n]*\n/)[0]) && /if \(porDica\(s\)\)\{[^\n]*continue; \}\s*if \(s\.d < from\) continue;/.test(un), 'vínculo pelo horário é corrigido pelo anúncio do contato');
  console.log('ok: disparo, ofertas separadas, venda com data antiga e aviso automático');
})().catch(e => { console.error(e); process.exit(1); });
/* ---- checkout solto da Meta em campanha de WhatsApp (17/12) ---- */
{
  const semIc = new Function(fn('semIcWpp') + '\nreturn semIcWpp;')();
  const orig = [{cid:'1', ad:'a', cv:4, lpv:0, ic:1}, {cid:'2', ad:'b', cv:0, lpv:4, ic:2}, {cid:'3', ad:'c', cv:0, lpv:0, ic:1}, {cid:'4', ad:'d', cv:1, lpv:0, ic:1}, {cid:'4', ad:'e', cv:0, lpv:9, ic:3}, {cid:'1', ad:'f', cv:0, lpv:0, ic:1}];
  assert.deepEqual(semIc(orig).map(x => x.ic), [0, 2, 1, 1, 3, 0], 'só campanha de conversa sem página perde o checkout');
  assert.equal(orig[0].ic, 1, 'o dado salvo da Meta não muda');
}
/* ---- venda manual entra na oferta escolhida (18/12) ---- */
{
  const S = {offers:[{id:'cro', name:'Crochês x1'}, {id:'por', name:'Porteira'}]}, offerOf = id => S.offers.find(o => o.id === id) || null;
  const so = new Function('S', 'offerOf', 'autoRules', 'attribAd', 'adOffer', fn('saleOffer') + '\nreturn saleOffer;')(S, offerOf, () => ({ids:{77:'cro'}, prod:{}}), x => x.sid ? {ad:x.sid} : null, () => S.offers[0]);
  assert.equal(so({of:'por'}).id, 'por'); assert.equal(so({of:'por', sid:'11'}).id, 'por', 'a escolha dele vale mais que o anúncio');
  assert.equal(so({of:'apagada', pid:'77'}).id, 'cro', 'oferta apagada volta para a regra normal'); assert.equal(so({}), null);
  const ms = new Function('S', 'saleOffer', 'offerForSale', linha('manSameOffer') + '\nreturn manSameOffer;')(S, so, x => so(x) || S.offers[0]);
  assert.equal(ms({}, {pid:'77'}, ''), true, 'manual antiga, sem oferta, continua como era');
  assert.equal(ms({of:'por'}, {pid:'77'}, 'ana'), false, 'venda de outra oferta nunca tira a manual');
  assert.equal(ms({of:'cro'}, {pid:'77'}, 'ana'), true); assert.equal(ms({of:'por'}, {}, ''), false, 'sem nome e sem oferta certa: não mexe'); assert.equal(ms({of:'por'}, {}, 'ana'), true);
  const qs = fn('quickSale');
  assert.ok(/data-qso/.test(qs) && /if \(!sel\)/.test(qs) && /of:sel/.test(qs), 'a janela sempre manda a oferta');
  assert.ok(/capiOk\(\)\)/.test(qs), 'Purchase só para o pixel da própria oferta');
  const ix = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  for (const m of ix.match(/CR\.addManual\(.*/g).slice(-1)) assert.ok(/of:offerId/.test(m), 'lançamento do dia leva a oferta');
}
