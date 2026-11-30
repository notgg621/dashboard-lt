/* Proxy local da Leona para usar junto com o Live Server.
   Rodar:  node leona-proxy.js      (Node 18+; sem dependências)
   Escuta só em 127.0.0.1:8787. Token: o painel envia o que está salvo nas
   Configurações (cabeçalho x-leona-token) ou use a variável LEONA_MCP_TOKEN:
     PowerShell:  $env:LEONA_MCP_TOKEN="seu-token"; node leona-proxy.js
   Somente leitura: só list_sales_history / list_customers / get_active_account. */
const http = require('http');
const { handle } = require('./api/_leona-core');
const PORT = +process.env.PORT || 8787;

http.createServer(async (req, res) => {
  const origin = req.headers.origin || '';
  if (origin === 'null' || /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'x-leona-token, x-painel-key');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  }
  const send = (s, o) => { res.writeHead(s, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(JSON.stringify(o)); };
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/health') return send(200, { ok: true });
  if (u.pathname !== '/api/leona') return send(404, { error: 'use /api/leona' });
  if (req.method !== 'GET') return send(405, { error: 'Somente leitura (GET).' });
  try {
    const token = process.env.LEONA_MCP_TOKEN || req.headers['x-leona-token'];
    if (!token) return send(401, { error: 'Token da Leona não configurado.' });
    send(200, await handle(Object.fromEntries(u.searchParams), String(token)));
  } catch (e) { send(e.status || 500, { error: e.message || 'Erro no proxy' }); }
}).listen(PORT, '127.0.0.1', () => console.log(`Proxy Leona (somente leitura) em http://127.0.0.1:${PORT}/api/leona`));
