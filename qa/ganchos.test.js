/* node qa/ganchos.test.js — placar por gancho: soma certa, leitura certa e marcação por ID. Números inventados. */
const assert = require('assert'), G = require('../ganchos.js');
const O = '84gv1oe7', c = (n, sp, sn, sv, ads = ['a' + n]) => ({key:'ctv ' + n, k:'ctv ' + n, l:'ctv ' + n, ads, sp, sn, sv});
/* nenhum criativo em dois ganchos na lista inicial */
for (const of in G.INICIAL){ const t = Object.values(G.INICIAL[of]).flat(); assert.equal(new Set(t).size, t.length, 'repetido em ' + of); }
assert.equal(G.ganchoDe(O, c(41)), 'Netinha viu e pediu'); assert.equal(G.ganchoDe('outra', c(41)), '', 'gancho de uma oferta não vaza para outra'); assert.equal(G.ganchoDe(O, {k:'ctv 41 es', ads:[]}), '');
/* marcação dele vence, é só da oferta, e segue o ID quando o anúncio troca de nome */
const M = G.marca({}, O, c(41), 'Novo'); assert.equal(G.ganchoDe(O, c(41), M), 'Novo'); assert.equal(G.ganchoDe(O, {k:'n:outro nome', ads:['a41']}, M), 'Novo');
assert.equal(G.ganchoDe('outra', {k:'ctv 41', ads:['z']}, M), ''); assert.equal(G.ganchoDe(O, c(41), G.marca(M, O, c(41), '')), '', 'tirar o gancho vale'); assert(G.tipos(O, M, [c(41)]).includes('Novo'));
const L = [c(41,1000,60,1500), c(60,100,2,50), c(71,10,0,0), /* netinha: só o 41 puxa */ c(19,50,5,120), c(22,40,4,90), c(23,5,0,0), /* amigas: repetir */ c(44,100,1,20), c(52,18,1,10), c(144,81,4,41), /* encomendas: fraco */ c(45,10,0,0), /* casa vazia: pouco */ c(999,3,0,0)];
const B = G.monta(O, L, {}), r = t => B.R.find(x => x.t.startsWith(t));
assert.equal(r('Netinha').le, 'um'); assert.equal(r('Minhas').le, 'repetir'); assert.equal(r('Encomendas').le, 'fraco'); assert.equal(r('Casa').le, 'pouco'); assert.equal(r('Achava').le, 'pouco', 'um vídeo ruim não condena o gancho'); assert.equal(G.monta(O, [c(21,60,2,70)], {}).R[0].le, 'pouco', 'lucro com 2 vendas ainda é pouco'); assert.equal(B.R.at(-1).le, 'sem');
assert.equal(r('Netinha').test, 2); assert.equal(r('Netinha').bom, 1); assert.equal(r('Netinha').resto.roi.toFixed(2), '0.45');
for (const k of ['sp', 'sn', 'sv']) assert.equal(B.R.reduce((a, x) => a + x[k], 0), L.reduce((a, x) => a + x[k], 0), 'total de ' + k);
assert.equal(B.R.reduce((a, x) => a + x.C.length, 0), L.length); assert.equal(B.zero, 4); assert.equal(B.zeroSp, 28);
assert.equal(G.monta(O, [c(41,0,1,20)], {}).R[0].roi, null, 'venda sem gasto não vira ROI infinito');
console.log('ok: ganchos');
