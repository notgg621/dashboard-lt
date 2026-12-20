/* node qa/estado.test.js — estado pelo DDD em todos os formatos de telefone (números inventados). */
const assert = require('assert'), fs = require('fs'), path = require('path');
const s = fs.readFileSync(path.join(__dirname, '..', 'criativos.js'), 'utf8');
const ufOf = new Function(s.match(/const DDD_UF = .*;/)[0] + '\n' + s.match(/const ufOf = ph => \{[\s\S]*?\n\};/)[0] + '\nreturn ufOf;')();
const DDD = eval('(' + s.match(/const DDD_UF = (\{.*\});/)[1] + ')');
const is = (ph, uf) => assert.equal(ufOf(ph), uf, `${ph} devia ser ${uf}`);
/* número inteiro: com e sem nono dígito, com e sem "+", todos os DDDs */
for (const d in DDD) for (const n of ['988887777', '88887777']) { is('+55' + d + n, DDD[d]); is('55' + d + n, DDD[d]); }
/* contato antigo (11 últimos dígitos) */
for (const d in DDD){
  if (d !== '54') is(('55' + d + '988887777').slice(-11), DDD[d]);
  if (d !== '19' && d !== '49') is(('55' + d + '88887777').slice(-11), DDD[d]); /* 12 dígitos: era o erro do RS */
}
is('54988887777', null);  /* 54 com nono dígito ou 49 sem: não chuta */
is('51988887777', 'RS');  /* 19 (SP) sempre tem o nono dígito no WhatsApp */
/* digitado sem o 55, outro país, incompleto */
is('(31) 98888-7777', 'MG'); is('3188887777', 'MG');
is('+5215512345678', null); is('+51988887777', null); is('+351912345678', null); is('+13055551234', null);
is('', null); is(null, null); is('88887777', null);
const core = fs.readFileSync(path.join(__dirname, '..', 'api', '_leona-core.js'), 'utf8');
assert.ok(!/slice\(-11\)/.test(core) && /p: ph \? '\+' \+ ph : ''/.test(core), 'contato novo vem com o telefone inteiro');
/* releitura única: contato cortado vira inteiro, retoma da página salva e para no mais antigo */
(async () => {
  const pega = re => s.match(re)[0];
  const monta = (NL, pages, calls, falha) => new Function('NL', 'leonaRetry', 'saveNL', 'sleep', 'tzParts', 'window', 'console',
    'let busy = false, nlP = null, blP = null; const pintaResumo = () => {};\n' + pega(/const adLead = .*/) + '\n' + pega(/const NLA = .*/) + '\n' + pega(/function addLeads\(list\)\{[\s\S]*?\n\}/) + '\nlet fpP = null;\n' + pega(/function fullPhones\(\)\{[\s\S]*?\n\}/) + '\nfullPhones(); return fpP;')(
    NL, async q => { calls.push(q.page); if (falha === q.page) throw new Error('limite'); return {leads:pages[q.page - 1] || [], has_more:q.page < pages.length}; },
    () => {}, async () => {}, d => ({date:d.toISOString().slice(0, 10), hour:d.getUTCHours(), min:0}), {}, {warn(){}});
  const L = (id, d, p) => ({id, c:d + 'T12:00:00Z', s:null, a:null, p});
  const pages = [[L(4, '2026-12-14', '+554988887777')], [L(3, '2026-12-10', '+555488887777')], [L(2, '2026-12-01', '+557188887777')], [L(1, '2026-11-01', '+551188887777')]];
  const novo = () => ({max:4, by:{4:{d:'2026-12-14', p:'54988887777'}, 3:{d:'2026-12-10', p:'55488887777'}, 2:{d:'2026-12-01', p:'57188887777'}}});
  let NL = novo(), c = []; await monta(NL, pages, c);
  assert.deepEqual(c, [1, 2, 3, 4]); assert.equal(NL.full, 2); assert.deepEqual([4, 3, 2].map(i => ufOf(NL.by[i].p)), ['SC', 'RS', 'BA']);
  c = []; await monta(NL, pages, c); assert.deepEqual(c, []); /* só uma vez */
  NL = novo(); c = []; await monta(NL, pages, c, 3); assert.ok(!NL.full && NL.fp === 2); c = []; await monta(NL, pages, c); assert.deepEqual(c, [2, 3, 4]); assert.equal(NL.full, 2);
  NL = novo(); await monta(NL, [[L(4, '2026-12-14', '54988887777')]], []); assert.ok(!NL.full); /* servidor antigo: não marca como pronto */
  /* anúncio que chegou depois: relê uma vez e grava o ID da Leona no lugar do texto do fluxo */
  NL = {max:9, full:1, by:{9:{d:'2026-12-09', p:'+5554988887777', s:1, a:'{source_id}'}}}; await monta(NL, [[{...L(9, '2026-12-09', '+5554988887777'), s:'120250858679300620', a:'{source_id}'}]], []); assert.equal(NL.by[9].a, '120250858679300620'); assert.equal(NL.full, 2);
  console.log('ok: estado pelo DDD em todos os formatos');
})().catch(e => { console.error(e); process.exit(1); });
