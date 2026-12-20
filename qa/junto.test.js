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
  const ler = new Function('fto', 'setTimeout', 'clearTimeout', pega(/function lerMeta\([\s\S]*?\n\}/) + '\nreturn lerMeta;'); let k = 0;
  const x = await ler(() => ++k === 1 ? d(80, true) : d(5).then(() => ({json:async () => ({data:[k]})})), (f, ms) => setTimeout(f, ms / 350), clearTimeout)('u');
  assert.deepEqual(x.j.data, [2]); await d(90);
  k = 0; await assert.rejects(ler(() => { k++; return d(1, true); }, setTimeout, clearTimeout)('u')); assert.equal(k, 1); /* erro rápido não duplica o pedido */
  const run = s.slice(s.indexOf('async function refresh(force)'), s.indexOf('let pendingRefresh = false;'));
  assert.ok(!/leadsP\.then\(\(\) => \{ try \{ window\.renderCockpit/.test(run) && run.indexOf("setLoad('')") > run.indexOf('paintNow'), 'a barrinha só fecha depois de a tela trocar');
  /* Meta pediu pausa: status para de ser pedido nessa conta por 5 min; o gasto continua */
  const D = new Function('MEM', pega(/const DESCANSO = .*/) + '\n' + pega(/const descansa = .*/) + '\nreturn descansa;')({'lim|act_1':Date.now() - 60e3, 'lim|act_2':Date.now() - 301e3});
  assert.deepEqual(['act_1/ads?x', 'act_1/insights?x', 'act_2/ads?x', 'act_3/ads?x'].map(u => D('https://g/v/' + u)), [true, false, false, false]);
  console.log('junto ok');
})().catch(e => { console.error(e); process.exit(1); });
