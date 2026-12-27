/* node qa/filtros.test.js: cada oferta lembra os próprios filtros, sem levar o de uma para a outra, nem entre abas abertas */
const fs = require('fs'), path = require('path'), assert = require('assert');
const s = fs.readFileSync(path.join(__dirname, '..', 'criativos.js'), 'utf8').replace(/\r\n/g, '\n');
const L = r => s.match(r)[0], cod = [L(/^const saveC = .*/m), L(/^const FLK = .*/m), L(/^const filtrosJa = .*/m), L(/^function guardaFiltro.*/m), L(/^function filtroDaOferta\(\)\{[\s\S]*?\n\}/m), L(/^const DA_ABA = .*/m)].join('\n');
const LS = {}, cp = x => JSON.parse(JSON.stringify(x));
/* uma aba: C próprio. grava() em qualquer aba leva o resto do C para as outras, como o navegador faz */
const abas = [], abre = offer => { const S = {ui:{offer}}, t = new Function('S', 'LS', 'C0', 'avisa', "let C = C0, LVV = 0; const CK = 'k', jget = k => LS[k] ? JSON.parse(LS[k]) : null, jset = (k, v) => { LS[k] = JSON.stringify(v); if (k === CK) avisa(LS[k]); return true; };\n" + cod + `
  return {S, muda(o){ Object.assign(C, o); if (!('q' in o)) saveC(); }, vai(o){ if (o) S.ui.offer = o; filtroDaOferta(); return [C.account, C.status, C.product, C.tagF || '', C.q || ''].join('/'); }, chega(v){ const n = JSON.parse(v); for (const k of DA_ABA) if (k in C) n[k] = C[k]; else delete n[k]; C = n; filtroDaOferta(); }};`)(S, LS, LS.k ? JSON.parse(LS.k) : {account:['c2'], status:'active', product:'Biblioteca', adjust:true}, v => abas.forEach(a => a !== t && a.chega(v))); abas.push(t); return t; };
let A = abre('cro'); assert.equal(A.vai(), 'c2/active/Biblioteca//', 'o filtro de hoje fica na oferta aberta');
A.muda({q:'170'}); assert.equal(A.vai('ami'), 'all/all///', 'a outra abre limpa');
A.muda({status:'paused', tagF:'Pausar'}); A.muda({q:'capi'}); assert.equal(A.vai('all'), 'all/all///'); A.muda({status:'active'});
assert.equal(A.vai('cro'), 'c2/active/Biblioteca//170'); assert.equal(A.vai('ami'), 'all/paused//Pausar/capi'); assert.equal(A.vai('all'), 'all/active///');
/* duas abas, cada uma numa oferta, gravando ao mesmo tempo (defeito pego no ar em 27/12) */
A.vai('cro'); const B = abre('ami'); assert.equal(B.vai(), 'all/paused//Pausar/', 'recarregou: tudo, menos a busca');
B.muda({status:'all', tagF:''}); assert.equal(A.vai(), 'c2/active/Biblioteca//170', 'a aba do crochê não mudou'); A.muda({product:''}); assert.equal(B.vai(), 'all/all///');
assert.equal(A.vai('ami'), 'all/all///capi'); assert.equal(B.vai('cro'), 'c2/active///'); assert.equal(A.vai('cro'), 'c2/active///170'); assert.equal(B.vai('all'), 'all/active///');
abas.length = 0; assert.equal(abre('cro').vai(), 'c2/active///');
assert(/^const render = \(\) => \{ filtroDaOferta\(\);/m.test(s), 'troca antes de desenhar');
console.log('filtros ok');
