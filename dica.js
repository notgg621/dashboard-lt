/* Balão do mouse (28/12, pedido do Rhuan): UM só para a Dashboard inteira. Antes eram quatro (title do navegador, .tip dos gráficos,
   #fp do ponteiro e o ::after do sino), cada um com um visual.
   Como usar:  data-dc="tipo:argumento"  conteúdo calculado na hora (DC.on('tipo', (arg, el) => html)); vazio = não aparece
               data-fp="html"            conteúdo pronto (use DC.esc(DC.card({...})))
               title="texto" / data-tip  vira o balão pequeno, sozinho; não precisa mudar nada no código
   Gráfico chama DC.mostra(html, coluna) e DC.some(). Números no balão ficam escondidos no modo Privacidade. */
(function(g){
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), nulo = v => v == null || v === '' || !isFinite(v);
  /* variação em relação a outro número: bom = 'up' (subir é bom), 'down' (cair é bom) ou '' (só informa) */
  const varia = (a, b, bom = 'up', txt = '') => { if (nulo(a) || nulo(b) || !b) return ''; const d = (a - b) / Math.abs(b), p = Math.abs(d) * 100;
    if (p < .5) return `<span class="dc-d">Igual${txt ? ' a ' + txt : ''}</span>`; const c = !bom ? '' : (d > 0) === (bom === 'up') ? 'pos' : 'neg';
    return `<span class="dc-d ${c}">${d > 0 ? '↑' : '↓'} ${p >= 1000 ? 'mais de 10x' : p.toFixed(p < 10 ? 1 : 0).replace('.', ',') + '%'}${txt ? `<i>${txt}</i>` : ''}</span>`; };
  /* ícone da linha pelo nome dela (os desenhos vêm do resumo.js) */
  const ICS = [[/^(Lucro )?(Ontem|Hoje|Dia Anterior|Período Anterior|Últimos|Nos 7|Média|Por Dia|Tempo|Do Primeiro|Somado)/, 'clock'], [/%|Margem|Conversão|Do Faturamento|De Cada|Viraram|Virar|Connect|Saíram|Usado|Até o Fim/, 'pct'], [/Empat|Máximo|Meta|Falta|Pode|Verde|Vermelho|Bom/, 'target'], [/^Leads?$|Tinha Comprado/, 'user'], [/Faturamento|^Vendas/, 'cart'], [/Ticket|Venda$|Comum/, 'ticket'], [/ROI|Volta/, 'bolt'], [/Impress|Vezes|Viram|Páginas|Passaram/, 'eye'], [/Cliques/, 'click'], [/Conversas|Disparo/, 'chat'], [/^Dias|No Lucro/, 'check'], [/Prejuízo/, 'warn'], [/Estado/, 'map'], [/Criativo|Produto/, 'layers']];
  const icone = k => { const q = g.DC.IC?.[(ICS.find(([re]) => re.test(k)) || [0, 'coin'])[1]]; return q ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${q}</svg>` : '<i></i>'; };
  /* enxuto, como o Rhuan prefere (28/12): sem número grande nem barrinhas. t título · s canto direito · r linhas [nome, valor, cor] · n explicação */
  const card = ({t = '', s = '', r = [], n = ''}) => { r = r.filter(x => x && x[1] != null && x[1] !== '' && x[1] !== '—');
    return `<div class="dc-c"><div class="dc-h"><span>${t}</span>${s ? `<small>${s}</small>` : ''}</div>${r.map(([k, x, q]) => `<div class="dc-r ${q || ''}">${icone(k)}<span>${k}</span><b>${x}</b></div>`).join('')}${n ? `<p>${n}</p>` : ''}</div>`; };
  const H = {}, on = (k, f) => { H[k] = f; };
  /* onde o balão cabe: a = retângulo do item, w/h = balão, W/H = tela. Ao lado para coluna de gráfico, embaixo (ou em cima) para o resto */
  const lugar = (a, w, h, W, Hh, lado, mx) => { const F = 12, G = 10, lim = (v, m) => Math.max(F, Math.min(v, m - F));
    if (lado){ let x = a.r + G + 4; if (x + w > W - F) x = a.l - w - G - 4; if (x < F) x = lim(a.r + G, W - w); return {x, y:lim((a.t + a.b) / 2 - h / 2, Hh - h)}; }
    const cx = a.r - a.l > 420 && mx != null ? mx : (a.l + a.r) / 2, x = lim(cx - w / 2, W - w), emb = a.b + G, cima = a.t - h - G;
    return {x, y:emb + h <= Hh - F ? emb : cima >= F ? cima : lim(emb, Hh - h)}; };
  g.DC = {card, varia, esc, on, lugar, mostra(){}, some(){}};
  if (typeof document === 'undefined') return;

  const el = document.createElement('div'); el.id = 'dc'; el.setAttribute('role', 'tooltip'); document.body.append(el);
  const SEL = '[data-dc],[data-fp],[data-tip],[data-dc-t],[title]:not(iframe):not(html)';
  let dono = null, cur = null, mx = 0, my = 0, tm = 0, vis = false, solto = false, saiu = 0, quieto = null;
  const zoom = () => parseFloat(document.documentElement.style.zoom) || 1;
  /* title do navegador vira texto do balão (e continua lido por leitor de tela) */
  const texto = t => { const v = t.getAttribute('title'); if (v != null){ t.removeAttribute('title'); if (v){ t.dataset.dcT = v; if (!t.getAttribute('aria-label') && !t.textContent.trim()) t.setAttribute('aria-label', v); } } return t.dataset.dcT || ''; };
  const monta = t => { if (t.dataset.dc){ const i = t.dataset.dc.indexOf(':'), k = i < 0 ? t.dataset.dc : t.dataset.dc.slice(0, i); try { return [H[k]?.(i < 0 ? '' : t.dataset.dc.slice(i + 1), t) || '', 0]; } catch(e){ console.warn('balão', k, e.message); return ['', 0]; } }
    if (t.dataset.fp?.trim()) return [/dc-c/.test(t.dataset.fp) ? t.dataset.fp : `<div class="dc-c tx">${t.dataset.fp}</div>`, 0]; const s = texto(t) || t.dataset.tip || ''; return [s ? `<div class="dc-s">${esc(s)}</div>` : '', 1]; };
  function poe(html, a, lado){ const z = zoom(); if (el.dcH !== html){ el.innerHTML = html; el.dcH = html; }
    const p = lugar({l:a.left / z, r:a.right / z, t:a.top / z, b:a.bottom / z}, el.offsetWidth, el.offsetHeight, document.documentElement.clientWidth / z, innerHeight / z, lado, mx / z);
    el.style.left = p.x.toFixed(1) + 'px'; el.style.top = p.y.toFixed(1) + 'px'; el.classList.add('on'); vis = true; }
  function some(){ clearTimeout(tm); if (vis) saiu = Date.now(); cur = null; vis = solto = false; el.classList.remove('on'); }
  function abre(t){ const [h] = monta(t); if (!h || !t.isConnected){ if (vis) some(); cur = t; return; } poe(h, t.getBoundingClientRect(), t.dataset.dcLado != null); }
  function troca(t){ if (t === cur) return; if (!t){ if (!solto) some(); return; }
    clearTimeout(tm); solto = false; cur = t; for (let p = t; p; p = p.parentElement) if (p.hasAttribute('title')) texto(p); /* tira o do navegador antes que ele apareça */
    const quente = vis || Date.now() - saiu < 250, espera = quente ? 0 : t.dataset.dc || t.dataset.fp ? +(t.dataset.dcEspera || 90) : 380;
    if (espera) tm = setTimeout(() => cur === t && abre(t), espera); else abre(t); }
  document.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; mx = e.clientX; my = e.clientY; const t = e.target.closest?.(SEL); if (t !== quieto) quieto = null; troca(t); }, {passive:true});
  /* rolou, voltou para a janela ou a tela redesenhou: mexeu o mouse no item, o balão volta (menos no que ele acabou de clicar) */
  document.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; if (cur || solto || e.buttons || e.pointerType === 'touch') return; const t = e.target.closest?.(SEL); if (t && t !== quieto) troca(t); }, {passive:true});
  document.documentElement.addEventListener('pointerleave', some);
  document.addEventListener('scroll', some, {passive:true, capture:true}); addEventListener('blur', some); document.addEventListener('pointerdown', e => { quieto = e.target.closest?.(SEL) || null; some(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape'){ quieto = cur; some(); } }); document.addEventListener('focusin', e => { const t = e.target.closest?.(SEL); if (t && e.target.matches(':focus-visible') && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) troca(t); });
  /* a tela redesenhou embaixo do mouse: o balão se refaz com o número novo, em vez de ficar preso no antigo */
  setInterval(() => { if (solto ? !dono?.getClientRects().length : vis && cur?.isConnected && !cur.getClientRects().length) some(); if (cur && !cur.isConnected){ const a = document.elementFromPoint(mx, my)?.closest?.(SEL); if (a){ clearTimeout(tm); cur = a; abre(a); } else some(); } }, 200);
  setInterval(() => { if (vis && cur?.isConnected && cur.dataset.dc && !document.hidden) abre(cur); }, 1200); /* número trocado no lugar, sem redesenhar o item */
  g.DC.mostra = (html, alvo, lado = true) => { if (!html) return some(); clearTimeout(tm); cur = null; solto = true; dono = alvo; poe(html, alvo.getBoundingClientRect(), lado); };
  g.DC.some = some;
})(typeof window === 'undefined' ? globalThis : window);
