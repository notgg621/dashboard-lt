/* Sugestões de orçamento (29/12, regras aprovadas pelo Rhuan). SÓ DECIDE: não fala com a Meta. Quem aplica é ele, no botão do feed.
   Medido no histórico do crochê (auditoria-dashboard/REGRAS-DE-ORCAMENTO): 1 venda só devolve 0,72 no dia seguinte; 5 ou mais com ROI 1,3 devolvem 1,58;
   dia ruim sozinho não derruba ninguém. Na dúvida não sugere nada. */
(() => {
  const R = {degraus:[8, 20, 40, 60, 80, 100], v1:2, roi1:1.2, v2:5, roi2:1.3, seco:50, nunca:25, abre:5};
  const mais = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const soma = (D, a, b) => { const t = {sp:0, sv:0, sn:0, pu:0}; for (const d in D) if (d >= a && d <= b) for (const k in t) t[k] += D[d][k] || 0; return t; };
  /* o orçamento é guardado em dólar e volta em reais com alguns centavos a mais ou a menos: 7,80 e 8,40 são o degrau 8 */
  const acima = v => R.degraus.find(d => d > v * 1.15) || null, abaixo = v => [...R.degraus].reverse().find(d => d < v * .87) || null;
  /* x: {orc em reais, days:{dia:{sp,sv,sn,pu}}, inteira, desceu: dia da última descida, mudou: dia da última mudança de orçamento, novo: R$ vendido depois dela} */
  function sugere(x, hoje){
    if (!(x.orc >= 1)) return null;
    const T = soma(x.days, '0', '9'), t4 = soma(x.days, mais(hoje, -3), hoje), t3 = soma(x.days, mais(hoje, -3), mais(hoje, -1)), roi = t3.sp > 0 ? t3.sv / t3.sp : 0;
    const falta = t4.pu > t4.sn; /* a Meta conta compra que a Dashboard não ligou: não desce nem pausa */
    if (!T.sn){ return x.inteira && !falta && T.sp >= R.nunca ? {a:'pausar', sp:T.sp} : null; }
    let seco = 0; for (const d of Object.keys(x.days).sort().reverse()){ if (d > hoje) continue; if (x.days[d].sn || (x.desceu && d <= x.desceu)) break; seco += x.days[d].sp || 0; }
    if (seco >= R.seco){ const p = abaixo(x.orc); return p && !falta ? {a:'descer', para:p, seco} : null; }
    const p = acima(x.orc), q = x.orc < 17 ? [R.v1, R.roi1] : [R.v2, R.roi2];
    if (!p || t3.sn < q[0] || roi < q[1]) return null;
    /* 30/12, "já apareceu pra eu subir de novo": mexeu, só volta a pedir subida quando o que vendeu DEPOIS pagar um dia do valor novo, ou quando já fechou um dia inteiro nele */
    /* 01/01: só vale para quem SUBIU. Quem ele baixou e continua vendendo bem aparece de novo (o ctv 228 sumia) */
    if (x.mudou && x.subiu !== false && x.mudou >= mais(hoje, -1) && (x.novo || 0) < x.orc) return {a:'esperar', por:'novo', falta:x.orc - (x.novo || 0), sn:t3.sn, roi};
    /* 30/12: vende bem, mas ontem deu prejuízo ou hoje já gastou e ainda não se pagou: espera. Medido: subir depois de dia no prejuízo devolve metade */
    const on = x.days[mais(hoje, -1)], hj = x.days[hoje], mal = d => d && d.sp > 0 && (d.sv || 0) < d.sp;
    if (!on?.sp || mal(on)) return {a:'esperar', por:'ontem', sn:t3.sn, roi}; if (mal(hj) && hj.sp >= R.abre) return {a:'esperar', por:'hoje', sn:t3.sn, roi};
    return {a:'subir', para:p, sn:t3.sn, roi};
  }
  const API = {R, sugere, acima, abaixo};
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else window.VERBA = API;
})();
