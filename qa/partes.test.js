/* Feed que ele monta: ordem, pares lado a lado e contas das partes novas */
const assert = require('assert'), fs = require('fs'), path = require('path'); require('../partes.js'); const F = FE, le = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
const s = L => L.map(([k, m]) => k + (m ? '*' : '')).join(' '), T = ['linha', 'rio', 'escada', 'bater', 'frase', 'testes', 'destaques', 'criativos', 'periodos', 'mes', 'sete', 'semana'];
/* layout salvo estragado nunca quebra nem repete parte */
assert.equal(s(F.limpa([['linha', 0], ['linha', 0], ['xxx', 1], 'mes', null].filter(Boolean), T)), 'linha mes'); assert.equal(s(F.limpa('lixo', T)), ''); assert.equal(s(F.limpa([['destaques', 1]], T)), 'destaques', 'metade sozinha vira inteira');
assert.equal(s(F.limpa([['linha', 1], ['criativos', 1], ['destaques', 1], ['mes', 1]], T)), 'linha criativos* destaques* mes', 'só as que cabem, de duas em duas');
const L = F.limpa(F.PADRAO, T); assert.equal(L.length, F.PADRAO.length);
/* mover: qualquer parte para qualquer lugar, sem perder nem repetir nenhuma */
for (const [k] of L) for (let i = 0; i <= L.length; i++){ const o = F.move(L, k, i); assert.equal(o.length, L.length); assert.equal(new Set(o.map(x => x[0])).size, L.length); assert.equal(o[Math.min(i, L.length - 1)][0], k); }
assert.equal(F.move(L, 'mes', null).length, L.length - 1, 'fora do feed'); assert.equal(F.move(L, 'escada', 0)[0][0], 'escada', 'de fora para dentro');
/* lado a lado: junta com a mais perto, desfaz, e ninguém entra no meio do par */
let q = F.lado(L, 'destaques'); assert.equal(s(q).slice(0, 27), 'linha destaques* criativos*'); assert.equal(s(F.lado(q, 'criativos')), s(L)); assert.equal(s(F.move(q, 'mes', 2)).split(' ').slice(0, 4).join(' '), 'linha destaques* criativos* mes');
assert.equal(s(F.move(q, 'destaques', 7)).includes('*'), false, 'saiu de perto, as duas voltam a ser inteiras'); assert.equal(s(F.move(q, 'criativos', 1)).split(' ').slice(0, 3).join(' '), 'linha criativos* destaques*', 'trocar de lado mantém o par');
q = F.lado(L, 'mes'); assert.equal(s(q).split(' ').slice(-3).join(' '), 'mes* semana* sete'); for (const [k] of L){ const o = F.lado(L, k); assert.equal(o.length, L.length); assert.equal(o.filter(x => x[1]).length % 2, 0); }
/* bolinhas nunca encostam */
const P = Array.from({length:180}, (_, i) => ({x:(i * 37) % 400, r:3 + i % 5})).sort((a, b) => a.x - b.x), y = F.colmeia(P); for (let i = 0; i < P.length; i++){ assert(y[i] >= P[i].r); for (let j = 0; j < i; j++) assert(Math.hypot(P[i].x - P[j].x, y[i] - y[j]) >= P[i].r + P[j].r, 'encostou'); }
/* gasto por hora, desde quando está no lucro e maior espera */
const H = Array(24).fill(0); H[8] = 10; H[9] = 10; H[10] = 30; assert.equal(F.gastoAte(H, 540, 600), 10); assert.equal(F.gastoAte(H, 570, 1440), 15); assert.equal(F.gastoAte(H, 630, 630), 50, 'hora de agora: tudo que já gastou até agora');
assert.equal(F.noLucro([{m:500, v:20}, {m:660, v:40}], H, 700), 660, 'voltou para o prejuízo no meio: conta a última vez'); assert.equal(F.noLucro([{m:500, v:20}], H, 700), null); assert.equal(F.noLucro([{m:500, v:90}], H, 700), 500);
assert.deepEqual(F.maiorPausa([{m:10}, {m:20}, {m:90}, {m:100}]), {a:20, b:90}); assert.equal(F.maiorPausa([{m:10}]), null);
/* escada e caminho do dinheiro sempre fecham com o topo, com ou sem venda sem criativo */
const C = Array.from({length:40}, (_, i) => { const sp = 5 + i, sv = i % 3 ? i * 2.5 : 0; return {key:'k' + i, l:'ctv ' + i, sp, sv, lu:sv - sp}; }), inv = C.reduce((a, c) => a + c.sp, 0), fat = C.reduce((a, c) => a + c.sv, 0) + 140, e = F.escada(C, fat - inv), r = F.rio(C, {inv, fat});
assert(Math.abs(e.reduce((a, b) => a + b.lu, 0) - (fat - inv)) < 1e-6); assert.equal(e.filter(b => b.k === '~s')[0].lu.toFixed(2), '140.00'); assert(e.length <= 19); assert(Math.abs(r.reduce((a, b) => a + b.sp, 0) - inv) < 1e-6 && Math.abs(r.reduce((a, b) => a + b.sv, 0) - fat) < 1e-6); assert.equal(r.length, 9);
assert.equal(F.escada([], 0).length, 0); assert.equal(F.rio([], {inv:0, fat:0}).length, 0);
/* testes de criativos: lote pelo dia da estreia, o atrasado volta para o lote do número dele, e a conta fecha */
{ const d = (sp, sv = 0, sn = 0, cv = 0) => ({sp, sv, sn, cv, im:100, cl:2}), c = (n, ini, days) => ({k:'ctv ' + n, l:'ctv ' + n, ini, inteira:true, days});
  const L = [202, 203, 204].map(n => c(n, '2026-12-23', {'2026-12-23':d(6), '2026-12-24':d(8, 40, 2), '2026-12-25':d(9)})).concat([212, 213, 215].map(n => c(n, '2026-12-24', {'2026-12-24':d(5)})), c(214, '2026-12-26', {'2026-12-26':d(7)}), {...c(9, '2026-12-24', {'2026-12-24':d(5)}), inteira:false}, c(230, '2026-12-26', {'2026-12-26':d(3)}));
  const T = F.lotes(L); assert.deepEqual(T.map(t => [t.ini, t.nm, t.C.length]), [['2026-12-26', 'ctv 230', 1], ['2026-12-24', '212 a 215', 4], ['2026-12-23', '202 a 204', 3]], 'dias seguidos não se misturam; 214 atrasado volta; sem histórico inteiro fica fora');
  const a = F.placar(T[2], 0), b = F.placar(T[2], 1), e = F.placar(T[2], 2); assert.deepEqual([a.n, a.vend, a.luc, a.sp, a.sv, a.sn], [3, 3, 3, 69, 120, 6]); assert.deepEqual([b.vend, b.sp, b.sv], [0, 18, 0], 'só o 1º dia'); assert.deepEqual([e.sp, e.sv], [42, 120]);
  assert(Math.abs(a.bom + a.ruim - a.lu) < 1e-9 && Math.abs(b.bom + b.ruim - b.lu) < 1e-9, 'lucro dos bons menos custo dos outros fecha com o lucro do lote'); assert.equal(a.C[0].prim, 2, 'primeira venda no 2º dia'); assert.equal(F.desde(c(1, '2026-12-20', {'2026-12-20':d(5), '2026-12-22':d(0, 20, 1)}), 0).sv, 20, 'venda depois de parado conta'); assert.equal(F.lotes([]).length, 0); }
/* ligação com a tela */
const h = le('index.html'), rs = le('resumo.js'); assert(h.indexOf('partes.js') < h.indexOf('resumo.js') && /partes\.css/.test(h) && /fn:'fee'/.test(h)); assert(/FE\.monta\(host\)/.test(rs) && /W\.group\(document\.getElementById\('feN'\)/.test(rs), 'números e gráfico fixos no topo'); assert(!/painel-grid-v1/.test(le('partes.js')), 'separado das widgets');
{ const t = require('fs').readFileSync(require('path').join(__dirname, '..', 'partes.js'), 'utf8'); require('assert')(/devol\(d, d\)/.test(t) && /devol\(ini, fim\)/.test(t), 'Linha do Dia desconta a devolução do banco'); require('assert')(/data-n="\$\{\[D\.a\.l/.test(t), 'valor do cabeçalho muda quando só o gasto muda'); }
console.log('partes ok');
