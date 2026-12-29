/* Grade das laterais do Resumo (29/12). Só conta, sem tela: testado em qa/grade.test.js.
   Cada lateral tem 6 colunas; widget ocupa metade (3) ou a lateral inteira (6). A widget fica onde foi solta: quem está embaixo desce,
   e o buraco que ela deixou fecha. Trocou por cima de outra do mesmo tamanho: as duas invertem de lugar. */
(g => {
  const COL = 6, bate = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, coluna = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w;
  const ordem = L => [...L].sort((a, b) => a.y - b.y || a.x - b.x), copia = L => L.map(i => ({...i})), alto = L => L.reduce((m, i) => Math.max(m, i.y + i.h), 0);
  /* sobe até encostar em alguém, sem passar de "min" */
  const sobe = (i, L, min = 0) => { while (i.y > min && !L.some(o => o !== i && bate({...i, y:i.y - 1}, o))) i.y--; return i; };
  /* tira uma e fecha só o espaço dela: buracos que ele deixou de propósito continuam */
  const tira = (L, id) => { const f = L.find(i => i.id === id), R = copia(L.filter(i => i.id !== id)); if (!f) return R; const mexeu = [f];
    for (const i of ordem(R)){ if (i.y < f.y + f.h || !mexeu.some(m => coluna(m, i))) continue; const y = i.y; sobe(i, R, Math.max(0, y - f.h)); if (i.y !== y) mexeu.push(i); } return R; };
  /* põe em (x, y) e empurra para baixo só quem estiver no caminho */
  const poe = (L, d) => { const n = {...d, x:d.w >= COL ? 0 : d.x >= 1.5 ? 3 : 0, y:Math.max(0, Math.round(d.y))}, R = copia(L.filter(i => i.id !== d.id));
    for (let k = 0; k < 40; k++){ const q = R.find(i => bate(n, i) && n.y - i.y >= i.h / 2); if (!q) break; n.y = q.y + q.h; } /* da metade para baixo entra depois dela */
    const F = [n]; for (const i of ordem(R)){ for (let q; (q = F.find(o => bate(i, o)));) i.y = q.y + q.h; F.push(i); } return F; };
  /* ímã: a uma linha de alinhar com o topo da tela, com a de cima ou com a vizinha, encaixa */
  const ima = (L, i) => { const q = [0]; for (const o of L){ if (coluna(o, i)) q.push(o.y + o.h); else q.push(o.y); } const p = q.filter(y => Math.abs(y - i.y) <= 1 && !L.some(o => bate({...i, y}, o))).sort((a, b) => Math.abs(a - i.y) - Math.abs(b - i.y))[0]; return p ?? i.y; };
  /* arrastar: base = {l, r} de antes; d = {id, lado, x, y}. Devolve as duas laterais novas */
  const move = (base, d, novo = null) => { const de = base.l.some(i => i.id === d.id) ? 'l' : base.r.some(i => i.id === d.id) ? 'r' : null, it = de ? base[de].find(i => i.id === d.id) : novo; if (!it) return {l:copia(base.l), r:copia(base.r)};
    const n = {...it, x:it.w >= COL ? 0 : d.x >= 1.5 ? 3 : 0, y:Math.max(0, Math.round(d.y))};
    if (de){ const alvo = base[d.lado].filter(i => i.id !== d.id && i.w === n.w && i.h === n.h && i.x === n.x && Math.abs(i.y - n.y) < i.h / 2)[0];
      if (alvo){ const o = {l:copia(base.l).filter(i => i.id !== n.id && i.id !== alvo.id), r:copia(base.r).filter(i => i.id !== n.id && i.id !== alvo.id)}; o[d.lado].push({...n, x:alvo.x, y:alvo.y}); o[de].push({...alvo, x:it.x, y:it.y}); return o; } }
    const s = {l:de === 'l' ? tira(base.l, d.id) : copia(base.l), r:de === 'r' ? tira(base.r, d.id) : copia(base.r)}; n.y = ima(s[d.lado], n); s[d.lado] = poe(s[d.lado], n); return s; };
  const organiza = L => { const F = []; for (const i of ordem(copia(L))){ sobe(i, F); F.push(i); } return F; };
  /* primeiro lugar livre para uma nova */
  const vaga = (L, w, h) => { for (let y = 0; ; y++) for (const x of w >= COL ? [0] : [0, 3]) if (!L.some(i => bate({x, y, w, h}, i))) return {x, y}; };
  /* layout sem posição (padrão ou guardado torto): cada uma entra na primeira vaga, sem nunca ficar em cima de outra */
  const monta = L => { const F = []; for (const i of L.every(i => i.y != null) ? ordem(L) : L){ const w = i.w >= COL ? COL : 3, p = {...i, w, h:Math.max(1, i.h | 0), x:w >= COL ? 0 : i.x >= 1.5 ? 3 : 0, y:i.y}; if (p.y == null || F.some(o => bate(p, o))) Object.assign(p, vaga(F, w, p.h)); F.push(p); } return F; };
  g.GRADE = {COL, bate, tira, poe, move, organiza, vaga, monta, alto, ordem};
})(typeof window === 'undefined' ? globalThis : window);
