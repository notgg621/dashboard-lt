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
  /* barrinhas: vals = [{v, on}] do mais antigo para o mais novo; null = dia sem dado (fica um pontinho). on = faz parte do período da tela */
  const barras = (vals, pe = []) => { const L = vals.filter(x => !nulo(x.v)); if (L.length < 3) return '';
    const mx = Math.max(0, ...L.map(x => x.v)), mn = Math.min(0, ...L.map(x => x.v)), rg = mx - mn || 1, z = -mn / rg * 100;
    return `<div class="dc-b" style="--z:${z.toFixed(1)}%">${vals.map(x => { if (nulo(x.v)) return '<i class="o"></i>'; const h = Math.max(3, Math.abs(x.v) / rg * 100), b = x.v >= 0 ? z : Math.max(0, z - h);
      return `<i class="${x.v < 0 ? 'n' : ''}${x.on ? ' on' : ''}" style="height:${h.toFixed(1)}%;bottom:${b.toFixed(1)}%"></i>`; }).map(h => `<span>${h}</span>`).join('')}</div>${pe.length ? `<div class="dc-p">${pe.map(p => `<span>${p}</span>`).join('')}</div>` : ''}`; };
  /* t título · s canto direito · v número grande (c = pos/neg) · d variação · b barrinhas · r linhas [nome, valor, cor] · n explicação */
  const card = ({t = '', s = '', v = '', c = '', d = '', b = '', r = [], n = ''}) => { r = r.filter(x => x && x[1] != null && x[1] !== '' && x[1] !== '—');
    return `<div class="dc-c"><div class="dc-h"><span>${t}</span>${s ? `<small>${s}</small>` : ''}</div>${v !== '' ? `<div class="dc-v"><b class="${c}">${v}</b>${d}</div>` : ''}${b}${r.length ? `<dl>${r.map(([k, x, q]) => `<div><dt>${k}</dt><dd class="${q || ''}">${x}</dd></div>`).join('')}</dl>` : ''}${n ? `<p>${n}</p>` : ''}</div>`; };
  const H = {}, on = (k, f) => { H[k] = f; };
  /* onde o balão cabe: a = retângulo do item, w/h = balão, W/H = tela. Ao lado para coluna de gráfico, embaixo (ou em cima) para o resto */
  const lugar = (a, w, h, W, Hh, lado, mx) => { const F = 12, G = 10, lim = (v, m) => Math.max(F, Math.min(v, m - F));
    if (lado){ let x = a.r + G + 4; if (x + w > W - F) x = a.l - w - G - 4; if (x < F) x = lim(a.r + G, W - w); return {x, y:lim((a.t + a.b) / 2 - h / 2, Hh - h)}; }
    const cx = a.r - a.l > 420 && mx != null ? mx : (a.l + a.r) / 2, x = lim(cx - w / 2, W - w), emb = a.b + G, cima = a.t - h - G;
    return {x, y:emb + h <= Hh - F ? emb : cima >= F ? cima : lim(emb, Hh - h)}; };
  g.DC = {card, barras, varia, esc, on, lugar, mostra(){}, some(){}};
  if (typeof document === 'undefined') return;

  const el = document.createElement('div'); el.id = 'dc'; el.setAttribute('role', 'tooltip'); document.body.append(el);
  const SEL = '[data-dc],[data-fp],[data-tip],[data-dc-t],[title]:not(iframe):not(html)';
  let dono = null, cur = null, mx = 0, my = 0, tm = 0, vis = false, solto = false, saiu = 0;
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
  document.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; mx = e.clientX; my = e.clientY; troca(e.target.closest?.(SEL)); }, {passive:true});
  document.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, {passive:true});
  document.documentElement.addEventListener('pointerleave', some);
  document.addEventListener('scroll', some, {passive:true, capture:true}); addEventListener('blur', some); document.addEventListener('pointerdown', some, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') some(); }); document.addEventListener('focusin', e => { const t = e.target.closest?.(SEL); if (t && e.target.matches(':focus-visible') && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) troca(t); });
  /* a tela redesenhou embaixo do mouse: o balão se refaz com o número novo, em vez de ficar preso no antigo */
  setInterval(() => { if (solto ? !dono?.getClientRects().length : vis && cur?.isConnected && !cur.getClientRects().length) some(); if (cur && !cur.isConnected){ const a = document.elementFromPoint(mx, my)?.closest?.(SEL); if (a){ const v = vis; cur = a; if (v) abre(a); } else some(); } }, 200);
  setInterval(() => { if (vis && cur?.isConnected && cur.dataset.dc && !document.hidden) abre(cur); }, 1200); /* número trocado no lugar, sem redesenhar o item */
  g.DC.mostra = (html, alvo, lado = true) => { if (!html) return some(); clearTimeout(tm); cur = null; solto = true; dono = alvo; poe(html, alvo.getBoundingClientRect(), lado); };
  g.DC.some = some;
})(typeof window === 'undefined' ? globalThis : window);
