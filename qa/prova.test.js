/* node qa/prova.test.js — 20/12: a conferência linha por linha pega os erros que passaram calados. Dados inventados. */
const assert = require('assert'), fs = require('fs'), path = require('path'); require('../prova.js');
const s = fs.readFileSync(path.join(__dirname, '..', 'criativos.js'), 'utf8').replace(/\r\n/g, '\n'), P = globalThis.PROVA;
const base = () => ({gastos:[{cid:'1', sp:10.004}, {cid:'1', sp:5}, {cid:'2', sp:7}], vendas:[{v:20, cid:'1'}, {v:25, cid:'1'}, {v:30, cid:'2'}, {v:10}],
  linhas:{1:{nm:'A', sp:15, sn:2, sv:45}, 2:{nm:'B', sp:7, sn:1, sv:30}}, fora:{n:1, v:10}});
const com = f => { const b = base(); f(b); return P(b).map(e => e.t); };
assert.deepEqual(P(base()), [], 'tudo certo não acusa nada');
assert.deepEqual(com(b => { b.linhas[1].sn = 1; b.linhas[1].sv = 25; }), ['vendas', 'vendas da campanha'], 'o erro de 20/12: venda no total e fora da linha');
assert.deepEqual(com(b => { b.linhas[1].sn = 1; b.linhas[1].sv = 25; b.linhas[2].sn = 2; b.linhas[2].sv = 50; }), ['vendas da campanha', 'venda em campanha sem prova'], 'total fecha, mas a venda está na campanha errada');
assert.deepEqual(com(b => { b.linhas[2].sp = 3; b.linhas[1].sp = 19; }), ['gasto da campanha', 'gasto da campanha'], 'gasto trocado entre campanhas');
assert.deepEqual(com(b => { delete b.linhas[2]; }), ['gasto', 'vendas', 'gasto da campanha', 'vendas da campanha'], 'campanha sumiu da tela');
assert.deepEqual(com(b => { b.fora = {n:0, v:0}; }), ['vendas'], 'venda sem campanha que a tela não mostra');
assert.deepEqual(com(b => { b.vendas.push({v:20, cid:'1'}); b.linhas[1].sv = 65; b.linhas[1].sn = 3; }), [], 'venda nova nos dois lados');
/* linha da campanha: liga por ID, mesmo com o anúncio apagado na Meta */
const A = {a1:{cid:'77'}, a2:{}}, key = new Function('ADS', 'let CIDR = {a2:"77", a3:"88"};\n' + s.match(/const lvKey = [\s\S]*?\n  return .*/)[0] + '\nreturn lvKey;')(A);
assert.equal(key('camp', 'a1', 'c3', 'nome novo'), '77'); assert.equal(key('camp', 'a2', 'c3', 'nome velho'), '77', 'não parte a campanha em duas');
assert.equal(key('camp', 'a3', 'c3', 'nome velho'), '88', 'mesmo nome, outra campanha: não junta'); assert.equal(key('camp', 'a9', 'c3', 'x'), 'c3|x');
/* ligações na tela */
for (const t of ['if (!at.ad && inP) noAd.push(s);', 'prvT = setTimeout(provaTela', "sem campanha certa", "t:'Linha por linha'"]) assert.ok(s.includes(t), 'sumiu: ' + t);
assert.ok(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').includes('prova.js'));
console.log('prova: tudo certo');
