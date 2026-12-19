/* Clientes: quem já comprou, há quanto tempo está parada e o que ainda não levou.
   Só lê as vendas já salvas. Não envia mensagem a ninguém: "chamados" é uma marca que ele põe, para medir quantas voltam. */
(() => {
  const DIA = 864e5, JANELA = 7 * DIA, DESCANSO = 15;
  /* mesma pessoa com ou sem o 9: DDD + 8 finais. Fora do Brasil, o número inteiro */
  const chave = p => { const d = String(p || '').replace(/\D/g, ''); if (d.length < 8) return ''; if (/^55\d{10,11}$/.test(d)) return '55' + d.slice(2, 4) + d.slice(-8); return /^\d\d(\d{8}|9\d{8})$/.test(d) ? '55' + d.slice(0, 2) + d.slice(-8) : d; };
  const peca = n => String(n || '').replace(/\s*-\s*Contribuição Pix\s*$/i, '').trim();
  const dias = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / DIA);
  const primeiro = n => { const x = String(n || '').trim().split(/\s+/)[0] || ''; return x ? x[0].toUpperCase() + x.slice(1).toLowerCase() : ''; };

  function monta(vendas, hoje){
    const M = new Map(); let sem = 0;
    for (const s of [...vendas].sort((a, b) => String(a.at || a.d).localeCompare(String(b.at || b.d)))){
      const k = chave(s.ln); if (!k){ sem++; continue; }
      let c = M.get(k); if (!c) M.set(k, c = {k, tel:'', nm:'', v:0, n:0, ds:new Set(), prs:new Set(), cr:'', ofs:new Set()});
      c.tel = String(s.ln).replace(/\D/g, ''); if (k.startsWith('55') && !/^55\d{10,11}$/.test(c.tel)) c.tel = '55' + c.tel; if (s.nm && s.nm !== 'Venda manual') c.nm = s.nm;
      c.v += s.v; c.n++; c.ds.add(s.d); if (peca(s.pr)) c.prs.add(peca(s.pr)); if (!c.cr && s.cr) c.cr = s.cr; if (s.of) c.ofs.add(s.of); c.ult = s.d;
    }
    const L = [...M.values()].map(c => ({...c, prs:[...c.prs], ofs:[...c.ofs], vezes:c.ds.size, par:Math.max(0, dias(c.ult, hoje)), v:Math.round(c.v * 100) / 100}));
    return {L, sem, voltou:L.filter(c => c.vezes > 1).length};
  }
  /* última vez que cada cliente foi marcada como chamada */
  const chamadas = rod => { const m = {}; for (const r of rod) for (const k of r.p) if (!m[k] || r.at > m[k]) m[k] = r.at; return m; };
  function filtra(L, f, rod, agora){
    const ch = chamadas(rod), q = String(f.q || '').trim().toLowerCase(), qn = q.replace(/\D/g, '');
    const R = L.filter(c => c.par >= f.par && (!f.nao || !c.prs.includes(f.nao)) && (f.ver || !ch[c.k] || agora - ch[c.k] > DESCANSO * DIA)
      && (!q || (c.nm + ' ' + c.prs.join(' ') + ' ' + c.cr).toLowerCase().includes(q) || (qn.length > 3 && c.tel.includes(qn))));
    R.sort(f.ord === 'par' ? (a, b) => a.par - b.par || b.v - a.v : (a, b) => b.v - a.v || a.par - b.par);
    return R;
  }
  /* quem comprou em até 7 dias depois de chamada. Cada venda conta uma vez, na última rodada antes dela */
  function resultado(rod, vendas){
    const R = rod.map(r => ({r, q:new Set(r.p), vol:new Set(), v:0}));
    for (const s of vendas){ const k = chave(s.ln), t = Date.parse(s.at || s.d + 'T12:00:00-03:00'); if (!k) continue;
      let m = null; for (const x of R) if (x.q.has(k) && t > x.r.at && t - x.r.at <= JANELA && (!m || x.r.at > m.r.at)) m = x;
      if (m){ m.vol.add(k); m.v += s.v; } }
    return R.map(x => ({...x.r, n:x.r.p.length, vol:x.vol.size, v:Math.round(x.v * 100) / 100}));
  }
  const cel = v => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
  const planilha = L => '\ufeff' + [['Nome', 'Primeiro nome', 'WhatsApp', 'Já levou', 'Compras', 'Gastou', 'Última compra', 'Dias parada', 'Criativo'], ...L.map(c => [c.nm, primeiro(c.nm), c.tel, c.prs.join(' + '), c.n, c.v.toFixed(2).replace('.', ','), c.ult.split('-').reverse().join('/'), c.par, c.cr])].map(l => l.map(cel).join(';')).join('\r\n');

  const API = {chave, monta, filtra, resultado, planilha, primeiro};
  if (typeof module !== 'undefined' && module.exports){ module.exports = API; return; }

  const E = {on:false, f:{par:14, nao:'', q:'', ord:'v', ver:false, lote:0}, max:60, L:[], of:null};
  const $ = id => document.getElementById(id);
  const card = $('vendasCard'); if (!card) return;
  const tela = document.createElement('div'); tela.className = 'vd-seg cli-tela'; tela.id = 'cliTela';
  tela.innerHTML = '<button type="button" class="on" data-cli="0">Vendas</button><button type="button" data-cli="1">Clientes</button>';
  card.before(tela);
  const box = document.createElement('div'); box.className = 'card sec'; box.id = 'cliBox'; box.hidden = true; card.after(box);
  box.innerHTML = `<div class="vd-bar">
      <div class="vd-seg" id="cliPar">${[7, 14, 30, 60].map(n => `<button type="button" data-par="${n}" class="${n === 14 ? 'on' : ''}">${n}+ dias</button>`).join('')}</div>
      <select class="cli-s" id="cliNao" aria-label="Ainda não levou"></select>
      <select class="cli-s" id="cliOrd" aria-label="Ordem"><option value="v">Quem Gastou Mais</option><option value="par">Comprou por Último</option></select>
      <input class="vd-q" id="cliQ" placeholder="Buscar nome, número ou criativo…" autocomplete="off">
      <span class="vd-sum" id="cliSum"></span></div>
    <div class="cli-kp" id="cliKp"></div>
    <div class="cli-ac"><label class="cli-l">Usar <select class="cli-s" id="cliLote"><option value="0">a Lista Toda</option><option value="50">as 50 Primeiras</option><option value="100">as 100 Primeiras</option><option value="200">as 200 Primeiras</option></select></label>
      <button type="button" class="btn ghost" data-clia="copia">Copiar Números</button><button type="button" class="btn ghost" data-clia="csv">Baixar Planilha</button><button type="button" class="btn ghost" data-clia="marca" id="cliMk"></button>
      <label class="cr-tog cli-ver"><input type="checkbox" id="cliVer"> Mostrar Já Chamadas</label></div>
    <div id="cliRod"></div>
    <div class="tw"><table><thead><tr><th>Cliente</th><th>WhatsApp</th><th>Já Levou</th><th>Compras</th><th>Gastou</th><th>Última Compra</th><th>Criativo</th></tr></thead><tbody id="cliRows"></tbody></table></div>
    <div class="cli-mais"><button type="button" class="btn ghost" id="cliMais" hidden>Mostrar Mais</button><p class="ter" id="cliNota"></p></div>`;

  const N = n => n.toLocaleString('pt-BR'), plu = (n, a, b) => `${N(n)} ${n === 1 ? a : b}`;
  const fone = t => { const m = /^55(\d\d)(\d{4,5})(\d{4})$/.exec(t); return m ? `(${m[1]}) ${m[2]}-${m[3]}` : '+' + t; };
  const deAgora = () => E.f.lote ? E.L.slice(0, E.f.lote) : E.L;
  const doFiltro = () => (window.CR?.rmk?.() || []).filter(r => S.ui.offer === 'all' || r.of === S.ui.offer);

  function render(){
    if (!E.on || !window.CR?.clientesVendas) return;
    if (E.of !== S.ui.offer){ E.of = S.ui.offer; E.f.nao = ''; E.max = 60; }
    const V = CR.clientesVendas(), rod = doFiltro(), B = monta(V, today()), f = E.f;
    const prods = {}; B.L.forEach(c => c.prs.forEach(p => prods[p] = (prods[p] || 0) + 1));
    $('cliNao').innerHTML = '<option value="">Ainda Não Levou: Qualquer</option>' + Object.entries(prods).sort((a, b) => b[1] - a[1]).map(([p]) => `<option value="${esc(p)}">Ainda Não Levou: ${esc(p)}</option>`).join('');
    if (f.nao && !prods[f.nao]) f.nao = ''; $('cliNao').value = f.nao;
    E.L = filtra(B.L, f, rod, Date.now());
    const L = E.L, todas = S.ui.offer === 'all', ch = chamadas(rod);
    $('cliSum').innerHTML = `<b>${N(L.length)}</b> na lista`;
    $('cliKp').innerHTML = [['Clientes', N(B.L.length)], ['Compraram de Novo', `${N(B.voltou)}${B.L.length ? ` <i>${(B.voltou / B.L.length * 100).toFixed(1).replace('.', ',')}%</i>` : ''}`], ['Já Gastaram', money(L.reduce((a, c) => a + c.v, 0)), 'pessoas da lista']].map(([t, v, s]) => `<div><small>${t}${s ? ` · ${s}` : ''}</small><b>${v}</b></div>`).join('');
    const nl = deAgora().length; $('cliMk').textContent = `Marcar ${N(nl)} Como Chamada${nl === 1 ? '' : 's'}`;
    box.querySelectorAll('[data-clia]').forEach(b => b.disabled = !nl);
    const R = resultado(rod, V).sort((a, b) => b.at - a.at);
    $('cliRod').innerHTML = R.length ? `<div class="cli-rod"><h4>Quem Você Chamou</h4>${R.slice(0, 6).map(r => `<div class="cli-r"><span>${brShort(r.d)}${r.f ? ` · ${esc(r.f)}` : ''}</span><span>${plu(r.n, 'chamada', 'chamadas')}</span><span>${plu(r.vol, 'voltou', 'voltaram')} em 7 dias</span><b class="${r.v > 0 ? 'pos' : ''}">${money(r.v)}</b><button type="button" class="vd-del" data-clix="${r.id}" title="Desfazer esta marcação">×</button></div>`).join('')}</div>` : '';
    $('cliRows').innerHTML = L.slice(0, E.max).map(c => `<tr><td>${esc(c.nm || 'Sem nome')}${todas && c.ofs.length ? `<small class="cli-of">${esc(c.ofs.join(', '))}</small>` : ''}</td><td><button type="button" class="cli-tel" data-clit="${c.tel}" title="Copiar número">${fone(c.tel)}</button></td><td>${esc(c.prs.join(' + ')) || '—'}</td><td>${c.n}</td><td class="vd-v">${money(c.v)}</td><td>${brShort(c.ult)} <span class="ter">há ${plu(c.par, 'dia', 'dias')}</span>${ch[c.k] ? ' <span class="vd-bdg">Chamada</span>' : ''}</td><td>${esc(c.cr) || '—'}</td></tr>`).join('')
      || '<tr><td colspan="7" class="ter" style="text-align:center;padding:28px">Nenhuma cliente nesse filtro</td></tr>';
    $('cliMais').hidden = L.length <= E.max;
    $('cliNota').textContent = B.sem ? `${plu(B.sem, 'venda', 'vendas')} sem telefone (a maioria da Cakto) ${B.sem === 1 ? 'fica' : 'ficam'} fora da lista.` : '';
  }
  tela.addEventListener('click', e => { const b = e.target.closest('[data-cli]'); if (!b) return; E.on = b.dataset.cli === '1';
    tela.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); document.body.classList.toggle('vd-cli', E.on); box.hidden = !E.on; card.hidden = E.on; render(); });
  box.addEventListener('change', e => { const t = e.target, f = E.f; if (t.id === 'cliNao') f.nao = t.value; else if (t.id === 'cliOrd') f.ord = t.value; else if (t.id === 'cliLote') f.lote = +t.value; else if (t.id === 'cliVer') f.ver = t.checked; else return; E.max = 60; render(); });
  $('cliQ').addEventListener('input', e => { E.f.q = e.target.value; E.max = 60; render(); });
  const copia = (t, m) => navigator.clipboard.writeText(t).then(() => toast(m), () => toast('O navegador não deixou copiar'));
  box.addEventListener('click', e => {
    const p = e.target.closest('[data-par]'), t = e.target.closest('[data-clit]'), x = e.target.closest('[data-clix]'), a = e.target.closest('[data-clia]')?.dataset.clia;
    if (p){ E.f.par = +p.dataset.par; E.max = 60; $('cliPar').querySelectorAll('button').forEach(b => b.classList.toggle('on', b === p)); return render(); }
    if (t) return void copia(t.dataset.clit, 'Número copiado');
    if (x){ CR.rmk((CR.rmk() || []).filter(r => r.id !== x.dataset.clix)); toast('Marcação desfeita'); return render(); }
    if (e.target.id === 'cliMais'){ E.max += 200; return render(); }
    const L = deAgora(); if (!a || !L.length) return;
    if (a === 'copia') return void copia(L.map(c => c.tel).join('\n'), plu(L.length, 'número copiado', 'números copiados'));
    if (a === 'csv'){ const k = document.createElement('a'); k.href = URL.createObjectURL(new Blob([planilha(L)], {type:'text/csv;charset=utf-8'})); k.download = `clientes-${today()}.csv`; k.click(); setTimeout(() => URL.revokeObjectURL(k.href), 1000); return toast('Planilha baixada'); }
    if (a === 'marca'){ const at = Date.now();
      CR.rmk([...(CR.rmk() || []), {id:'r' + at.toString(36), at, d:today(), of:S.ui.offer, f:E.f.nao ? 'sem ' + E.f.nao : '', p:L.map(c => c.k)}].slice(-60));
      toast(`${plu(L.length, 'cliente marcada', 'clientes marcadas')}. Para desfazer, clique no × da lista`); render(); }
  });
  window.CLI = {...API, render, estado:E};
})();
