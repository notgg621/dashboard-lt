/* Avisos do Atualizar: tudo que subiu na tela é avisado, junto, com o mesmo número, e nada é avisado duas vezes */
const fs = require('fs'), path = require('path'), assert = require('assert');
const ler = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
const s = ler('criativos.js'), nt = ler('notif.js'), pega = (t, re) => { const m = t.match(re); assert.ok(m, 'não achei ' + re); return m[0]; };
const codigo = [/const rowDe = .*/, /const offTag = .*/, /function hojeDaOferta\([\s\S]*?\n\}/, /function notifyOfferDeltas\([\s\S]*?\n\}/, /function avisaTudo\([\s\S]*?\n\}/].map(r => pega(s, r)).join('\n');
const vendas = [/  const pend = new Set.*/, /  const novas = .*/, /  const nome = .*/, /  const cartao = .*/, /  function sales\(list\)\{[\s\S]*?\n  \}/].map(r => pega(nt, r)).join('\n');
/* uma aba: guarda (localStorage) é dividida entre as abas, o resto é de cada uma */
function aba(mundo, guarda){
  const ls = {getItem:k => guarda[k] ?? null, setItem:(k, v) => { guarda[k] = v; }};
  return new Function('mundo', 'localStorage', `
    const KEY = 'nt', st = {boot:true, seen:{...(JSON.parse(localStorage.getItem(KEY) || '{}').seen || {})}}, save = () => localStorage.setItem(KEY, JSON.stringify({seen:st.seen})), brl = v => 'R$ ' + v, esc = x => x;
    let saiu = []; const push = n => saiu.push(n);
    ${vendas}
    const window = {NT:{push, novas, sales, errors(){}}}, OSNAP_K = 'snap', S = {offers:[{id:'x', name:'X1', color:'#fff'}, {id:'p', name:'Página'}]};
    let DATA = {rows:[]}, SALES = {}, LEADS = [], errs = [], manualRef = false, OFFER_SNAP = JSON.parse(localStorage.getItem(OSNAP_K) || 'null');
    const C = {excludedProducts:['fora']}, tToday = () => mundo.dia, iofF = () => 1, rateFor = () => 5, lendo = f => f();
    const rowOffer = r => S.offers.find(o => o.id === r.of) || null, isShared = () => false, accById = a => a, accIs = (a, o) => a === o.id, accSetOf = o => new Set([o.id]), isMain = o => o.id === 'x';
    const saleMine = (v, o) => v.of === o.id, offerForSale = v => S.offers.find(o => o.id === v.of), leadsFor = (a, b, o) => LEADS.filter(l => l.d === a && l.of === o.id);
    const CR = {salesRecent:() => Object.values(SALES).map(v => ({id:v.id, d:v.d, v:v.v, nm:'Ana', cr:'', at:'2026-12-20T15:00:00Z', man:v.o === 'manual', offer:{name:v.of}}))};
    ${codigo}
    const tela = () => Object.fromEntries(S.offers.map(o => [o.id, hojeDaOferta(o, mundo.dia)]));
    return {tela, atualiza(falha){ saiu = []; errs = falha ? [['Meta', 'x']] : []; DATA = {rows:JSON.parse(JSON.stringify(mundo.rows))}; SALES = JSON.parse(JSON.stringify(mundo.sales)); LEADS = [...mundo.leads]; avisaTudo(); return saiu.map(n => n.title + (n.offer?.name && n.offer.name !== 'X1' && n.offer.name !== 'x' ? ' @' + n.offer.name : '')); },
      sozinho(id){ const v = mundo.sales[id]; saiu = []; sales([{id, v:v.v, nm:'Ana', at:'2026-12-20T15:00:00Z', man:false, offer:{name:v.of}}]); return saiu.length; }, textos:() => saiu.map(n => n.body)};`)(mundo, ls);
}
const novo = () => ({dia:'2026-12-20', rows:[{d:'2026-12-20', of:'x', cur:'BRL', sp:10, cl:5, cv:3, ld:3, ic:0}], leads:[{d:'2026-12-20', of:'x'}], sales:{}});
const lead = (m, of = 'x') => m.leads.push({d:m.dia, of}), venda = (m, id, o = 'api', of = 'x') => { m.sales[id] = {id, d:m.dia, v:20, o, of}; };
let m = novo(), g = {}, a = aba(m, g);
assert.deepEqual(a.atualiza(), [], 'primeira vez só guarda a base');
/* o print dele: gasto e clique subiram e o contato também, mas a Meta ainda não contou a conversa */
m.rows[0].sp += 4.94; m.rows[0].cl += 2; lead(m); venda(m, 'v1');
assert.deepEqual(a.atualiza(), ['Investido +R$ 4,94', 'Cliques +2', 'Leads +1', 'Venda aprovada!'], 'os quatro juntos, venda em cima');
assert.deepEqual(a.atualiza(), [], 'nada novo, nada avisado');
/* conversa da Meta subiu sem contato novo na tela: não inventa lead */
m.rows[0].cv++; m.rows[0].ld++; assert.deepEqual(a.atualiza(), []);
/* venda que já avisou sozinha e só agora entrou na tela */
venda(m, 'v2'); assert.equal(a.sozinho('v2'), 1); lead(m);
assert.deepEqual(a.atualiza(), ['Leads +1'], 'venda já avisada não aparece de novo');
/* uma já avisada e uma nova */
venda(m, 'v3'); a.sozinho('v3'); venda(m, 'v4'); assert.deepEqual(a.atualiza(), ['Venda aprovada!'], 'só a que ainda não tinha avisado');
/* registrada à mão: ele já viu. Quando a verdadeira entra no lugar dela, o número não sobe */
venda(m, 'm1', 'manual'); assert.deepEqual(a.atualiza(), []);
delete m.sales.m1; venda(m, 'v5'); a.sozinho('v5'); assert.deepEqual(a.atualiza(), []);
/* outra aba aberta atualiza antes: esta continua avisando o que subiu nela */
const b = aba(m, g); lead(m); m.rows[0].cl++; assert.deepEqual(b.atualiza(), ['Cliques +1', 'Leads +1']); assert.deepEqual(a.atualiza(), ['Cliques +1', 'Leads +1']);
/* abrir a página: o que mudou desde a última vez aparece */
lead(m); assert.deepEqual(aba(m, g).atualiza(), ['Leads +1']); a.atualiza();
/* fonte falhou e veio menos: não avisa a volta como novidade */
const cheio = m.rows; m.rows = []; assert.deepEqual(a.atualiza(true), []); m.rows = cheio; m.rows[0].cl += 3; assert.deepEqual(a.atualiza(), ['Cliques +3']);
/* duas ofertas nunca se misturam */
m.rows.push({d:m.dia, of:'p', cur:'USD', sp:1, cl:4, cv:0, ic:2}); lead(m);
assert.deepEqual(a.atualiza(), ['Leads +1', 'Investido +R$ 5,00 @Página', 'Checkouts +2 @Página', 'Cliques +4 @Página']);
/* virou o dia: conta desde zero */
m.dia = '2026-12-21'; lead(m); assert.deepEqual(a.atualiza(), ['Leads +1']);
/* 400 cliques sorteados: a soma dos avisos é sempre igual ao que a tela subiu */
{ m = novo(); a = aba(m, {}); a.atualiza(); let sd = 7; const r = n => (sd = sd * 16807 % 2147483647) % n, soma = {Leads:0, Cliques:0, Vendas:0}, ini = a.tela().x; let id = 0;
  for (let i = 0; i < 400; i++){
    for (let k = r(3); k--;) lead(m); m.rows[0].cl += r(4); m.rows[0].sp += r(300) / 100; if (r(2)) m.rows[0].cv++;
    for (let k = r(3); k--;){ venda(m, 'r' + ++id); if (r(2)) a.sozinho('r' + id); }
    const t0 = a.tela().x, av = a.atualiza(), t1 = a.tela().x, n = k => +(av.find(x => x.startsWith(k + ' +')) || '+0').split('+')[1], ap = av.filter(x => x === 'Venda aprovada!').length;
    assert.equal(n('Leads'), t1.cv - t0.cv); assert.equal(n('Cliques'), t1.cl - t0.cl); assert.ok(!av.some(x => x.startsWith('Vendas +'))); assert.ok(ap <= t1.sn - t0.sn); assert.equal(av.some(x => x.startsWith('Investido')), t1.sp - t0.sp >= .01);
  } assert.ok(a.tela().x.cv > ini.cv); }
