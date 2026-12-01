/* Função Vercel: GET /api/leona?op=sales|lead|ping
   Token da Leona:
     - variável de ambiente LEONA_MCP_TOKEN (recomendado na Vercel) — exige PAINEL_KEY
       configurada e enviada pelo painel no cabeçalho x-painel-key;
     - ou cabeçalho x-leona-token enviado pelo painel (token salvo só no navegador). */
const { handle } = require('./_leona-core');
const crypto = require('crypto');
const safeEq = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const RL_WIN = new Map();
function rateOk(req, limit = 60){
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'anon').split(',')[0].trim();
  const now = Date.now(), rec = RL_WIN.get(ip);
  if (!rec || now - rec.t > 60000){ RL_WIN.set(ip, {t:now, n:1}); return true; }
  return ++rec.n <= limit;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Somente leitura (GET).' });
  if (!rateOk(req, 150)){ res.setHeader('Retry-After', '60'); return res.status(429).json({ error: 'Muitas requisições. Tente em 1 minuto.' }); }
  try {
    let token = req.headers['x-leona-token'];
    if (process.env.LEONA_MCP_TOKEN) {
      if (!process.env.PAINEL_KEY) return res.status(500).json({ error: 'Configure PAINEL_KEY na Vercel junto com LEONA_MCP_TOKEN.' });
      if (!safeEq(req.headers['x-painel-key'], process.env.PAINEL_KEY)) return res.status(401).json({ error: 'Não autorizado.' });
      token = process.env.LEONA_MCP_TOKEN;
    }
    if (!token) return res.status(401).json({ error: 'Token da Leona não configurado.' });
    res.status(200).json(await handle(req.query || {}, String(token)));
  } catch (e) {
    res.status(e.status || 500).json({ error: e.message || 'Erro no proxy' });
  }
};
