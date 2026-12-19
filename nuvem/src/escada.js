/* Escada de orçamento (ideia do Rhuan, 19/12). SÓ DECIDE: não fala com a Meta. Números medidos em 80 dias, ver o plano das 7 melhorias.
   Dinheiro sempre em reais. Na dúvida (dado velho, faltando ou divergente) a resposta é "nada". */
const HORA = 3600e3;
export const PADRAO = {
  degraus:[8, 20, 40, 60, 80, 100, 150, 200], passo:50,
  subir:[{ate:8, vendas:1, roi:1}, {ate:20, vendas:2, roi:1.2}, {ate:40, vendas:3, roi:1.3}, {ate:Infinity, vendas:5, roi:1.4}],
  idade:30 * 60e3, entre:3 * HORA, porDia:2, horaFim:20, horaIni:7, mao:24 * HORA,
  tetoCamp:200, tetoDia:400, semVenda:1.5, vendaPadrao:27, roiDesce:.8, roiDesceParado:1, seco:1.5,
};
const num = x => typeof x === 'number' && Number.isFinite(x) && x >= 0;
/* orçamento fora da escada (ex.: 30) conta como o degrau de baixo (20) na régua, e sobe para o próximo maior */
export function acima(v, n, c = PADRAO){ let x = v; for (let i = 0; i < n; i++){ const m = c.degraus.at(-1); x = c.degraus.find(d => d > x + .01) ?? m + (Math.floor((x + .01 - m) / c.passo) + 1) * c.passo; } return x; }
export function abaixo(v, n, c = PADRAO){ let x = v; for (let i = 0; i < n; i++){ const m = c.degraus.at(-1); x = x > m + c.passo + .01 ? m + (Math.ceil((x - .01 - m) / c.passo) - 1) * c.passo : x > m + .01 ? m : [...c.degraus].reverse().find(d => d < x - .01) ?? c.degraus[0]; } return x; }

/* x: {orc, ativo, gastoHoje, g3, f3, v3, vHoje, vTotal, gTotal, gDesde (gasto desde a última venda), ultVenda, ultSubida, subidasHoje, mao, media, metaCompras3, gastoEm, vendaEm, tipo, orcDia (soma dos orçamentos ativos)} */
export function decide(x, agora, hora, cfg){
  const c = {...PADRAO, ...cfg}, nada = m => ({a:'nada', de:x.orc, para:x.orc, m});
  if (c.parar) return nada('tudo parado pelo botão');
  if (!x.ativo) return nada('campanha desligada');
  if (x.tipo !== 'diario' || !num(x.orc) || x.orc < 1) return nada('orçamento não é diário');
  for (const k of ['g3', 'f3', 'v3', 'vHoje', 'vTotal', 'gTotal', 'gDesde', 'gastoHoje', 'orcDia', 'metaCompras3']) if (!num(x[k])) return nada('falta um dado: ' + k);
  if (!(agora - x.gastoEm < c.idade) || !(agora - x.vendaEm < c.idade)) return nada('dados com mais de 30 minutos');
  if (x.mao && agora - x.mao < c.mao) return nada('mexida à mão há menos de 24 h');
  const media = x.media > 0 ? x.media : c.vendaPadrao, roi = x.g3 > 0 ? x.f3 / x.g3 : 0, B = v => 'R$ ' + v.toFixed(2).replace('.', ',');
  const muda = (a, para, m) => ({a, de:x.orc, para, m});

  /* 1º proteger */
  let desce = null;
  if (!x.vTotal && x.gTotal >= c.semVenda * media) desce = muda('pausar', 0, `gastou ${B(x.gTotal)} e nunca vendeu`);
  else if (x.vTotal && x.gDesde >= c.seco * x.orc && x.gDesde >= media) desce = muda('descer', abaixo(x.orc, 2, c), `gastou ${B(x.gDesde)} desde a última venda`);
  else if (x.vTotal && x.g3 >= media && (roi < c.roiDesce || (roi < c.roiDesceParado && !x.vHoje))) desce = muda('descer', abaixo(x.orc, 1, c), `ROI de 3 dias em ${roi.toFixed(2).replace('.', ',')}`);
  if (desce){
    if (x.metaCompras3 > x.v3) return nada('a Meta conta mais compras que a Dashboard: ligar a venda antes');
    if (desce.a === 'descer' && (desce.para >= x.orc || (x.ultDescida && agora - x.ultDescida < 12 * HORA))) return nada(desce.para >= x.orc ? 'já está no primeiro degrau' : 'já desceu há pouco');
    return desce;
  }

  /* 2º subir */
  if (!x.ultVenda || (x.ultSubida && x.ultVenda <= x.ultSubida)) return nada('sem venda nova');
  if (hora < c.horaIni || hora >= c.horaFim) return nada('fora do horário de subir');
  if (x.ultSubida && agora - x.ultSubida < c.entre) return nada('subiu há menos de 3 h');
  if ((x.subidasHoje || 0) >= c.porDia) return nada('já subiu 2 vezes hoje');
  const r = c.subir.find(s => x.orc < c.degraus[c.degraus.indexOf(s.ate) + 1] || s.ate === Infinity);
  if (x.v3 < r.vendas) return nada(`${x.v3} de ${r.vendas} vendas para subir`);
  if (roi < r.roi) return nada(`ROI ${roi.toFixed(2).replace('.', ',')}, precisa de ${String(r.roi).replace('.', ',')}`);
  let para = acima(x.orc, x.vHoje >= 2 * r.vendas && roi >= r.roi ? 2 : 1, c);
  const cabe = v => v <= c.tetoCamp + .01 && x.orcDia - x.orc + v <= c.tetoDia + .01;
  if (!cabe(para)) para = acima(x.orc, 1, c);
  if (!cabe(para)) return nada(para > c.tetoCamp ? 'chegou ao teto da campanha' : 'chegou ao teto do dia');
  return muda('subir', para, `${x.v3} venda${x.v3 > 1 ? 's' : ''} em 3 dias, ROI ${roi.toFixed(2).replace('.', ',')}`);
}

/* várias campanhas na mesma rodada: o teto do dia é um só, então cada aumento já conta para a próxima. Melhor ROI primeiro */
export function rodada(L, agora, hora, cfg){
  let tot = L.filter(x => x.ativo && num(x.orc)).reduce((a, x) => a + x.orc, 0);
  const roi = x => x.g3 > 0 ? x.f3 / x.g3 : 0;
  return [...L].sort((a, b) => roi(b) - roi(a)).map(x => { const r = decide({...x, orcDia:tot}, agora, hora, cfg); if (r.a !== 'nada') tot += r.para - x.orc; return {id:x.id, ...r}; });
}
