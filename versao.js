/* Recarga automática (20/12). O botão Atualizar buscava os números, mas a página aberta seguia rodando o código antigo:
   o Rhuan viu o ctv 160 com 0 vendas depois de corrigido. Agora o clique em Atualizar confere se saiu versão nova e,
   se saiu, recarrega sozinho. Só age no clique dele. Não lê nem muda número nenhum. */
(function(g){
  const RE = /(?:src|href)="([\w./-]+\.(?:js|css))\?v=(\d+)"/g;
  const lista = html => { const o = {}; for (const m of html.matchAll(RE)) o[m[1]] = m[2]; return o; };
  /* arquivo da versão publicada que esta página não tem igual. Página estranha (menos de 5 arquivos) não vale como versão */
  const mudou = (aqui, la) => { const k = Object.keys(la); return k.length >= 5 && k.some(f => aqui[f] !== la[f]); };
  const marca = la => Object.keys(la).sort().map(f => f + la[f]).join('|');
  g.VERSAO = {lista, mudou, marca};
  if (typeof document === 'undefined') return;

  const K = 'painel-versao-recarga', ATU = 'painel-versao-atualizar';
  const daPagina = () => { const o = {}; document.querySelectorAll('script[src],link[href]').forEach(e => { const m = /^([\w./-]+\.(?:js|css))\?v=(\d+)$/.exec(e.getAttribute('src') || e.getAttribute('href') || ''); if (m) o[m[1]] = m[2]; }); return o; };
  const texto = e => e && (e.isContentEditable || e.tagName === 'TEXTAREA' || (e.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|range|color)$/.test(e.type)));
  /* só o que ele digitou em Lançamentos: esses campos também se preenchem sozinhos com a Meta e a Leona */
  const DIG = new Map(); document.addEventListener('input', e => { if (e.target.id === 'fInv' || e.target.id === 'fFat') DIG.set(e.target, e.target.value); }, true);
  /* janela aberta, lançamento pela metade, campo em uso ou ordem indo para a Meta: não recarrega */
  const ocupado = () => !!(g.__envios > 0 || document.querySelector('.ov.on, .qs-ov') || texto(document.activeElement) || (typeof editingId !== 'undefined' && editingId) || [...DIG].some(([e, v]) => e.isConnected && v.trim() && e.value === v));
  async function busca(){
    const c = new AbortController(), t = setTimeout(() => c.abort(), 2500);
    try { const r = await fetch('/', {cache:'no-store', signal:c.signal}); return r.ok ? lista(await r.text()) : {}; } catch(_){ return {}; } finally { clearTimeout(t); }
  }
  /* devolve true quando vai recarregar */
  g.VERSAO.confere = async () => {
    try {
      const la = await busca(); if (!mudou(daPagina(), la)) return false;
      const m = marca(la); const [m0, em] = (sessionStorage.getItem(K) || '').split('@'); if (m0 === m && Date.now() - em < 60e3) return false; /* recarregou agora mesmo por esta versão: nunca entra em volta sem fim */
      if (ocupado()){ g.toast?.('Saiu versão nova. Termine aqui e clique em Atualizar de novo'); return false; }
      sessionStorage.setItem(K, m + '@' + Date.now()); sessionStorage.setItem(ATU, '1');
      location.reload(); return true;
    } catch(_){ return false; }
  };
  /* depois da recarga, faz a atualização que ele pediu no clique */
  addEventListener('load', () => { try {
    if (sessionStorage.getItem(ATU) !== '1') return; sessionStorage.removeItem(ATU);
    setTimeout(() => { document.getElementById('gRef')?.click(); g.toast?.('Dashboard na versão nova'); }, 700);
  } catch(_){} });
})(typeof window === 'undefined' ? globalThis : window);
