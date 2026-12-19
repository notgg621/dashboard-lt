import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import app from '../src/index.js';
import { linha } from '../src/fontes.js';
import { roda, tarefas } from '../src/fila.js';
import { diaSP, soma, limpa, lerCfg } from '../src/util.js';

/* banco de verdade (SQLite) com a mesma forma do D1 */
function banco(){
  const db = new DatabaseSync(':memory:'); db.exec(fs.readFileSync(new URL('../migrations/0001_base.sql', import.meta.url), 'utf8'));
  const st = (sql, args = []) => ({bind:(...a) => st(sql, a), _run(){ const s = db.prepare(sql); return /^\s*select/i.test(sql) ? {results:s.all(...args).map(x => ({...x}))} : {meta:{changes:s.run(...args).changes}, results:[]}; },
    async all(){ return this._run(); }, async run(){ return this._run(); }, async first(c){ const r = this._run().results[0] ?? null; return c ? r?.[c] ?? null : r; }});
  return {db, prepare:sql => st(sql), async batch(L){ return L.map(x => x._run()); }};
}
const H = diaSP(Date.now()), ONT = soma(H, -1), TOK = 'EAAinventadoinventadoinventado123';
const ad = (id, d, sp) => ({ad_id:id, ad_name:'ctv 1', campaign_id:'c1', campaign_name:'Teste', adset_name:'s', objective:'X', account_currency:'USD', date_start:d, spend:String(sp), impressions:'100', clicks:'5', actions:[{action_type:'link_click', value:'4'}, {action_type:'omni_purchase', value:'2'}]});
const F = {meta:() => [ad('11', H, 3.5), ad('12', H, 1.25)], leona:[], cakto:[], leads:[], chamadas:[], falha:null};
const J = (j, s = 200, h = {}) => new Response(JSON.stringify(j), {status:s, headers:{'content-type':'application/json', ...h}});
globalThis.fetch = async (url, o = {}) => {
  const u = new URL(url); F.chamadas.push({h:u.host, p:u.pathname, url:String(url), o});
  if (u.host.startsWith('dashboard')) return o.headers['x-painel-key'] === 'chave-certa-1' ? J({configured:true}) : J({error:'x'}, 401);
  if (F.falha) return J({error:F.falha}, 400);
  if (u.host === 'graph.facebook.com'){ const r = JSON.parse(u.searchParams.get('time_range')), L = F.meta().filter(x => x.date_start >= r.since && x.date_start <= r.until), i = +(u.searchParams.get('after') || 0);
    return J({data:L.slice(i, i + 1), paging:i + 1 < L.length ? {cursors:{after:String(i + 1)}, next:'https://graph.facebook.com/?access_token=' + TOK} : {}}); }
  if (u.host.includes('leona')){ const b = JSON.parse(o.body); if (b.method !== 'tools/call') return J({id:b.id, result:{protocolVersion:'2025-06-18'}}, 200, {'mcp-session-id':'s'});
    return J({id:b.id, result:{structuredContent:b.params.name === 'list_customers' ? {customers:F.leads, pagination:{}} : {sales:F.leona, pagination:{}}}}); }
  if (u.host.includes('cakto')) return u.pathname.endsWith('/token/') ? J({access_token:'t', expires_in:999}) : J({results:u.searchParams.get('currency') === 'BRL' ? F.cakto : [], next:null});
  throw new Error('endereço inesperado ' + u.host);
};
const novo = () => ({DB:banco(), COFRE:'segredo-do-teste-com-mais-de-32-letras!!', ORIGEM:'https://dashboard-seven-lt.vercel.app', PAINEL:'https://dashboard-seven-lt.vercel.app'});
const pede = (env, m, p, b, k = 'chave-certa-1', org = 'https://dashboard-seven-lt.vercel.app') => app.fetch(new Request('https://n.dev' + p, {method:m, headers:{'x-painel-key':k, origin:org, 'cf-connecting-ip':k}, body:b && JSON.stringify(b)}), env);
const liga = env => pede(env, 'POST', '/ligar', {tokens:{act_1995157254477940:TOK}, leona:'leona-inventada', caktoId:'i', caktoSecret:'s'});

