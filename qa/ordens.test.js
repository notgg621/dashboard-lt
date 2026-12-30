/* node qa/ordens.test.js — 20/12: os defeitos que a auditoria deixou passar. Cada um tem um caso que falhava antes. Dados inventados. */
const assert = require('assert'), fs = require('fs'), path = require('path'); require('../prova.js');
const le = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n'), s = le('criativos.js'), r = le('resumo.js');
const pega = re => { const m = s.match(re); assert.ok(m, 'não achei ' + re); return m[0]; };
const fn = x => pega(new RegExp(`(?:async )?function ${x}\\([\\s\\S]*?\\n\\}`)), linha = x => pega(new RegExp(`const ${x} = .*`));
(async () => {
/* ---- ordem à Meta: blocos, e nada some calado ---- */
const ped = []; const metaLote = f => new Function('metaW', 'const anotaEdit = () => {};\n' + fn('metaLote') + '\nreturn metaLote;')(f);
const itens = [...Array(57)].map((_, i) => ({id:String(i + 1)}));
let j = await metaLote(async (m, b) => { ped.push(b.items.length); return {results:b.items.slice(0, 50).map(x => ({id:x.id, ok:true, after:'PAUSED'}))}; })({op:'status', items:itens});
assert.equal(j.results.length, 57); assert.ok(ped.every(n => n <= 50)); assert.ok(j.results.every(x => x.ok), 'mais de 50 campanhas: todas recebem a ordem');
j = await metaLote(async (m, b) => { if (b.items[0].id === '21') throw new Error('demorou'); return {results:b.items.map(x => ({id:x.id, ok:true}))}; })({op:'status', items:itens});
assert.equal(j.results.filter(x => !x.ok).length, 20, 'bloco sem resposta aparece como falha, os outros valem'); assert.equal(j.results.find(x => x.id === '21').error, 'demorou');
j = await metaLote(async (m, b) => ({results:b.items.slice(1).map(x => ({id:x.id, ok:true}))}))({op:'status', items:itens.slice(0, 3)});
assert.equal(j.results[0].ok, false, 'item que a Meta não respondeu não vira sucesso');
/* ---- falhou: lê a Meta de novo antes de afirmar ---- */
const confere = async (op, value, resp, {quer, ad} = {}) => { const ADS = {a1:{a:'c2', cid:'9', sid2:'8', st:ad || 'ACTIVE', sst:'ACTIVE', cst:'ACTIVE', cb:141}}, urls = [], id = ad ? 'a1' : '9';
  const o = (await new Function('ADS', 'SEC', 'fto', 'G', 'setTimeout', `const FEITO = {}, saveAds = () => {}, VIEW = null; let LVV = 0; const render = () => {};\n${linha('idsDe')}\n${fn('wConfere')}\nreturn wConfere;`)(ADS, {tokens:{c2:'x'}}, async u => { urls.push(u); if (!resp) throw new Error('caiu'); return {json:async () => resp}; }, (p, q) => p + '?' + JSON.stringify(q), f => f())(op, [{id, quer}], value))[id]; return {o, A:ADS.a1, urls}; };
let w = await confere('status', 'PAUSED', {status:'PAUSED', effective_status:'PAUSED'}); assert.equal(w.o, true, 'a Meta aplicou mesmo sem responder'); assert.equal(w.A.cst, 'PAUSED'); assert.ok(/"_":\d+/.test(w.urls[0]), 'leitura própria, nunca a que já estava a caminho');
w = await confere('status', 'PAUSED', {status:'ACTIVE', effective_status:'ACTIVE'}); assert.equal(w.o, false); assert.equal(w.A.cst, 'ACTIVE');
assert.equal((await confere('status', 'PAUSED', null)).o, null, 'sem leitura: diz que não sabe'); assert.equal((await confere('status', 'PAUSED', {error:{code:4}})).o, null);
w = await confere('status', 'ACTIVE', {status:'PAUSED', effective_status:'DISAPPROVED'}, {ad:'DISAPPROVED'}); assert.equal(w.o, false, 'anúncio reprovado que a Meta recusou ligar não vira "aplicou"'); assert.equal(w.A.st, 'DISAPPROVED');
assert.equal((await confere('budget', null, {daily_budget:'200'}, {quer:200})).o, true); assert.equal((await confere('budget', null, {daily_budget:'141'}, {quer:200})).o, false);
/* ---- Atualizar em andamento não desfaz a ordem na tela ---- */
const K = new Function([linha('REVER'), linha('stNovo'), linha('FEITO'), linha('marca')].join('\n') + '\nreturn {feito, marca, stNovo};')(), t0 = Date.now();
K.marca('status', [{id:'9', ok:true, after:'PAUSED'}, {id:'7', ok:false, after:'PAUSED'}]); K.marca('budget', [{id:'9', ok:true, after:300}]);
assert.equal(K.feito('9', 's', 'ACTIVE', t0 - 5000), 'PAUSED', 'leitura começada antes da ordem'); assert.equal(K.feito('9', 'b', 141, t0), 300);
assert.equal(K.feito('9', 's', 'ACTIVE', t0 + 60e3), 'ACTIVE', 'depois vale sempre a Meta'); assert.equal(K.feito('7', 's', 'ACTIVE', t0), 'ACTIVE', 'ordem recusada não segura nada');
K.marca('status', [{id:'5', ok:true, after:'ACTIVE'}]); assert.equal(K.feito('5', 's', 'DISAPPROVED', t0), 'DISAPPROVED', 'ligou um reprovado: continua reprovado'); assert.equal(K.stNovo('PENDING_REVIEW', 'ACTIVE'), 'PENDING_REVIEW'); assert.equal(K.stNovo('PAUSED', 'ACTIVE'), 'ACTIVE'); assert.equal(K.stNovo('DISAPPROVED', 'PAUSED'), 'PAUSED');
for (const t of ["st:feito(o.id, 's'", "cst:feito(o.campaign_id, 's'", "cb:feito(o.campaign_id, 'b'", "sst:feito(o.adset_id, 's'", "ab:feito(o.adset_id, 'b'"]) assert.ok(s.includes(t), 'leitura sem proteção: ' + t);
/* ---- 30/12: subiu o orçamento e a campanha apareceu desligada (a Meta responde IN_PROCESS enquanto grava) ---- */
{ const sp = new Function(linha('semPassagem') + '\nreturn semPassagem;')(), g = (e, st) => ({effective_status:e, status:st});
  assert.equal(sp(g('IN_PROCESS', 'ACTIVE'), 'PAUSED'), 'ACTIVE'); assert.equal(sp(g('IN_PROCESS', 'PAUSED'), 'ACTIVE'), 'PAUSED');
  assert.equal(sp(g('IN_PROCESS', 'ACTIVE'), 'ACTIVE', true), 'ACTIVE'); assert.equal(sp(g('IN_PROCESS', 'ACTIVE'), 'CAMPAIGN_PAUSED', true), 'CAMPAIGN_PAUSED');
  assert.equal(sp(g('IN_PROCESS'), ''), 'IN_PROCESS'); for (const e of ['PENDING_REVIEW', 'DISAPPROVED', 'ACTIVE', 'PAUSED']) assert.equal(sp(g(e, 'ACTIVE'), 'ACTIVE'), e);
  assert.ok(s.includes('semPassagem(c, A.cst)') && s.includes('status,effective_status')); }
/* ---- campanha ligada com anúncio parado ---- */
const sr = L => new Function('ADS', [linha('ST_OFF'), linha('setSt'), linha('adSt'), linha('accFora'), linha('isOn'), fn('semRodar')].join('\n') + '\nreturn semRodar(Object.keys(ADS));')(Object.fromEntries(L.map((st, i) => [i + 1, {cst:'ACTIVE', sst:'ACTIVE', st}])));
assert.equal(sr(['ACTIVE']), ''); assert.equal(sr(['PAUSED', 'ACTIVE']), ''); assert.equal(sr(['CAMPAIGN_PAUSED']), '', 'acabou de ligar a campanha: o anúncio volta junto'); assert.equal(sr([]), '', 'sem dado não acusa');
assert.match(sr(['PAUSED']), /nenhum anúncio/); assert.match(sr(['DISAPPROVED', 'PAUSED']), /reprovado/); assert.match(sr(['PENDING_REVIEW']), /análise/); assert.match(sr(['DELETED']), /apagado/); assert.equal(sr(['DELETED', 'ACTIVE']), '');
const sr2 = A => new Function('ADS', [linha('ST_OFF'), linha('setSt'), linha('adSt'), linha('accFora'), linha('isOn'), fn('semRodar')].join('\n') + "\nreturn semRodar(['1']);")({1:A});
assert.match(sr2({cst:'PAUSED', sst:'ACTIVE', st:'ACTIVE'}), /pausa/, 'ligou o anúncio com a campanha parada'); assert.match(sr2({cst:'ACTIVE', sst:'PAUSED', st:'ACTIVE'}), /pausa/); assert.equal(sr2({cst:'ACTIVE', sst:'ACTIVE', st:'ACTIVE'}), '');
/* ---- horário: nunca adivinha quando o contato tem anúncio de fora; 00h olha 23h de ontem ---- */
const hora = async (L, dias) => { const ADS = {1:{k:'a', l:'a'}, 2:{k:'b', l:'b'}}, pd = []; const f = new Function('C', 'SEC', 'actId', 'HRM', 'hrParts', 'hourAds', 'ADS', 'tToday', 'addDays', 'fusoDe', linha('leadAds') + '\n' + fn('adByHour') + '\nreturn adByHour;')(
  {accounts:[{id:'c2'}]}, {tokens:{c2:'x'}}, () => 'act_1', {'tz|act_1':'x'}, c => ({d:c.slice(0, 10), h:+c.slice(11, 13)}), async (a, d) => { pd.push(d); return dias[d] || []; }, ADS, () => '2026-12-20', (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10), async () => 'x'); return {v:await f(L), pd}; };
const dd = {'2026-12-20':[{ad:'1', h:0, n:2}, {ad:'2', h:14, n:1}], '2026-12-19':[{ad:'2', h:23, n:1}, {ad:'1', h:10, n:9}]};
assert.equal((await hora({c:'2026-12-20T00:10', a:'99999999'}, dd)).v, null, 'anúncio de outra conta: não inventa');
let h = await hora({c:'2026-12-20T00:10'}, dd); assert.equal(h.v.one, null, 'o anúncio das 23h de ontem também é candidato'); assert.deepEqual(h.v.cands, ['a', 'b']);
h = await hora({c:'2026-12-20T14:10'}, dd); assert.equal(h.v.one, '2'); assert.deepEqual(h.pd, ['2026-12-20'], 'só busca ontem quando precisa');
assert.ok(/const fora = leadAds\(L\)\.length/.test(fn('autoUn1')) && /fora \? null : adByMeta/.test(fn('autoUn1')));
/* ---- venda à mão: outra cliente não tira, e o criativo passa adiante ---- */
const mf = new Function(['firstName', 'manName', 'ult8', 'manFits'].map(linha).join('\n') + '\nreturn (m, a) => manFits(m, a, manName(m));')(), at = '2026-12-20T15:00:00Z';
assert.equal(mf({v:20, at, nm:'Maria Silva', ln:'5541999990001'}, {v:20, at, nm:'Maria Souza', ln:'5511988880002'}), false, 'mesmo nome e valor, telefone diferente');
assert.equal(mf({v:20, at, nm:'Maria Silva', ln:'41999990001'}, {v:20, at, nm:'Mary', ln:'5541999990001'}), true, 'mesmo telefone, nome diferente');
assert.equal(mf({v:20, at, nm:'Maria'}, {v:20, at, nm:'MARIA LIMA', ln:'5541999990001'}), true, 'sem telefone: continua pelo nome');
assert.equal(mf({v:20, at, nm:'', ln:'5541999990001'}, {v:20, at, nm:'Outra'}), false, 'só telefone na manual: a outra precisa ter o mesmo'); assert.equal(mf({v:20, at, nm:'', ln:'5541999990001', ex:[]}, {v:20, at, nm:'Outra'}), false, 'sem prova, não junta');
const herda = (sale, prova, disp) => { const C = {links:{sale}}; new Function('C', 'attribAd', 'saveC', 'isDisparo', fn2('herdaLink') + "\nherdaLink({id:'m'}, {id:'a'});")(C, () => C.links.sale.a || prova, () => {}, () => !!disp); return C.links.sale.a; };
function fn2(x){ return pega(new RegExp(`function ${x}\\(.*`)); }
assert.deepEqual(herda({m:{k:'ctv 9', l:'ctv 9'}}, null), {k:'ctv 9', l:'ctv 9', auto:2, mao:1}); assert.equal(herda({m:{k:'ctv 9'}}, {k:'ctv 1'}), undefined, 'a venda real já tem anúncio provado');
assert.equal(herda({m:{k:'ctv 9'}, a:{k:'ctv 1', auto:1}}, null).k, 'ctv 1'); assert.equal(herda({m:{k:'ctv 9', l:'x'}, a:{k:'ctv 1', auto:3}}, null).k, 'ctv 9', 'escolha dele vale mais que palpite');
assert.deepEqual(herda({m:{k:'ctv 9', l:'x', auto:3}}, null), {k:'ctv 9', l:'x', auto:3}, 'palpite herdado continua palpite'); assert.equal(herda({m:{k:'ctv 9', l:'x', auto:2}, a:{k:'ctv 1', auto:3}}, null).k, 'ctv 1');
assert.equal(herda({m:{k:'ctv 9', l:'x'}}, {k:'ctv 1'}, true).mao, 1, 'disparo que ele pôs num criativo continua lá');
const atr = lk => new Function('C', 'isDisparo', 'linkOf', 'attribAd', fn('attrib') + "\nreturn attrib({id:'x'});")({links:{sale:{x:lk}}}, () => true, (s, l) => l, () => 'ad'); assert.ok(atr({k:'a', auto:2, mao:1}) && atr({k:'a'}) && !atr({k:'a', auto:2}) && !atr());
const pv = l => new Function('C', linha('provavel') + "\nreturn provavel({id:'x'});")({links:{sale:{x:l}}}); assert.ok(pv({auto:3}) && pv({auto:2}) && !pv({auto:1}) && !pv({}) && !pv({auto:2, mao:1}) && !pv());
/* ---- prova também pelo valor ---- */
const P = globalThis.PROVA({gastos:[{cid:'1', sp:5}, {cid:'2', sp:5}], vendas:[{v:20, cid:'1'}, {v:50, cid:'2'}], linhas:{1:{nm:'A', sp:5, sn:1, sv:50}, 2:{nm:'B', sp:5, sn:1, sv:20}}, fora:{n:0, v:0}});
assert.deepEqual(P.map(e => e.t), ['valor das vendas da campanha', 'valor das vendas da campanha'], 'total e quantidade batem, valor trocado');
const pt = fn('provaTela'); assert.ok(/if \(filtro\) Object\.assign\(C, \{account:'all'/.test(pt) && /finally \{ if \(filtro\)\{ Object\.assign\(C, FL\)/.test(pt), 'filtro ligado não para a conferência, e volta como estava');
/* ---- disparo fora das contas de anúncio do Resumo ---- */
const x1 = pega(/  x1For\(a, b\)\{[\s\S]*?\n  \},/), X = new Function('DATA', 'salesIn', 'leadsIn', 'isDisparo', `const S = {entries:[]}, NL = {from:'2026-01-01'}, activeOffer = () => null, iofF = () => 1, rowInOffer = () => true, zero = () => ({}), addM = () => {}, met = x => x, rateFor = () => 1;\nreturn {${x1}}.x1For('2026-12-20', '2026-12-20').A;`)(
  {fr:{start:'2026-12-01'}, rows:[{d:'2026-12-20', cur:'BRL', sp:30}]}, () => [{v:25}, {v:35}, {v:18, dp:1}, {v:18, dp:1}], () => Array(20).fill({}), x => x.dp);
assert.equal(X.S, 4); assert.equal(X.fat, 96); assert.equal(X.cac, 15); assert.equal(X.conv, .1); assert.equal(X.tk, 30); assert.equal(X.roas, 2);
assert.ok(!/A\?\.S \?\? T\.sn/.test(r), 'funil do anúncio sem disparo');
/* ---- ajuste à planilha, filtro de produto e virada do dia ---- */
for (const t of ["else if (isDisparo(s)) dpD", "(e.fat - (dpD[d] || 0)) / svD[d]", "chip('filtro'", 'setInterval(virou, 60e3)', "chip('provavel'", "t:'Disparo contando como anúncio'", "t:'Possível venda repetida'", "else A.cst = 'DELETED';", "forceLv || ''].join('|')", "C.adjust || C.tagF;", 'ajustada à planilha, então', '!deFora(s.sid) && !deFora(leadAds(L)[0])', 'a Meta respondeu sem nenhuma campanha', 'sobre(a.nm, m.nm)']) assert.ok(s.includes(t), 'sumiu: ' + t);
assert.ok(!/\|\| \(r\.customers \|\| \[\]\)\[0\]/.test(le('api/_leona-core.js')), 'contato de outra pessoa nunca serve');
/* ---- Saúde dos dados refeita a cada cálculo ---- */
{ const av = [], CF = {at:1, it:[{k:'meta', st:'ok'}, {k:'velho', st:'ok', loc:1}]}; new Function('CF', 'DATA', 'confLocal', 'jset', 'window', 'esc', `const cfP = null, CFK = '';\n${fn('saudeLocal')}\nsaudeLocal(); saudeLocal();`)(CF, {}, () => [{k:'disp', st:'err', t:'x', s:'y'}], () => {}, {NT:{push:n => av.push(n)}}, x => x);
  assert.deepEqual(CF.it.map(x => x.k), ['meta', 'disp'], 'troca só a parte local'); assert.equal(av.length, 1, 'avisa uma vez só'); assert.equal(CF.at, 1, 'a hora continua sendo a da leitura da Meta'); }
console.log('ordens: todos os casos passaram');
})().catch(e => { console.error(e); process.exit(1); });
