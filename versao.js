/* Troca de versão invisível (20/12). A página aberta segue rodando o código antigo depois de uma publicação: o Rhuan viu o
   ctv 160 com 0 vendas depois de corrigido. Recarregar no clique de Atualizar piscava a tela toda na frente dele ("amador").
   Agora a troca só acontece com a aba ESCONDIDA (outra aba, janela minimizada ou coberta). O clique só busca números. */
(function(g){
  const RE = /(?:src|href)="([\w./-]+\.(?:js|css))\?v=(\d+)"/g;
  const lista = html => { const o = {}; for (const m of html.matchAll(RE)) o[m[1]] = m[2]; return o; };
  /* arquivo da versão publicada que esta página não tem igual. Página estranha (menos de 5 arquivos) não vale como versão */
  const mudou = (aqui, la) => { const k = Object.keys(la); return k.length >= 5 && k.some(f => aqui[f] !== la[f]); };
  const marca = la => Object.keys(la).sort().map(f => f + la[f]).join('|');
  g.VERSAO = {lista, mudou, marca};
  if (typeof document === 'undefined') return;

  const K = 'painel-versao-recarga', POS = 'painel-versao-rolagem', ESPERA = 5e3, OLHA = 60e3;
  const daPagina = () => { const o = {}; document.querySelectorAll('script[src],link[href]').forEach(e => { const m = /^([\w./-]+\.(?:js|css))\?v=(\d+)$/.exec(e.getAttribute('src') || e.getAttribute('href') || ''); if (m) o[m[1]] = m[2]; }); return o; };
  const texto = e => e && (e.isContentEditable || e.tagName === 'TEXTAREA' || (e.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|range|color)$/.test(e.type)));
  /* só o que ele digitou em Lançamentos: esses campos também se preenchem sozinhos com a Meta e a Leona */
  const DIG = new Map(); document.addEventListener('input', e => { if (e.target.id === 'fInv' || e.target.id === 'fFat') DIG.set(e.target, e.target.value); }, true);
  /* nada do que ele deixou no meio se perde: janela aberta, lançamento pela metade, campo em uso, busca escrita, campanhas marcadas, Ajustes aberto ou ordem indo para a Meta */
  const ocupado = () => !!(g.__envios > 0 || document.querySelector('.ov.on, .qs-ov, [data-sel]:checked') || texto(document.activeElement) || (typeof editingId !== 'undefined' && editingId)
    || ['crQ', 'anQ'].some(i => document.getElementById(i)?.value.trim()) || location.hash === '#sec-config' || document.getElementById('gRef')?.disabled
    || [...DIG].some(([e, v]) => e.isConnected && v.trim() && e.value === v));
  async function busca(){
    const c = new AbortController(), t = setTimeout(() => c.abort(), 2500);
    try { const r = await fetch('/', {cache:'no-cache', signal:c.signal}); return r.ok ? lista(await r.text()) : {}; } catch(_){ return {}; } finally { clearTimeout(t); }
  }
  /* devolve true quando vai recarregar. Só com a aba escondida, conferido de novo depois da resposta */
  g.VERSAO.confere = async () => {
    try {
      if (!document.hidden || ocupado()) return false;
      const la = await busca(); if (!mudou(daPagina(), la)) return false;
      const m = marca(la); const [m0, em] = (sessionStorage.getItem(K) || '').split('@'); if (m0 === m && Date.now() - em < 10 * 60e3) return false; /* já recarregou por esta versão: nunca entra em volta sem fim */
      if (!document.hidden || ocupado()) return false;
      sessionStorage.setItem(K, m + '@' + Date.now()); sessionStorage.setItem(POS, String(Math.round(scrollY)));
      /* com duas abas, a memória guarda a tela e o período da última usada: grava os DESTA, para voltar igual */
      const tela = document.body.dataset.screen; if (/^sec-/.test(tela || '')) history.replaceState(null, '', '#' + tela);
      try { save(); g.CR?.guarda?.(); } catch(_){}
      location.reload(); return true;
    } catch(_){ return false; }
  };
  let t1 = 0, t2 = 0;
  const olha = () => { clearTimeout(t1); clearInterval(t2); if (document.hidden){ t1 = setTimeout(g.VERSAO.confere, ESPERA); t2 = setInterval(g.VERSAO.confere, OLHA); } };
  document.addEventListener('visibilitychange', olha); olha();
  /* volta na mesma altura da tela: a troca de tela no início manda para o topo */
  addEventListener('load', () => { try {
    const y = +sessionStorage.getItem(POS); sessionStorage.removeItem(POS); if (!y) return;
    /* a tela ainda cresce enquanto os números chegam: insiste por 6 s, e para na hora se ele mexer */
    let n = 0, meu = true; for (const ev of ['wheel', 'pointerdown', 'keydown']) addEventListener(ev, () => { meu = false; }, {once:true, passive:true});
    const vai = () => { if (!meu) return; if (Math.abs(scrollY - y) > 2) scrollTo({top:y, behavior:'instant'}); if (++n < 24) setTimeout(vai, 250); }; vai();
  } catch(_){} });
})(typeof window === 'undefined' ? globalThis : window);
