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
  const T = new Function('localStorage', 'S0', `const KEY = 'k'; let S = S0; ${pega(h, /function load\(\)\{.*/)}\n${pega(h, /const delOff = [\s\S]*?catch\(e\)\{\} \}/)}\nreturn {save, delOff, troca:v => trocaTudo = v, S:() => S, set:x => S = x};`)({getItem:k => ls[k], setItem:(k, v) => ls[k] = v}, {offers:[{id:'a'}], entries:[]});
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
  const of = new Function('S', 'C', 'saleOffer', 'offerOf', 'attribAd', 'autoRules', 'accSetOf', 'sameOffer', bloco + '\nreturn offerForSale;')(S, {offer:{panelName:'Crochê'}}, x => x.pr === 'Boneca' ? cro : null, id => S.offers.find(o => o.id === id) || null, () => null, () => ({lost}), () => new Set(['c3']), (a, b) => a === b);
  assert.equal(of({pr:'Boneca', d:'2026-12-19'}), cro);
  assert.equal(of({pr:'Mapa', d:'2026-12-10'}), null, 'produto de oferta excluída');
  assert.equal(of({of:'sumiu', d:'2026-12-18'}), null, 'venda manual de oferta excluída');
  assert.equal(of({pr:'Produto novo', d:'2026-12-20'}), null, 'produto desconhecido não vai para o crochê');
  assert.equal(of({pr:'', d:'2026-12-20'}), cro);
}
/* 5) pixel e produto com dono que sumiu não são herdados, e não existe mais excluir com dados */
assert.ok(/if \(lost\.has\('px:' \+ px\)/.test(s)); assert.ok(/lost\.has\('pr:' \+ s\.pr\)\) continue/.test(s));
assert.ok(/CR\?\.offerUsed\?\.\(o\.id\) !== false\) return toast/.test(h)); assert.equal(h.split('S.offers.filter(f => f !== o)').length, 2); assert.ok(!/S\.entries\s*=\s*S\.entries\.filter\(e\s*=>\s*e\.offerId\s*!==/.test(h));
console.log('ok: ofertas nunca se misturam');
