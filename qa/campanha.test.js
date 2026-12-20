/* node qa/campanha.test.js — 20/12: venda ligada depois conta na linha da campanha, e aviso nunca contradiz a tabela. Dados inventados. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const le = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n'), s = le('criativos.js'), n = le('notif.js');
const pega = re => { const m = s.match(re); assert.ok(m, 'não achei ' + re); return m[0]; };
const fn = x => pega(new RegExp(`(?:async )?function ${x}\\([\\s\\S]*?\\n\\}`)), linha = x => pega(new RegExp(`const ${x} = .*`));
/* ---- venda ligada depois acha a campanha, só com prova ---- */
const ADS = {100:{k:'ctv 160', l:'ctv 160', a:'c2'}, 201:{k:'ctv 41', l:'ctv 41', a:'c2'}, 202:{k:'ctv 41', l:'ctv 41', a:'c3'}, 300:{k:'ctv 9', l:'ctv 9', a:'c2', miss:true}};
const LEADS = {55:{a:'{source_id}', s:'202'}, 66:{a:'201'}}, C = {links:{sale:{}, source:{}}};
const T = new Function('C', 'ADS', 'LEADS', 'adIdOf', 'SALES', 'saveC', [fn('linkAd'), linha('linkOf'), fn('attribAd'), fn('guardaAd')].join('\n') + '\nreturn {linkAd, attribAd, guardaAd};')(C, ADS, LEADS, x => x.sid, {a:{id:'a', ln:'55'}, b:{id:'b'}}, () => {});
const liga = (v, lk) => { C.links.sale = {[v.id]:lk}; return T.attribAd(v); };
assert.deepEqual(liga({id:'a'}, {k:'ctv 160', l:'ctv 160', auto:1}), {k:'ctv 160', l:'ctv 160', acc:'c2', ad:'100', manual:true}, 'criativo com um anúncio só');
assert.equal(liga({id:'a', ln:'55'}, {k:'ctv 41', l:'ctv 41', auto:1}).ad, '202', 'dois anúncios: vale o do contato');
assert.equal(liga({id:'a', ln:'55', sid:'201'}, {k:'ctv 41', l:'ctv 41'}).ad, '201', 'o da venda vem antes');
assert.equal(liga({id:'a'}, {k:'ctv 41', l:'ctv 41'}).ad, null, 'dois possíveis e sem prova: não chuta');
assert.equal(liga({id:'a', ln:'66'}, {k:'ctv 160', l:'ctv 160'}).ad, '100', 'contato de outro criativo não leva a venda para ele');
assert.equal(liga({id:'a'}, {k:'ctv 9', l:'ctv 9'}).ad, null, 'anúncio que não existe mais não vale');
C.links.sale = {a:{k:'ctv 41', l:'ctv 41', auto:1}, b:{k:'ctv 41', l:'ctv 41'}}; assert.equal(T.guardaAd(), 1); assert.equal(C.links.sale.a.ad, '202'); assert.equal(C.links.sale.b.ad, undefined);
/* ---- só avisa com a conta fechada ---- */
const fi = d => new Function('DATA', 'busy', 'AUN', 'errs', pega(/const firme = .*/) + '\nreturn firme();')(d.DATA ?? {at:Date.now()}, !!d.busy, !!d.AUN, d.errs || []);
assert.equal(fi({}), true);
for (const d of [{busy:1}, {AUN:1}, {DATA:{at:Date.now(), stale:true}}, {DATA:{at:Date.now() - 36e5}}, {errs:[['Leona', 'x']]}]) assert.equal(fi(d), false);
/* ---- texto e travas em notif.js ---- */
const chk = n.match(/\n  function check\(D\)\{[\s\S]*?\n  \}/)[0];
const avisa = ck => { const out = []; new Function('window', 'spHour', 'once', 'st', 'push', 'brl', 'esc', chk + '\nreturn check;')({CR:{dayByOffer:() => []}}, () => 12, (k, x) => out.push(x), {seen:{}}, x => out.push(x), v => 'R$ ' + v.toFixed(2).replace('.', ','), x => x)({ck}); return out; };
/* etiquetas automáticas saíram em 20/12: nem com dado antigo na mão o aviso volta */
const velho = {firme:true, presos:false, esc3:{key:'a', label:'ctv 1', roi:2, sn:2, sv:50, sp:20, camps:1}, att:[{key:'b', label:'ctv 2', cls:'cortar', why:'x', sp3:60, sn3:0}]};
assert.equal(avisa(velho).length, 0, 'não manda escalar nem cortar');
assert.equal(avisa({firme:false, cansa:[{key:'c', label:'ctv 3', de:2, para:1, n:9}]}).length, 0, 'conta aberta: nenhum aviso');
assert.equal(avisa({firme:true, cansa:[{key:'c', label:'ctv 3', de:2, para:1, n:9}]}).length, 1, 'Cansando continua');
const r = le('resumo.js');
for (const [nome, txt] of [['criativos.js', s], ['notif.js', n], ['resumo.js', r]]) for (const x of ['noAr(', 'classify(', 'decide(', 'CLS[', '.cls?.[0]', 'ck.esc3', 'ck.att', "'Pedindo Atenção'", 'ru-cortar', 'rc14P', 'fatInfo']) assert.ok(!txt.includes(x), nome + ' ainda tem ' + x);
console.log('campanha: tudo certo');
