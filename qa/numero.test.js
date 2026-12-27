/* node qa/numero.test.js — oferta nova na mesma conta do crochê, com campanha, produto e número de WhatsApp próprios. Dados inventados, código real. */
const assert = require('assert'), fs = require('fs');
const s = fs.readFileSync(__dirname + '/../criativos.js', 'utf8').replace(/\r\n/g, '\n');
const i = s.indexOf("const PEND = {id:'__pend'"), f = s.indexOf('/* a oferta de uma venda (mesma regra');
const fn = n => { const m = s.match(new RegExp('(?:async )?function ' + n + '\\([\\s\\S]*?\\n\\}')); assert(m, n); return m[0]; }, linha = n => { const m = s.match(new RegExp('^const ' + n + ' = .*', 'm')); assert(m, n); return m[0]; };
const CAMP = '900000000001', PROD = '41054', AD = '900000000002';
function mundo(comOferta){
  const S = {offers:[{id:'cro', name:'Crochês x1', manual:false}, {id:'lat', name:'Crochês Latam', manual:false}, ...(comOferta ? [{id:'ami', name:'Amigurumi', manual:false, ids:[CAMP, PROD], cx:[{id:'777', de:'2026-12-22'}]}] : [])]};
  const C = {accounts:[{id:'c2', offerId:'cro', label:'C2'}], offer:{panelId:'cro'}, links:{sale:{}}, excludedProducts:[]};
  const ADS = {[AD]:{a:'c2', cid:CAMP, c:'C2 | AMIGURUMI X1 | CBO | Capivarinha', pg:'pg1', k:'ctv 1', l:'ctv 1', st:'ACTIVE', cst:'ACTIVE'}, 5:{a:'c2', cid:'c5', c:'C2 | CROCHÊ X1 | ctv 41', pg:'pg1', k:'ctv 41', l:'ctv 41', st:'ACTIVE', cst:'ACTIVE'}};
  const SALES = {v0:{id:'v0', d:'2026-12-20', pr:'Biblioteca', pid:'16397', sid:'5', o:'api'}}, NL = {by:{}, max:0}, PXN = {}, chamadas = [];
  const resp = {777:{ids:[10, 11]}};
  const src = `let LVV = 1, SV = 1, CPG0; const SHARED = '*', tToday = () => '2026-12-23', addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10), saveC = () => {}, saveNL = () => {}, accById = id => C.accounts.find(a => a.id === id), accOffer = a => S.offers.find(o => o.id === a.offerId)?.name || '', accIs = (a, o) => a?.offerId === o?.id, sameOffer = (a, b) => a === b, normOf = x => String(x || '').toLowerCase(), panelOffer = () => S.offers[0], isMain = o => o.id === 'cro', isShared = () => false,
    accSetOf = o => new Set(C.accounts.filter(a => accIs(a, o)).map(a => a.id)), campPx = () => '', adIdOf = v => v.sid || '', attribAd = v => v.sid && ADS[v.sid] ? {ad:v.sid, acc:ADS[v.sid].a} : null, leona = async q => { chamadas.push(q); return resp[q.cx]; };
    ${s.slice(i, f).replace(/const accsForOffer[\s\S]*$/, '')}
    ${['adLead', 'LOTE', 'loteK', 'deOutra', 'leadAds', 'doNumero'].map(linha).join('\n')}
    const tzParts = d => { const x = new Date(+d - 3 * 3600e3).toISOString(); return {date:x.slice(0, 10), hour:+x.slice(11, 13), min:+x.slice(14, 16)}; };
    ${s.match(/^const numDesde = .*/m)[0]}
    ${['addLeads', 'lotes', 'leadsReais', 'leadsFor', 'leNumeros'].map(fn).join('\n')}
    return {ruleOffer, saleOffer, rowMine, saleMine, accSetOf, leadsFor, leNumeros, deOutra, addLeads};`;
  return {...new Function('S', 'C', 'ADS', 'SALES', 'NL', 'PXN', 'DATA', 'chamadas', 'resp', src)(S, C, ADS, SALES, NL, PXN, {rows:[]}, chamadas, resp), S, NL, SALES, chamadas};
}
(async () => {
  const gasto = {acc:'c2', ad:AD, cid:CAMP, camp:'C2 | AMIGURUMI X1 | CBO | Capivarinha'}, cro = {acc:'c2', ad:'5', cid:'c5', camp:'C2 | CROCHÊ X1 | ctv 41'};
  const venda = {id:'v1', d:'2026-12-23', pr:'Amigurumi', pid:PROD, sid:'', o:'api'}, comAd = {...venda, id:'v2', sid:AD}, vc = {id:'v3', d:'2026-12-23', pr:'Biblioteca', pid:'16397', sid:'5', o:'api'};
  const de = (M, k, x) => M.S.offers.filter(o => k === 'g' ? M.rowMine(x, o, M.accSetOf(o)) : M.saleMine(x, o, M.accSetOf(o), o.id === 'cro')).map(o => o.id).join();
  const A = mundo(false); assert.equal(de(A, 'g', gasto), 'cro', 'sem a oferta cadastrada, o gasto cai na oferta da conta: é o risco'); assert.equal(de(A, 'v', comAd), 'cro');
  const M = mundo(true);
  assert.equal(de(M, 'g', gasto), 'ami'); assert.equal(de(M, 'g', {...gasto, camp:'nome trocado X1 crochê'}), 'ami', 'vale o ID, não o nome'); assert.equal(de(M, 'g', cro), 'cro');
  assert.equal(de(M, 'v', venda), 'ami', 'venda sem anúncio vai pelo produto'); assert.equal(de(M, 'v', comAd), 'ami'); assert.equal(de(M, 'v', vc), 'cro');
  /* contatos: número próprio */
  const t = '2026-12-23', L = o => ({d:t, h:9, m:1, a:null, p:'', ...o});
  Object.assign(M.NL.by, {10:L(), 11:L({d:'2026-12-21'}), 12:L(), 13:L({a:AD}), 14:L({a:'5'}), 15:L({a:'999999999'})});
  assert.equal(await M.leNumeros(), 1); assert.equal(M.NL.by[10].o, 'ami'); assert.ok(!M.NL.by[11].o, 'contato antigo continua onde estava');
  assert.deepEqual(M.S.offers.map(o => M.leadsFor('2026-12-20', t, o).length), [4, 0, 2]); assert.equal(M.leadsFor('2026-12-20', t, null).length, 6, 'cada contato numa oferta só');
  assert.equal(M.chamadas[0].from, '2026-12-22'); await M.leNumeros(); assert.equal(M.chamadas.length, 2);
  /* a lista de contatos chega DEPOIS da leitura do número: o novo entra na oferta, o antigo não */
  { const N = mundo(true); await N.leNumeros(); N.addLeads([{id:10, c:'2026-12-23T09:00:00-03:00'}, {id:11, c:'2026-12-20T09:00:00-03:00'}]); assert.equal(N.NL.by[10].o, 'ami'); assert.ok(!N.NL.by[11].o, 'contato antigo não muda de oferta');
    N.NL.cxAt['777'] = Date.parse('2026-12-24T10:00:00-03:00'); await N.leNumeros(); assert.equal(N.chamadas[1].from, '2026-12-23', 'relê desde a última leitura, não só 2 dias'); }
  /* palpite nunca atravessa de uma oferta para a outra */
  const [o1, , o3] = M.S.offers; assert.equal(M.deOutra(AD, o1), true); assert.equal(M.deOutra('5', o3), true); assert.equal(M.deOutra('5', o1), false); assert.equal(M.deOutra(AD, o3), false); assert.equal(M.deOutra(AD, null), false);
  const h = fs.readFileSync(__dirname + '/../index.html', 'utf8'), re = eval(h.match(/\$\('#moIds'\)\.value\.toLowerCase\(\)\.match\((\/.*?\/g)\)/)[1]);
  assert.deepEqual(`${CAMP}\n${PROD}\n12`.match(re), [CAMP, PROD], 'editar a oferta não apaga o produto da Leona');
  const {handle} = require('../api/_leona-core.js'); if (handle) await assert.rejects(handle({op:'numero', cx:'1;2', from:'2026-12-22'}, 'x'), /inválido/);
  console.log('numero ok');
})().catch(e => { console.error(e); process.exit(1); });
