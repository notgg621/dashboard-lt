/* node qa/leitura.test.js — leitura leve: só lê por dentro as campanhas ligadas/novas e nunca marca como apagado o que não leu. Sem internet. */
const assert = require('assert'), src = require('fs').readFileSync(__dirname + '/../criativos.js', 'utf8').replace(/\r\n/g, '\n');
const fn = n => { const i = src.indexOf('function ' + n + '('); assert(i > 0, n); return src.slice(i, src.indexOf('\n}\n', i) + 3); };
const ADS = {
  1:{a:'c2', cid:'A', sid2:'sA', st:'ACTIVE', sst:'ACTIVE', cst:'ACTIVE', ts:1, c:'A'}, 2:{a:'c2', cid:'A', sid2:'sA', st:'ACTIVE', cst:'ACTIVE', ts:1}, /* 2 foi apagado na Meta */
  3:{a:'c2', cid:'P', sid2:'sP', st:'ACTIVE', sst:'ACTIVE', cst:'ACTIVE', ab:500, ts:1}, /* P foi pausada */
  4:{a:'c2', cid:'X', sid2:'sX', st:'ACTIVE', cst:'ACTIVE', ts:1}, /* X foi apagada */
  5:{a:'c3', cid:'Z', st:'ACTIVE', cst:'ACTIVE', ts:1}, 6:{a:'c2', cid:'S', n:'gasto sem status'}, 7:{miss:true, ts:1}};
const M = new Function('ADS', 'renKeep', 'feito', 'ckey', "const PARADA = ['PAUSED', 'ARCHIVED', 'DELETED'];\n" + src.match(/const semPassagem = .*/)[0] + '\n' + fn('guardaCat') + fn('paraLer') + '\nreturn {guardaCat, paraLer};')(ADS, () => '', (id, f, v) => v, n => ({k:n, l:n}));
const camps = [{id:'A', name:'A', effective_status:'ACTIVE', daily_budget:'800'}, {id:'P', name:'P', effective_status:'PAUSED'}, {id:'S', name:'S', effective_status:'PAUSED'}, {id:'N', name:'N', effective_status:'PAUSED'}];
const alvo = M.paraLer('c2', camps); assert.deepEqual(alvo, ['A', 'S', 'N'], 'ligada, anúncio sem status e nova; a parada conhecida fica de fora');
const novo = M.guardaCat({id:'c2'}, camps, [{id:'sA', name:'cj', effective_status:'ACTIVE'}], [{id:'1', name:'ctv 1', effective_status:'ACTIVE', campaign_id:'A', adset_id:'sA'}, {id:'6', name:'ctv 6', effective_status:'PAUSED', campaign_id:'S', adset_id:'sS'}, {id:'8', name:'ctv 8', effective_status:'PAUSED', campaign_id:'N', adset_id:'sN'}], new Set(alvo), 99);
assert(novo); assert.equal(ADS[1].cb, 800); assert.equal(ADS[1].st, 'ACTIVE'); assert.equal(ADS[2].st, 'DELETED', 'sumiu de campanha lida = apagado');
assert.equal(ADS[3].st, 'ACTIVE', 'campanha não lida: anúncio não vira apagado'); assert.equal(ADS[3].cst, 'PAUSED', 'mas a pausa aparece'); assert.equal(ADS[3].ab, 500);
assert.equal(ADS[4].cst, 'DELETED'); assert.equal(ADS[4].st, 'DELETED'); assert.equal(ADS[5].cst, 'ACTIVE', 'outra conta intacta'); assert.equal(ADS[6].st, 'PAUSED'); assert.equal(ADS[8].cid, 'N');
assert.deepEqual(M.paraLer('c2', camps), ['A'], 'na leitura seguinte só a ligada');
M.guardaCat({id:'c2'}, camps, [], [{id:'1', name:'ctv 1', effective_status:'ACTIVE', campaign_id:'A', adset_id:'sA'}], null, 100); assert.equal(ADS[3].st, 'DELETED', 'passada completa acha apagado em campanha parada');
assert.deepEqual(new Function('ADS', "const PARADA = ['PAUSED'];\n" + fn('paraLer') + 'return paraLer;')({})('c2', camps), ['A'], 'navegador novo: o resto vem na passada completa');
console.log('leitura ok');
