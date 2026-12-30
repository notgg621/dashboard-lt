/* Melhores dias da semana (29/12). Só conta, sem tela: testado em qa/semana.test.js.
   Usa 8 semanas fechadas, de segunda a domingo: só muda na segunda-feira (30/12: a janela que andava todo dia trocava o melhor dia de um dia para o outro).
   Dias a menos de 20% do primeiro contam como parecidos: ninguém é coroado sozinho por diferença pequena. O dia "comum" é o do meio (mediana): um dia fora da curva não coroa a semana toda. */
(g => {
  const dois = n => String(n).padStart(2, '0'), menos = (d, n) => { const [a, m, q] = d.split('-').map(Number), x = new Date(a, m - 1, q - n); return `${x.getFullYear()}-${dois(x.getMonth() + 1)}-${dois(x.getDate())}`; };
  const dow = d => { const [a, m, q] = d.split('-').map(Number); return new Date(a, m - 1, q).getDay(); };
  const meio = l => { const a = [...l].sort((x, y) => x - y), k = a.length >> 1; return a.length % 2 ? a[k] : (a[k - 1] + a[k]) / 2; };
  /* G, F, N: gasto, faturamento e vendas por dia. falta: dias que não foram lidos e por isso ficam fora */
  const calc = ({G, F, N, falta = []}, hoje, sem = 8, min = 3) => {
    const W = Array.from({length:7}, () => []), fora = new Set(falta), z = (dow(hoje) + 6) % 7; /* z: dias da semana aberta, que ficam fora */
    for (let k = z + sem * 7; k > z; k--){ const d = menos(hoje, k), i = G[d] || 0, f = F[d] || 0; if (fora.has(d) || (!i && !f)) continue; W[dow(d)].push({d, i, f, n:N[d] || 0, l:f - i}); }
    const n = Math.min(...W.map(q => q.length)); if (n < min) return {n, ok:false};
    const s = (q, k) => q.reduce((a, x) => a + x[k], 0), w = W.map(q => ({l:meio(q.map(x => x.l)), roi:s(q, 'i') ? s(q, 'f') / s(q, 'i') : null, v:s(q, 'n') / q.length, i:s(q, 'i') / q.length, pos:q.filter(x => x.l > 0).length, n:q.length, ult:q[q.length - 1], dias:q}));
    const ord = [1, 2, 3, 4, 5, 6, 0], b = ord.reduce((a, i) => w[i].l > w[a].l ? i : a), p = ord.reduce((a, i) => w[i].l < w[a].l ? i : a);
    const tb = w[b].l - Math.abs(w[b].l) * .2, tp = w[p].l + Math.abs(w[p].l) * .25, bs = ord.filter(i => w[i].l >= tb), ps = ord.filter(i => w[i].l <= tp), igual = bs.some(i => ps.includes(i));
    return {ok:true, n:Math.max(...W.map(q => q.length)), w, b, p, bs, ps, igual, de:menos(hoje, z + sem * 7), ate:menos(hoje, z + 1)};
  };
  g.DSEM = {calc, meio};
})(typeof window === 'undefined' ? globalThis : window);
