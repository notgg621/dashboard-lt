/* duas abas: a ordem confirmada pela Meta não se perde quando a outra aba grava o catálogo antigo */
const assert = require('assert'), s = require('fs').readFileSync(require('path').join(__dirname, '..', 'criativos.js'), 'utf8').replace(/\r\n/g, '\n');
const c = s.match(/const lidoEm[\s\S]*?\njuntaOrdens\(/)[0].replace(/\njuntaOrdens\($/, ''), M = ADS => new Function('ADS', 'stNovo', c + '\nreturn {juntaOrdens, juntaAds};')(ADS, (st, v) => v === 'ACTIVE' && st === 'DISAPPROVED' ? st : v);
const iso = t => new Date(t).toISOString(), T = 1e12, b = (id, a, at, ok = true) => ({op:'budget', id, a, at:iso(at), ok}), e = (id, a, at) => ({op:'status', id, a, at:iso(at), ok:true});
let A = {1:{cid:'c', sid2:'s', cb:1762, st:'ACTIVE', cst:'ACTIVE', ts:T}}, m = M(A);
assert(m.juntaOrdens([b('c', 1057, T + 9e3), b('c', 1410, T + 5e3)])); assert.equal(A[1].cb, 1057, 'vale a mais nova'); assert(!m.juntaOrdens([b('c', 1057, T + 9e3)]), 'nada muda, não redesenha');
A[1].ts = T + 2e4; A[1].cb = 700; m.juntaOrdens([b('c', 1057, T + 9e3)]); assert.equal(A[1].cb, 700, 'leitura depois da ordem manda: ele pode ter mudado no Gerenciador');
m.juntaOrdens([b('c', 5, T + 9e4, false), {op:'rename', id:'c', a:'x', at:iso(T + 9e4), ok:true}]); assert.equal(A[1].cb, 700, 'recusada ou de nome não vale');
m.juntaOrdens([e('c', 'PAUSED', T + 9e4)]); assert.equal(A[1].cst, 'PAUSED'); assert.equal(A[1].st, 'ACTIVE'); A[1].lt = T + 2e5; A[1].cst = 'ACTIVE'; m.juntaOrdens([e('c', 'PAUSED', T + 9e4)]); assert.equal(A[1].cst, 'ACTIVE');
A[1].st = 'DISAPPROVED'; m.juntaOrdens([e('1', 'ACTIVE', T + 3e5)]); assert.equal(A[1].st, 'DISAPPROVED', 'ligar não apaga a reprovação');
assert(m.juntaAds({1:{ts:T + 9e6, cb:9}, 2:{ts:1}})); assert.equal(A[1].cb, 9); assert(A[2]); assert(!m.juntaAds({1:{ts:T, cb:3}})); assert.equal(A[1].cb, 9, 'aba velha não ganha');
console.log('abas ok');
