/* node qa/veloz.test.js — Atualizar mais rápido sem perder número, e aviso de WhatsApp desconectado. Dados inventados, código real. */
const fs = require('fs'), assert = require('assert');
const s = fs.readFileSync(__dirname + '/../criativos.js', 'utf8').replace(/\r\n/g, '\n');
const fn = n => { const m = s.match(new RegExp('(?:async )?function ' + n + '\\([\\s\\S]*?\\n\\}')); assert(m, n); return m[0]; };
const fn0 = n => s.match(new RegExp('^function ' + n + '\\(.*', 'm'))[0]; /* função de uma linha só */
const d = (ms, v, falha) => new Promise((ok, no) => setTimeout(() => falha ? no(new Error('x')) : ok(v), ms));
(async () => {
  /* conta parada: guardado só vale completo, e o que chega depois é conferido */
  const sp = new Function(fn('semPrender') + '\nreturn semPrender;')(); let tarde = [];
  const T = (x, c) => tarde.push([x, c]);
  assert.equal(await sp(d(5, 'novo'), d(30), async () => ({g:1}), T), 'novo', 'chegou a tempo: vale o novo'); assert.equal(tarde.length, 0);
  let t = Date.now(), r = await sp(d(120, 'novo'), d(5), async () => ({g:1}), T); assert.deepEqual(r, {g:1}); assert.ok(Date.now() - t < 80, 'não segurou'); await d(140); assert.deepEqual(tarde, [['novo', {g:1}]]);
  assert.equal(await sp(d(40, 'novo'), d(5), async () => ({falta:true}), T), 'novo', 'falta dia guardado: espera a Meta'); assert.equal(tarde.length, 1);
  await assert.rejects(sp(d(5, 0, true), d(30), async () => ({g:1}), T)); assert.deepEqual(await sp(d(50, 0, true), d(5), async () => ({g:2}), T), {g:2}); await d(60);
  /* busca por nome: nunca por nome inventado, e no máximo a cada 10 min por venda; com telefone, sempre passa */
  { let agora = 1e12; const ped = [], f = new Function('Date', 'ped', `const loadLeads = async l => { ped.push(l.map(s => s.id).join('')); }, leadAds = () => [], LEADS = {}, relOk = () => true;\n${s.match(/^const NMR = .*/m)[0]}\n${s.match(/^const releContatos = .*/m)[0]}\nreturn releContatos;`)({now:() => agora}, ped);
    const v = [{id:'a', nm:'Rosa'}, {id:'b', nm:'Semcomprovante banco 3'}, {id:'c', nm:'Lia', ln:'5541'}, {id:'d', nm:'Venda manual'}];
    await f(v); await f(v); agora += 11 * 60e3; await f(v); assert.deepEqual(ped, ['ac', 'c', 'ac']); }
  /* no clique, só espera o contato de quem ainda não tem criativo (ou de disparo); fora dele, todos */
  { const g = J => new Function('JUNTO', `const semContato = () => [{id:'comAd', ad:1}, {id:'semAd'}, {id:'disp', ad:1, dis:1}], isDisparo = s => !!s.dis, attrib = s => s.ad;\n${s.match(/^const semContatoJa = .*/m)[0]}\nreturn semContatoJa().map(s => s.id);`)(J);
    assert.deepEqual(g(true), ['semAd', 'disp']); assert.deepEqual(g(false), ['comAd', 'semAd', 'disp']); }
  /* contatos: gente nova entra toda antes de a tela mudar; anúncio atrasado, depois */
  const ids = (a, b, dia, sem) => Array.from({length:a - b}, (_, i) => ({id:a - i, c:dia + 'T12:00:00Z', s:sem?.includes(a - i) ? null : '123456'}));
  const conta = async (NL, pag) => { const ped = [], f = new Function('NL', 'ped', 'pag', `let nlP = null, busy = false; const sleep = ms => new Promise(r => setTimeout(r, Math.min(ms, 5))), tToday = () => '2026-12-27', addDays = () => '2026-12-25', tzParts = x => ({date:x.toISOString().slice(0, 10), hour:9, min:1}), doNumero = () => false, saveNL = () => {}, avisaPresos = () => { ped.push('fim'); }, fullPhones = () => {}, backfillLeads = () => {}, leonaRetry = async q => { ped.push(q.page); return {leads:pag[q.page - 1] || [], has_more:!!pag[q.page]}; };
    ${s.match(/^const adLead = .*/m)[0]}\n${fn('addLeads')}\nlet reAt = 0;\n${fn('releAnuncios')}\n${fn('fetchNewLeads')}\nreturn fetchNewLeads;`)(NL, ped, pag); await f('2026-12-01'); const na = ped.filter(x => x !== 'fim'); await d(60); return {na, ped}; };
  const base = () => { const by = {}; for (let i = 1; i <= 500; i++) by[i] = {d:i > 100 ? '2026-12-26' : '2026-12-20', a:i === 350 ? null : '123456'}; return {by, max:500, maxSeen:500, from:'2000-01-01', lt:Date.now()}; };
  const pags = novo => { const all = [...ids(500 + novo, 100, '2026-12-26', [350]), ...ids(100, 0, '2026-12-20')], o = []; for (let i = 0; i < all.length; i += 100) o.push(all.slice(i, i + 100)); return o; };
  let N = base(), x = await conta(N, pags(3)); assert.deepEqual(x.na, [1], 'só uma página segura'); assert.equal(N.max, 503); assert.deepEqual(x.ped, [1, 2, 3, 4, 5, 'fim'], 'o resto vem depois');
  N = base(); x = await conta(N, pags(250)); assert.deepEqual(x.na, [1, 2, 3], 'muita gente nova: lê até alcançar'); assert.equal(Object.keys(N.by).length, 750);
  N = {...base(), lt:Date.now() - 3600e3}; x = await conta(N, pags(3)); assert.ok(x.na.length >= 5, 'uma hora sem ler: todas antes, como era');
  /* gasto: o clique relê hoje; ontem só depois de 3 min; dia que falta é pedido; falha de hoje aparece */
  const gasto = async (idade, falha) => { const ped = [], T = '2026-12-27', Y = '2026-12-26', X = '2026-12-25', have = {}; for (const [k, m] of Object.entries(idade)) have['act|' + k] = {at:Date.now() - m * 60e3, rows:[{d:k, sp:1, pu:0}]};
    const f = new Function('ped', 'have', 'falha', `const SEC = {tokens:{a:'x'}}, actId = () => 'act', dayList = (a, b) => { const o = []; for (let t = Date.parse(a); t <= Date.parse(b); t += 864e5) o.push(new Date(t).toISOString().slice(0, 10)); return o; }, tToday = () => '${T}', addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10), RECENT_DAYS = 2, LIVE_TTL = 45e3, RECENT_TTL = 18e4, IDB = {getMany:async () => ({...have}), putMany:async () => {}}, diaVelho = () => false, reachFor = async () => ({}), chunks = l => l.length ? [{start:l[0], end:l.at(-1)}] : [], setLoad = () => {}, F_BASE = [], F_VID = [], warns = [], note = () => {}, MEM = {}, G = (p, q) => q, normRow = x => x; let histNoVideo = false;
      const gall = async q => { const r = JSON.parse(q.time_range); ped.push(r.since + '>' + r.until); if (falha) throw new Error('Meta fora'); return dayList(r.since, r.until).map(d => ({d, sp:9, pu:0})); };\n${s.match(/^const urlDias = .*/m)[0]}\n${fn('diasPedir')}\n${fn('loadAccount')}\nreturn loadAccount({id:'a', label:'C2'}, {start:'${X}', end:'${T}'}, {start:'${T}', end:'${T}'}, true);`);
    const r = await f(ped, have, falha); return {ped:ped.sort(), sp:Object.fromEntries(r.rows.map(x => [x.d.slice(8), x.sp]))}; };
  let g = await gasto({'2026-12-25':900, '2026-12-26':1, '2026-12-27':.1}); assert.deepEqual(g, {ped:['2026-12-27>2026-12-27'], sp:{25:1, 26:1, 27:9}});
  g = await gasto({'2026-12-25':900, '2026-12-26':4, '2026-12-27':.1}); assert.deepEqual(g, {ped:['2026-12-26>2026-12-26', '2026-12-27>2026-12-27'], sp:{25:1, 26:9, 27:9}});
  g = await gasto({}); assert.deepEqual(g, {ped:['2026-12-25>2026-12-26', '2026-12-27>2026-12-27'], sp:{25:9, 26:9, 27:9}});
  await assert.rejects(gasto({'2026-12-25':900, '2026-12-26':1}, true), /Meta fora/);
  /* resposta adiantada: vale 30 s, falha não fica guardada, e quem não foi adiantado vai direto */
  { let agora = 1e12, ped = [], cai = false; const M = new Function('Date', 'ler', `const INFLIGHT = new Map(), podePedir = () => true, lerMeta = ler, PAUSA = new Set(), sleep = async () => {}; class ReduceDataError extends Error {}
      ${s.match(/^const QT = .*/m)[0]}\n${s.match(/^const jaVeio = .*/m)[0]}\n${s.match(/^const guardaQt = .*/m)[0]}\n${fn('gget')}\n${fn('gget1')}\n${fn('gall')}\nreturn {gall, QT};`)({now:() => agora}, async u => { ped.push(u); if (cai) throw new Error('rede'); return {r:{status:200}, j:{data:[u + ped.length], ...(u === 'h' ? {paging:{next:'h2'}} : {})}}; });
    const a = await M.gall('h', '', true); assert.deepEqual(ped, ['h', 'h2']); assert.deepEqual(await M.gall('h', ''), a, 'o clique usa as duas páginas já lidas'); assert.equal(ped.length, 2);
    agora += 31e3; await M.gall('h', ''); assert.equal(ped.length, 4, 'velho: pede de novo'); assert.equal(M.QT.size, 0); await M.gall('x', ''); await M.gall('x', ''); assert.equal(ped.length, 6, 'clique sem adiantar não guarda');
    cai = true; await assert.rejects(M.gall('z', '', true)); await d(1); assert.equal(M.QT.size, 0); cai = false; assert.equal((await M.gall('z', '')).length, 1, 'falhou antes: o clique pede de novo'); }
  /* o que é adiantado: conta viva, contatos e número. Nunca venda, status nem conta parada; escondida ou no meio do clique, nada */
  { const mk = (o = {}) => { const ped = [], st = {busy:false, JUNTO:false, hidden:false, ...o}, X = new Function('ped', 'st', `const busy = st.busy, JUNTO = st.JUNTO, DATA = {}, document = {hidden:st.hidden}, tToday = () => '2026-12-27', crRange = () => ({start:'2026-12-27', end:'2026-12-27'}), fetchRange = () => ({start:'2026-12-26', end:'2026-12-27'}), SEC = {tokens:{a:'T', b:'T'}, leona:'x'}, C = {accounts:[{id:'a'}, {id:'b'}]}, actId = a => 'act_' + a.id, contaParada = id => id === 'b',
      S = {offers:[{cx:[{id:'949', de:'2026-12-22'}]}]}, NL = {}, tzParts = () => ({}), addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10), dayList = () => ['2026-12-26', '2026-12-27'], daysBetween = () => 0, RECENT_DAYS = 2, LIVE_TTL = 45e3, RECENT_TTL = 18e4, histNoVideo = false, F_BASE = ['spend'], F_VID = [], diaVelho = () => false, IDB = {getMany:async () => ({'act_a|2026-12-26':{at:Date.now(), rows:[]}})}, chunks = l => l.map(d => ({start:d, end:d})), G = (p, q) => p + ' ' + (q.fields === 'ad_id,reach' ? 'alcance' : q.breakdowns ? 'hora' : 'dia') + ' ' + q.time_range.slice(10, 20), gall = async (u, l, antes) => { ped.push(u + (antes ? '' : ' ERRADO')); }, leona = async p => { ped.push(p.op); };
      ${['QT', 'jaVeio', 'guardaQt', 'urlDias', 'urlAlcance', 'qtLeona', 'numDesde'].map(n => s.match(new RegExp('^const ' + n + ' = .*', 'm'))[0]).join('\n')}\n${s.match(/^const urlHora = [\s\S]*?;\n/m)[0]}\n${fn('diasPedir')}\nlet qtAt = 0;\n${fn('adianta')}\nreturn adianta;`)(ped, st); return {ped, X}; };
    let k = mk(); assert.equal(await k.X(), true); assert.deepEqual(k.ped.sort(), ['act_a/insights alcance 2026-12-27', 'act_a/insights dia 2026-12-27', 'act_a/insights hora 2026-12-27', 'leads', 'numero']); assert.equal(await k.X(), false, 'no máximo 1 vez a cada 25 s'); assert.equal(k.ped.length, 5);
    for (const o of [{busy:true}, {JUNTO:true}, {hidden:true}]){ k = mk(o); await k.X(); assert.equal(k.ped.length, 0); } }
  /* clique leve: a folga é curta, e o que atrasou entra sozinho num desenho só, sem invadir outra atualização */
  { const F = new Function('sleep', fn('folga') + '\nreturn folga;')(ms => new Promise(r => setTimeout(r, ms))); const lento = d(150), t0 = Date.now(), falta = await F([d(5), lento, null, d(5, 0, true)], 40); assert.deepEqual(falta, [lento]); assert.ok(Date.now() - t0 < 120);
    const E = (fr, atual) => { const ev = [], g = new Function('ev', 'DATA', `const busy = false, AUN = false, sleep = ms => new Promise(r => setTimeout(r, Math.min(ms, 60))), saveAds = () => {}, pinta = () => ev.push('tela'), notifyOfferDeltas = () => ev.push('aviso'), renderAlert = () => {}, porLigar = () => [1], autoUn = async () => ev.push('liga');\n${fn('entraDepois')}\nreturn entraDepois;`)(ev, {fr:atual}); return {ev, g}; };
    const A = {}, B = {}; let e = E(A, A); await e.g([d(5), d(10)], A); assert.deepEqual(e.ev, ['tela', 'aviso', 'liga']); e = E(A, A); await e.g([d(5), d(120)], A); assert.deepEqual(e.ev, ['tela', 'aviso', 'tela', 'aviso', 'liga']); e = E(A, B); await e.g([d(5)], A); assert.deepEqual(e.ev, []); }
  /* status e Cakto por trás: redesenha só se mudou */
  { let n = 0, x = 1, fim = 0; const M = new Function('entraDepois', fn0('seMudou') + '\nreturn seMudou;')(async () => { n++; }); M(d(5), () => x, {}, () => fim++); await d(15); assert.deepEqual([n, fim], [0, 1]); M(d(5), () => x, {}); x = 2; await d(15); assert.equal(n, 1); M(d(5, 0, true), () => x, {}); x = 3; await d(15); assert.equal(n, 1); }
  /* Cakto só deixa de segurar sem venda há mais de 7 dias */
  { const c = d => new Function('SALES', `const tToday = () => '2026-12-27', addDays = () => '2026-12-20';\n${s.match(/^const caktoViva = .*/m)[0]}\nreturn caktoViva();`)({x:{o:'cakto', d}, y:{o:'api', d:'2026-12-27'}}); assert.equal(c('2026-12-21'), true); assert.equal(c('2026-12-10'), false); }
  /* WhatsApp fora do ar */
  const V = new Function('S', `const NUM = {}, panelOffer = () => S.offers[0];\n${s.match(/^const donoNum = .*/m)[0]}\n${fn('vereNumeros')}\nreturn (l, t) => vereNumeros(l, NUM, t);`)({offers:[{id:'c', name:'Crochês x1'}, {id:'a', name:'Amigurumis', cx:[{id:'949'}]}]});
  const L = on => [{id:'692', n:'wpp1', f:'5154', on:true}, {id:'949', n:'x', f:'0874', on}], m = 60e3;
  assert.equal(V(L(true), 0).length, 0); assert.equal(V(L(false), m).length, 0, 'uma leitura só não assusta'); let a = V(L(false), 2 * m); assert.equal(a.length, 1); assert.ok(/Amigurumis \(final 0874\) desconectado/.test(a[0].title));
  assert.equal(V(L(false), 5 * m).length, 0); assert.equal(V(L(false), 33 * m).length, 1, 'repete a cada 30 min'); a = V(L(true), 40 * m); assert.ok(/voltou/.test(a[0].title)); assert.equal(V(L(true), 41 * m).length, 0);
  V(L(false), 50 * m); assert.equal(V(L(true), 51 * m).length, 0, 'queda de segundos: silêncio');
  /* duas abas: o estado é um só, uma lê e as duas mostram, sem aviso repetido */
  { const st = {}, avisos = []; let agora = 1e12, lidas = 0; class D extends Date { static now(){ return agora; } }
    const aba = () => new Function('Date', 'st', 'avisos', 'leona', `const jget = k => st[k] ? JSON.parse(st[k]) : null, jset = (k, v) => { st[k] = JSON.stringify(v); return true; }, SEC = {leona:'x'}, S = {offers:[{id:'a', name:'Amigurumis', cx:[{id:'949'}]}]}, panelOffer = () => S.offers[0], window = {NT:{push:n => avisos.push(n.title)}}, busy = false, renderAlert = () => {}, esc = x => x, tToday = () => '2026-12-27', tzParts = () => ({date:'2026-12-27', hour:8, min:5});
      ${s.match(/^const NUMK = .*/m)[0]}\n${s.match(/^const donoNum = .*/m)[0]}\n${fn('vereNumeros')}\n${fn('olhaNumeros')}\n${s.match(/^const faixaNum = .*/m)[0]}\nreturn {olhaNumeros, faixaNum};`)(D, st, avisos, async () => { lidas++; return {cx:[{id:'949', n:'x', f:'0874', on:false}]}; });
    const A = aba(), B = aba(); await A.olhaNumeros(); await B.olhaNumeros(); assert.equal(lidas, 1); agora += 60e3; await A.olhaNumeros(); await B.olhaNumeros(); assert.deepEqual([lidas, avisos.length], [2, 1]);
    assert.ok(/desconectado.*Visto às 8:05/.test(B.faixaNum().map(a => a.h).join('')), 'a outra aba também mostra'); assert.ok(/desconectado/.test(aba().faixaNum().map(a => a.h).join('')), 'e depois de recarregar'); }
  const {handle} = require('../api/_leona-core.js'); assert.ok(handle);
  console.log('veloz ok');
})().catch(e => { console.error(e); process.exit(1); });
