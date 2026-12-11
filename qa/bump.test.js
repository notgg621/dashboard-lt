/* node qa/bump.test.js — compra com order bump vira 1 venda (só em oferta ligada por ID). */
const assert = require('assert'), src = require('fs').readFileSync(require('path').join(__dirname, '..', 'criativos.js'), 'utf8').split('\r\n').join('\n');
const joinBumps = eval('(' + src.match(/function joinBumps\(list, mine\)\{[\s\S]*?\n\}/)[0] + ')');
const CAL = 'c475d1ef-c3ed-4352-a2f0-6aae8ae49e27', mine = p => p === CAL, at = '2026-12-11T15:00:00.123456-03:00';
const o = (id, x) => ({id, offer_type:'main', product_id:CAL, buyer:'ana', currency:'BRL', sold_at:at, amount:17.41, product_name:'Calendário', ...x});
const b = (id, v, x) => o(id, {offer_type:'orderbump', product_id:'b-' + id, product_name:'Brincadeiras ' + id, amount:v, ...x});
const soma = l => Math.round(l.reduce((a, x) => a + x.amount, 0) * 100) / 100;
let l = [b('1', 5.5), o('m'), b('2', 4.2), b('3', 3.1)], r = joinBumps(l, mine);
assert.equal(r.length, 1); assert.equal(r[0].id, 'm'); assert.equal(r[0].amount, 30.21); assert.equal(r[0].bumps.length, 3);
assert.equal(l[1].amount, 17.41); assert.equal(joinBumps(l, mine)[0].amount, 30.21); /* reler não soma de novo */
assert.deepEqual(joinBumps([o('m')], mine), [o('m')]);
/* outra cliente, outra hora e outra moeda não entram */
r = joinBumps([o('m'), b('1', 5, {buyer:'bia'}), b('2', 5, {sold_at:'2026-12-11T16:00:00-03:00'}), b('3', 5, {currency:'USD'})], mine); assert.equal(r.length, 4); assert.equal(r[0].amount, 17.41);
/* duas compras da mesma cliente: cada bump na sua */
r = joinBumps([o('m1'), b('1', 5), o('m2', {sold_at:'2026-12-11T15:01:00.5-03:00'}), b('2', 7, {sold_at:'2026-12-11T15:01:00.5-03:00'})], mine); assert.deepEqual(r.map(x => [x.id, x.amount]), [['m1', 22.41], ['m2', 24.41]]);
/* oferta sem ID ligado (LATAM e antigas) fica igual; upsell segue separado */
l = [o('x', {product_id:'latam'}), b('y', 3)]; assert.deepEqual(joinBumps(l, mine), l);
assert.equal(joinBumps([o('m'), b('u', 9, {offer_type:'upsell'})], mine).length, 2);
assert.equal(soma(joinBumps([o('m'), b('1', 5.55)], mine)), 22.96);
console.log('ok: order bump');
