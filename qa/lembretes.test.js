/* lembretes: nada some por engano, texto dele não vira código e entram no backup e na cópia diária */
const fs = require('fs'), path = require('path'), assert = require('assert'); const ler = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
require('../lembretes.js'); const {arruma, abertos, prontos} = globalThis.LB;
let x = arruma({l:[{id:'a', t:' Velho ', d:'x', at:1}, {id:'b', t:'Novo', at:9}, {id:'c', t:'Feito', at:5, ok:7}, {id:'d', t:'   '}, null], r:{t:'meio', d:''}});
assert.deepStrictEqual(abertos(x).map(i => i.t), ['Novo', 'Velho'], 'o mais novo em cima, título limpo');
assert.deepStrictEqual(prontos(x).map(i => i.id), ['c']); assert.strictEqual(x.r.t, 'meio', 'o que ele deixou no meio continua');
assert.deepStrictEqual(arruma(arruma(x)), arruma(x), 'arrumar duas vezes não muda');
for (const ruim of [null, 1, {}, {l:'x'}]) assert.deepStrictEqual(arruma(ruim).l, [], 'dado estragado não quebra');
x = arruma({l:[...Array(200)].map((_, i) => ({id:'p' + i, t:'t', at:i})).concat([...Array(50)].map((_, i) => ({id:'f' + i, t:'t', at:i, ok:i + 1})))});
assert.strictEqual(abertos(x).length, 200, 'pendente nunca é cortado'); assert.strictEqual(prontos(x).length, 30, 'só os feitos têm limite'); assert.strictEqual(prontos(x)[0].id, 'f49', 'ficam os últimos feitos');
const src = ler('lembretes.js'), idx = ler('index.html');
assert(/<b>\$\{e\(i\.t\)\}<\/b>/.test(src) && /<p>\$\{e\(i\.d\)\}<\/p>/.test(src), 'título e descrição entram como texto');
assert(/const CPK = \[[^\]]*painel-lembretes-v1/.test(ler('criativos.js')), 'entram na cópia diária');
assert(/lembretes: ?window\.LB/.test(idx) && /const \{criativos, lembretes, \.\.\.rest\}/.test(idx), 'entram no backup e não sujam os dados das ofertas');
assert(!/fetch\(/.test(src), 'não falam com nenhum serviço'); console.log('lembretes ok');
