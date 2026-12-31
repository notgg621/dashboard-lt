/* Melhor ROI: 1 venda com quase nenhum gasto nunca ganha */
const fs = require('fs'), path = require('path'), assert = require('assert');
const s = fs.readFileSync(path.join(__dirname, '..', 'criativos.js'), 'utf8'), f = new Function('ok', s.match(/function melhorRoi\(L\)\{[\s\S]*?\r?\n\}/)[0] + ';return melhorRoi;')(Number.isFinite);
const c = (n, sn, sp, sv) => ({n, m:{sn, sp, sv, roi:sp ? sv / sp : NaN}});
assert.equal(f([c('214', 1, 1.26, 30), c('41', 5, 33.38, 105), c('155', 3, 33.04, 99.9), c('x', 0, 20, 0)]).n, '41');
assert.equal(f([c('sorte', 3, 6, 90), c('grande', 60, 900, 1500), c('b', 20, 400, 500)]).n, 'grande'); /* período longo: 3 vendas baratas não bastam */
assert.equal(f([c('202', 16, 147, 305), c('179', 28, 300, 577), c('41', 51, 611, 1090), c('228', 4, 33, 75)]).n, '202');
assert.equal(f([c('214', 1, 1, 30)]), undefined); assert.equal(f([]), undefined);
console.log('ok melhor-roi');