test('só entra quem tem a chave da Dashboard, e só pelo endereço dela', async () => {
  const env = novo();
  assert.equal((await pede(env, 'GET', '/estado', null, 'chave-errada')).status, 401);
  assert.equal((await pede(env, 'GET', '/estado', null, '')).status, 401);
  assert.equal((await pede(env, 'GET', '/estado', null, 'chave-certa-1', 'https://outro.com')).status, 403);
  assert.equal((await pede(env, 'GET', '/estado')).status, 200);
  for (let i = 0; i < 8; i++) await pede(env, 'GET', '/estado', null, 'chute-repetido');
  assert.equal((await pede(env, 'GET', '/estado', null, 'chute-repetido')).status, 429);
  assert.ok(!(await lerCfg(env, 'dono')).includes('chave-certa'), 'a chave da Dashboard não fica guardada');
});
test('as chaves ficam cifradas e nunca saem', async () => {
  const env = novo(); assert.equal((await liga(env)).status, 200);
  assert.ok(!JSON.stringify(env.DB.db.prepare('SELECT * FROM cfg').all()).includes(TOK));
  for (const p of ['/estado', '/resumo', '/gasto', '/vendas']){ const t = await (await pede(env, 'GET', p)).text(); assert.ok(!t.includes(TOK) && !t.includes('leona-inventada'), p); }
  assert.ok(!limpa('erro em https://graph.facebook.com/x?access_token=' + TOK + ' ' + TOK).includes('EAA'));
});
test('gasto: soma certa, todas as páginas, chave só no cabeçalho, dia vazio não apaga', async () => {
  const env = novo(); await liga(env); F.chamadas = [];
  assert.equal((await roda(env, 'meta:1995157254477940:hoje')).n, 2);
  assert.ok(F.chamadas.every(c => !c.url.includes(TOK)));
  let r = await (await pede(env, 'GET', `/resumo?de=${H}&ate=${H}`)).json(); assert.equal(r.gasto[0].sp, 4.75); assert.equal(r.gasto[0].cur, 'USD');
  const g = await (await pede(env, 'GET', `/gasto?de=${H}&ate=${H}`)).json(); assert.equal(g.dias[0].rows[0].pu, 2); assert.equal(g.dias[0].rows.length, 2);
  const m = F.meta; F.meta = () => []; await roda(env, 'meta:1995157254477940:hoje'); F.meta = m;
  r = await (await pede(env, 'GET', `/resumo?de=${H}&ate=${H}`)).json(); assert.equal(r.gasto[0].sp, 4.75);
});
const vl = (id, v, d = H, st = 'approved') => ({id, amount:v, currency:'BRL', sold_at:d + 'T12:00:00-03:00', status:st, source_id:'11', lead_number:'5541999990000', customer_name:'Cliente', comprovante:'NAO GUARDAR'});
test('venda: não duplica, atualiza valor, marca a que sumiu e traz de volta', async () => {
  const env = novo(); await liga(env); const tot = async () => (await (await pede(env, 'GET', `/resumo?de=${ONT}&ate=${H}`)).json()).vendas.reduce((a, x) => a + x.v, 0);
  F.leona = [vl(1, 20), vl(2, 30), vl(3, 25, ONT), vl(4, 10, soma(H, -5))];
  await roda(env, 'leona:hoje'); assert.equal(await tot(), 75, 'fora do intervalo não entra');
  await roda(env, 'leona:hoje'); assert.equal(await tot(), 75, 'ler de novo não duplica');
  assert.ok(!JSON.stringify(env.DB.db.prepare('SELECT * FROM venda').all()).includes('NAO GUARDAR'));
  F.leona = [vl(1, 22), vl(2, 30)]; await roda(env, 'leona:hoje'); assert.equal(await tot(), 52);
  assert.equal(env.DB.db.prepare('SELECT COUNT(*) n FROM venda').get().n, 3, 'a que sumiu continua guardada');
  F.leona = [vl(1, 22), vl(2, 30), vl(3, 25, ONT)]; await roda(env, 'leona:hoje'); assert.equal(await tot(), 77);
  F.leona = []; const r = await roda(env, 'leona:hoje'); assert.match(r.erro, /nenhuma venda/); assert.equal(await tot(), 77, 'falha da fonte não apaga nada');
});
test('cakto usa a mesma conta da Dashboard (comissão) e não se mistura com a leona', async () => {
  const env = novo(); await liga(env);
  F.cakto = [{id:'a', product:{id:'P', name:'Livro'}, commissions:[{type:'producer', commissionValue:17.5}], amount:20, currency:'BRL', paidAt:H + 'T10:00:00-03:00', customer:{email:'x@y.z', name:'C'}}];
  F.leona = [vl(1, 20)]; await roda(env, 'cakto:hoje'); await roda(env, 'leona:hoje'); await roda(env, 'cakto:hoje');
  const v = (await (await pede(env, 'GET', `/resumo?de=${H}&ate=${H}`)).json()).vendas; assert.deepEqual(v.map(x => [x.id, x.v]).sort(), [['1', 20], ['ck_a', 17.5]]);
  assert.ok(!JSON.stringify(env.DB.db.prepare('SELECT j FROM venda').all()).includes('x@y.z'));
});
test('contato: anúncio que chega depois completa, e nunca é apagado', async () => {
  const env = novo(); await liga(env); const p = {id:9, created_at:H + 'T09:00:00-03:00', phone_number:'5541999990000', name:'Fulana'}, le = () => ({...env.DB.db.prepare('SELECT ad FROM contato').get()}).ad;
  F.leads = [{...p, custom_fields:{primeiro_anuncio:'{source_id}'}}]; await roda(env, 'leona:contatos'); assert.equal(le(), '');
  F.leads = [{...p, source_id:'52596247279356'}]; await roda(env, 'leona:contatos'); assert.equal(le(), '52596247279356');
  F.leads = [p]; await roda(env, 'leona:contatos'); assert.equal(le(), '52596247279356');
  assert.ok(!JSON.stringify(env.DB.db.prepare('SELECT * FROM contato').all()).match(/Fulana|99999/));
});
test('fila: cabe em 1 por minuto, hoje na frente, falha espera e se recupera', async () => {
  const env = novo(), ch = {tokens:{1:'', 2:'', 3:'', 4:''}, leona:'x', caktoId:'i', caktoSecret:'s'};
  const porDia = Object.values(tarefas(ch)).reduce((a, t) => a + 1440 * 60e3 / t.cada, 0); assert.ok(porDia < 1300, 'por dia: ' + porDia);
  await liga(env); F.leona = [vl(1, 20)]; assert.match((await roda(env, '')).k, /:hoje$/);
  F.falha = {message:'User request limit reached', code:17}; const r = await roda(env, 'meta:1995157254477940:s0'); F.falha = null; assert.match(r.erro, /limit/);
  const t = env.DB.db.prepare("SELECT * FROM tarefa WHERE k LIKE '%:s0' AND falhas = 1").get(); assert.ok(t.prox - Date.now() > 29 * 60e3, 'limite da Meta espera 30 min');
  await roda(env, t.k); assert.equal(env.DB.db.prepare('SELECT falhas FROM tarefa WHERE k = ?').get(t.k).falhas, 0);
  let n = 0; while ((await roda(env, '')).k && n < 60) n++; assert.ok(n > 10 && n < 60, 'esvazia e para: ' + n);
  await pede(env, 'POST', '/desligar'); assert.equal((await roda(env, '')).parado, 'sem chaves');
});
test('cópia da Dashboard: guarda 30 dias e devolve igual', async () => {
  const env = novo(), gz = 'A'.repeat(80);
  for (let i = 0; i < 33; i++) assert.equal((await pede(env, 'POST', '/copia', {d:soma(H, -i), gz:gz + i})).status, 200);
  assert.equal((await (await pede(env, 'GET', '/estado')).json()).copias.length, 30);
  assert.equal((await (await pede(env, 'GET', '/copia?d=' + H)).json()).gz, gz + '0');
  assert.equal((await pede(env, 'POST', '/copia', {d:'x', gz})).status, 400);
});
test('linha de gasto igual à da Dashboard', () => {
  const src = fs.readFileSync(new URL('../../criativos.js', import.meta.url), 'utf8').replace(/\r/g, ''), pega = re => src.match(re)[0];
  const normRow = new Function([pega(/const av = .*/), pega(/const avSum = .*/), pega(/const CONV = .*/), pega(/function normRow[\s\S]*?\n\}/)].join('\n') + '\nreturn normRow;')();
  const x = {...ad('11', H, 3.5), outbound_clicks:[{value:'9'}], inline_link_clicks:'2', video_p25_watched_actions:[{value:'7'}], video_avg_time_watched_actions:[{value:'3'}], actions:[{action_type:'initiate_checkout', value:'1'}, {action_type:'video_view', value:'50'}, {action_type:'onsite_conversion.messaging_conversation_started_7d', value:'6'}]};
  const {acc, ...a} = normRow(x, {id:'z'}); assert.deepEqual(linha(x), a);
});
