/* node qa/criativo.test.js — anúncio do contato: só números; o texto {source_id} da Leona não conta. */
const assert = require('assert');
const s = require('fs').readFileSync(require('path').join(__dirname, '..', 'criativos.js'), 'utf8');
const leadAds = eval(s.match(/const leadAds = (.*);\r?\n/)[1]);
assert.deepEqual(leadAds({u:'{source_id}', a:'{source_id}', s:'120251040438410620'}), ['120251040438410620']);
assert.deepEqual(leadAds({u:'52590592321756', a:null, s:undefined}), ['52590592321756']);
assert.deepEqual(leadAds({u:'{source_id}', a:'{source_id}', s:null}), []);
assert.deepEqual(leadAds({none:1}), []); assert.deepEqual(leadAds(null), []);
const nomes = [...s.matchAll(/^(?:async )?function (\w+)/gm)].map(m => m[1]), rep = nomes.filter((n, i) => nomes.indexOf(n) !== i);
assert.deepEqual(rep, [], 'função com nome repetido: ' + rep); /* foi o que parou o vínculo por horário em 09/12 */
console.log('ok: criativo do contato');
