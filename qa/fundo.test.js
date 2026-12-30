/* node qa/fundo.test.js — fundos: todos em alta, texto sempre legível, escolha antiga não quebra. */
const assert = require('assert'); require('../bg.js'); const {FOTOS, CORES, EFEITOS, url, veu, arruma, card} = globalThis.FUNDO;
const ids = [...FOTOS, ...CORES].map(x => x.id); assert.equal(new Set(ids).size, ids.length, 'nome repetido'); assert.equal(FOTOS.length, 21);
const web = FOTOS.filter(f => f.g !== 'm'); assert(web.every(f => /^photo-[\w-]+$/.test(f.foto)), 'foto sem endereço');
for (const f of FOTOS.filter(f => f.g === 'm')) for (const e of [...Object.keys(EFEITOS), 'mini']) assert(require('fs').existsSync(require('path').join(__dirname, '..', f.foto + '-' + e + '.webp')), f.id + ' sem a versão ' + e); assert.equal(new Set(FOTOS.map(f => f.foto)).size, 21, 'foto repetida');
for (const f of FOTOS){
  if (f.g !== 'm') assert(/w=2560/.test(url(f, 'nitido')) && !/blur/.test(url(f, 'nitido')), 'nítido é em alta e sem desfoque');
  for (const ef in EFEITOS){ const v = veu(f, ef, 50); assert(f.m * (1 - v) <= .135, f.id + ' claro demais em ' + ef); assert(veu(f, ef, 0) < v && v < veu(f, ef, 100), 'a régua mexe para os dois lados'); }
  assert(f.p * (1 - veu(f, 'nitido', 50)) <= .245, f.id + ' com parte clara apagando número');
}
assert.equal(new Set(Object.keys(EFEITOS).map(e => url(FOTOS[0], e))).size, 4, 'cada efeito é diferente');
for (const id of ['sonoma','sequoia','yosemite','tahoe','bigsur','monterey','ventura','mojave','catalina','sierra','elcap','aurora','alpes','fiordes','horizonte','grafite','obsidiana','carvao','ardosia','meianoite']) assert(ids.includes(arruma({id, mode:'liquid', dim:64}).id), id);
assert.equal(arruma({id:'sierra', mode:'blur', dim:36}).id, 'pico'); assert.deepEqual(arruma(null), {id:'pico', ef:'nitido', regua:50, cards:true, cardE:0, cardB:14});
assert.deepEqual(arruma({v:2, id:'fuji', ef:'suave', regua:30, cards:false, cardE:40, cardB:0}), {id:'fuji', ef:'suave', regua:30, cards:false, cardE:40, cardB:0}); assert.deepEqual(arruma({v:2, id:'nada', ef:'x', regua:'y'}), {id:'pico', ef:'nitido', regua:50, cards:true, cardE:0, cardB:14});
assert.equal(card(0), 'rgba(255,255,255,0.05)', 'sem escurecer = card de sempre'); assert(/^rgba\(\d+,\d+,\d+,0\.8/.test(card(100)));
console.log('ok: fundos');
