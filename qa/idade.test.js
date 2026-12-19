/* node qa/idade.test.js — idade e cansaço do criativo. Números inventados. */
const assert = require('assert'), {vida, curva, mais} = require('../idade.js');
/* L = [gasto, faturamento, vendas] por dia, terminando ontem */
const H = '2026-12-19', dias = L => Object.fromEntries(L.map((x, i) => [mais(H, i - L.length), {sp:x[0], sv:x[1], sn:x[2]}])), n = (k, x) => Array(k).fill(x);
assert.equal(mais('2026-12-31', 1), '2027-01-01'); assert.equal(vida({}, H), null); assert.equal(vida({'2026-12-10':{sp:0, sv:20, sn:1}}, H), null, 'venda sem gasto não dá idade');
const cai = dias([...n(7, [20, 40, 2]), ...n(7, [20, 22, 1])]), v = vida(cai, H);
assert.equal(v.n, 14); assert.equal(v.sem.length, 2); assert.equal(v.sem[0].roi, 2); assert.equal(v.cansa.de, 2); assert.equal(v.cansa.para.toFixed(2), '1.10'); assert.equal(v.cansa.ja, false);
assert.equal(v.sem.reduce((a, s) => a + s.sp, 0), 280); assert.equal(v.sem.reduce((a, s) => a + s.sn, 0), 21);
assert.equal(vida(cai, H, false).cansa, null, 'sem conhecer o começo não avisa');
assert.equal(vida(dias([...n(7, [20, 40, 2]), ...n(7, [20, 32, 1])]), H).cansa, null, 'caiu mas ainda dá bom lucro (ctv 41)');
assert.equal(vida(dias([...n(7, [20, 24, 1]), ...n(7, [20, 23, 1])]), H).cansa, null, 'sempre foi assim: não cansou');
assert.equal(vida(dias(n(5, [20, 22, 1])), H).cansa, null, 'novo demais'); assert.equal(vida(dias([...n(7, [20, 0, 0]), ...n(7, [20, 5, 0])]), H).cansa, null, 'nunca vendeu: é caso de Cortar');
assert.equal(vida(dias([...n(7, [20, 40, 2]), ...n(7, [2, 1, 0])]), H).cansa, null, 'quase sem gasto na semana: não dá para dizer');
assert.equal(vida(dias([...n(7, [20, 40, 2]), ...n(7, [20, 14, 1])]), H).cansa.ja, true);
/* hoje conta na idade, mas não no cansaço (o dia ainda está vendendo) */
const hj = {...dias([...n(7, [20, 40, 2]), ...n(7, [20, 27, 1])]), [H]:{sp:200, sv:0, sn:0}}; assert.equal(vida(hj, H).n, 15); assert.equal(vida(hj, H).cansa, null);
/* parado não envelhece; venda que cai depois de pausar entra na última semana */
const par = {'2026-12-01':{sp:20, sv:20, sn:1}, '2026-12-10':{sp:20, sv:0, sn:0}, '2026-12-12':{sp:0, sv:20, sn:1}}, p = vida(par, H); assert.equal(p.n, 2); assert.equal(p.sem[0].sv, 40);
const c = curva([v, vida(cai, H), vida(cai, H, false), null]); assert.equal(c.length, 2); assert.equal(c[0].q, 2, 'só quem tem a vida inteira'); assert.equal(c[1].roi.toFixed(2), '1.10');
console.log('ok: idade');
