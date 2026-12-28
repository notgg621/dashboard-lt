/* node qa/sino.test.js — venda de hoje nunca some do sino */
const fs = require('fs'), path = require('path'), assert = require('assert');
const nt = fs.readFileSync(path.join(__dirname, '..', 'notif.js'), 'utf8').replace(/\r\n/g, '\n'), pega = r => { const m = nt.match(r); assert.ok(m, 'não achei ' + r); return m[0]; };
const cod = [/  const poda = .*/, /  const pend = new Set.*/, /  const nome = .*/, /  const cartao = .*/, /  function repoe\(list\)\{[\s\S]*?\n  \}/, /  function push\(n[\s\S]*?syncBell\(\); \}/, /  const seen = id.*/].map(pega).join('\n') + '\n}';
const novo = st => new Function('st', `const MAX = 30, esc = x => x, brl = v => 'R$ ' + v, save = () => {}, saveSoon = save, syncBell = save, renderPanel = save, panel = {classList:{contains:() => false}}, addEventListener = save;
  let fila = null, lastPushKey = '', lastPushAt = 0;
  ${cod.replace(/\n\}$/, '').replace(/(  const seen = id.*)/, '}\n$1')}\nreturn {push, repoe, seen, poda, pend, segura:v => fila = v};`)(st);
const h0 = new Date().setHours(0, 0, 0, 0), agora = Date.now(), v = (id, ts, x = {}) => ({id, v:20, nm:'ANA', cr:'ctv 184', at:new Date(ts).toISOString(), man:false, ...x}), S0 = () => ({boot:true, seen:{}, list:[]});
const vendas = st => st.list.filter(x => x.k === 'sale');
/* 1 venda + 200 avisos miúdos: a venda fica, o resto para em 30 */
let st = S0(), n = novo(st); n.push({k:'sale', sid:'a', title:'Venda aprovada!', body:'', ts:agora});
for (let i = 0; i < 200; i++) n.push({k:'lead', title:'Leads +' + i, body:''});
assert.equal(vendas(st).length, 1); assert.equal(st.list.length, 31); assert.equal(st.list[0].title, 'Leads +199');
/* 60 vendas no dia: ficam as 60 */
st = S0(); n = novo(st); for (let i = 0; i < 60; i++) n.push({k:'sale', sid:'v' + i, title:'Venda aprovada!', body:'' + i, ts:agora}); assert.equal(vendas(st).length, 60);
/* venda de dias passados entra no limite normal */
assert.equal(n.poda(Array.from({length:50}, () => ({k:'sale', ts:h0 - 9e7, at:h0 - 9e7}))).length, 30);
/* repõe a que faltou, no lugar certo e uma vez só */
st = S0(); n = novo(st); const t1 = h0 + 1; st.seen['s:x'] = 1; st.list = [{k:'lead', title:'novo', at:t1 + 5}, {k:'lead', title:'velho', at:t1 - 5}];
assert.equal(n.repoe([v('x', t1)]), 1); assert.equal(st.list[1].sid, 'x'); assert.ok(/ctv 184/.test(st.list[1].body)); assert.equal(n.repoe([v('x', t1)]), 0);
/* aviso antigo sem o id da venda não duplica */
st = S0(); n = novo(st); st.seen['s:x'] = 1; st.list = [{k:'sale', ts:t1, sub:'Ana', at:t1}]; assert.equal(n.repoe([v('x', t1)]), 0);
/* não volta: limpa por ele, não avisada ainda, à mão, conciliada, esperando o criativo, na fila, de ontem */
const nao = (f, x = {}, ts = t1) => { st = S0(); n = novo(st); st.seen['s:x'] = 1; f(); assert.equal(n.repoe([v('x', ts, x)]), 0); };
nao(() => st.limpo = agora + 1); nao(() => delete st.seen['s:x']); nao(() => {}, {man:true}); nao(() => n.seen('x')); nao(() => n.pend.add('x')); nao(() => n.segura([[{sid:'x'}, {}]])); nao(() => {}, {}, h0 - 1);
/* outra aba avisou enquanto esta repôs: fica uma */
st = S0(); n = novo(st); st.seen['s:x'] = 1; n.repoe([v('x', t1)]); n.push({k:'sale', sid:'x', title:'Venda aprovada!', body:'', ts:t1}); assert.equal(vendas(st).length, 1);
/* duas Marias com o mesmo valor e criativo, juntas: as duas aparecem */
st = S0(); n = novo(st); for (const sid of ['m1', 'm2']) n.push({k:'sale', sid, title:'Venda aprovada!', body:'igual', sub:'Maria', ts:agora}); assert.equal(vendas(st).length, 2);
console.log('sino ok');
