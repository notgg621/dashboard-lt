/* Oferta de CLIENTE: espaço separado do Rhuan (21/12).
   Aberta em /?cliente=<id>. É a mesma Dashboard, mas TUDO que ela guarda (ofertas, vendas, contas, chaves, avisos, histórico,
   cópias) vai com um prefixo próprio. O espaço do Rhuan não lê o do cliente e o do cliente não lê o do Rhuan: não existe conta
   que some os dois. Precisa ser o PRIMEIRO script da página, antes de qualquer leitura. */
((g) => {
  const LISTA = [{id:'porteira', name:'Porteira', color:'#60a5fa', conta:{id:'c5porteira', label:'C5', bm:'', act:'1483836910605715'}}];
  const atual = LISTA.find(c => c.id === new URLSearchParams(g.location.search).get('cliente')) || null;
  g.CLIENTE = {lista:LISTA, atual, ir:id => { g.location.href = id ? '/?cliente=' + encodeURIComponent(id) : '/'; }};
  if (!atual) return;
  const P = 'cliente-' + atual.id + ':', px = k => P + k;
  /* só o visual acompanha o do Rhuan (fundo, tema, clima, esconder valores): nada de dinheiro */
  const VISUAL = ['painel-bg-v1', 'painel-tema', 'painel-clima-v1', 'painel-clima-v1-loc', 'painel-priv', 'painel-shortcuts-v1'];

  /* guardados do navegador */
  const SP = g.Storage.prototype, get = SP.getItem, set = SP.setItem, del = SP.removeItem, key = SP.key, len = Object.getOwnPropertyDescriptor(SP, 'length').get;
  const todas = st => { const l = []; for (let i = 0; i < len.call(st); i++) l.push(key.call(st, i)); return l; };
  const minhas = st => todas(st).filter(k => k.startsWith(P));
  SP.getItem = function(k){ const v = get.call(this, px(k)); return v === null && VISUAL.includes(String(k)) ? get.call(this, k) : v; };
  SP.setItem = function(k, v){ set.call(this, px(k), v); };
  SP.removeItem = function(k){ del.call(this, px(k)); };
  SP.clear = function(){ minhas(this).forEach(k => del.call(this, k)); };
  SP.key = function(i){ const k = minhas(this)[i]; return k === undefined ? null : k.slice(P.length); };
  Object.defineProperty(SP, 'length', {configurable:true, get(){ return minhas(this).length; }});

  /* aviso de outra aba: só passa o que é deste espaço */
  const meus = new WeakSet();
  g.addEventListener('storage', e => {
    if (meus.has(e)) return;
    e.stopImmediatePropagation();
    if (!e.key || !e.key.startsWith(P)) return;
    const n = new StorageEvent('storage', {key:e.key.slice(P.length), oldValue:e.oldValue, newValue:e.newValue, url:e.url, storageArea:e.storageArea});
    meus.add(n); g.dispatchEvent(n);
  }, true);

  /* histórico, cópias, conversa entre abas e trava do aviso de venda */
  const IP = g.IDBFactory?.prototype;
  if (IP){ const op = IP.open, dd = IP.deleteDatabase; IP.open = function(n, ...a){ return op.call(this, px(n), ...a); }; IP.deleteDatabase = function(n){ return dd.call(this, px(n)); }; }
  if (g.BroadcastChannel){ const B = g.BroadcastChannel; g.BroadcastChannel = class extends B { constructor(n){ super(px(n)); } }; }
  const LP = g.LockManager?.prototype;
  if (LP){ const rq = LP.request; LP.request = function(n, ...a){ return rq.call(this, px(n), ...a); }; }

  /* primeira vez: já nasce com a oferta e a conta dela (sem chave: quem cola é o Rhuan) */
  const ls = g.localStorage;
  if (ls.getItem('painel-lt-v1') === null){
    ls.setItem('painel-lt-v1', JSON.stringify({offers:[{id:atual.id, name:atual.name, color:atual.color}], entries:[], ui:{offer:atual.id, period:'today'}}));
    ls.setItem('painel-criativos-v1', JSON.stringify({accounts:[{...atual.conta, offer:atual.name, offerId:atual.id}], offer:{panelName:atual.name, panelId:atual.id}}));
    ls.setItem('painel-onb-seen-v1', '1');
  }
  g.document.title = atual.name + ' · Dashboard';
})(window);
