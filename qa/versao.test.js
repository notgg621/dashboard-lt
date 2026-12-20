/* node qa/versao.test.js — recarga automática: só com versão nova de verdade, e todo arquivo do index no formato que ela lê. */
const assert = require('assert'), fs = require('fs'), path = require('path'); require('../versao.js');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), {lista, mudou, marca} = globalThis.VERSAO, a = lista(html);
assert(Object.keys(a).length >= 12, 'achou os arquivos'); assert(a['criativos.js'] && a['versao.js'] && a['criativos.css']);
assert.equal(mudou(a, lista(html)), false, 'mesma versão não recarrega');
assert.equal(mudou(a, {...a, 'criativos.js':'9'}), true, 'arquivo com número novo'); assert.equal(mudou(a, {...a, 'novo.js':'1'}), true, 'arquivo novo');
assert.equal(mudou({...a, 'extra.js':'1'}, a), false, 'script a mais na página não conta');
assert.equal(mudou(a, {}), false, 'fora do ar não recarrega'); assert.equal(mudou(a, lista('<html>erro</html>')), false, 'página de erro não recarrega');
assert.equal(marca(a), marca(Object.fromEntries(Object.entries(a).reverse())));
assert(!/VERSAO/.test(html), 'o clique em Atualizar nunca recarrega a página');
const src = fs.readFileSync(path.join(__dirname, '..', 'versao.js'), 'utf8'); assert.equal(src.split('location.reload').length, 2);
assert(/if \(!document\.hidden \|\| ocupado\(\)\) return false;\s+sessionStorage/.test(src), 'só recarrega com a aba escondida');
assert(/guarda\(\)\{ saveC\(\); \}/.test(fs.readFileSync(path.join(__dirname, '..', 'criativos.js'), 'utf8')), 'guarda a tela desta aba antes de trocar');
console.log('ok: versão nova');
