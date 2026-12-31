/* Núcleo do proxy Leona (somente leitura).
   A Leona não tem API REST pública; o acesso externo oficial é o servidor MCP
   (https://apiaws.leonasolutions.io/mcp, token estático "Bearer" criado em
   Configurações → Credenciais MCP). O MCP não libera CORS, por isso o painel
   fala com este proxy, que chama o MCP no servidor.

   SEGURANÇA: só ferramentas de LEITURA passam (lista abaixo). Qualquer outra
   coisa (update_sale, delete_sale, create_*…) é recusada aqui, mesmo que o
   token tenha permissão. Usado por api/leona.js (Vercel) e leona-proxy.js (local). */

const MCP_URL = process.env.LEONA_MCP_URL || 'https://apiaws.leonasolutions.io/mcp';
const READ_ONLY = new Set(['list_sales_history', 'list_customers', 'list_labels', 'get_active_account', 'list_chats', 'list_connections', 'get_chat']);
const sessions = new Map(); // token -> {sid, proto}
const pendingSessions = new Map(); // token -> Promise<{sid, proto}>
const RPC_TIMEOUT_MS = 15000;

async function rpc(token, body, sess) {
  const h = {
    'Content-Type': 'application/json',
    'Accept': 'application/json, text/event-stream',
    'Authorization': 'Bearer ' + token,
  };
  if (sess?.sid) h['Mcp-Session-Id'] = sess.sid;
  if (sess?.proto) h['MCP-Protocol-Version'] = sess.proto;
  let r;
  try {
    r = await fetch(MCP_URL, { method: 'POST', headers: h, body: JSON.stringify(body), signal: AbortSignal.timeout(RPC_TIMEOUT_MS) });
  } catch (e) {
    if (e.name === 'TimeoutError' || e.name === 'AbortError') throw httpErr(504, 'Tempo esgotado ao conectar com a Leona.');
    throw httpErr(502, 'Erro de rede ao conectar com a Leona.');
  }
  const ct = r.headers.get('content-type') || '';
  const text = await r.text();
  let msg = null;
  if (ct.includes('text/event-stream')) {
    for (const line of text.split(/\r?\n/)) {
      if (!line.startsWith('data:')) continue;
      try { const j = JSON.parse(line.slice(5).trim()); if (j.id === body.id || j.result || j.error) msg = j; } catch (_) {}
    }
  } else if (text) { try { msg = JSON.parse(text); } catch (_) {} }
  return { status: r.status, sid: r.headers.get('mcp-session-id'), msg, text };
}

async function openSession(token) {
  if (pendingSessions.has(token)) return pendingSessions.get(token);
  const p = (async () => {
    const init = await rpc(token, {
      jsonrpc: '2.0', id: 1, method: 'initialize',
      params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'painel-criativos', version: '1.0' } },
    });
    if (init.status === 401 || init.status === 403) throw httpErr(401, 'Token da Leona inválido ou revogado (Credenciais MCP).');
    if (init.status >= 400 || init.msg?.error) throw httpErr(502, 'Leona MCP recusou a conexão: ' + (init.msg?.error?.message || init.status));
    const sess = { sid: init.sid, proto: init.msg?.result?.protocolVersion || '2025-06-18' };
    await rpc(token, { jsonrpc: '2.0', method: 'notifications/initialized' }, sess);
    sessions.set(token, sess);
    return sess;
  })();
  pendingSessions.set(token, p);
  try { return await p; } finally { pendingSessions.delete(token); }
}

