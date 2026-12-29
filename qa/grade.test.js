/* Grade das laterais: nunca sobrepõe, fica onde soltou, fecha só o buraco que abriu */
const assert = require('assert'); require('../grade.js'); const {move, tira, poe, organiza, monta, bate, vaga} = GRADE;
const it = (id, x, y, w, h) => ({id, x, y, w, h}), p = (L, id) => { const i = L.find(q => q.id === id); return i && [i.x, i.y]; };
const limpo = L => { for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) if (bate(L[a], L[b])) return false; return L.every(i => i.x >= 0 && i.y >= 0 && i.x + i.w <= 6); };
/* o caso dele em 29/12: lateral esquerda vazia, soltar no meio dela */
let o = move({l:[], r:[it('a', 0, 0, 3, 3), it('b', 0, 3, 3, 3), it('c', 3, 0, 3, 4)]}, {id:'a', lado:'l', x:0, y:5});
assert.deepEqual(p(o.l, 'a'), [0, 5], 'lateral vazia aceita em qualquer altura'); assert.equal(o.r.length, 2); assert.deepEqual(p(o.r, 'b'), [0, 0], 'fecha o buraco que ela deixou'); assert.deepEqual(p(o.r, 'c'), [3, 0], 'a outra coluna não mexe');
/* mesma medida: invertem */
o = move({l:[it('a', 0, 0, 3, 4)], r:[it('b', 3, 2, 3, 4)]}, {id:'a', lado:'r', x:3, y:3}); assert.deepEqual(p(o.r, 'a'), [3, 2]); assert.deepEqual(p(o.l, 'b'), [0, 0]);
/* metade de cima entra antes, metade de baixo entra depois */
let L = [it('a', 0, 0, 6, 4)]; assert.deepEqual(p(poe(L, it('n', 0, 1, 3, 2)), 'a'), [0, 3]); assert.deepEqual(p(poe(L, it('n', 0, 2, 3, 2)), 'n'), [0, 4]);
/* buraco de propósito continua; organizar encosta */
L = [it('a', 0, 0, 3, 2), it('b', 0, 2, 3, 2), it('c', 0, 8, 3, 2)]; assert.deepEqual(p(tira(L, 'a'), 'c'), [0, 6]); assert.deepEqual(p(organiza(L), 'c'), [0, 4]);
/* larga embaixo de duas só sobe se as duas colunas deixarem */
L = [it('a', 0, 0, 3, 3), it('b', 3, 0, 3, 3), it('c', 0, 3, 6, 3)]; assert.deepEqual(p(tira(L, 'a'), 'c'), [0, 3]);
assert.deepEqual(vaga(L, 3, 2), {x:0, y:6}); assert(limpo(monta([it('a', 0, 0, 3, 3), it('b', 1, 1, 3, 3), {id:'c', w:6, h:3}])), 'layout torto é arrumado');
/* ímã: quase alinhada com o topo ou com a vizinha, encaixa */
assert.deepEqual(p(move({l:[it('a', 0, 6, 3, 4)], r:[it('b', 0, 0, 3, 4)]}, {id:'b', lado:'l', x:3, y:7}).l, 'b'), [3, 6]); assert.deepEqual(p(move({l:[], r:[it('b', 0, 0, 3, 4)]}, {id:'b', lado:'l', x:0, y:1}).l, 'b'), [0, 0]);
/* 4.000 arrastos ao acaso: nada some, nada repete, nada fica em cima de outra */
let s = 7; const R = n => (s = (s * 16807) % 2147483647) % n; let B = {l:[], r:[]}; for (let i = 0; i < 14; i++){ const k = i % 2 ? 'l' : 'r', w = R(2) ? 3 : 6, h = 2 + R(4); B[k].push({id:'w' + i, w, h, ...vaga(B[k], w, h)}); }
for (let i = 0; i < 4000; i++){ B = move(B, {id:'w' + R(14), lado:R(2) ? 'l' : 'r', x:R(6), y:R(30)}); assert(limpo(B.l) && limpo(B.r), 'sobrepôs no arrasto ' + i); assert.equal(new Set([...B.l, ...B.r].map(q => q.id)).size, 14); assert.equal(B.l.length + B.r.length, 14); if (i % 50 === 0){ B.l = organiza(B.l); B.r = organiza(B.r); assert(limpo(B.l) && limpo(B.r)); } }
console.log('grade ok');
