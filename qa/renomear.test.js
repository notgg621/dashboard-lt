/* node qa/renomear.test.js — troca de nome da campanha em api/meta.js, sem internet (Meta simulada). */
const assert = require('assert');
process.env.PAINEL_KEY = 'chave-de-teste'; process.env.META_WRITE_TOKEN = 'token-falso'; process.env.META_ACCOUNTS = '111';
const NODES = {10:{name:'ctv 41', account_id:'111', status:'ACTIVE', objective:'OUTCOME_SALES'}, 20:{name:'Anúncio', account_id:'111', status:'ACTIVE'}, 40:{name:'C5 teste', account_id:'1483836910605715', status:'ACTIVE', objective:'x', daily_budget:'1000', so:'chave-c5'}, 30:{name:'De fora', account_id:'999', status:'ACTIVE', objective:'x'}};
let posts = [];
global.fetch = async (u, o) => { const url = new URL(u), id = url.pathname.split('/').pop(), n = NODES[id], J = (j, ok = true) => ({ok, status:ok ? 200 : 400, json:async () => j});
  const tk = o?.method === 'POST' ? o.body.get('access_token') : url.searchParams.get('access_token');
  if (n?.so && n.so !== tk) return J({error:{code:100, error_subcode:33, message:'does not exist or missing permissions'}}, false);
  if (o?.method === 'POST'){ posts.push([id, Object.fromEntries(o.body)]); return J({success:true}); }
  if (id.startsWith('act_')) return J({currency:'USD'});
  if (url.searchParams.get('fields') === 'objective' && !n.objective) return J({error:{code:100, message:'nonexisting field'}}, false);
  return J(n); };
const h = require('../api/meta.js');
const call = async (items, dry, key = 'chave-de-teste', extra = {}) => { let st, js; posts = []; await h({method:'POST', headers:{'x-painel-key':key}, body:{op:'rename', items, dry, ...extra}}, {setHeader(){}, status(s){ st = s; return this; }, json(j){ js = j; return this; }, end(){}}); return {st, r:js.results?.[0], js}; };
(async () => {
  let x = await call([{id:'10', name:'  ctv 41   novo '}]); assert(x.r.ok); assert.equal(x.r.before, 'ctv 41'); assert.equal(x.r.after, 'ctv 41 novo'); assert.equal(posts.length, 1); assert.deepEqual([posts[0][0], posts[0][1].name, Object.keys(posts[0][1]).sort().join()], ['10', 'ctv 41 novo', 'access_token,name']);
  x = await call([{id:'10', name:'teste'}], true); assert(x.r.ok && x.r.dry); assert.equal(posts.length, 0, 'simulação não altera');
  x = await call([{id:'10', name:'ctv 41'}]); assert(x.r.skip); assert.equal(posts.length, 0);
  for (const [id, name] of [['10', '  '], ['10', 'x'.repeat(201)], ['20', 'novo'], ['30', 'novo']]){ x = await call([{id, name}]); assert(!x.r.ok && x.r.error, id + name); assert.equal(posts.length, 0); }
  x = await call([{id:'10', name:'novo'}], false, 'errada'); assert.equal(x.st, 401); assert.equal(posts.length, 0);
  /* conta de outra BM com chave própria (C5): lê e altera só com a chave dela */
  x = await call([{id:'40', name:'novo'}]); assert(!x.r.ok); assert.equal(posts.length, 0);
  x = await call([{id:'40', name:'novo'}], false, undefined, {tokens:{1483836910605715:'chave-c5'}}); assert(x.r.ok, x.r.error); assert.equal(posts[0][1].access_token, 'chave-c5');
  x = await call([{id:'40', cents:1500}], false, undefined, {op:'budget', tokens:{1483836910605715:'chave-c5'}}); assert(x.r.ok, x.r.error); assert.equal(x.r.before, 1000); assert.equal(posts[0][1].access_token, 'chave-c5');
  x = await call([{id:'10', name:'novo'}], false, undefined, {tokens:{1483836910605715:'chave-c5'}}); assert.equal(posts[0][1].access_token, 'token-falso');
  console.log('ok: nome da campanha e chave por conta');
})().catch(e => { console.error(e); process.exit(1); });
