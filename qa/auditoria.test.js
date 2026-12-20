/* node qa/auditoria.test.js — auditoria de 15/12: disparo sem crédito para anúncio, "ctv 1" de ofertas diferentes,
   venda com data antiga e aviso automático que não mexe no painel. Dados inventados. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const s = fs.readFileSync(path.join(__dirname, '..', 'criativos.js'), 'utf8').replace(/\r\n/g, '\n');
const pega = re => { const m = s.match(re); assert.ok(m, 'não achei ' + re); return m[0]; };
const fn = n => pega(new RegExp(`(?:async )?function ${n}\\([\\s\\S]*?\\n\\}`));
const linha = n => pega(new RegExp(`const ${n} = .*`));
/* ---- anúncio x disparo ---- */
const at = new Function('C', 'ADS', 'adIdOf', 'LEADS', [linha('DISPARO'), linha('DISP0'), linha('dispNovo'), linha('isDisparo'), fn('attrib'), linha('crName'), fn('linkAd'), linha('linkOf'), fn('attribAd')].join('\n') + '\nreturn {attrib, attribAd, crName, isDisparo};');
const ADS = {11:{k:'ctv 41', l:'ctv 41', a:'c3'}}, adIdOf = x => x.sid;
let C = {links:{sale:{}, source:{}}}, LEADS = {}, T = at(C, ADS, adIdOf, LEADS);
const natal = {id:'1', pid:'36994', sid:'11', v:20, d:'2026-12-14', at:'2026-12-14T15:00:00Z', ln:'5511'}, comum = {id:'2', pid:'16397', sid:'11', v:20};
assert.equal(T.attrib(comum).k, 'ctv 41');
assert.equal(T.attrib(natal), null, 'disparo não dá crédito ao anúncio antigo');
assert.equal(T.attribAd(natal).ad, '11', 'a oferta ainda é achada pelo anúncio original');
assert.equal(T.crName(natal), 'Disparo');
assert.equal(T.attrib({...natal, d:'2026-12-06'}).k, 'ctv 41', 'antes do 1º disparo a venda é do anúncio');
LEADS['5511'] = {c:'2026-12-13T09:00:00Z'}; assert.equal(T.attrib(natal).k, 'ctv 41', 'cliente que acabou de chegar veio do anúncio');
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
  const addM = (t, x, b) => { t.sp += b; t.im += 1; }, sumDays = () => zero(), met = t => ({...t}), classify = () => null;
  const PEND = {id:'__pend', name:'sem oferta'}, accSetOf = () => new Set(), rowOffer = x => S.offers.find(o => o.id === x.of);
  const offerForSale = s => S.offers.find(o => o.id === s.of), adIdOf = s => s.sid, salesIn = (a, b) => Object.values(SALES).filter(s => s.d >= a && s.d <= b);
  const LEADS = {};
  ${[linha('DISPARO'), linha('DISP0'), linha('dispNovo'), linha('isDisparo'), linha('provavel'), fn('attrib'), linha('OFK'), linha('baseK'), fn('linkAd'), linha('linkOf'), fn('attribAd'), fn('ckey'), linha('STOPW'), fn('finishC'), fn('compute')].join('\n')}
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
  const on = new Function(`${['ST_OFF', 'setSt', 'adSt', 'isOn'].map(linha).join('\n')}\nreturn isOn;`)();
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
/* ---- regra do "Cortar": 5 vendas de base, ou 3x a venda média gasto sem vender ---- */
{
  const roda = (dias, {tk = 25, by = {}, row = {}, ids, rEnd = '2026-12-15', m = {}, rc = {}} = {}) => new Function('D', `const C = {rules:{cortarGasto:15, cortarVendas:5, cortarTicket:3, cortarRoi:.7, fadigaRoiBom:1.5, fadigaCtrQueda:30, fadigaFreq:2.5, fadigaRoi3d:1, escalarRoi:1.5, escalarVendas:2}}, DATA = {fr:{end:'2026-12-15'}, r:{end:D.rEnd}}, RC14 = D.rc;
    const tToday = () => '2026-12-15', addDays = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10), ok = v => v !== null && v !== undefined && isFinite(v), P = v => v;
    const zero = () => ({sp:0, sn:0, sv:0, pu:0, im:0, cl:0}), addT = (a, b) => { for (const k in b) a[k] = (a[k] || 0) + b[k]; return a; }, met = t => ({...t, roi:t.sp ? t.sv / t.sp : null, ctr:t.im ? t.cl / t.im : null}), M0 = v => 'R$' + Math.round(v), X = v => v, D2 = v => v;
    ${[linha('CUT_DIAS'), fn('sumDays'), fn('fatigueInfo'), pega(/function ticketOf.*/), fn('classify')].join('\n')}
    const TK = D.TK, days = {}; D.dias.forEach(([d, sp, sn, sv, pu, im, cl]) => days['2026-12-' + d] = {sp, sn, sv, pu:pu || 0, im:im || 0, cl:cl || 0});
    return classify({days, m:D.m, ids:D.ids})[0];`)({dias, ids, rEnd, m, rc, TK:{all:tk, by, row}});
  assert.equal(roda([['13', 20, 1, 10], ['14', 20, 1, 10], ['15', 12, 1, 10]]), 'observar', 'ctv 144: 3 vendas não corta');
  assert.equal(roda([['13', 40, 2, 20], ['14', 40, 2, 20], ['15', 20, 1, 10]]), 'cortar', '5 vendas e ROI 0,5 corta');
  assert.equal(roda([['13', 25, 0, 0], ['14', 25, 0, 0], ['15', 20, 0, 0]]), 'observar', 'R$ 70 sem vender: ainda não');
  assert.equal(roda([['13', 25, 0, 0], ['14', 25, 0, 0], ['15', 25, 0, 0]]), 'cortar', 'R$ 75 sem vender (3x R$ 25)');
  assert.equal(roda(['06', '07', '08', '09', '10', '11', '12', '13', '14', '15'].map(d => [d, 8, 0, 0])), 'cortar', 'verba baixa também chega lá');
  assert.equal(roda([['04', 30, 1, 20], ['13', 30, 0, 0], ['14', 30, 0, 0]]), 'observar', 'conta só o gasto depois da última venda');
  assert.equal(roda([['13', 50, 0, 0, 0], ['14', 50, 0, 0, 1]]), 'observar', 'compra na Meta nunca corta');
  assert.equal(roda([['10', 50, 6, 200], ['13', 40, 0, 0], ['14', 40, 0, 0]]), 'observar', 'semana boa protege');
  assert.equal(roda([['13', 20, 0, 0], ['14', 20, 0, 0]], {by:{B:10}, row:{7:{id:'B'}}, ids:['7']}), 'cortar', 'usa a venda média da própria oferta');
  /* Fadiga: mesma etiqueta em qualquer período da tela */
  const cansou = [['05', 20, 2, 50], ['09', 20, 2, 50], ['14', 20, 1, 18], ['15', 5, 0, 0]], bom = [['05', 60, 2, 40], ['11', 20, 2, 50], ['14', 20, 1, 18], ['15', 5, 0, 0]];
  for (const o of [{}, {rEnd:'2026-12-14'}, {rEnd:'2026-11-30'}, {m:{freq:9}}]){ assert.equal(roda(cansou, o), 'fadiga'); assert.equal(roda(bom, o), 'observar', 'base fraca nos 14 dias não é Fadiga'); }
  const ctr = [['10', 20, 2, 60, 0, 1000, 40], ['11', 20, 2, 60, 0, 1000, 40], ['14', 20, 1, 25, 0, 1000, 10]];
  assert.equal(roda(ctr, {ids:['7'], rc:{7:1000}, m:{freq:1}}), 'fadiga', 'frequência de 14 dias, não a da tela');
  assert.equal(roda(ctr, {ids:['7'], rc:{7:2500}, m:{freq:9}}), 'observar');
}
/* ---- venda com data antiga: relê 45 dias ao clicar, no máximo a cada 6 h ---- */
(async () => {
  const dias = (a, b) => { const o = []; for (let t = Date.parse(a); t <= Date.parse(b); t += 864e5) o.push(new Date(t).toISOString().slice(0, 10)); return o; };
  const roda = async (force, ls) => { const q = []; const SALES = {velha:{id:'velha', d:'2026-11-29', o:'api'}};
    const SDONE = Object.fromEntries(dias('2026-10-01', '2026-12-13').map(d => [d, 1]));
    await new Function('SALES', 'SDONE', 'q', 'localStorage', 'dayList', `const MEM = {}, SDK = '', LIVE_TTL = 1, RECENT_TTL = 1, tToday = () => '2026-12-15', setLoad = () => {}, saveSales = () => {}, saveMem = () => {}, jset = () => {};
      const addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10), SWK = 'v', normSale = x => ({...x, o:'api'});
      const leona = async p => { q.push(p); return {sales:[{id:'velha', d:'2026-11-29'}, {id:'tardia', d:'2026-11-29'}], has_more:false}; };
      const logVarredura = () => {};
      ${linha('rStartOrRecent')}\n${fn('semSumico')}\n${fn('fetchSales')}\nreturn fetchSales({start:'2026-12-09', end:'2026-12-15'}, ${JSON.stringify(force)});`)(SALES, SDONE, q, ls, dias);
    return {SALES, q}; };
  const ls = {m:{}, getItem(k){ return this.m[k] ?? null; }, setItem(k, v){ this.m[k] = v; }};
  let r = await roda('p', ls); assert.equal(r.q[0].start, '2026-12-13'); assert.ok(!r.SALES.tardia, 'sem clicar não relê');
  r = await roda(true, ls); assert.equal(r.q[0].start, '2026-10-30'); assert.ok(r.SALES.tardia && r.SALES.velha, 'venda com data antiga entra');
  r = await roda(true, ls); assert.equal(r.q[0].start, '2026-12-13', 'de novo só depois de 6 h');
  /* ---- aviso automático: acha a venda nova sem gravar nada ---- */
  const peek = pega(/  async peekSales\(\)\{[\s\S]*?\n  \},/);
  assert.ok(!/SALES\[[^\]]+\]\s*=|saveSales|saveMem|SDONE|MEM\[|render|refresh\(|notifyOfferDeltas/.test(peek), 'o aviso não grava nem redesenha');
  const now = '2026-12-15T15:00:00Z', SALES = {ja:{id:'ja', d:'2026-12-15', o:'api', v:10, at:now}, m1:{id:'m1', o:'manual', nm:'Maria Silva', v:30, at:now, d:'2026-12-15', ex:[]}};
  const antes = JSON.stringify(SALES);
  const O = new Function('SALES', 'got', `const busy = false, tToday = () => '2026-12-15', addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10), SEC = {leona:'x'}, C = {excludedProducts:['fora']}, caktoOn = () => false, cakto = null, caktoSales = null;
    const leona = async () => ({sales:got, has_more:false}), normSale = x => x, saleNote = x => ({id:x.id, v:x.v});
    ${[linha('firstName'), linha('manName'), linha('ult8'), linha('manFits'), linha('manSameOffer')].join('\n')}\nreturn {${peek}};`);
  const got = [{id:'ja', d:'2026-12-15', v:10, at:now}, {id:'nova', d:'2026-12-15', v:20, at:now, nm:'Ana'}, {id:'manual real', d:'2026-12-15', v:30, at:now, nm:'Maria'}, {id:'velha', d:'2026-12-01', v:5, at:now}, {id:'x', pr:'fora', d:'2026-12-15', v:5, at:now}];
  assert.deepEqual(await O(SALES, got).peekSales(), [{id:'nova', v:20}]);
  assert.equal(JSON.stringify(SALES), antes, 'as vendas do painel ficam iguais');
  const nt = fs.readFileSync(path.join(__dirname, '..', 'notif.js'), 'utf8'), w = nt.match(/function watchSales\(\)\{[\s\S]*?\n  \}/)[0];
  assert.ok(/peekSales/.test(w) && /60e3/.test(w) && !/refresh|render/.test(w), 'a cada minuto, só o aviso');
  const ix = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(!/abaixo da média/.test(ix), 'dia em andamento nunca vira "abaixo da média"');
  /* venda sem anúncio: o contato é reconsultado a cada Atualizar, não uma vez por página aberta */
  let agora = 1e12; const rk = new Function('Date', `${linha('REL')}\n${linha('relOk')}\nreturn relOk;`)({now:() => agora});
  assert.equal(rk('1'), true); assert.equal(rk('1'), false, 'no máximo 1 vez a cada 5 min'); agora += 6 * 60e3; assert.equal(rk('1'), true, 'procura de novo');
  const un = fn('autoUn1').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(/porDica\(s\)\)\)\]\)\]/.test(un) && /if \(porDica\(s\)\)\{[^\n]*continue; \}\s*if \(s\.d < from\) continue;/.test(un), 'vínculo pelo horário é corrigido pelo anúncio do contato');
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