/* clique: tudo no mesmo instante; abertura: espera os contatos */
assert.ok(/if \(junto\) avisaTudo\(\); else Promise\.resolve\(leadsOk\)\.then\(\(\) => \{ if \(!busy\) avisaTudo\(\); \}\);/.test(s));
console.log('avisos ok');
/* aviso de venda: valor, criativo e cliente, sempre com criativo */
(async () => {
  const mk = cr => new Function('window', `const KEY = 'k', st = {boot:true, seen:{}}, save = () => {}, brl = v => 'R$ ' + v, esc = x => x, localStorage = {getItem:() => null};
    const saiu = []; const push = n => saiu.push(n);\n${vendas}\nreturn {sales, saiu, solta, visto:id => !!st.seen['s:' + id]};`)({CR:cr && {criativoDaVenda:cr}});
  const v = [{id:'a', v:'25,00', nm:'NAIR SOUZA', at:'2026-12-20T15:00:00Z', man:false, offer:{name:'X1'}}];
  let t = mk(async () => 'ctv 156'); t.sales(v); await new Promise(r => setTimeout(r, 20));
  assert.equal(t.saiu.length, 1); assert.ok(/R\$ 25,00/.test(t.saiu[0].body) && /nt-cr">ctv 156/.test(t.saiu[0].body)); assert.equal(t.saiu[0].sub, 'Nair Souza');
  t = mk(null); t.sales([{...v[0], cr:''}]); assert.ok(/Criativo não identificado/.test(t.saiu[0].body), 'nunca sem criativo');
  t = mk(() => Promise.reject(new Error('x'))); t.sales(v); await new Promise(r => setTimeout(r, 20)); assert.ok(/Criativo não identificado/.test(t.saiu[0].body));
  t = mk(() => new Promise(r => setTimeout(() => r('ctv 115'), 15))); t.sales(v); assert.ok(t.visto(v[0].id)); t.solta(); assert.ok(!t.visto(v[0].id), 'F5 no meio da busca: a venda volta a valer para avisar'); await new Promise(r => setTimeout(r, 30)); assert.equal(t.saiu.length, 0);
  t = mk(async () => 'ctv 115'); t.sales(v); await new Promise(r => setTimeout(r, 20)); t.solta(); assert.ok(t.visto(v[0].id), 'já avisada não repete');
  console.log('aviso de venda ok');
})().catch(e => { console.error(e); process.exit(1); });
