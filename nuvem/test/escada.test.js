import test from 'node:test';
import assert from 'node:assert/strict';
import { decide, rodada, acima, abaixo, PADRAO } from '../src/escada.js';
const T = 1.8e12, H = 3600e3, b = o => ({id:'1', orc:8, ativo:true, tipo:'diario', gastoHoje:5, g3:10, f3:25, v3:1, vHoje:1, vTotal:1, gTotal:10, gDesde:2, ultVenda:T - H, ultSubida:0, subidasHoje:0, mao:0, media:25, metaCompras3:0, gastoEm:T, vendaEm:T, orcDia:100, ...o});
const d = (o, h = 14, c) => decide(b(o), T, h, c);
test('degraus: 8, 20, 40, 60, 80, 100, 150, 200 e de 50 em 50', () => {
  let v = 8; const S = []; for (let i = 0; i < 10; i++) S.push(v = acima(v, 1)); assert.deepEqual(S, [20, 40, 60, 80, 100, 150, 200, 250, 300, 350]);
  const D = []; for (let i = 0; i < 11; i++) D.push(v = abaixo(v, 1)); assert.deepEqual(D, [300, 250, 200, 150, 100, 80, 60, 40, 20, 8, 8]);
  assert.equal(acima(30, 1), 40); assert.equal(abaixo(30, 1), 20); assert.equal(acima(225, 1), 250); assert.equal(abaixo(225, 1), 200); assert.equal(abaixo(250, 2), 150);
});
test('sobe um degrau por venda, com a régua de cada degrau', () => {
  assert.deepEqual([d({}).a, d({}).para], ['subir', 20]);
  assert.equal(d({orc:20}).a, 'nada'); assert.equal(d({orc:20, v3:2, f3:50, g3:30, vTotal:2}).para, 40);
  assert.equal(d({orc:30, v3:2, f3:50, g3:30}).para, 40, '30 usa a régua do 20');
  assert.equal(d({orc:40, v3:2, f3:90}).a, 'nada'); assert.equal(d({orc:40, v3:3, f3:90, g3:60}).para, 60);
  assert.equal(d({orc:60, v3:4, f3:200, g3:60}).a, 'nada'); assert.equal(d({orc:60, v3:5, f3:125, g3:85}).para, 80);
  assert.equal(d({orc:60, v3:5, f3:125, g3:95}).a, 'nada', 'ROI 1,31 não basta');
  assert.equal(d({vHoje:2, v3:2, f3:50}).para, 40, 'dia forte sobe 2');
});
test('não sobe: venda velha, cedo demais, 2 no dia, noite, teto', () => {
  assert.equal(d({ultSubida:T - H / 2}).a, 'nada'); assert.equal(d({ultSubida:T - 2 * H, ultVenda:T - H}).m, 'subiu há menos de 3 h');
  assert.equal(d({subidasHoje:2}).a, 'nada'); assert.equal(d({}, 20).a, 'nada'); assert.equal(d({}, 3).a, 'nada');
  assert.equal(d({orcDia:395}).m, 'chegou ao teto do dia'); assert.equal(d({orc:200, v3:9, f3:900, g3:300, gDesde:5}).m, 'chegou ao teto da campanha');
  assert.equal(d({vHoje:2, v3:2, f3:50, orcDia:385}).para, 20, 'não cabem 2 degraus: sobe 1');
});
test('na dúvida não faz nada', () => {
  for (const o of [{gastoEm:T - H}, {vendaEm:T - H}, {gastoEm:undefined}, {g3:NaN}, {v3:undefined}, {orc:null}, {tipo:'vitalicio'}, {ativo:false}, {mao:T - H}, {metaCompras3:undefined}]) assert.equal(d(o).a, 'nada', JSON.stringify(o));
  assert.equal(d({}, 14, {parar:true}).a, 'nada');
  assert.equal(d({vTotal:0, v3:0, f3:0, gTotal:90, ultVenda:0, gastoEm:T - H}).a, 'nada', 'nem protege com dado velho');
});
test('protege: pausa quem nunca vendeu, desce quem parou', () => {
  const z = {vTotal:0, v3:0, vHoje:0, f3:0, ultVenda:0};
  assert.equal(d({...z, gTotal:30}).a, 'nada'); assert.equal(d({...z, gTotal:38}).a, 'pausar');
  assert.equal(d({...z, gTotal:38, metaCompras3:1}).a, 'nada', 'Meta vê compra: não pausa');
  const s = d({orc:60, vHoje:0, gDesde:95, g3:120, f3:130, v3:5, vTotal:9}); assert.deepEqual([s.a, s.para], ['descer', 20]);
  const r = d({orc:40, g3:100, f3:70, v3:3, vTotal:5, gDesde:30}); assert.deepEqual([r.a, r.para], ['descer', 20]);
  assert.equal(d({orc:40, g3:100, f3:90, v3:3, vHoje:1, vTotal:5, gDesde:30}).a, 'nada', 'vendeu hoje com 0,9: segura');
  assert.equal(d({orc:8, g3:60, f3:25, vHoje:0, gDesde:5}).a, 'nada', 'no primeiro degrau não desce mais');
  assert.equal(d({orc:40, g3:100, f3:70, v3:3, vTotal:5, gDesde:30, ultDescida:T - H}).a, 'nada');
});
test('várias juntas nunca passam do teto do dia; a melhor sobe primeiro', () => {
  const L = Array.from({length:40}, (_, i) => b({id:String(i), f3:25 + i})), R = rodada(L, T, 14, {tetoDia:360});
  const fim = R.reduce((a, r) => a + r.para, 0); assert.ok(fim <= 360, String(fim)); assert.equal(R[0].id, '39'); assert.equal(R[0].a, 'subir'); assert.equal(R.at(-1).a, 'nada');
});
test('sorteio de 50 mil situações: nunca estoura teto, nunca sobe sem venda, nunca dá número quebrado', () => {
  let s = 7; const r = n => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648 * n; };
  for (let i = 0; i < 5e4; i++){ const orc = [8, 20, 30, 40, 60, 80, 100, 150, 200, 225][r(10) | 0], x = b({orc, g3:r(300), f3:r(500), v3:r(12) | 0, vHoje:r(8) | 0, vTotal:r(20) | 0, gTotal:r(400), gDesde:r(200), ultVenda:r(1) < .8 ? T - r(50) * H : 0, ultSubida:r(1) < .5 ? T - r(50) * H : 0, subidasHoje:r(4) | 0, orcDia:orc + r(400), metaCompras3:r(6) | 0}), o = decide(x, T, r(24) | 0);
    assert.ok(Number.isFinite(o.para) && o.m); if (o.a === 'subir') assert.ok(o.para > orc && o.para <= PADRAO.tetoCamp && x.orcDia - orc + o.para <= PADRAO.tetoDia + .02 && x.v3 >= 1 && x.ultVenda > x.ultSubida);
    if (o.a === 'descer') assert.ok(o.para < orc && o.para >= 8); if (o.a === 'pausar') assert.ok(!x.vTotal && x.metaCompras3 <= x.v3); }
});
