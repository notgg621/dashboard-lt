/* Troca de período instantânea: nada que obrigue o navegador a reler a página inteira */
const assert = require('assert'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
for (const f of fs.readdirSync(R).filter(f => /\.(css|html)$/.test(f))) assert(!/:has\(/.test(fs.readFileSync(path.join(R, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')), ':has() no estilo de ' + f);
const w = fs.readFileSync(path.join(R, 'wg.js'), 'utf8'), r = fs.readFileSync(path.join(R, 'resumo.js'), 'utf8');
assert(/b\.__h === h\) return null/.test(w), 'widget igual não é redesenhada'); assert(/mede\(L\)/.test(w), 'mede todas de uma vez'); assert(/function fitAll/.test(r)); assert(/estados\.js/.test(fs.readFileSync(path.join(R, 'index.html'), 'utf8')));
console.log('veloz2 ok');
