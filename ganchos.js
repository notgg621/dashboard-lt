/* Placar por gancho (Análise > Ganchos): quais aberturas vendem e quais só gastam, dentro da oferta aberta.
   Só soma o que a tabela de criativos já tem. O gancho de cada criativo vem da marcação dele (guardada por ID do anúncio) ou da lista inicial abaixo. */
(() => {
  const faixa = (a, b) => Array.from({length:b - a + 1}, (_, i) => a + i);
  /* lista inicial por ID da oferta: crochê lido na comparação de 15/12 e nos roteiros; as outras, nos roteiros delas */
  const INICIAL = {
    '84gv1oe7': {
      'Minhas amigas vão ficar bravas / não devia contar':[19,22,23,24,25,27,28,29,34,78,124,150,154,158,168],
      'Olha a boneca que a vizinha (ou amiga) fez':[26,33,35,36,37,38,39,40,77,82,167],
      'Netinha viu e pediu':[41,60,61,62,71,72,74,76,79,81,84,85,86,94,110,114,115,153,157],
      'Filha, nora, vizinha ou visita quis':[43,53,54,63,73,88,89,99,100,116,123,126,129,134,135,136,137,138,149,155,156,159,160,163,164,171],
      'Presente de Natal feito à mão':[20,42,55,69,87,101,102,103,108,117,125,132,133,152,161,162,165,166],
      'Encomendas e vender':[44,52,58,59,64,65,66,93,96,105,112,169],
      'Casa vazia, cabeça cheia':[45,46,57,90,91,121],
      'Achava que não ia conseguir':[21,56,70,75,80,92,144],
      'Mostra o detalhe, truque ou pergunta':[67,68,95,97,98,104,106,107,109,111,113,118,119,120,122,127,128,130,131,145,146,147,148,170],
      'Só música, sem fala':faixa(47, 51)},
    '7fyq5kqt': {'Todo mês entra um casal na arca':[1,3,7,9,11], 'Presente de Natal':[2,4,6,12], 'Monta em casa':[5,8,10]},
    'urnmi7d0': {'A conta do iFood':[4,5,6,7,13,14], 'Marmita da semana':[1,2,8,9,10], 'Sem tempo, nada pronto':[3,12,15], 'Desafio de 30 dias':[11]},
    'azd0axs1': {'Personagem ou criatura misteriosa':[2,3,4,6], 'O que quase ninguém percebe':[1,7,8,9,10], 'Quantos você conhece?':[5]},
    '48d3k5l5': {'Achar o defeito numa folha':[1,10], 'Peça trocada no chute':[2,4,6,7], 'Travou no diagnóstico':[3,5], 'Defeito específico':[8,9]},
    'kt5n3x1t': {'Celular ou história da Bíblia?':[1,4,5,8], 'Lembrança da infância ou da avó':[2,3,9], 'O brinquedo pronto':[6], 'Dúvida dos pais':[7,10]}
  };
  const DE = {}; for (const of in INICIAL) for (const t in INICIAL[of]) for (const n of INICIAL[of][t]) DE[of + '|ctv ' + n] = t;
  const TESTE = 15; /* menos que isso ainda não foi teste (mesma linha da comparação de 15/12) */

  /* marcação dele vence; primeiro pelo ID do anúncio, que não muda se o anúncio trocar de nome */
  function ganchoDe(of, c, G = {}){
    for (const id of c.ads || []) if (G.ad?.[id] != null) return G.ad[id];
    const k = of + '|' + c.k; return G.k?.[k] ?? DE[k] ?? '';
  }
  const marca = (G, of, c, t) => { const N = {ad:{...G?.ad}, k:{...G?.k}}; N.k[of + '|' + c.k] = t; (c.ads || []).forEach(id => N.ad[id] = t); return N; };
  const tipos = (of, G = {}, L = []) => [...new Set([...Object.keys(INICIAL[of] || {}), ...L.map(c => ganchoDe(of, c, G))])].filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const soma = L => { const s = L.reduce((a, c) => (a.sp += c.sp, a.sv += c.sv, a.sn += c.sn, a), {sp:0, sv:0, sn:0}); s.lu = s.sv - s.sp; s.roi = s.sp > 0 ? s.sv / s.sp : null; s.cpa = s.sn ? s.sp / s.sn : null; return s; };

  function monta(of, L, G){
    const T = soma(L), min = Math.max(45, 3 * (T.cpa || 0)), M = new Map();
    for (const c of L){ const t = ganchoDe(of, c, G); M.has(t) ? M.get(t).push(c) : M.set(t, [c]); }
    const R = [...M].map(([t, C]) => {
      C.sort((a, b) => b.sp - a.sp || b.sv - a.sv);
      const s = soma(C), test = C.filter(c => c.sp >= TESTE), top = [...C].sort((a, b) => b.sv - a.sv)[0], resto = soma(C.filter(c => c !== top));
      const le = !t ? 'sem' : s.sp < min || (s.roi >= 1 && s.sn < 5) ? 'pouco' : s.roi < 1 ? (test.length > 1 ? 'fraco' : 'pouco') : resto.sp >= TESTE && resto.roi >= 1 ? 'repetir' : 'um';
      return {t, C, ...s, test:test.length, bom:test.filter(c => c.sv > c.sp).length, top:top.l, resto, le};
    });
    const ord = {repetir:0, um:1, fraco:2, pouco:3, sem:4};
    R.sort((a, b) => ord[a.le] - ord[b.le] || b.lu - a.lu);
    const test = L.filter(c => c.sp >= TESTE), zero = L.filter(c => !c.sn);
    return {R, T, min, test:test.length, bom:test.filter(c => c.sv > c.sp).length, zero:zero.length, zeroSp:soma(zero).sp};
  }

  const API = {INICIAL, ganchoDe, marca, tipos, monta, TESTE};
  if (typeof module !== 'undefined' && module.exports){ module.exports = API; return; }

  const aberto = new Set(); let ofAnt = null;
  const LE = {
    repetir:['Repetir', 'Dá lucro mesmo sem contar o criativo que mais vendeu: o gancho funciona'],
    um:['Só um Puxa', 'Dá lucro por causa de um criativo só: sem ele, o gancho não se paga'],
    fraco:['Fraco', 'Já gastou o bastante em 2 criativos ou mais e não se pagou'],
    pouco:['Poucos Dados', 'Ainda não gastou ou não vendeu o bastante para saber'],
    sem:['Marcar', 'Abra e escolha o gancho de cada um']};
  const x2 = v => v == null ? '—' : v.toFixed(2).replace('.', ',') + 'x', cor = v => v > 0.004 ? 'pos' : v < -0.004 ? 'neg' : 'mut';
  function html(of, L, G, fora){
    if (!of) return '<div class="ut-box"><div class="empty">Escolha uma oferta em cima para ver os ganchos dela.</div></div>';
    if (of !== ofAnt){ ofAnt = of; aberto.clear(); }
    if (!L.length) return '<div class="ut-box"><div class="empty">Nenhum criativo rodou neste período.</div></div>';
    const B = monta(of, L, G), TP = tipos(of, G, L);
    const sel = (c, t) => `<select class="cli-s" data-gnc="${esc(c.key)}" aria-label="Gancho do ${esc(c.l)}"><option value="">Sem Gancho</option>${TP.map(x => `<option ${x === t ? 'selected' : ''}>${esc(x)}</option>`).join('')}<option value="+">+ Novo Gancho…</option></select>`;
    const kp = [['Criativos Testados', B.test, `gastaram ${money(TESTE)} ou mais`], ['Deram Lucro', B.bom, B.test ? `${Math.round(B.bom / B.test * 100)}% dos testados` : ''], ['Gasto Sem Venda', money(B.zeroSp), `${B.zero} criativo${B.zero === 1 ? '' : 's'} sem nenhuma venda`]];
    const linha = r => { const on = aberto.has(r.t), [nm, tip] = LE[r.le];
      return `<tr class="gn-r ${on ? 'on' : ''}" data-gn="${esc(r.t)}"><td><button type="button" aria-expanded="${on}"><i></i>${r.t ? esc(r.t) : 'Sem Gancho Marcado'}</button></td><td><span class="gn-l ${r.le}" title="${tip}">${nm}</span></td><td>${r.test}<small> de ${r.C.length}</small></td><td>${r.bom}</td><td>${money(r.sp)}</td><td>${r.sn}</td><td>${r.cpa == null ? '—' : money(r.cpa)}</td><td class="${cor(r.lu)}">${money(r.lu)}</td><td>${x2(r.roi)}</td><td title="ROI sem contar o ${esc(r.top)}">${r.resto.sp >= TESTE ? x2(r.resto.roi) : '—'}</td></tr>`
        + (on ? r.C.map(c => `<tr class="gn-c"><td><button type="button" data-cdet="${esc(c.key)}">${c.th ? `<img src="${esc(c.th)}" alt="" loading="lazy">` : '<span class="gn-n"></span>'}${esc(c.l)}${c.on ? '<em>Ativo</em>' : ''}</button></td><td colspan="3">${sel(c, r.t)}</td><td>${money(c.sp)}</td><td>${c.sn}</td><td>${c.sn ? money(c.sp / c.sn) : '—'}</td><td class="${cor(c.sv - c.sp)}">${money(c.sv - c.sp)}</td><td>${c.sp > 0 ? x2(c.sv / c.sp) : '—'}</td><td></td></tr>`).join('') : ''); };
    return `<div class="ut-box gn"><div class="cli-kp">${kp.map(([a, b, c]) => `<div><small>${a}</small><b>${b}</b>${c ? ` <i>${c}</i>` : ''}</div>`).join('')}</div>
      <div class="tw"><table><thead><tr><th>Gancho</th><th>Leitura</th><th>Testados</th><th>Deram Lucro</th><th>Gastou</th><th>Vendas</th><th>Custo por Venda</th><th>Lucro</th><th>ROI</th><th title="ROI do gancho sem contar o criativo que mais vendeu">ROI Sem o Maior</th></tr></thead><tbody>${B.R.map(linha).join('')}</tbody></table></div>
      <p class="gn-nt">Leitura: precisa de ${money(B.min)} gastos no gancho e 2 criativos testados para chamar de fraco.${fora ? ` ${fora} venda${fora === 1 ? '' : 's'} sem criativo ${fora === 1 ? 'fica' : 'ficam'} fora do placar.` : ''}</p></div>`;
  }
  /* chamada pela tela Análise; devolve true quando o clique era do placar */
  function clique(e, refaz){
    const r = e.target.closest('tr[data-gn]'); if (!r) return false;
    const t = r.dataset.gn; aberto.has(t) ? aberto.delete(t) : aberto.add(t); refaz(); return true;
  }
  function troca(e){
    const s = e.target.closest('[data-gnc]'); if (!s || s.tagName !== 'SELECT') return false;
    const key = s.dataset.gnc, nome = s.getAttribute('aria-label').replace('Gancho do ', '');
    const grava = t => { CR.ganMarca(key, t); toast(t ? `${nome} agora é “${t}”` : `${nome} ficou sem gancho`); };
    if (s.value !== '+'){ grava(s.value); return true; }
    const i = document.createElement('input'); i.className = 'cli-s'; i.placeholder = 'Nome do gancho e Enter'; i.maxLength = 60; s.replaceWith(i); i.focus();
    let fim = false; const sai = ok => { if (fim) return; fim = true; const v = i.value.trim().replace(/\s+/g, ' '); ok && v && v !== '+' ? grava(v) : CR.ganRefaz(); };
    i.addEventListener('keydown', k => { k.stopPropagation(); if (k.key === 'Enter') sai(true); if (k.key === 'Escape') sai(false); }); i.addEventListener('blur', () => sai(true));
    return true;
  }
  window.GAN = {...API, html, clique, troca};
})();
