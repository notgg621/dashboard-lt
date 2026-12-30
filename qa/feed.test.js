/* Feed do Resumo: hoje, semana, mês, projeções e layout das duas laterais */
const assert = require('assert'), fs = require('fs'), path = require('path'); require('../feed.js'); require('../premios.js');
const le = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n'), {conta, mais} = FEED;
/* 29/12/2026 é terça: a semana começa em 28/12 */
const G = {}, F = {}, N = {}; for (let d = '2026-11-01'; d <= '2026-12-29'; d = mais(d, 1)){ G[d] = 100; F[d] = d < '2026-12-01' ? 150 : 200; N[d] = 5; } F['2026-12-29'] = 60; F['2026-12-28'] = 260;
let q = conta({G, F, N}, '2026-12-29', {f:120, g:.5});
assert.equal(q.hoje.l, -40); assert.equal(q.hoje.ant, 160); assert.equal(q.hoje.proj, 30, 'hoje fecha com o resto de um dia comum: entrou 120 depois dessa hora e falta metade do gasto');
assert.equal(q.sem.de, '2026-12-28'); assert.equal(q.sem.l, 120); assert.equal(q.sem.n, 10); assert.equal(q.sem.ant, 700, 'semana passada inteira');
const med14 = (13 * 100 + 160) / 14; assert(Math.abs(q.sem.proj - (160 + med14 + med14 * 5)) < 1e-6, 'semana: fechados + hoje na média + 5 dias');
assert.equal(q.mes.l, 27 * 100 + 160 - 40); assert.equal(q.mes.ant, 30 * 50); assert.equal(q.mes.dim, 31);
/* o mês fecha igual ao balão do Lucro este mês */
assert(Math.abs(q.mes.proj - PR.soma(G, F, '2026-12-29').proj) < 1e-6, 'mesma projeção do topo');
assert.equal(q.cur.length, 29); assert.equal(q.cur[28].ac, q.mes.l); assert.equal(q.antes[29].ac, 1500); assert.equal(q.ult.length, 7); assert.equal(q.ult[0].d, '2026-12-29');
/* dia não lido nunca vira número inventado */
q = conta({G, F, N, falta:['2026-12-10', '2026-11-05']}, '2026-12-29', {f:120, g:.5}); assert.equal(q.mes.proj, null); assert.equal(q.mes.ant, null); assert.equal(q.mes.falta, 1); assert(q.sem.proj != null);
assert.equal(conta({G, F, N}, '2026-12-29').hoje.proj, null, 'sem ontem na mesma hora não projeta');
/* viradas: domingo fecha a semana, dia 1 começa o mês */
q = conta({G, F, N}, '2026-12-27', {f:0, g:0}); assert.equal(q.sem.de, '2026-12-21'); q = conta({G:{}, F:{}, N:{}}, '2027-01-01'); assert.equal(q.sem.de, '2026-12-28'); assert.equal(q.mes.de, '2027-01-01'); assert.equal(q.antes[0].d, '2026-12-01'); assert.equal(q.hoje.roi, null);
/* laterais */
const w = le('wg.js'), h = le('index.html'), r = le('resumo.js');
assert(/id="wgL"/.test(h) && /id="wgR"/.test(h) && /id="feed"/.test(h) && !/id="gs"/.test(h), 'feed no meio, widgets nas laterais');
assert(/SEGURA = 1500/.test(w), 'segurar 1,5 s abre a edição'); assert(!/chart:\{n:/.test(r), 'o gráfico mora no feed, não é widget');
console.log('feed ok');
