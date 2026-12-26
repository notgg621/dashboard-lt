/* venda à mão sem nome nunca é retirada pela venda de outra cliente (26/12) */
const fs = require('fs'), path = require('path'), assert = require('assert');
const s = fs.readFileSync(path.join(__dirname, '..', 'criativos.js'), 'utf8');
const linha = n => s.match(new RegExp(`^const ${n} = .*$`, 'm'))[0];
const rec = s.match(/^function reconcile\(\)\{[\s\S]*?\n\}/m)[0];
const roda = SALES => { const del = []; const r = new Function('SALES', 'del', `const S = {offers:[{id:'cro'}]}, MCK = '', jset = () => {}, jget = () => null, herdaLink = () => {}, manDel = id => del.push(id), setTimeout = () => {}, window = {}, saleOffer = () => S.offers[0], offerForSale = saleOffer;
${['firstName', 'manName', 'ult8', 'manFits', 'manSameOffer', 'manTalvez'].map(linha).join('\n')}\n${rec}\nreturn {n:reconcile(), talvez:Object.values(SALES).filter(m => m.o === 'manual').map(m => manTalvez(m)?.id || '')};`)(SALES, del); return {...r, del, fica:Object.keys(SALES), total:Object.values(SALES).reduce((a, x) => a + x.v, 0)}; };
const man = x => ({id:'m', o:'manual', v:30, d:'2026-12-26', at:'2026-12-26T12:50:00-03:00', nm:'Venda manual', of:'cro', ex:['velha'], ...x});
const api = x => ({id:'a', o:'api', v:30, d:'2026-12-26', at:'2026-12-26T16:25:00-03:00', nm:'Vera Lima', ln:'5541999990001', ...x});
const caso = (m, a) => roda({m:man(m), a:api(a)});
/* o caso real: duas pessoas, mesmo valor */
let r = caso(); assert.deepEqual([r.n, r.total, r.talvez], [0, 60, ['a']], 'as duas contam e a manual fica marcada');
for (const nm of ['', 'Lançamento manual']){ r = caso({nm}); assert.deepEqual([r.n, r.talvez], [0, ['a']], 'sem nome: ' + nm); }
r = caso({ex:undefined}); assert.equal(r.n, 0);
/* com ligação de verdade continua juntando */
assert.deepEqual(caso({nm:'Vera'}).fica, ['a'], 'mesmo primeiro nome'); assert.deepEqual(caso({nm:'', ln:'41999990001'}).fica, ['a'], 'mesmo telefone');
assert.deepEqual(caso({nm:'Cida', ln:'41999990001'}).fica, ['a'], 'mesmo telefone, outro nome');
/* sem ligação, nunca */
assert.equal(caso({nm:'Semcomprovante banco 1'}).n, 0); assert.equal(caso({nm:'Vera', ln:'11988880002'}).n, 0, 'xará com outro telefone');
assert.equal(caso({nm:'', ln:'41999990001'}, {ln:''}).n, 0, 'telefone só na manual não prova');
/* só marca quando faz sentido */
assert.deepEqual(caso({}, {v:25}).talvez, ['']); assert.deepEqual(caso({}, {id:'velha'}).talvez, [''], 'a que já existia não é a mesma'); assert.deepEqual(caso({}, {at:'2026-12-27T09:00:00-03:00'}).talvez, ['']); assert.deepEqual(caso({nm:'Benedita'}).talvez, ['']);
console.log('ok: venda à mão sem nome fica, e só junta com nome ou telefone');
