const A = require('assert'); require('../semana.js'); const {calc, meio} = globalThis.DSEM;
const add = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }, T = '2026-12-29';
A.equal(meio([3, 1, 2]), 2); A.equal(meio([1, 2, 3, 10]), 2.5);
/* domingo rende 100 sempre; segunda rende 20, menos uma que deu 5.000: domingo continua na frente */
const G = {}, F = {}, N = {}; for (let k = 1; k <= 64; k++){ const d = add(T, -k), w = new Date(d + 'T12:00:00Z').getUTCDay(); G[d] = 10; F[d] = w === 0 ? 110 : w === 6 ? 5 : 30; N[d] = 2; } F['2026-11-09'] = 5010; G[T] = 900; F[T] = 0;
let r = calc({G, F, N}, T); A.ok(r.ok); A.equal(r.b, 0); A.equal(r.p, 6); A.equal(r.w[1].l, 20); A.equal(r.w[0].l, 100); A.equal(r.w[0].roi, 11);
A.ok(r.w.every(q => q.n === 8), '8 de cada dia'); A.equal(r.de, '2026-11-02'); A.equal(r.ate, '2026-12-27'); A.equal(r.w[2].l, 20, 'hoje, pela metade, não entra'); A.equal(r.w[6].pos, 0); A.equal(r.w[0].ult.d, '2026-12-27');
A.deepEqual(r.bs, [0]); A.deepEqual(r.ps, [6]);
/* o ranking só vira na segunda: uma terça enorme não mexe em nada até lá */
for (let k = 0; k < 6; k++){ const h = add('2026-12-28', k), q = calc({G:{...G, '2026-12-29':10}, F:{...F, '2026-12-29':9000}, N}, h); A.equal(q.b, 0); A.equal(q.de, '2026-11-02'); A.equal(q.ate, '2026-12-27'); }
A.equal(calc({G, F, N}, '2027-01-04').ate, '2027-01-03');
/* dias parecidos: não elege um vencedor sozinho */
{ const g = {}, f = {}; for (let k = 1; k <= 64; k++){ const d = add(T, -k), w = new Date(d + 'T12:00:00Z').getUTCDay(); g[d] = 10; f[d] = 110 + w; } const q = calc({G:g, F:f, N}, T); A.ok(q.igual); }
/* dia não lido e dia parado ficam fora, não viram zero */
r = calc({G, F, N, falta:['2026-12-27']}, T); A.equal(r.w[0].n, 7); A.equal(r.w[0].l, 100);
const G2 = {...G}, F2 = {...F}; for (let k = 2; k <= 8; k++){ delete G2[add(T, -k)]; delete F2[add(T, -k)]; } r = calc({G:G2, F:F2, N}, T); A.ok(r.w.every(q => q.n === 7));
/* oferta nova: avisa em vez de inventar */
const G3 = {}, F3 = {}; for (let k = 1; k <= 14; k++){ G3[add(T, -k)] = 5; F3[add(T, -k)] = 9; } r = calc({G:G3, F:F3, N:{}}, T); A.equal(r.ok, false); A.ok(r.n < 3); A.equal(calc({G:{}, F:{}, N:{}}, T).ok, false);
console.log('semana ok');
