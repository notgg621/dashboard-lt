/* Tela de Criativos: ordem da lista e passo mais fraco */
const fs = require('fs'), path = require('path'), assert = require('assert');
const s = fs.readFileSync(path.join(__dirname, '..', 'criativos.js'), 'utf8');
const F = new Function('ok', 'P', s.match(/function xcOrdem[\s\S]*?\r?\n\}/)[0] + s.match(/function xcPassos[\s\S]*?\r?\n\}/)[0] + s.match(/function xcPior.*/)[0] + ';return {xcOrdem, xcPassos, xcPior};')(Number.isFinite, String);
const r = (name, cpv) => ({name, m:{cpv}}), L = [r('ctv 10', null), r('ctv 9', 8), r('ctv 41', 3)];
assert.deepEqual(F.xcOrdem(L, 'cpv', 1).map(x => x.name), ['ctv 41', 'ctv 9', 'ctv 10']); assert.deepEqual(F.xcOrdem(L, 'cpv', -1).map(x => x.name), ['ctv 9', 'ctv 41', 'ctv 10'], 'sem número fica por último');
assert.deepEqual(F.xcOrdem(L, 'name', 1).map(x => x.name), ['ctv 9', 'ctv 10', 'ctv 41']);
const m = (im, hook, ctr, cl, cv, sn) => ({im, hook, hold:.12, ctr, cl, cv, sn, lpv:0}), bom = F.xcPassos(m(9000, .45, .014, 126, 70, 10));
assert.equal(F.xcPior(F.xcPassos(m(2000, .43, .007, 14, 8, 0)), bom), 2, 'clique é o fraco');
assert.equal(F.xcPior(F.xcPassos(m(300, .1, .001, 1, 1, 0)), bom), -1, 'pouca amostra não aponta nada');
assert.equal(F.xcPior(F.xcPassos(m(5000, .44, .014, 70, 40, 1)), bom), 4, 'conversa que não vira venda');
assert.equal(F.xcPior(F.xcPassos(m(5000, .44, .013, 70, 40, 6)), bom), -1, 'perto da régua não aponta');
assert.equal(F.xcPassos({im:1, lpv:50, cl:60, sn:2}).length, 5); console.log('ok cria');
