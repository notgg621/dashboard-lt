/* node qa/limite.test.js — Meta recusa por excesso de pedidos (613): tenta de novo, no máximo 2 itens juntos. Sem internet. */
const assert = require('assert');
Object.assign(process.env, {PAINEL_KEY:'k', META_WRITE_TOKEN:'t', META_ACCOUNTS:'111', QA_RAPIDO:'1'});
let falhas = 0, sub, cod = 613, posts = 0, vivos = 0, pico = 0;
global.fetch = async (u, o) => { vivos++; pico = Math.max(pico, vivos); await new Promise(r => setTimeout(r, 2)); vivos--;
  const J = (j, ok = true) => ({ok, status:ok ? 200 : 400, json:async () => j}), id = new URL(u).pathname.split('/').pop();
  if (o?.method === 'POST'){ posts++; if (falhas-- > 0) return J({error:{code:cod, error_subcode:sub, message:'limite'}}, false); return J({success:true}); }
  return J(id.startsWith('act_') ? {currency:'USD'} : {name:'c' + id, account_id:'111', status:'ACTIVE', daily_budget:'1000'}); };
const h = require('../api/meta.js');
const call = async (items, f = 0, s) => { falhas = f; sub = s; posts = 0; pico = 0; let js; await h({method:'POST', headers:{'x-painel-key':'k'}, body:{op:'budget', items}}, {setHeader(){}, status(){ return this; }, json(j){ js = j; }, end(){}}); return js.results; };
(async () => {
  let r = await call([{id:'1', cents:2000}], 2); assert(r[0].ok); assert.equal(posts, 3);
  r = await call([{id:'1', cents:2000}], 9); assert(!r[0].ok && /excesso/.test(r[0].error)); assert.equal(posts, 3);
  r = await call([{id:'1', cents:2000}], 9, 1487632); assert(!r[0].ok && /por hora/.test(r[0].error)); assert.equal(posts, 1, 'limite por hora não insiste');
  r = await call(Array.from({length:12}, (_, i) => ({id:String(i + 1), cents:2000}))); assert(r.length === 12 && r.every(x => x.ok)); assert.equal(posts, 12); assert(pico <= 2, 'pico ' + pico);
  cod = 17; r = await call(Array.from({length:12}, (_, i) => ({id:String(i + 1), cents:2000})), 99); assert(r.every(x => !x.ok)); assert(posts <= 2, 'pediu pausa: para o lote, mandou ' + posts); assert(/Não enviei/.test(r[11].error));
  /* conta travada (pagamento recusado, 20/12): diz o motivo e não tenta com a chave de leitura */
  cod = 200; falhas = 9; sub = 2490592; posts = 0; await h({method:'POST', headers:{'x-painel-key':'k'}, body:{op:'budget', items:[{id:'1', cents:2000}], tokens:{111:'leitura'}}}, {setHeader(){}, status(){ return this; }, json(j){ r = j.results; }, end(){}}); assert(/travada/.test(r[0].error), r[0].error); assert.equal(posts, 1);
  console.log('ok: limite da Meta');
})().catch(e => { console.error(e); process.exit(1); });
