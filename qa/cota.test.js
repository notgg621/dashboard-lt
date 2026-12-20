/* node qa/cota.test.js — proteção da conta na Meta: teto próprio, pausa sem insistir e espera que cresce. Sem internet. */
const assert = require('assert'), src = require('fs').readFileSync(__dirname + '/../criativos.js', 'utf8').replace(/\r\n/g, '\n');
const tira = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert(i >= 0 && j > i, a); return src.slice(i, j); };
let agora = 1e12, resp, pedidos = 0; const LS = {};
const D = {now:() => agora}, jget = k => LS[k] && JSON.parse(LS[k]), jset = (k, v) => { LS[k] = JSON.stringify(v); };
const fto = async () => { pedidos++; return {status:resp.error ? 400 : 200, headers:{get:() => null}, json:async () => resp}; };
const M = new Function('Date', 'jget', 'jset', 'fto', 'sleep', 'window', 'C', tira('const limite = () =>', 'async function gall(url') + '\nreturn {gget, podePedir, anota, usados};')(D, jget, jset, fto, async () => {}, {}, {apiVersion:'v1'});
const U = (p, i) => 'https://graph.facebook.com/v1/' + p + '?i=' + i, falha = u => M.gget(u, 'x').then(() => null, e => e);
(async () => {
  resp = {data:[]};
  for (let i = 0; i < 60; i++) await falha(U('act_1/ads', i));
  assert.equal(pedidos, 35, 'nunca passa de 35 leituras em 5 min'); assert((await falha(U('act_1/ads', 'z'))).limite);
  assert.equal(await falha(U('act_2/ads', 1)), null, 'uma conta não trava a outra'); assert.equal(await falha(U('act_1/insights', 1)), null, 'gasto continua');
  agora += 301e3; assert.equal(await falha(U('act_1/ads', 'n')), null, 'libera depois de 5 min');
  M.anota('act_3', 30); assert(!M.podePedir('act_3', 12) && M.podePedir('act_3', 5)); /* alterar campanha gasta a mesma cota */
  resp = {error:{code:17, message:'limit'}}; pedidos = 0; assert((await falha(U('act_4/ads', 1))).limite); await falha(U('act_4/ads', 2)); assert.equal(pedidos, 1, 'pediu pausa: não insiste');
  agora += 301e3; await falha(U('act_4/ads', 3)); assert.equal(pedidos, 2); agora += 301e3; await falha(U('act_4/ads', 4)); assert.equal(pedidos, 2, 'repetiu: espera 10 min'); agora += 300e3; await falha(U('act_4/ads', 5)); assert.equal(pedidos, 3);
  pedidos = 0; resp = {error:{code:80000, message:'x'}}; await falha(U('act_5/insights', 1)); await falha(U('act_5/insights', 2)); assert.equal(pedidos, 1); assert(M.podePedir('act_5'), 'pausa do gasto não para o status');
  resp = {error:{code:4, message:'x'}}; await falha(U('act_6/ads', 1)); assert(!M.podePedir('act_7') && !M.podePedir('act_7/insights'), 'limite geral para tudo');
  console.log('cota ok');
})().catch(e => { console.error(e); process.exit(1); });
