/* Feed do Resumo (29/12): hoje, semana e mês lado a lado, projeções e mês somado dia a dia. Só conta, sem tela: testado em qa/feed.test.js.
   G, F, N: gasto, faturamento e vendas por dia (CR.dias). falta: dias ainda não lidos. ag: lucro de ontem até esta mesma hora.
   A semana começa na segunda. Projeção da semana e do mês: o que já entrou + a média dos dias fechados no que falta (mesma regra do "Lucro este mês"). */
(g => {
  const dois = n => String(n).padStart(2, '0'), D = d => { const [a, m, q] = d.split('-').map(Number); return new Date(a, m - 1, q); }, iso = x => `${x.getFullYear()}-${dois(x.getMonth() + 1)}-${dois(x.getDate())}`;
  const mais = (d, n) => { const x = D(d); x.setDate(x.getDate() + n); return iso(x); };
  const conta = ({G, F, N, falta = []}, hoje, ag = null) => {
    const fora = new Set(falta), dia = d => { const i = G[d] || 0, f = F[d] || 0; return {d, i, f, n:N[d] || 0, l:f - i, roi:i ? f / i : null, falta:fora.has(d)}; };
    const faixa = (a, b) => { const o = []; for (let d = a; d <= b; d = mais(d, 1)) o.push(dia(d)); return o; };
    const soma = L => { const s = k => L.reduce((a, x) => a + x[k], 0), i = s('i'), f = s('f'); return {i, f, n:s('n'), l:f - i, roi:i ? f / i : null, falta:L.filter(x => x.falta).length, dias:L.length}; };
    const media = L => { const q = L.filter(x => !x.falta && (x.i || x.f)); return q.length ? q.reduce((a, x) => a + x.l, 0) / q.length : null; };
    const h = dia(hoje), y = dia(mais(hoje, -1)), seg = mais(hoje, -((D(hoje).getDay() + 6) % 7)), ini = hoje.slice(0, 8) + '01', iniA = mais(ini, -1).slice(0, 8) + '01', x = D(hoje), dim = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(), k = +hoje.slice(8);
    const fecha = (s, med, resto) => med == null ? null : s.l - h.l + Math.max(h.l, med) + med * resto;
    const sem = soma(faixa(seg, hoje)), mes = soma(faixa(ini, hoje)), fech = k > 1 ? soma(faixa(ini, mais(hoje, -1))) : null;
    const cur = faixa(ini, hoje), ant = faixa(iniA, mais(ini, -1)), acum = L => { let s = 0; return L.map(q => ({...q, ac:s += q.l})); };
    const medM = fech ? fech.l / (k - 1) : h.l, medS = media(faixa(mais(hoje, -14), mais(hoje, -1)));
    return {hoje:{...h, ant:y.falta ? null : y.l, proj:ag == null || y.falta ? null : h.l + y.l - ag},
      sem:{...sem, de:seg, ant:(q => q.falta ? null : q.l)(soma(faixa(mais(seg, -7), mais(seg, -1)))), proj:sem.falta ? null : fecha(sem, medS, 6 - (D(hoje).getDay() + 6) % 7)},
      mes:{...mes, de:ini, dim, med:medM, ant:(q => q.falta ? null : q.l)(soma(ant)), proj:mes.falta ? null : fecha(mes, medM, dim - k)},
      cur:acum(cur), antes:acum(ant), ult:faixa(mais(hoje, -6), hoje).reverse()};
  };
  g.FEED = {conta, mais};
})(typeof window === 'undefined' ? globalThis : window);