async function callTool(token, name, args) {
  if (!READ_ONLY.has(name)) throw httpErr(403, 'Ferramenta bloqueada (proxy é somente leitura): ' + name);
  for (let attempt = 0; attempt < 4; attempt++) {
    const sess = sessions.get(token) || await openSession(token);
    const r = await rpc(token, { jsonrpc: '2.0', id: 2 + attempt, method: 'tools/call', params: { name, arguments: args } }, sess);
    if (r.status === 404 || r.status === 400 && /session/i.test(r.text)) { sessions.delete(token); continue; } // sessão expirou
    if (r.status === 401 || r.status === 403) { sessions.delete(token); throw httpErr(401, 'Token da Leona inválido ou revogado.'); }
    if (r.status === 429 || r.status >= 500) { await sleep(1500 * 2 ** attempt); continue; }
    if (r.msg?.error) throw httpErr(502, 'Leona: ' + r.msg.error.message);
    const res = r.msg?.result;
    if (!res) throw httpErr(502, 'Resposta inesperada da Leona (status ' + r.status + ')');
    if (res.structuredContent) return res.structuredContent;
    const txt = (res.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    if (res.isError) throw httpErr(502, 'Leona: ' + txt.slice(0, 300));
    try { return JSON.parse(txt); } catch (_) { throw httpErr(502, 'Leona devolveu texto não-JSON: ' + txt.slice(0, 200)); }
  }
  throw httpErr(503, 'Leona indisponível ou limitando requisições. Tente de novo em instantes.');
}

/* mensagens (da mais antiga para a mais nova) → fotos depois da chave do Pix; pg = ela falou em pagamento até 15 min antes ou depois; ok = o acesso saiu depois da foto */
const FALA = /\b(feito|fiz|paguei|pago|pix|comprovante|transfer\w*|deposit\w*|enviei|mandei|contribu\w*)\b/i;
function fotosPix(ms) {
  const T = m => Date.parse(m.sent_at), L = [...ms].sort((a, b) => T(a) - T(b)), eh = (m, t) => m.message_type === t || m.media_type === t;
  const pix = L.find(m => m.direction === 'outbound' && (m.message_type === 'pix_button' || /PIX TELEFONE/i.test(m.content || '')));
  if (!pix) return { f: [] };
  const f = L.filter(m => m.direction === 'inbound' && T(m) > T(pix) && (eh(m, 'image') || eh(m, 'document')));
  return { f: f.map(m => ({ at: m.sent_at, doc: eh(m, 'document') ? 1 : 0,
    pg: L.some(x => x.direction === 'inbound' && Math.abs(T(x) - T(m)) < 9e5 && FALA.test((x.content || '') + ' ' + (x.caption || ''))) ? 1 : 0,
    ok: L.some(x => x.direction === 'outbound' && T(x) > T(m) && /BIBLIOTECA DE RECEITAS|app-receitas-secretas/i.test(x.content || '')) ? 1 : 0 })) };
}

/* Operações expostas ao painel */
async function handle(q, token) {
  const op = q.op;
  if (op === 'ping') {
    const a = await callTool(token, 'get_active_account', {});
    return { ok: true, account: a?.name || a?.account?.name || null };
  }
  if (op === 'sales') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(q.start || '') || !/^\d{4}-\d{2}-\d{2}$/.test(q.end || '')) throw httpErr(400, 'start/end inválidos');
    const page = Math.min(200, Math.max(1, parseInt(q.page || '1', 10) || 1));
    const r = await callTool(token, 'list_sales_history', { start_date: q.start, end_date: q.end, limit: 100, page, skip_total_count: true });
    if (!Array.isArray(r.sales)) throw httpErr(502, 'A Leona respondeu sem a lista de vendas.'); // sem isso, o painel entendia "zero vendas"
    return { sales: r.sales, has_more: !!r.pagination?.has_more, page };
  }
  if (op === 'lead') {
    const n = String(q.number || '').replace(/\D/g, '');
    if (n.length < 8 || n.length > 20) throw httpErr(400, 'número inválido');
    const r = await callTool(token, 'list_customers', { search: n, limit: 3, compact: false });
    const c = (r.customers || []).find(x => String(x.phone_number || '').replace(/\D/g, '').endsWith(n.slice(-8))); /* nenhum com este telefone: não pega o contato de outra pessoa (20/12) */
    if (!c) return { found: false };
    const cf = c.custom_fields || {};
    // devolve só o necessário (nada de comprovantes/documentos)
    return { found: true, created_at: c.created_at, source_id: c.source_id || null, primeiro_anuncio: cf.primeiro_anuncio || null, ultimo_anuncio: cf.ultimo_anuncio || null };
  }
  if (op === 'leads') {
    // contatos novos, do mais recente para o mais antigo (ordem por id), só os campos necessários
    const page = Math.min(200, Math.max(1, parseInt(q.page || '1', 10) || 1));
    const r = await callTool(token, 'list_customers', { limit: 100, page, compact: false, skip_total_count: true });
    if (!Array.isArray(r.customers)) throw httpErr(502, 'A Leona respondeu sem a lista de contatos.');
    const leads = r.customers.map(c => {
      const cf = c.custom_fields || {}, ph = String(c.phone_number || '').replace(/\D/g, '');
      return { id: c.id, n: c.name || c.customer_name || c.push_name || '', c: c.created_at || null, s: c.source_id || null, a: cf.primeiro_anuncio || null, p: ph ? '+' + ph : '' }; /* telefone inteiro: cortado, o estado saía errado */
    });
    return { leads, has_more: !!r.pagination?.has_more, page };
  }
  if (op === 'numero') {
    /* contatos que falaram com um número (conexão) da Leona desde um dia: é o que diz de qual oferta é o contato sem anúncio */
    if (!/^\d{3,9}$/.test(q.cx || '') || !/^\d{4}-\d{2}-\d{2}$/.test(q.from || '')) throw httpErr(400, 'número inválido');
    const page = Math.min(5, Math.max(1, parseInt(q.page || '1', 10) || 1));
    const r = await callTool(token, 'list_chats', { connection_ids: [+q.cx], activity_from: q.from, limit: 100, page });
    if (!Array.isArray(r.chats)) throw httpErr(502, 'A Leona respondeu sem a lista de conversas.');
    return { ids: r.chats.filter(c => String(c.connection?.id) === q.cx).map(c => c.customer?.id).filter(Boolean), has_more: !!r.pagination?.has_more, page };
  }
  if (op === 'conversas') {
    /* conversas de um número com movimento desde um dia, da mais recente para a mais antiga: para achar comprovante que não virou venda */
    if (!/^\d{3,9}$/.test(q.cx || '') || !/^\d{4}-\d{2}-\d{2}$/.test(q.from || '')) throw httpErr(400, 'número inválido');
    const page = Math.min(5, Math.max(1, parseInt(q.page || '1', 10) || 1));
    const r = await callTool(token, 'list_chats', { connection_ids: [+q.cx], activity_from: q.from, limit: 100, page });
    if (!Array.isArray(r.chats)) throw httpErr(502, 'A Leona respondeu sem a lista de conversas.');
    return { l: r.chats.map(c => ({ id: c.id, nm: c.customer?.name || '', p: String(c.customer?.phone_number || '').replace(/\D/g, ''), at: c.last_message_at, e: (c.labels || []).map(x => String(x?.name || x).replace(/^Croche - /, '')) })), has_more: !!r.pagination?.has_more, page };
  }
  if (op === 'fotos') {
    /* fotos e PDFs que a cliente mandou depois da chave do Pix. Só a hora e se ela falou em pagamento: nenhum texto nem arquivo sai daqui */
    const ids = String(q.ids || '').split(',').filter(x => /^\d{3,12}$/.test(x)).slice(0, 6);
    if (!ids.length) throw httpErr(400, 'conversa inválida');
    const l = await Promise.all(ids.map(async id => {
      /* uma conversa que falha não derruba as outras: volta com er e é lida de novo depois */
      try { const r = await callTool(token, 'get_chat', { chat_id: +id, limit: 40 });
        return Array.isArray(r.messages) ? { id: +id, ...fotosPix(r.messages) } : { id: +id, er: String(r.code || r.error || 'sem mensagens').slice(0, 60) };
      } catch (e) { if (e.status === 401) throw e; return { id: +id, er: String(e.message).slice(0, 60) }; }
    }));
    return { l };
  }
  if (op === 'conexoes') {
    /* os números de WhatsApp e se estão conectados; do telefone sai só o final */
    const r = await callTool(token, 'list_connections', { limit: 50 });
    if (!Array.isArray(r.connections)) throw httpErr(502, 'A Leona respondeu sem a lista de números.');
    return { cx: r.connections.filter(x => x.active !== false).map(x => ({ id: String(x.id), n: x.name || '', f: String(x.phone_number || '').slice(-4), on: x.status === 'connected' })) };
  }
  if (op === 'findLead') {
    const query = String(q.query || '').trim();
    if (query.length < 2 || query.length > 80) throw httpErr(400, 'busca inválida');
    const r = await callTool(token, 'list_customers', { search: query, limit: 8, compact: false });
    const customers = (r.customers || []).map(c => {
      const cf = c.custom_fields || {}, ph = String(c.phone_number || '').replace(/\D/g, '');
      return {
        id: c.id,
        name: c.name || c.customer_name || c.push_name || '',
        phone: ph,
        created_at: c.created_at || null,
        source_id: c.source_id || null,
        primeiro_anuncio: cf.primeiro_anuncio || null,
        ultimo_anuncio: cf.ultimo_anuncio || null,
      };
    });
    return { customers };
  }
  if (op === 'findChats') {
    // conversas com esse nome/telefone, da mais recente para a mais antiga (quem acabou de pagar vem primeiro)
    const query = String(q.query || '').trim();
    if (query.length < 2 || query.length > 80) throw httpErr(400, 'busca inválida');
    const r = await callTool(token, 'list_chats', { search: query, limit: 25 });
    const seen = new Set(), chats = [];
    for (const c of r.chats || []) {
      const ph = String(c.customer?.phone_number || '').replace(/\D/g, '');
      if (!ph || seen.has(ph)) continue; seen.add(ph);
      chats.push({ name: c.customer?.name || '', phone: ph, last: c.last_message_at || null }); // sem o texto da conversa
    }
    return { chats, has_more: !!r.pagination?.has_more };
  }
  throw httpErr(400, 'op desconhecida');
}

function httpErr(status, message) { const e = new Error(message); e.status = status; return e; }
const sleep = ms => new Promise(r => setTimeout(r, ms));

module.exports = { handle, httpErr, callTool, fotosPix }; /* callTool: só para outras funções do servidor (api/zap.js); segue preso à lista READ_ONLY */
