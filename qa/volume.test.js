/* node qa/volume.test.js — volume da venda e volume dos avisos são separados */
const fs = require('fs'), path = require('path'), assert = require('assert');
const nt = fs.readFileSync(path.join(__dirname, '..', 'notif.js'), 'utf8').replace(/\r\n/g, '\n');
const linha = nt.match(/  const volDe = .*/)[0], vol = st => new Function('st', linha + '; return volDe;')(st);
assert.equal(vol({vol:.2})('sale'), .2); assert.equal(vol({vol:.2, vSale:.05})('sale'), .05); assert.equal(vol({vol:.2, vSale:.05})('other'), .2);
assert.equal(vol({vol:.2, vSale:0})('sale'), 0); assert.equal(vol({})('sale'), .85); assert.equal(vol({vol:9})('other'), 1); assert.equal(vol({vol:NaN})('other'), .85);
/* mexer num não muda o outro */
const bloco = nt.match(/    const v = Math\.max\(0, Math\.min\(100[\s\S]*?save\(\);/)[0], mexe = (st, k, val) => { new Function('st', 'e', 'save', linha + bloco)(st, {target:{value:String(val), dataset:{vol:k}}}, () => {}); return st; };
let s = mexe({vol:.2}, 'other', 60); assert.deepEqual([s.vol, s.vSale], [.6, .2]);
s = mexe({vol:.2}, 'sale', 0); assert.deepEqual([s.vol, s.vSale], [.2, 0]);
assert.ok(/playSale[\s\S]{0,260}volDe\('sale'\)/.test(nt)); assert.ok(/g\.gain\.value = vol \* volDe\('other'\)/.test(nt)); assert.ok(!/st\.vol \?\? 0\.85/.test(nt));
console.log('volume ok');
