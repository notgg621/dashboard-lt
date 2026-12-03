/* Sincronização local-first entre abas abertas (BroadcastChannel + storage fallback).
   Evita que uma aba aberta há mais tempo sobrescreva vendas manuais, cartão ou configurações. */
(() => {
  const TAB_ID = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const CH_NAME = 'painel-sync-v1';
  const LS_KEY = 'painel-sync-ping-v1';
  const handlers = new Map();
  let bc = null;

  try { if ('BroadcastChannel' in window) bc = new BroadcastChannel(CH_NAME); } catch(_) {}

  function dispatch(msg){
    if (!msg || msg.from === TAB_ID) return;
    const list = handlers.get(msg.topic);
    if (list) list.forEach(fn => { try { fn(msg); } catch(_) {} });
  }

  if (bc) bc.onmessage = e => dispatch(e.data);
  window.addEventListener('storage', e => {
    if (e.key !== LS_KEY || !e.newValue) return;
    try { dispatch(JSON.parse(e.newValue)); } catch(_) {}
  });

  function emit(topic, extra){
    const msg = { topic, from: TAB_ID, at: Date.now(), ...(extra || {}) };
    try { bc?.postMessage(msg); } catch(_) {}
    try { localStorage.setItem(LS_KEY, JSON.stringify(msg)); } catch(_) {}
  }

  function on(topic, fn){
    if (!handlers.has(topic)) handlers.set(topic, new Set());
    handlers.get(topic).add(fn);
    return () => handlers.get(topic)?.delete(fn);
  }

  window.SYNC = { emit, on };
})();
