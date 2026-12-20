/* Prova da tabela de campanhas (20/12). Conta pura, sem usar a conta da tabela: parte das vendas e dos gastos crus e diz
   onde a tela diverge. Nasceu porque 40 vendas contavam no total e sumiam da linha da campanha sem nenhum aviso.
   gastos: [{cid, sp}] em R$ · vendas: [{v, cid}] (cid = campanha provada pelo anúncio da venda ou do contato; vazio = sem prova)
   linhas: {cid: {nm, sp, sn, sv}} o que está na tela · fora: {n, v} o que a tela mostra como sem campanha ou disparo */
(function(g){
  const c = v => Math.round((+v || 0) * 100);
  g.PROVA = function({gastos, vendas, linhas, fora}){
    const G = {}, V = {}, out = []; let gT = 0, nT = 0, vT = 0, semN = 0;
    for (const x of gastos){ gT += +x.sp || 0; if (x.cid) G[x.cid] = (G[x.cid] || 0) + (+x.sp || 0); }
    for (const s of vendas){ nT++; vT += +s.v || 0; if (s.cid){ const q = V[s.cid] ||= {n:0, v:0}; q.n++; q.v += +s.v || 0; } else semN++; }
    let lS = 0, lN = 0, lV = 0; const ks = Object.keys(linhas);
    for (const k of ks){ lS += linhas[k].sp; lN += linhas[k].sn; lV += linhas[k].sv; }
    const tol = 5 + ks.length;
    if (Math.abs(c(gT) - c(lS)) > tol) out.push({t:'gasto', d:(c(lS) - c(gT)) / 100});
    if (nT !== lN + fora.n || Math.abs(c(vT) - c(lV) - c(fora.v)) > tol) out.push({t:'vendas', n:lN + fora.n - nT, d:(c(lV) + c(fora.v) - c(vT)) / 100});
    for (const k in G) if (c(G[k]) > 1 && Math.abs(c(G[k]) - c(linhas[k]?.sp)) > 2) out.push({t:'gasto da campanha', k, nm:linhas[k]?.nm, d:(c(linhas[k]?.sp) - c(G[k])) / 100});
    let sobra = 0;
    for (const k in V){ const l = linhas[k] || {sn:0, sv:0}; if (l.sn < V[k].n) out.push({t:'vendas da campanha', k, nm:l.nm, n:l.sn - V[k].n}); else if (l.sn === V[k].n && Math.abs(c(l.sv) - c(V[k].v)) > 2) out.push({t:'valor das vendas da campanha', k, nm:l.nm, d:(c(l.sv) - c(V[k].v)) / 100}); }
    for (const k of ks) sobra += Math.max(0, linhas[k].sn - (V[k]?.n || 0));
    const livre = Math.max(0, semN - fora.n); /* venda sem prova que a tela pôs numa campanha (criativo de um anúncio só) */
    if (sobra > livre) out.push({t:'venda em campanha sem prova', n:sobra - livre});
    return out;
  };
})(typeof window === 'undefined' ? globalThis : window);
