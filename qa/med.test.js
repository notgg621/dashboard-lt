/* devolução do banco (MED): desconta dinheiro em todas as contas e não mexe na contagem de vendas (29/12) */
const fs = require('fs'), path = require('path'), assert = require('assert');
const s = fs.readFileSync(path.join(__dirname, '..', 'criativos.js'), 'utf8').replace(/\r\n/g, '\n');
const medDe = new Function('S', s.match(/^const medDe = .*$/m)[0] + '\nreturn medDe;')({med:[{d:'2026-12-29', v:30, of:'a'}, {d:'2026-12-28', v:10, of:'b'}]});
const soma = l => l.reduce((n, m) => n + m.v, 0);
assert.equal(soma(medDe('2026-12-29', '2026-12-29', 'a')), 30); assert.equal(soma(medDe('2026-12-29', '2026-12-29', 'b')), 0, 'nunca atravessa oferta');
assert.equal(soma(medDe('', '~')), 40); assert.equal(new Function('S', s.match(/^const medDe = .*$/m)[0] + '\nreturn medDe("", "~").length;')({}), 0, 'sem devolução');
/* o dia da oferta de verdade: 105 em 5 vendas, menos 30 */
const corpo = s.match(/^function liveDaysOf\(offerId\)\{[\s\S]*?\n\}/m)[0];
const by = new Function('medDe', `const S = {offers:[{id:'a'}]}, PEND = {id:'x'}, C = {excludedProducts:[]}, DATA = {rows:[]}, accSetOf = () => new Set(['c']), isMain = () => true, iofF = () => 1, rowMine = () => true, saleMine = () => true, SALES = {}; [30,20,15,30,10].forEach((v, i) => { SALES[i] = {d:'2026-12-29', v, pr:''}; });
${corpo}
return liveDaysOf('a');`)(medDe);
assert.equal(by['2026-12-29'].fat, 75);
for (const f of ['liveDaysOf', 'compute', 'totais', 'hourly', 'isolamento']){ const m = s.match(new RegExp('^(?:async )?function ' + f + '\\([\\s\\S]*?\\n\\}', 'm')); assert.ok(m && m[0].includes('medDe('), f + ' desconta a devolução'); }
console.log('ok: devolução desconta o dinheiro e não conta como venda');
