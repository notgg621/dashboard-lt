/* node qa/filtros.test.js: cada oferta lembra os próprios filtros, sem levar o de uma para a outra */
const fs = require('fs'), path = require('path'), assert = require('assert');
const s = fs.readFileSync(path.join(__dirname, '..', 'criativos.js'), 'utf8').replace(/\r\n/g, '\n');
const cod = s.match(/^const FLIMPO = .*/m)[0] + '\n' + s.match(/^function filtroDaOferta\(\)\{[\s\S]*?\n\}/m)[0], saveC = s.match(/^const saveC = .*/m)[0];
const LS = {};
const abre = (S, C) => new Function('S', 'C', 'LS', "let LVV = 0; const CK = 'k', jset = (k, v) => { LS[k] = JSON.stringify(v); };\n" + saveC + '\n' + cod + '\nreturn filtroDaOferta;')(S, C, LS);
const S = {ui:{offer:'cro'}, offers:[{id:'cro'}, {id:'ami'}]}, C = {account:['c2'], status:'active', product:'Biblioteca', q:'170', adjust:true}; let vai = abre(S, C);
const f = c => [c.account, c.status, c.product, c.tagF || '', c.q || ''];
vai(); assert.deepEqual(f(C), [['c2'], 'active', 'Biblioteca', '', '170'], 'o filtro de hoje fica na oferta aberta');
S.ui.offer = 'ami'; vai(); assert.deepEqual(f(C), ['all', 'all', '', '', ''], 'a outra abre limpa'); assert.equal(C.adjust, true, 'ajuste não é filtro');
C.status = 'paused'; C.tagF = 'Pausar'; C.q = 'capi'; vai(); S.ui.offer = 'all'; vai(); assert.deepEqual(f(C), ['all', 'all', '', '', '']); C.status = 'active';
S.ui.offer = 'cro'; vai(); assert.deepEqual(f(C), [['c2'], 'active', 'Biblioteca', '', '170']); S.ui.offer = 'ami'; vai(); assert.deepEqual(f(C), ['all', 'paused', '', 'Pausar', 'capi']); S.ui.offer = 'all'; vai(); assert.equal(C.status, 'active');
/* recarregou a página: continua tudo, menos a busca */
S.ui.offer = 'ami'; vai(); const N = JSON.parse(LS.k); vai = abre(S, N); vai(); assert.deepEqual(f(N), ['all', 'paused', '', 'Pausar', '']); S.ui.offer = 'cro'; vai(); assert.deepEqual(f(N), [['c2'], 'active', 'Biblioteca', '', '']);
/* oferta excluída não deixa lixo */
S.offers.pop(); S.ui.offer = 'all'; vai(); assert.ok(!N.fOf.ami && N.fOf.cro);
assert(/^const render = \(\) => \{ filtroDaOferta\(\);/m.test(s), 'troca antes de desenhar');
console.log('filtros ok');
