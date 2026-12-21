/* node qa/saude.test.js — caminho dos dados: nada some calado e o gasto é conferido com a Meta. Dados inventados. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const s = fs.readFileSync(path.join(__dirname, '..', 'criativos.js'), 'utf8').replace(/\r\n/g, '\n');
const pega = re => { const m = s.match(re); assert.ok(m, 'não achei ' + re); return m[0]; };
const fn = n => pega(new RegExp(`(?:async )?function ${n}\\([\\s\\S]*?\\n\\}`)), linha = n => pega(new RegExp(`const ${n} = .*`));
const addDays = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
/* dia lido antes de acabar nunca vira definitivo */
{
  let agora = 0; const f = new Function('Date', linha('fimDia') + '\n' + linha('diaVelho') + '\nreturn diaVelho;')({parse:Date.parse, now:() => agora});
  const at = x => ({at:Date.parse(x)}); agora = Date.parse('2026-12-20T12:00:00-03:00');
  assert.equal(f(at('2026-12-10T20:00:00-03:00'), '2026-12-10'), true, 'lido às 20h do próprio dia: incompleto');
  assert.equal(f(at('2026-12-11T09:00:00-03:00'), '2026-12-10'), true, 'a Meta ainda corrige por 3 dias');
  assert.equal(f(at('2026-12-15T09:00:00-03:00'), '2026-12-10'), false, 'fechado');
  assert.equal(f(undefined, '2026-12-10'), true);
}
/* resposta vazia não apaga venda */
{
  const roda = (SALES, novas) => new Function('SALES', 'novas', fn('semSumico') + "\nreturn semSumico(novas, 'api', '2026-12-01', '2026-12-15');")(SALES, novas);
  const tres = Object.fromEntries([1, 2, 3].map(i => [i, {o:'api', d:'2026-12-1' + i}]));
  assert.throws(() => roda(tres, []), /sem nenhuma venda/); roda(tres, [{}]); roda({1:tres[1]}, []);
}
for (const [p, re] of [['api/_leona-core.js', /!Array\.isArray\(r\.sales\)/], ['api/cakto.js', /!Array\.isArray\(j\.results\)/]]) assert.ok(re.test(fs.readFileSync(path.join(__dirname, '..', p), 'utf8')), p);
(async () => {
  /* paginação: nunca devolve metade calado */
  const gall = resp => new Function('gget', 'ReduceDataError', fn('gall') + "\nreturn gall('https://x/?limit=40', 'C2');")(resp, RD);
  class RD extends Error {}
  let n = 0; await assert.rejects(gall(async () => { if (n++) throw new RD('x'); return {data:[1], paging:{next:'https://x/?limit=40&p=2'}}; }), 'parou no meio: erro');
  await assert.rejects(gall(async () => ({data:[1], paging:{next:'https://x/?limit=40'}})), /não terminou/);
  assert.deepEqual(await gall(async () => ({data:[1, 2]})), [1, 2]);
  /* conferência com a Meta: acha o dia diferente, baixa de novo e só acusa erro se continuar diferente */
  const roda = async conserta => {
    const db = {}, dia = (d, sp, at = 9) => { db['act_1|' + d] = {at, rows:[{sp}]}; }; dia('2026-12-10', 5); dia('2026-12-11', 7); dia('2026-12-12', 3); let pedidos = [];
    const r = await new Function('db', 'pedidos', 'conserta', 'addDays', `const CF_DIAS = 45, TZ = 'America/Sao_Paulo', SEC = {tokens:{c2:'x'}}, HRM = {}, DATA = {r:{}}, actId = () => 'act_1', tToday = () => '2026-12-15', G = () => '', brShort = d => d.slice(8) + '/' + d.slice(5, 7);
      const dayList = (a, b) => { const o = []; for (let d = a; d <= b; d = addDays(d, 1)) o.push(d); return o; };
      const IDB = {getMany:async ks => Object.fromEntries(ks.filter(k => db[k]).map(k => [k, db[k]])), putMany:async o => { Object.assign(db, o); }};
      const gall = async () => [{date_start:'2026-12-10', spend:'5.00'}, {date_start:'2026-12-11', spend:'9.50'}, {date_start:'2026-12-12', spend:'3'}], fusoDe = async () => 'America/Sao_Paulo';
      const loadAccount = async (a, fr) => { pedidos.push([fr.start, fr.end, db['act_1|2026-12-11'].at]); if (conserta) db['act_1|2026-12-11'] = {at:99, rows:[{sp:9.5}]}; };
      ${linha('somaDia')}\n${linha('diaDif')}\n${fn('confMeta')}\nreturn confMeta({id:'c2', label:'C2'});`)(db, pedidos, conserta, addDays);
    return {r, pedidos}; };
  let x = await roda(true); assert.deepEqual(x.pedidos, [['2026-12-11', '2026-12-11', 0]], 'só o dia errado é baixado'); assert.equal(x.r.out[0].st, 'fix'); assert.equal(x.r.fix, 1);
  x = await roda(false); assert.equal(x.r.out[0].st, 'err'); assert.ok(/US\$ 2,50\): 11\/12/.test(x.r.out[0].s), x.r.out[0].s); assert.equal(x.r.fix, 0);
  /* dólar: a 1ª cotação do dia não congela, e falha não trava a próxima tentativa */
  const fx = async (resp, C) => { const ss = {}; await new Function('C', 'resp', 'ss', 'addDays', `const TZ = 'America/Sao_Paulo', tToday = () => '2026-12-15', ymd = x => x, saveC = () => {}, warns = [], sessionStorage = {getItem:k => ss[k], setItem:(k, v) => { ss[k] = v; }, removeItem:k => { delete ss[k]; }};
      const fto = async () => ({json:async () => resp}); ${fn('fetchFxDaily')}\nreturn fetchFxDaily('2026-12-10', '2026-12-15');`)(C, resp, ss, addDays); return ss; };
  const q = (d, h, bid) => ({timestamp:Date.parse(`${d}T${h}:00:00-03:00`) / 1000, bid:String(bid)});
  const C = {fx:{auto:true, rate:5, daily:{'2026-12-14':5.5, '2026-12-10':5.1}}};
  await fx([q('2026-12-14', '18', 5.8), q('2026-12-14', '09', 5.5), q('2026-12-10', '18', 5.2)], C);
  assert.deepEqual(C.fx.daily, {'2026-12-14':5.8, '2026-12-10':5.2}); assert.equal(C.fx.dv, 2);
  assert.deepEqual(await fx({status:500}, C), {}, 'falhou: tenta de novo no próximo Atualizar'); assert.equal(C.fx.daily['2026-12-14'], 5.8);
  /* motivo da venda sem anúncio */
  const pq = new Function(fn('semAnuncioPq') + '\nreturn semAnuncioPq;')();
  assert.ok(/não mandou o anúncio/.test(pq({o:'api', ln:'55'}))); assert.ok(/não está nas contas/.test(pq({sid:'1'}))); assert.ok(/sem passar por anúncio/.test(pq({o:'cakto'}))); assert.ok(/não leva o ID/.test(pq({o:'cakto', lk:'a'})));
  /* anúncio do contato: texto "{source_id}" não vale; o que chegou depois vale */
  const ad = new Function(linha('adLead') + '\nreturn adLead;')();
  assert.equal(ad({a:'{source_id}', s:'120250858679300620'}), '120250858679300620'); assert.equal(ad({a:'52590592321756', s:'120250858679300620'}), '52590592321756'); assert.equal(ad({a:'{source_id}', s:1}), null); assert.equal(ad({a:null, s:null}), null);
  const ps = by => new Function('NL', 'tzParts', linha('adLead') + '\n' + linha('LOTE') + '\n' + linha('loteK') + '\n' + fn('lotes') + '\n' + fn('leadsReais') + '\n' + fn('presos') + '\n' + linha('presoMuito') + "\nconst p = presos(Date.parse('2026-12-16T18:00:00-03:00')); return [p.n, p.de, presoMuito(p)];")({by}, d => { const x = new Date(+d - 3 * 36e5).toISOString(); return {date:x.slice(0, 10), hour:+x.slice(11, 13)}; });
  const L = (n, d, h, a) => Array.from({length:n}, () => ({d, h, a}));
  assert.deepEqual(ps([...L(5, '2026-12-16', 10, null), ...L(20, '2026-12-16', 11, '120250858679300620'), ...L(9, '2026-12-15', 9, null)]), [5, 25, true], 'mais de 24 h não conta');
  assert.deepEqual(ps([...L(3, '2026-12-16', 10, null), ...L(5, '2026-12-16', 11, '120250858679300620')]), [3, 8, false], 'poucos: não avisa');
  /* lista do disparo (todos no mesmo minuto, sem anúncio) não é contato esperando anúncio; quem clicou num anúncio depois conta */
  const im = (n, a) => Array.from({length:n}, () => ({d:'2026-12-16', h:12, m:12, a}));
  assert.deepEqual(ps([...im(50, null), ...im(1, '120250858679300620'), ...L(2, '2026-12-16', 10, null), ...L(20, '2026-12-16', 11, '120250858679300620')]), [2, 23, false], 'lista do disparo fora da conta');
  assert.deepEqual(ps([...im(5, null), ...L(20, '2026-12-16', 11, '120250858679300620')]), [5, 25, true], '5 no mesmo minuto ainda é preso de verdade');
  console.log('ok: saúde dos dados');
})().catch(e => { console.error(e); process.exit(1); });
