/* Base da Dashboard na nuvem: lê Meta, Leona e Cakto 24 h e guarda. Só leitura nas fontes.
   Quem entra: só quem tem a chave da Dashboard (PAINEL_KEY). Aqui fica só o resumo (sha256) dela. */
import { diaSP, soma, erro, sha, fecha, lerCfg, porCfg, chaves, limpa } from './util.js';
import { roda, sincFila } from './fila.js';

const TENTA = new Map();
async function dono(req, env){
  const k = req.headers.get('x-painel-key') || '', ip = req.headers.get('cf-connecting-ip') || 'local', now = Date.now();
  const t = TENTA.get(ip); if (t && now - t.at < 10 * 60e3 && t.n >= 8) throw erro(429, 'Muitas tentativas. Espere 10 minutos.');
  const nega = () => { TENTA.set(ip, {at:now, n:(t && now - t.at < 10 * 60e3 ? t.n : 0) + 1}); if (TENTA.size > 500) TENTA.clear(); throw erro(401, 'Não autorizado.'); };
  if (k.length < 8 || k.length > 300) nega();
  const h = await sha('painel|' + k), salvo = await lerCfg(env, 'dono');
  if (salvo && salvo === h) return;
  /* primeira vez, ou a chave mudou na Vercel: quem confirma é a própria Dashboard */
  const r = await fetch(env.PAINEL + '/api/meta?op=ping', {headers:{'x-painel-key':k}, signal:AbortSignal.timeout(15e3)}).catch(() => null);
  const j = r?.ok ? await r.json().catch(() => null) : null;
  if (j?.configured !== true) nega();
  await porCfg(env, 'dono', h);
}

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const faixa = u => { const de = u.searchParams.get('de') || soma(diaSP(Date.now()), -6), ate = u.searchParams.get('ate') || diaSP(Date.now()); if (!DIA.test(de) || !DIA.test(ate) || de > ate) throw erro(400, 'Período inválido.'); return [de, ate]; };
const corpo = async (req, max) => { if (+(req.headers.get('content-length') || 0) > max) throw erro(413, 'Grande demais.'); const t = await req.text(); if (t.length > max) throw erro(413, 'Grande demais.'); try { return JSON.parse(t); } catch(_){ throw erro(400, 'Formato inválido.'); } };

