/* node qa/ofertas.test.js — uma oferta nunca recebe dinheiro de outra. Dados inventados.
   Roda o código real de criativos.js (regras de oferta) e de index.html (salvar, ocultar, total de Todas). */
const assert = require('assert'), fs = require('fs'), path = require('path');
const ler = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
const s = ler('criativos.js'), h = ler('index.html');
const pega = (t, re) => { const m = t.match(re); assert.ok(m, 'não achei ' + re); return m[0]; };
const fn = (n, t = s) => pega(t, new RegExp(`(?:async )?function ${n}\\([\\s\\S]*?\\n\\}`));

/* 1) conta cuja oferta sumiu não é religada a outra */
{
  const C = {accounts:[{id:'c3', label:'C3', offerId:'cro', offer:'Crochê'}, {id:'c5', label:'C5', offerId:'sumiu', offer:'Porteira'}, {id:'n', label:'C9', offerId:null, offer:'Porteira nova'}], offer:{panelId:'cro', panelName:'Crochê'}};
  const S = {offers:[{id:'cro', name:'Crochê'}, {id:'por2', name:'Porteira'}]};
  const ctx = {C, S};
  const src = fn('linkOffers');
  const livres = {saveC:() => {}, SHARED:'*', panelOffer:() => S.offers[0], offerOf:id => S.offers.find(o => o.id === id) || null, normOf:x => String(x || '').toLowerCase().trim(), findOfferByName:n => S.offers.find(o => n.toLowerCase().includes(o.name.toLowerCase())) || null, sameOffer:(a, b) => a === b};
  new Function('C', 'S', ...Object.keys(livres), src + '\nlinkOffers();')(C, S, ...Object.values(livres));
  assert.equal(C.accounts[0].offerId, 'cro'); assert.equal(C.accounts[1].offerId, 'sumiu', 'continua guardada; não vira crochê'); assert.ok(!C.accounts[2].offerId, 'nome parecido não serve');
}
/* 2) salvar nunca perde oferta; excluir de propósito e restaurar cópia continuam funcionando */
{
  const ini = {offers:[{id:'a'}, {id:'b'}], entries:[]}, ls = {k:JSON.stringify(ini)};
  const T = new Function('localStorage', 'S0', `const KEY = 'k'; let S = S0; ${pega(h, /function load\(\)\{.*/)}\n${pega(h, /const delOff = [\s\S]*?catch\(_\)\{\} \} \}/)}\nreturn {save, delOff, troca:v => trocaTudo = v, S:() => S, set:x => S = x};`)({getItem:k => ls[k], setItem:(k, v) => ls[k] = v}, {offers:[{id:'a'}], entries:[]});
  const ids = () => JSON.parse(ls.k).offers.map(o => o.id).join();
  T.save(); assert.equal(ids(), 'a,b', 'aba antiga não apaga a oferta b');
  T.set({offers:[{id:'a'}], entries:[]}); T.delOff.add('b'); T.save(); assert.equal(ids(), 'a', 'excluída de propósito');
  T.set({offers:[{id:'z'}], entries:[]}); T.troca(true); T.save(); assert.equal(ids(), 'z', 'restaurar cópia troca tudo');
}
/* 3) Todas = soma das ofertas + ocultas + sem oferta, uma vez cada */
{
  const S = {ui:{offer:'all'}, offers:[{id:'a'}, {id:'b', hide:true}], entries:[]};
  const live = {a:{inv:10, fat:30, rows:1}, b:{inv:5, fat:0, rows:1}, __pend:{inv:2, fat:7, rows:1}};
  const win = {CR:{liveDay:id => live[id], range:() => ({start:'2026-12-14', end:'2026-12-15'})}};
  const roda = () => new Function('S', 'window', 'today', 'addDays', `${pega(h, /const SEM = .*/)}\n${pega(h, /const scoped = .*/)}\n${fn('scopedLive', h)}\nreturn scopedLive();`)(S, win, () => '2026-12-15', (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10));
  let L = roda(); const so = k => L.reduce((x, e) => x + e[k], 0);
  assert.equal(so('inv'), 34); assert.equal(so('fat'), 74); assert.equal(new Set(L.map(e => e.offerId + e.date)).size, L.length, 'nada em dobro');
  S.ui.offer = 'a'; L = roda(); assert.equal(so('inv'), 20, 'na oferta entra só o dela');
}
/* 4) venda de oferta que saiu da lista, ou de produto que ninguém conhece, fica sem oferta */
{
  const cro = {id:'cro', name:'Crochê'}, S = {offers:[cro]}, lost = new Set(['pr:Mapa']);
  const bloco = pega(s, /const semDono = [\s\S]*?const offerForSale = .*/);
  const of = new Function('S', 'C', 'saleOffer', 'offerOf', 'attribAd', 'autoRules', 'accSetOf', 'isMain', bloco + '\nreturn offerForSale;')(S, {offer:{panelName:'Crochê'}}, x => x.pr === 'Boneca' ? cro : null, id => S.offers.find(o => o.id === id) || null, () => null, () => ({lost}), () => new Set(['c3']), o => o?.id === 'cro');
  assert.equal(of({pr:'Boneca', d:'2026-12-19'}), cro);
  assert.equal(of({pr:'Mapa', d:'2026-12-10'}), null, 'produto de oferta excluída');
  assert.equal(of({of:'sumiu', d:'2026-12-18'}), null, 'venda manual de oferta excluída');
  assert.equal(of({pr:'Produto novo', d:'2026-12-20'}), null, 'produto desconhecido não vai para o crochê');
  assert.equal(of({pr:'', d:'2026-12-20'}), cro);
}
/* 5) pixel e produto com dono que sumiu não são herdados, e não existe mais excluir com dados */
assert.ok(/if \(lost\.has\('px:' \+ px\)/.test(s)); assert.ok(/lost\.has\('pr:' \+ s\.pr\)\) continue/.test(s));
assert.ok(/CR\?\.offerUsed\?\.\(o\.id\) !== false\) return toast/.test(h)); assert.equal(h.split('S.offers.filter(f => f !== o)').length, 2); assert.ok(!/S\.entries\s*=\s*S\.entries\.filter\(e\s*=>\s*e\.offerId\s*!==/.test(h));
/* 6) auditoria de 19/12: toda tela usa a mesma regra de dono */
{
  const cro = {id:'cro', name:'Crochê'}, card = {id:'card', name:'Cardigã'}, gem = {id:'gem', name:'Crochê'};
  const monta = (ativa, entries = []) => {
    const S = {offers:[cro, card, gem], entries}, C = {accounts:[{id:'c2', offerId:'cro'}, {id:'c5', offerId:'card'}, {id:'solta', offerId:null, offer:''}], offer:{panelId:'cro', panelName:'Crochê'}, excludedProducts:[]};
    const ADS = {a1:{a:'c2'}, a2:{a:'c2'}, a3:{a:'solta'}}, PEND = {id:'__pend'};
    const DATA = {rows:[{acc:'c2', ad:'a1'}, {acc:'c2', ad:'a2'}]}, live = {cro:{inv:10, fat:20}, card:{inv:2, fat:0}, gem:null, __pend:{inv:1, fat:5}};
    const NL = {by:[{d:'2026-12-19', a:'a1'}, {d:'2026-12-19', a:'a2'}, {d:'2026-12-19', a:''}, {d:'2026-12-19', a:'a3'}, {d:'2026-12-18', a:'a1'}]};
    const src = [/const accIs = .*/, /const accInOffer = .*/, /const accSetOf = .*/, /const accsForOffer = .*/, /const rowMine = .*/, /const panelOffer = .*/, /const isMain = .*/, /const adLead = .*/, /const LOTE = .*/, /const loteK = .*/].map(r => pega(s, r)).join('\n') + '\n' + fn('lotes') + '\n' + fn('leadsReais') + '\n' + fn('leadsFor') + '\n' + fn('hojeDe');
    const ctx = {S, C, ADS, PEND, DATA, NL, SHARED:'*', activeOffer:() => S.offers.find(o => o.id === ativa) || null, offerOf:id => S.offers.find(o => o.id === id) || null, accOffer:a => S.offers.find(o => o.id === a.offerId)?.name || a.offer || '',
      accById:id => C.accounts.find(a => a.id === id), sameOffer:(a, b) => a.toUpperCase() === b.toUpperCase(), rowOffer:x => x.ad === 'a2' ? card : null, adOffer:id => id === 'a2' ? card : null, liveDay:id => live[id], normOf:x => String(x || '').toUpperCase(), findOfferByName:() => assert.fail('com ID guardado não se procura por nome')};
    return new Function(...Object.keys(ctx), src + '\nreturn {accInOffer, accSetOf, accsForOffer, panelOffer, isMain, leadsFor, hojeDe, C};')(...Object.values(ctx));
  };
  const T = monta('card'), t = '2026-12-19';
  assert.deepEqual(T.hojeDe(t), {inv:2, fat:0}, 'Hoje do Cardigã não mostra o gasto do crochê');
  assert.deepEqual(monta(null).hojeDe(t), {inv:13, fat:25}, 'Todas soma tudo, com o que está sem oferta');
  assert.deepEqual(monta('cro', [{offerId:'cro', date:t, inv:12, fat:20}]).hojeDe(t), {inv:12, fat:20});
  assert.deepEqual([cro, card, gem].map(o => T.leadsFor(t, t, o).length), [2, 1, 0], 'contato segue a oferta do anúncio; o de conta solta não é de ninguém');
  assert.equal(T.leadsFor(t, t, null).length, 4);
  assert.deepEqual(T.accsForOffer(card).map(a => a.id), ['c2', 'c5'], 'lê também a conta de outra oferta onde ela anuncia');
  assert.ok(!monta('cro').accInOffer('solta'), 'conta sem oferta não vai para a principal');
  assert.deepEqual([cro, card, gem].map(o => T.isMain(o)), [true, false, false], 'nome igual não divide a principal');
  T.C.offer.panelId = 'sumiu'; T.C.offer.panelName = 'Outra'; assert.equal(T.panelOffer(), null, 'principal que sumiu não vira outra parecida');
}
assert.ok(!/sameOffer\([^)]*C\.offer\.panelName\)/.test(s), 'principal só pelo ID'); assert.ok(!/\|\| panelOffer\(\)\)/.test(s), 'oferta desconhecida não vira a principal');
/* oferta ligada só por campanha: o dinheiro dela aparece, e a soma fecha */
{
  const b = {id:'b', name:'B'};
  const f = new Function('S', 'C', 'DATA', 'SALES', 'PEND', 'accSetOf', 'isMain', 'iofF', 'rateFor', 'rowMine', 'saleMine', s.match(/^const medDe = .*$/m)[0] + '\n' + fn('liveDaysOf') + '\nreturn liveDaysOf;')({offers:[b]}, {excludedProducts:[]}, {rows:[{d:'1', sp:2, cur:'BRL', of:'b'}]}, {x:{d:'1', v:30, of:'b'}}, {id:'__pend'}, () => new Set(), () => false, () => 1, () => 1, (x, o) => x.of === o.id, (x, o) => x.of === o.id);
  assert.deepEqual(f('b'), {1:{inv:2, fat:30, rows:1}});
}
/* 7) cópia automática: nunca leva as chaves */
assert.ok(/const CPK = \['painel-lt-v1', CK, VK\];/.test(s)); assert.ok(/COPIA\.diaria\(\)/.test(s));
/* aviso "de qual oferta é?": conta cadastrada avisa; conta tirada das Configurações (C5) não, mesmo com anúncio guardado */
{
  const corpo = pega(s, /pendingList\(\)\{[\s\S]*?\n  \},/).replace(/,$/, '');
  const ADS = {1:{a:'c2', c:'nova', px:'9', st:'ACTIVE'}, 2:{a:'fora', c:'C5 | Vendas', px:'8', st:'ACTIVE'}, 3:{a:'fora', c:'C5 | pagina', pg:'7', st:'ACTIVE'}};
  const contas = [{id:'c2', label:'C2'}], accById = id => contas.find(x => x.id === id);
  const L = new Function('S', 'ADS', 'PXN', 'autoRules', 'adSt', 'setSt', 'ST_OFF', 'accById', 'accLabel', `${pega(s, /const accFora = [^\n]*/)}\n${pega(s, /const isOn = [^\n]*/)}\nreturn ({${corpo}}).pendingList();`)({}, ADS, {}, () => ({pend:{9:true, 8:true}, pgPend:{7:true}, byName:() => null}), A => A.st, () => '', [], accById, id => accById(id)?.label || '—');
  assert.deepEqual(L.map(g => g.camps[0]), ['nova']); assert.deepEqual(L[0].accs, ['C2']);
  assert.ok(/!A\.a \|\| accFora\(A\) \|\| !adInOffer\(id\)/.test(s), 'campanha de conta tirada também não aparece na tabela');
}
/* 8) oferta com número próprio (o.cx) só recebe o que tem o ID dela; o nome não liga nada (23/12: "Amigurumis" puxou 4 vendas antigas do gnomo) */
{
  const cro = {id:'cro', name:'Crochês x1'}, lat = {id:'lat', name:'Crochês Latam'}, bib = {id:'bib', name:'Bíblia'}, ami = {id:'ami', name:'Amigurumis', ids:['111', '41054', '999'], cx:[{id:'94949', de:'2026-12-22'}]};
  const G = 'Guinomo Amigurumi Crochê', roda = (offers, learn = {}, ADS = {}, PXN = {}) => {
    const S = {offers}, C = {learnOffer:learn, pinOffer:{}, accounts:[{id:'c2', offerId:'cro'}], links:{sale:{}}}, SALES = {g:{id:'g', pr:G, d:'2026-09-21'}, c:{id:'c', pr:'Cardigã', d:'2026-12-18'}};
    const src = [/const PEND = .*/, /const ST_OFF = .*/, /const setSt = .*/, /const adSt = .*/, /const accFora = .*/, /const isOn = .*/, /const soId = .*/, /const isManual = .*/, /const OFF_STOP = .*/, /const offStem = .*/, /const NAME_W = .*/, /const offWords = .*/, /const accOff = .*/, /let AUTO = null.*/, /let ART = null.*/, /const campPg = [\s\S]*?\n\};/, /const campPx = [\s\S]*?\n\};/].map(r => pega(s, r)).join('\n') + '\nlet CPG = {}, CPGv = -1, CPX = {}, CPXv = -1;\n' + fn('autoRules') + '\n' + fn('autoRules1') + '\n' + fn('ruleOffer');
    const ctx = {S, C, SALES, ADS, PXN, LVV:1, SV:1, SHARED:'*', adIdOf:() => '', accById:id => C.accounts.find(a => a.id === id), accOffer:() => 'Crochês x1', accLabel:x => x, sameOffer:(a, b) => a === b, saveC:() => {}, tToday:() => '2026-12-23', normOf:x => String(x || '').toLowerCase(), offerOf:id => offers.find(o => o.id === id) || null};
    return {C, ...new Function(...Object.keys(ctx), src + '\nreturn {R:autoRules(), ruleOffer, PEND};')(...Object.values(ctx))};
  };
  const antes = {['pr:' + G]:{o:'cro', w:'pelo nome'}};
  assert.equal(roda([cro, lat, ami], {...antes}).R.prod[G], 'cro', 'produto com dono não muda por causa da oferta nova');
  assert.notEqual(roda([cro, lat, ami]).R.prod[G], 'ami', 'sem dono, o nome também não liga');
  assert.notEqual(roda([cro, lat, ami], {['pr:' + G]:{o:'ami', w:'pelo nome'}}).R.prod[G], 'ami', 'gravação errada de 22/12 não vale mais');
  assert.equal(roda([cro, lat, {...ami, cx:[], ids:[]}], {...antes}).R.prod[G], 'cro', 'vale para qualquer oferta nova, mesmo sem número próprio');
  const px = roda([cro, bib, {id:'bri', name:'Brincadeiras'}], {'px:7':{o:'bib', w:'pelo nome do pixel'}}, {}, {7:{n:'Brincando'}}); assert.equal(px.R.pix['7'], 'bri', 'pixel continua corrigido');
  const T = roda([cro, lat, ami]);
  assert.equal(T.ruleOffer('111', 'nome trocado').id, 'ami'); assert.equal(T.R.ids['41054'], 'ami'); assert.equal(T.R.pix['999'], 'ami');
  assert.equal(T.ruleOffer('222', 'C2 | AMIGURUMIS nova'), T.PEND, 'campanha nova sem o ID pergunta; não cai no crochê nem entra pelo nome');
  assert.equal(T.ruleOffer('333', 'C2 | ctv 41'), null, 'crochê segue pela conta');
}
console.log('ok: ofertas nunca se misturam');
