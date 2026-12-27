/* metas do topo: total de sempre, lucro só a partir do primeiro gasto, lançamento manual no lugar do automático, meta e cor por barra */
const fs = require('fs'), path = require('path'), assert = require('assert'); const ler = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
require('../premios.js'); const {arruma, curto, leMeta, tempo, soma, cores} = globalThis.PR;
const menos = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') - n * 864e5).toISOString().slice(0, 10), perto = (a, b, m) => assert(Math.abs(a - b) < .005, `${m || ''} ${a} ≠ ${b}`);
/* total e lucro */
let o = soma({'2026-10-02':50, '2026-12-26':100, '2026-12-27':40}, {'2026-08-12':300, '2026-10-02':80, '2026-12-26':250, '2026-12-27':90, '2026-12-28':999}, '2026-12-27', menos);
assert.strictEqual(o.fat, 720, 'faturamento soma tudo até hoje, amanhã não'); assert.strictEqual(o.lu, 230, 'venda antes do primeiro gasto não vira lucro'); assert.strictEqual(o.ini, '2026-10-02'); assert.strictEqual(o.de, '2026-08-12');
assert.strictEqual(o.hf, 90); assert.strictEqual(o.hl, 50); perto(o.rf, 250 / 30, 'ritmo sem o dia de hoje'); perto(o.rl, 150 / 30);
/* número curto nunca arredonda para cima */
assert.strictEqual(curto(30849), 'R$ 30,8K'); assert.strictEqual(curto(99999), 'R$ 99,9K'); assert.strictEqual(curto(999999), 'R$ 999,9K'); assert.strictEqual(curto(1e6), 'R$ 1M'); assert.strictEqual(curto(1250000), 'R$ 1,25M'); assert.strictEqual(curto(-1500), '−R$ 1,5K'); assert.strictEqual(curto(350.9), 'R$ 350');
/* meta escrita do jeito dele */
for (const [t, v] of [['1.000.000', 1e6], ['150000', 150000], ['150 mil', 150000], ['150k', 150000], ['1,5 mi', 1.5e6], ['R$ 2M', 2e6], ['1.5m', 1.5e6], ['250.000,00', 250000], ['', 0], ['abc', 0], ['-5', 0], ['0', 0], ['9999999999999', 0]]) assert.strictEqual(leMeta(t), v, t);
/* meta e cor: uma por barra, dado estragado volta ao padrão, verde só no lucro */
assert.deepStrictEqual(arruma(null), {f:{m:1e6, c:'azul'}, l:{m:1e5, c:'verde'}}); assert.deepStrictEqual(arruma({f:{m:5e5, c:'lilas'}, l:{m:'x', c:'nada'}}), {f:{m:5e5, c:'lilas'}, l:{m:1e5, c:'verde'}});
assert(!cores('f').includes('verde') && cores('l').includes('verde')); assert.strictEqual(arruma({f:{c:'verde'}}).f.c, 'azul');
assert.strictEqual(tempo(1), '1 dia'); assert.strictEqual(tempo(400), '1 ano e 1 mês'); assert.strictEqual(tempo(0), ''); assert.strictEqual(tempo(9999), '');
/* a conta de verdade (totais), com dados de mentira */
const src = ler('criativos.js'), i = src.indexOf('function totais(){'), cod = src.slice(i, src.indexOf('\n}\n', i) + 2);
const monta = (rows, th, sales, entries, parcial = () => false) => new Function('DATA', 'TH', 'SALES', 'S', 'PR', 'isPartial', 'menos', `const window = {PR}, C = {accounts:[], excludedProducts:['fora']}, SEC = {tokens:{}}, tToday = () => '2026-12-27', iofF = () => 1, rateFor = () => 5, accSetOf = o => new Set([o.acc]), isMain = o => o.id === 'x', rowMine = (x, o, a) => x.of ? x.of === o.id : a.has(x.acc), saleMine = (s, o) => s.of === o.id, addDays = (d, n) => menos(d, -n); let thKey = '2026-12-27|2026-12-20|2026-12-27|'; const leTotais = async () => { throw new Error('releu à toa'); };\n${cod}\nreturn totais();`)
  ({fr:{start:'2026-12-20', end:'2026-12-27'}, rows, at:1}, {rows:th, falta:0}, Object.fromEntries(sales.map((s, n) => [n, s])), {offers:[{id:'x', acc:'a'}, {id:'y', acc:'b'}], entries}, globalThis.PR, parcial, menos);
const g = (d, sp, acc = 'a', cur = 'USD') => ({d, sp, acc, cur}), v = (d, n, of = 'x', pr = '') => ({d, v:n, of, pr});
let t = monta([g('2026-12-21', 10), g('2026-12-27', 2)], [g('2026-11-05', 20), g('2026-12-21', 999)], [v('2026-11-05', 300), v('2026-12-21', 100), v('2026-12-27', 40), v('2026-12-21', 77, 'x', 'fora')], []);
assert.strictEqual(t.fat, 440, 'produto tirado não conta'); assert.strictEqual(t.inv, 160, 'dólar vira real e o dia carregado não conta duas vezes');
t = monta([], [g('2026-11-05', 20), g('2026-11-05', 4, 'b')], [v('2026-11-05', 300), v('2026-11-05', 50, 'y')], [{offerId:'x', date:'2026-11-05', inv:90, fat:310}]);
assert.strictEqual(t.fat, 360, 'lançado no lugar do automático, só naquela oferta'); assert.strictEqual(t.inv, 110);
t = monta([], [g('2026-11-05', 20)], [v('2026-11-05', 300)], [{offerId:'x', date:'2026-11-05', inv:90, fat:310}], () => true); assert.strictEqual(t.fat, 310); assert.strictEqual(t.inv, 100, 'lançamento parcial: vale o maior');
assert(!/fetch\(/.test(ler('premios.js')), 'as barras não chamam serviço nenhum'); assert(/totais\(\)\{ return totais\(\); \}/.test(src)); assert(/window\.PR\?\.pinta/.test(ler('index.html'))); console.log('premios ok');
