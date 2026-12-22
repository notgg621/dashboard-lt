/* node qa/zap.test.js — reenvio à Meta da venda com anúncio atrasado: só a venda certa e nunca duas vezes. Sem internet. */
const assert = require('assert'), fs = require('fs');
const {montaZap} = require('../api/zap.js'), src = fs.readFileSync(__dirname + '/../criativos.js', 'utf8').replace(/\r\n/g, '\n');
const AG = Date.parse('2026-12-22T12:00:00-03:00'), CL = 'AfClid' + 'x'.repeat(40);
const S = o => ({id:15469039, connection_id:69236, product_id:16397, source:'approved_sale', currency:'BRL', amount:30, source_id:null, lead_number:'5511900000000', sold_at:'2026-12-22T07:33:00-03:00', ...o});
const K = o => ({phone_number:'+55 11 90000-0000', source_id:'52600384335356', ctwa_clid:CL, created_at:'2026-12-22T06:00:00-03:00', ...o});
const AD = '52600384335356', ev = montaZap(S(), K(), AD, AG).ev;
assert.deepEqual(ev, {event_name:'Purchase', event_time:Date.parse('2026-12-22T07:33:00-03:00') / 1000, event_id:'leona_15469039', action_source:'business_messaging', messaging_channel:'whatsapp',
  user_data:{page_id:'1124438724094804', ctwa_clid:CL}, custom_data:{currency:'BRL', value:30}});
const fora = (s, k, ad = AD) => { const r = montaZap(s, k, ad, AG); assert(r.skip && !r.ev, JSON.stringify(r)); return r.skip; };
fora(null, K()); fora(S({connection_id:1}), K()); fora(S({product_id:22211}), K()); fora(S({source:'manual'}), K()); fora(S({currency:'USD'}), K()); fora(S({amount:0}), K());
assert(/já mandou/.test(fora(S({source_id:AD}), K()))); fora(S({sold_at:'2026-12-15T07:00:00-03:00'}), K()); fora(S({sold_at:'2026-12-23T07:00:00-03:00'}), K());
fora(S(), null); fora(S(), K({phone_number:'5511911111111'})); fora(S(), K({source_id:'52599999999999'})); fora(S(), K({source_id:'{source_id}'})); fora(S(), K({ctwa_clid:''})); fora(S(), K({ctwa_clid:'{ctwa_clid} {ctwa_clid} {}'})); fora(S(), K({created_at:'2026-12-22T09:00:00-03:00'}));

