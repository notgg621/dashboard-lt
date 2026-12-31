/* comprovante sem venda: o que conta como foto depois da chave do Pix */
const assert = require('assert'), {fotosPix} = require('../api/_leona-core.js');
const m = (t, dir, o) => ({direction:dir, sent_at:`2026-12-31T${t}-03:00`, ...o});
const pix = m('09:30:00', 'outbound', {message_type:'pix_button', content:'{pix_key}'}), foto = t => m(t, 'inbound', {message_type:'image'});
/* o caso real de 31/12: foto e, 24 s depois, "Feito Deus abençoe" */
let r = fotosPix([pix, foto('09:58:48'), m('09:59:12', 'inbound', {content:'Feito Deus abençoe'}), m('10:00:49', 'outbound', {content:'Amém'})]);
assert.deepEqual(r.f.map(f => [f.pg, f.ok]), [[1, 0]]);
/* o acesso saiu depois: resolvido */
r = fotosPix([pix, foto('09:58:48'), m('10:30:00', 'outbound', {content:'*BIBLIOTECA DE RECEITAS* link'})]); assert.equal(r.f[0].ok, 1);
/* foto antes da chave, foto da Rose, figurinha e áudio não contam; sem chave, nada */
r = fotosPix([foto('09:10:00'), pix, m('09:40:00', 'outbound', {message_type:'image'}), m('09:41:00', 'inbound', {message_type:'sticker'}), m('09:42:00', 'inbound', {message_type:'audio'})]); assert.equal(r.f.length, 0);
assert.equal(fotosPix([foto('09:10:00')]).f.length, 0);
/* PDF conta; nenhum texto de conversa sai do servidor */
r = fotosPix([pix, m('09:50:00', 'inbound', {message_type:'document', content:'segredo'})]); assert.equal(r.f[0].doc, 1); assert.ok(!JSON.stringify(r).includes('segredo'));
console.log('comprovante ok');
