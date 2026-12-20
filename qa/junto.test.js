/* Atualizar: espera tudo, não prende em busca lenta e ninguém desenha no meio */
const fs = require('fs'), path = require('path'), assert = require('assert');
const s = fs.readFileSync(path.join(__dirname, '..', 'criativos.js'), 'utf8').replace(/\r\n/g, '\n');
const pega = re => s.match(re)[0];
(async () => {
  const monta = () => new Function('let n = 0, LEVE = {}; const errs = [], sleep = ms => new Promise(r => setTimeout(r, ms)), pinta = () => n++;\n' + pega(/async function esperaTudo\([\s\S]*?\n\}/) + '\nreturn {esperaTudo, f:() => LEVE.falta || [], n:() => n};')();
  const d = (ms, falha) => new Promise((ok, no) => setTimeout(falha ? () => no(new Error('x')) : ok, ms));
  let m = monta(); await m.esperaTudo([['A', d(5)], ['B', d(5, true)], ['C', null]], 500);
  assert.deepEqual([m.f().length, m.n()], [0, 0]); /* veio tudo: nenhum desenho extra */
  m = monta(); await m.esperaTudo([['A', d(5)], ['B', d(60)]], 25);
  assert.deepEqual([m.f(), m.n()], [['B'], 0]); await d(60); assert.equal(m.n(), 0); /* o atrasado não mexe na tela sozinho */
  /* Meta presa: a segunda resposta vale, a primeira não derruba */
  const ler = new Function('fto', 'setTimeout', 'clearTimeout', 'const ehGasto = u => u !== "status", contaDe = () => "", anota = () => {};\n' + pega(/function lerMeta\([\s\S]*?\n\}/) + '\nreturn lerMeta;'); let k = 0;
  const x = await ler(() => ++k === 1 ? d(80, true) : d(5).then(() => ({json:async () => ({data:[k]})})), (f, ms) => setTimeout(f, ms / 350), clearTimeout)('u');
  assert.deepEqual(x.j.data, [2]); await d(90);
  k = 0; await assert.rejects(ler(() => { k++; return d(1, true); }, setTimeout, clearTimeout)('u')); assert.equal(k, 1); /* erro rápido não duplica o pedido */
  k = 0; await ler(() => { k++; return d(30).then(() => ({json:async () => ({data:[]})})); }, (f, ms) => setTimeout(f, ms / 350), clearTimeout)('status'); assert.equal(k, 1); /* status lento não é pedido duas vezes: gastaria a cota */
  const run = s.slice(s.indexOf('async function refresh(force)'), s.indexOf('let pendingRefresh = false;'));
  assert.ok(!/leadsP\.then\(\(\) => \{ try \{ window\.renderCockpit/.test(run) && run.indexOf("setLoad('')") > run.indexOf('paintNow'), 'a barrinha só fecha depois de a tela trocar');
  console.log('junto ok');
})().catch(e => { console.error(e); process.exit(1); });