const ROTAS = {
  'GET /estado': async (u, req, env) => {
    const [t, v, d, c, e, ch] = await Promise.all([env.DB.prepare('SELECT * FROM tarefa ORDER BY k').all(), env.DB.prepare('SELECT o, COUNT(*) n, MAX(upd) upd, SUM(sumiu IS NOT NULL) sumiu FROM venda GROUP BY o').all(),
      env.DB.prepare('SELECT acc, COUNT(*) n, MAX(at) at FROM dia GROUP BY acc').all(), env.DB.prepare('SELECT COUNT(*) n FROM contato').first('n'), env.DB.prepare('SELECT d, at, LENGTH(j) tam FROM espelho ORDER BY d DESC').all(), chaves(env)]);
    return {ligada:!!ch, contas:Object.keys(ch?.tokens || {}), leona:!!ch?.leona, cakto:!!ch?.caktoId, tarefas:t.results, vendas:v.results, dias:d.results, contatos:c, copias:e.results};
  },
  /* recebe as leituras da Dashboard, com o clique do dono */
  'POST /ligar': async (u, req, env) => {
    const b = await corpo(req, 2e4), tokens = {};
    for (const [a, t] of Object.entries(b.tokens || {})){ const id = String(a).replace(/\D/g, ''); if (/^\d{8,20}$/.test(id) && typeof t === 'string' && t.length > 20) tokens[id] = t; }
    const ch = {tokens, leona:String(b.leona || ''), caktoId:String(b.caktoId || ''), caktoSecret:String(b.caktoSecret || '')};
    if (!Object.keys(tokens).length && !ch.leona) throw erro(400, 'Nenhuma conta para ligar.');
    await porCfg(env, 'chaves', await fecha(env, ch)); await sincFila(env, ch);
    return {ok:true, contas:Object.keys(tokens), leona:!!ch.leona, cakto:!!ch.caktoId};
  },
  'POST /desligar': async (u, req, env) => { await env.DB.batch([env.DB.prepare("DELETE FROM cfg WHERE k = 'chaves'"), env.DB.prepare('DELETE FROM tarefa')]); return {ok:true}; },
  'POST /rodar': async (u, req, env) => roda(env, u.searchParams.get('k') || ''),
  /* totais por conta e dia e a lista de vendas, para comparar com a Dashboard */
  'GET /resumo': async (u, req, env) => { const [a, b] = faixa(u);
    const [g, v, c] = await Promise.all([env.DB.prepare('SELECT acc, d, sp, n, cur, at FROM dia WHERE d BETWEEN ? AND ?').bind(a, b).all(), env.DB.prepare('SELECT id, o, d, v, cur FROM venda WHERE sumiu IS NULL AND d BETWEEN ? AND ?').bind(a, b).all(),
      env.DB.prepare("SELECT d, COUNT(*) n, SUM(ad <> '') ad FROM contato WHERE d BETWEEN ? AND ? GROUP BY d").bind(a, b).all()]);
    return {gasto:g.results, vendas:v.results, contatos:c.results}; },
  /* o texto salvo vai direto, sem reabrir: rápido mesmo com muitos dias */
  'GET /gasto': async (u, req, env) => { const [a, b] = faixa(u); const r = await env.DB.prepare('SELECT acc, d, at, j FROM dia WHERE d BETWEEN ? AND ? ORDER BY d').bind(a, b).all();
    return '{"dias":[' + r.results.map(x => `{"acc":"${x.acc}","d":"${x.d}","at":${x.at},"rows":${x.j}}`).join(',') + ']}'; },
  'GET /vendas': async (u, req, env) => { const [a, b] = faixa(u); const r = await env.DB.prepare('SELECT o, j FROM venda WHERE sumiu IS NULL AND d BETWEEN ? AND ? ORDER BY d').bind(a, b).all();
    return '{"vendas":[' + r.results.map(x => `{"o":"${x.o}","x":${x.j}}`).join(',') + ']}'; },
  /* cópia da Dashboard fora do computador: 1 por dia, as últimas 30 */
  'POST /copia': async (u, req, env) => { const b = await corpo(req, 1.8e6); if (!DIA.test(b.d || '') || typeof b.gz !== 'string' || b.gz.length < 50) throw erro(400, 'Cópia inválida.');
    await env.DB.batch([env.DB.prepare('INSERT INTO espelho (d, at, j) VALUES (?1,?2,?3) ON CONFLICT (d) DO UPDATE SET at=?2, j=?3').bind(b.d, Date.now(), b.gz), env.DB.prepare('DELETE FROM espelho WHERE d NOT IN (SELECT d FROM espelho ORDER BY d DESC LIMIT 30)')]);
    return {ok:true}; },
  'GET /copia': async (u, req, env) => { const r = await env.DB.prepare('SELECT d, at, j FROM espelho WHERE d = ?').bind(u.searchParams.get('d') || '').first(); if (!r) throw erro(404, 'Cópia não encontrada.'); return {d:r.d, at:r.at, gz:r.j}; },
};

export default {
  async fetch(req, env){
    const u = new URL(req.url), org = req.headers.get('origin') || '', pode = env.ORIGEM.split(',').includes(org);
    const H = {'cache-control':'no-store', 'x-content-type-options':'nosniff', 'x-robots-tag':'noindex', vary:'Origin', ...(pode ? {'access-control-allow-origin':org, 'access-control-allow-headers':'x-painel-key, content-type', 'access-control-allow-methods':'GET, POST', 'access-control-max-age':'86400'} : {})};
    if (req.method === 'OPTIONS') return new Response(null, {status:pode ? 204 : 403, headers:H});
    const sai = (s, j) => new Response(typeof j === 'string' ? j : JSON.stringify(j), {status:s, headers:{...H, 'content-type':'application/json; charset=utf-8'}});
    try {
      const f = ROTAS[req.method + ' ' + u.pathname]; if (!f) return sai(404, {error:'Não existe.'});
      if (org && !pode) throw erro(403, 'Origem não liberada.');
      await dono(req, env);
      return sai(200, await f(u, req, env));
    } catch(e){ return sai(e.status || 500, {error:e.status ? limpa(e.message) : 'Erro no servidor'}); }
  },
  async scheduled(ev, env, ctx){ ctx.waitUntil(roda(env, '').catch(e => console.error(limpa(e.message)))); },
};