const bloco = src.slice(src.indexOf("const ZK = 'painel-zap-v1'"), src.indexOf('async function metaW(method, body){'));
assert(bloco.includes('zapEnvia')); assert(src.includes('zapEnvia().catch'), 'ligado no fim do autoUn');
function mundo(resposta){
  const mem = {}, env = [], P = [], g = {falhaGravar:false, livre:true};
  const s = (id, o) => ({id, d:'2026-12-22', v:30, o:'api', sid:'', nm:'x', of:'84gv1oe7', ...o});
  const SALES = {1:s('1'), 2:s('2', {sid:'9'}), 3:s('3', {o:'manual'}), 4:s('4', {of:'outra'}), 5:s('5', {disp:1}), 6:s('6', {d:'2026-12-10'}), 7:s('7'), 8:s('8'), 9:s('9')};
  const lk = (o) => ({k:'ctv 201', l:'ctv 201', ad:'A', auto:1, ...o});
  const C = {links:{sale:{1:lk(), 2:lk(), 3:lk(), 4:lk(), 5:lk(), 6:lk(), 7:lk({auto:3}), 8:lk({ad:'B'}), 9:lk({z:1})}}}, ADS = {A:{pg:'1124438724094804'}, B:{pg:'outra'}};
  const f = new Function('SALES', 'C', 'ADS', 'mem', 'env', 'P', 'g', 'resposta', `const SEC = {panelKey:'k'}, tToday = () => '2026-12-22', addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10),
    saleOffer = s => ({id:s.of}), offerForSale = saleOffer, isDisparo = s => !!s.disp, offTag = () => '', M = x => x, esc = x => x, saveC = () => {}, window = {NT:{push:n => P.push(n)}},
    jget = k => mem[k] ? JSON.parse(mem[k]) : null, jset = (k, v) => { if (g.falhaGravar) return false; mem[k] = JSON.stringify(v); return true; },
    navigator = {locks:{request:async (n, o, cb) => cb(g.livre ? {} : null)}},
    fetch = async (u, o) => { const b = JSON.parse(o.body); env.push(b); assert.equal(jget('painel-zap-v1').v[b.itens[0].id], '?', 'marca antes de enviar'); return resposta(b); };\nconst assert = arguments[8];` + bloco + 'return {zapEnvia, zapDeve};');
  return {...f(SALES, C, ADS, mem, env, P, g, resposta, assert), C, env, P, g, reg:() => JSON.parse(mem['painel-zap-v1'] || '{}'), solta:() => { const z = JSON.parse(mem['painel-zap-v1']); delete z.ate; mem['painel-zap-v1'] = JSON.stringify(z); }};
}
const R = (status, j) => ({ok:status < 400, status, json:async () => { if (j === undefined) throw 1; return j; }}), item = (r, motivo) => b => R(200, {ok:true, itens:b.itens.map(x => ({id:x.id, r, motivo}))});
(async () => {
  let w = mundo(item('ok'));
  assert.deepEqual(w.zapDeve({}).map(s => s.id), ['1'], 'só a venda certa entra na fila');
  await w.zapEnvia(); await w.zapEnvia(); assert.equal(w.env.length, 1, 'nunca envia duas vezes'); assert.equal(w.C.links.sale[1].z, 1); assert.equal(w.P.length, 1); assert(w.reg().v[1] > 1e12);
  delete w.C.links.sale[1].z; await w.zapEnvia(); assert.equal(w.env.length, 1, 'o registro sozinho já segura');
  w = mundo(item('duvida')); await w.zapEnvia(); await w.zapEnvia(); assert.equal(w.env.length, 1, 'sem confirmação: não insiste'); assert.equal(w.reg().v[1], '?'); assert.equal(w.P.length, 0);
  w = mundo(async () => { throw new Error('rede'); }); await w.zapEnvia(); w.solta(); await w.zapEnvia(); assert.equal(w.env.length, 1, 'rede caiu no meio: não insiste');
  w = mundo(() => R(504)); await w.zapEnvia(); w.solta(); await w.zapEnvia(); assert.equal(w.env.length, 1, 'tempo esgotado no servidor: não insiste');
  w = mundo(() => R(503, {ok:false, error:'Falta META_ZAP_TOKEN'})); await w.zapEnvia(); assert.deepEqual(w.reg().v, {}, 'sem chave: volta para a fila'); await w.zapEnvia(); assert.equal(w.env.length, 1, 'espera 1 h'); w.solta(); await w.zapEnvia(); assert.equal(w.env.length, 2);
  w = mundo(item('erro', 'recusou')); await w.zapEnvia(); assert.deepEqual(w.reg().v, {}); w.solta(); await w.zapEnvia(); assert.equal(w.env.length, 2, 'recusa clara tenta de novo depois');
  w = mundo(item('fora', 'mais de 7 dias')); await w.zapEnvia(); await w.zapEnvia(); assert.equal(w.env.length, 1); assert.equal(w.reg().v[1], 'x');
  w = mundo(item('ok')); w.g.livre = false; await w.zapEnvia(); assert.equal(w.env.length, 0, 'outra aba já está enviando'); w.g.livre = true; w.g.falhaGravar = true; await w.zapEnvia(); assert.equal(w.env.length, 0, 'sem anotar, não envia');
  console.log('zap ok');
})().catch(e => { console.error(e); process.exit(1); });
/* venda reenviada conta na Meta no dia do envio: não pode virar palpite de criativo para outra venda desse dia */
{ const i = src.indexOf('function adByMeta('), fn = src.slice(i, src.indexOf('\n}\n', i) + 2);
  const roda = (z, rows, extra = {}) => { const SALES = {N:{id:'N', d:'2026-12-22'}, V:{id:'V', d:'2026-12-17', k:'c149'}, ...extra}, ADS = {A:{k:'c149', l:'ctv 149'}, B:{k:'c88', l:'ctv 88'}};
    return new Function('SALES', 'ADS', 'DATA', 'C', 'jget', "const ZK = 'z', saleOffer = () => ({id:'o'}), accSetOf = () => 0, rowMine = () => true, attrib = o => o.k ? {k:o.k} : null, tzParts = d => ({date:new Date(+d - 3 * 3600e3).toISOString().slice(0, 10)});" + fn + "return adByMeta(SALES.N, []);")
      (SALES, ADS, {rows}, {excludedProducts:[], links:{sale:{V:{k:'c149'}, H:{k:'c149'}}}}, () => ({v:z})); };
  const AS = Date.parse('2026-12-22T11:31:00-03:00'), A1 = [{d:'2026-12-22', ad:'A', pu:1}], B1 = {d:'2026-12-22', ad:'B', pu:1};
  assert.equal(roda({}, A1).l, 'ctv 149'); assert.equal(roda({V:AS}, A1), null); assert.equal(roda({V:AS}, [...A1, B1]).l, 'ctv 88');
  assert.equal(roda({V:'?'}, A1).l, 'ctv 149'); assert.equal(roda({V:AS - 864e5}, A1).l, 'ctv 149');
  assert.equal(roda({H:AS}, [{...A1[0], pu:2}], {H:{id:'H', d:'2026-12-22', k:'c149'}}).l, 'ctv 149', 'do mesmo dia já sai pela venda, não desconta duas vezes'); }
console.log('reenvio não vira palpite: ok');
