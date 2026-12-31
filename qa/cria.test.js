/* Tela de Criativos: ordem da lista e passo mais fraco */
const fs = require('fs'), path = require('path'), assert = require('assert');
const s = fs.readFileSync(path.join(__dirname, '..', 'criativos.js'), 'utf8');
const F = new Function('ok', 'P', 'const parseISO=d=>new Date(d+"T12:00"),addDays=(d,n)=>{const x=new Date(d+"T12:00Z");x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};' + s.match(/const xcTipo.*/)[0] + s.match(/function xcPlacar[\s\S]*?\r?\n\}/)[0] + s.match(/const xcSeg .*/)[0] + s.match(/function xcSafras[\s\S]*?\r?\n\}/)[0] + s.match(/function xcOrdem[\s\S]*?\r?\n\}/)[0] + s.match(/function xcPassos[\s\S]*?\r?\n\}/)[0] + s.match(/function xcPior.*/)[0] + ';return {xcOrdem, xcPassos, xcPior, xcTipo, xcPlacar, xcSafras};')(Number.isFinite, String);
const r = (name, cpv) => ({name, m:{cpv}}), L = [r('ctv 10', null), r('ctv 9', 8), r('ctv 41', 3)];
assert.deepEqual(F.xcOrdem(L, 'cpv', 1).map(x => x.name), ['ctv 41', 'ctv 9', 'ctv 10']); assert.deepEqual(F.xcOrdem(L, 'cpv', -1).map(x => x.name), ['ctv 9', 'ctv 41', 'ctv 10'], 'sem número fica por último');
assert.deepEqual(F.xcOrdem(L, 'name', 1).map(x => x.name), ['ctv 9', 'ctv 10', 'ctv 41']);
const m = (im, hook, ctr, cl, cv, sn) => ({im, hook, hold:.12, ctr, cl, cv, sn, lpv:0}), bom = F.xcPassos(m(9000, .45, .014, 126, 70, 10));
assert.equal(F.xcPior(F.xcPassos(m(2000, .43, .007, 14, 8, 0)), bom), 2, 'clique é o fraco');
assert.equal(F.xcPior(F.xcPassos(m(300, .1, .001, 1, 1, 0)), bom), -1, 'pouca amostra não aponta nada');
assert.equal(F.xcPior(F.xcPassos(m(5000, .44, .014, 70, 40, 1)), bom), 4, 'conversa que não vira venda');
assert.equal(F.xcPior(F.xcPassos(m(5000, .44, .013, 70, 40, 6)), bom), -1, 'perto da régua não aponta');
assert.equal(F.xcPassos({im:1, lpv:50, cl:60, sn:2}).length, 5); 
const k = (sp, sn, lu, ini, dias) => ({m:{sp, sn, lu}, x:{ini, dias}}), O = [k(900, 60, 700, '2026-12-21', 40), k(100, 5, 50, '2026-12-27', 9), k(80, 0, -80, '2026-12-22', 5), k(40, 2, -10, '2026-12-28', 4), k(1.3, 1, 28, '2026-12-28', 1), k(10, 0, -10, '2026-12-29', 1)];
assert.deepEqual(O.map(r => F.xcTipo(r.m)), ['certo', 'certo', 'nao', 'nao', 'pouco', 'pouco'], '1 venda com R$ 1 gasto não conta como acerto');
const p = F.xcPlacar(O); assert.equal(p.n, 4); assert.equal(p.taxa, .5); assert.equal(p.ganho, 750); assert.equal(p.perda, 100); assert.equal(p.achar, 50); assert.equal(p.dura, 40);
const G = F.xcSafras(O); assert.deepEqual(G.map(g => [g.k, g.L.length, g.certo, g.nao, g.pouco]), [['2026-12-21', 3, 2, 1, 0], ['2026-12-28', 3, 0, 1, 2]], 'semana de segunda a domingo');
assert.deepEqual(F.xcOrdem(O, 'ini', -1).map(r => r.x.ini)[0], '2026-12-29'); assert.equal(F.xcPlacar([]).taxa, null); assert.equal(F.xcTipo({sp:21, sn:0, lu:-21}), 'nao', 'cortado com R$ 21 não deu certo'); assert(/if \(LVM\) return LVM;/.test(s)); console.log('ok cria');
