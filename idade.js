/* Idade do criativo e aviso de cansaço. Só conta, sem tela: criativos.js monta os dias e mostra.
   Regra medida em 19/12/2026 no histórico do crochê (out a dez, 10 criativos fora o ctv 41): quando ela avisa, o ROI ainda está perto de 1,2
   e nos 7 dias seguintes a média foi 0,75. CTR, gancho, CPM e frequência caindo não separaram quem ia piorar. */
(() => {
  const R = {dias:7, vendas:5, roi:1.1, gasto7:40, teto:1.3, queda:0.85};
  const mais = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const fecha = t => ({...t, lu:t.sv - t.sp, roi:t.sp > 0 ? t.sv / t.sp : null});
  const soma = (days, a, b) => { const t = {sp:0, sv:0, sn:0}; for (const d in days) if (d >= a && d <= b){ t.sp += days[d].sp; t.sv += days[d].sv; t.sn += days[d].sn; } return fecha(t); };
  /* days = {'2026-12-01': {sp, sv, sn}}; inteira = o histórico guardado alcança o primeiro dia do criativo.
     Idade = dias em que gastou: parado não cansa. O dia de hoje fica fora da conta do cansaço, porque ainda está vendendo. */
  function vida(days, hoje, inteira = true){
    const ds = Object.keys(days).filter(d => days[d].sp > 0).sort(); if (!ds.length) return null;
    const sem = [];
    for (let i = 0; i < ds.length; i += 7) sem.push({n:i / 7 + 1, de:ds[i], dias:Math.min(7, ds.length - i), ...soma(days, i ? ds[i] : '0', ds[i + 7] ? mais(ds[i + 7], -1) : '9')});
    const ontem = mais(hoje, -1), r7 = soma(days, mais(hoje, -7), ontem), ac = soma(days, '0', ontem), n = ds.filter(d => d <= ontem).length, w1 = sem[0].roi;
    const cansa = inteira && n >= R.dias && ac.sn >= R.vendas && ac.roi >= R.roi && r7.sp >= R.gasto7 && r7.roi < R.teto && r7.roi < w1 * R.queda;
    return {n:ds.length, ini:ds[0], fim:ds.at(-1), inteira, sem, w1, r7, cansa:cansa ? {de:w1, para:r7.roi, ja:r7.roi < 1} : null};
  }
  /* ROI por semana de vida de vários criativos juntos */
  function curva(L){
    const o = []; for (const v of L) if (v?.inteira) v.sem.forEach((s, i) => { const t = o[i] ||= {sp:0, sv:0, sn:0, q:0}; t.sp += s.sp; t.sv += s.sv; t.sn += s.sn; t.q++; });
    return o.map(t => ({...fecha(t), q:t.q}));
  }
  const API = {R, vida, curva, soma, mais};
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else window.IDADE = API;
})();
