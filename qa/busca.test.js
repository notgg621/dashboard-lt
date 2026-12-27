/* a busca por nome vale só com a página aberta: não é gravada, e texto antigo já gravado é descartado ao abrir */
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'criativos.js'), 'utf8');
const linha = src.split('\n').find(l => l.startsWith('const saveC ='));
const LS = {}, C = {q:'170', status:'active', links:{sale:{a:1}}};
new Function('C', 'LS', 'var LVV = 0; const guardaFiltro = () => {}, CK = "k", jset = (k, v) => { LS[k] = JSON.stringify(v); };' + linha + 'saveC();')(C, LS);
const g = JSON.parse(LS.k);
assert(!('q' in g), 'a busca não é gravada');
assert.deepStrictEqual(g, {status:'active', links:{sale:{a:1}}}, 'o resto continua gravado inteiro');
assert.strictEqual(C.q, '170', 'a busca segue valendo na tela');
assert(/let C = merge\(DEF\(\), jget\(CK\) \|\| \{\}\);\n(?:delete C\.\w+; )*delete C\.q;/.test(src), 'texto antigo gravado é descartado ao abrir');
assert(!/setTimeout\(\(\) => \{ C\.q =/.test(src), 'apagar vale na hora, sem esperar o desenho');
console.log('busca ok');
