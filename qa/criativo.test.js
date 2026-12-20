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
/* venda de página: ID do anúncio no link (C2 $new usa 14 dígitos; a venda do Mapa de 11/12 ficou sem criativo com 15+) */
const utmAd = eval(s.match(/const utmAd = (.*);\r?\n/)[1]);
assert.equal(utmAd('ctv 8|52596220958556'), '52596220958556');
assert.equal(utmAd('ctv 3|120252690306820304'), '120252690306820304');
assert.equal(utmAd('ctv 8'), ''); assert.equal(utmAd('10/12'), ''); assert.equal(utmAd(''), '');
const ck = require('fs').readFileSync(require('path').join(__dirname, '..', 'api', 'cakto.js'), 'utf8');
const AD_RE = eval(ck.match(/const AD_RE = (.*);\r?\n/)[1]);
assert.equal(('ctv 8|52596220958556'.match(AD_RE) || [])[1], '52596220958556');
assert.ok(/pu:Math\.max\(av\(x\.actions,'omni_purchase'\)/.test(s), 'compras da Meta por anúncio');
assert.ok(/if \(w\.pu > w\.sn\) return \['observar'/.test(s), '"Cortar" nunca com compra da Meta');
assert.ok(/far = addDays\(tToday\(\), -30\)/.test(s) && /if \(porDica\(s\)\)\{[^\n]*\n    if \(s\.d < from\) continue;/.test(s), 'anúncio atrasado do contato: procura por 30 dias');
console.log('ok: criativo do contato e ID do anúncio no link');
