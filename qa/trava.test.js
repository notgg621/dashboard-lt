/* node qa/trava.test.js — aviso de conta travada: avisa uma vez por dia, avisa quando libera e não inventa. Sem internet. */
const assert = require('assert'), src = require('fs').readFileSync(__dirname + '/../criativos.js', 'utf8').replace(/\r\n/g, '\n');
const fn = n => { const i = src.search(new RegExp('(async )?function ' + n + '\\(')); assert(i > 0, n); return src.slice(i, src.indexOf('\n}\n', i) + 3); };
const faixa = src.slice(src.indexOf('const cobranca = '), src.indexOf('/* Leitura leve, a cada clique'));
(async () => {
  const C = {accounts:[{id:'c2', label:'C2'}, {id:'c4', label:'C4'}]}, ADS = {1:{a:'c2', on:1}, 2:{a:'c4'}}, P = [], T = {dia:'2026-12-20', r:null};
  const M = new Function('C', 'ADS', 'window', 'T', `const isOn = A => !!A.on, tToday = () => T.dia, saveC = () => {}, esc = x => x, G = () => '', actId = a => 'act_' + a.id, accInOffer = () => true;
    const gget = async () => { if (!T.r) throw new Error('x'); return T.r; };\n` + fn('situ') + fn('lerSitu') + fn('avisaSitu') + faixa + '\nreturn {situ, lerSitu, avisaSitu, faixaSitu};')(C, ADS, {NT:{push:n => P.push(n)}}, T);
  const [c2, c4] = C.accounts, le = async (a, r) => { T.r = r; await M.lerSitu(a, '', ''); M.avisaSitu(a); };
  await le(c2, null); assert.equal(P.length, 0, 'sem resposta não avisa'); assert.equal(M.faixaSitu().length, 0);
  await le(c2, {account_status:1}); assert.equal(P.length, 0, 'conta normal: silêncio');
  await le(c2, {account_status:3}); assert.equal(P.length, 1); assert(/C2 travada por pagamento/.test(P[0].title)); assert(/billing_hub.*asset_id=c2/.test(M.faixaSitu().map(a => a.h).join("")));
  await le(c2, {account_status:3}); await le(c2, null); assert.equal(P.length, 1, 'não repete no mesmo dia'); assert(M.faixaSitu().map(a => a.h).join(""), 'falha de leitura não apaga a faixa');
  T.dia = '2026-12-21'; await le(c2, {account_status:3}); assert.equal(P.length, 2, 'lembra no dia seguinte');
  await le(c2, {account_status:1}); assert.equal(P.length, 3); assert.equal(P[2].k, 'ok'); assert.equal(M.faixaSitu().length, 0); await le(c2, {account_status:1}); assert.equal(P.length, 3);
  await le(c4, {account_status:3}); assert.equal(P.length, 3, 'conta sem campanha ligada não incomoda'); assert.equal(M.faixaSitu().length, 0);
  assert.equal(M.situ({s:2, r:3}).k, 'pag'); assert.equal(M.situ({s:2, r:1}).k, 'des'); assert.equal(M.situ({s:999}), null, 'código desconhecido não vira aviso'); assert.equal(M.situ({s:9}).k, 'prazo');
  console.log('trava ok');
})().catch(e => { console.error(e); process.exit(1); });
