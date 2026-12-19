/* node qa/clientes.test.js — lista de Clientes: junta a pessoa, filtra e mede quem voltou. Dados inventados. */
const assert = require('assert'), K = require('../clientes.js');
const v = (ln, d, val, pr = 'Biblioteca - Contribuição Pix', nm = 'ANA Lima', h = '10') => ({ln, d, at:d + 'T' + h + ':00:00-03:00', v:val, pr, nm, cr:'ctv 1', of:''});
/* com e sem o 9 é a mesma pessoa; DDD diferente ou país diferente, não */
assert.equal(K.chave('5541991234567'), K.chave('554191234567')); assert.equal(K.chave('41991234567'), K.chave('5541991234567'));
assert.notEqual(K.chave('5541991234567'), K.chave('5511991234567')); assert.equal(K.chave('41791234567'), '41791234567', 'Suíça não vira DDD 41'); assert.equal(K.chave(''), '');
const V = [v('5541991234567', '2026-11-01', 20), v('554191234567', '2026-11-01', 10), v('5511988887777', '2026-11-20', 25, 'Biblioteca', 'Bia'), v('5511988887777', '2026-12-10', 15, 'Papai Noel', 'Bia'), v('5521977776666', '2026-12-18', 30, 'Biblioteca', 'Cida'), v('', '2026-11-01', 99)];
const B = K.monta(V, '2026-12-19');
assert.equal(B.L.length, 3); assert.equal(B.sem, 1); assert.equal(B.voltou, 1, 'duas compras no mesmo dia não é voltar');
const ana = B.L.find(c => c.nm === 'ANA Lima'); assert.equal(ana.v, 30); assert.equal(ana.n, 2); assert.equal(ana.vezes, 1); assert.equal(ana.par, 48); assert.deepEqual(ana.prs, ['Biblioteca']);
assert.equal(Math.round(B.L.reduce((a, c) => a + c.v, 0)), 100, 'nenhum real a mais ou a menos');
const f = {par:7, nao:'', q:'', ord:'v', ver:false}, agora = Date.parse('2026-12-19T12:00:00-03:00'), nomes = (x, r = []) => K.filtra(B.L, {...f, ...x}, r, agora).map(c => c.nm).join();
assert.equal(nomes({}), 'Bia,ANA Lima'); assert.equal(nomes({par:14}), 'ANA Lima'); assert.equal(nomes({nao:'Papai Noel'}), 'ANA Lima'); assert.equal(nomes({q:'99123'}), ''); assert.equal(nomes({q:'bia'}), 'Bia'); assert.equal(nomes({ord:'par'}), 'Bia,ANA Lima');
/* chamada há menos de 15 dias some da lista; depois volta */
const r = (id, d, p) => ({id, at:Date.parse(d + 'T12:00:00-03:00'), d, p});
assert.equal(nomes({}, [r('a', '2026-12-10', [ana.k])]), 'Bia'); assert.equal(nomes({ver:true}, [r('a', '2026-12-10', [ana.k])]), 'Bia,ANA Lima'); assert.equal(nomes({}, [r('a', '2026-12-01', [ana.k])]), 'Bia,ANA Lima');
/* voltou = comprou até 7 dias depois; venda conta uma vez, na última rodada; antes da chamada não conta */
const bia = K.chave('5511988887777'), res = K.resultado([r('a', '2026-12-05', [bia, ana.k]), r('b', '2026-12-08', [bia]), r('c', '2026-12-11', [bia]), r('d', '2026-11-25', [bia])], V);
assert.deepEqual(res.map(x => [x.id, x.n, x.vol, x.v]), [['a', 2, 0, 0], ['b', 1, 1, 15], ['c', 1, 0, 0], ['d', 1, 0, 0]]);
/* número salvo sem o 55 sai completo; o de fora fica como veio */
assert.equal(K.monta([v('41991234567', '2026-11-01', 5)], '2026-12-19').L[0].tel, '5541991234567'); assert.equal(K.monta([v('41791234567', '2026-11-01', 5)], '2026-12-19').L[0].tel, '41791234567');
/* planilha: uma linha por cliente e nome que começa com = não vira fórmula */
const csv = K.planilha([{...ana, nm:'=SOMA(1)'}]); assert.equal(csv.split('\r\n').length, 2); assert(csv.includes('"\'=SOMA(1)"')); assert(csv.includes('"30,00"') && csv.includes('"01/11/2026"')); assert.equal(K.primeiro('ANA CRISTINA'), 'Ana');
console.log('ok: clientes');
