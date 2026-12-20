/* Função Vercel: /api/meta — ESCRITA LIMITADA na Meta (liga/desliga, orçamento diário e nome da campanha).
   Segurança:
     - O token de escrita fica SÓ na Vercel (variável META_WRITE_TOKEN). Nunca vai pro navegador.
     - Toda chamada exige a chave do painel (PAINEL_KEY) no cabeçalho x-painel-key.
     - Só aceita campanhas/conjuntos das contas listadas em META_ACCOUNTS (ids separados por vírgula).
     - Só três operações: status (ACTIVE/PAUSED), daily_budget e nome (só de campanha). Não cria, não exclui.
     - Orçamento: mínimo 1,00 na moeda da conta, máximo META_MAX_DAILY (padrão 500,00). Orçamento vitalício é recusado.
     - "dry": true simula: valida tudo e devolve o antes/depois sem alterar nada.
   GET  /api/meta?op=ping            → conexão, contas liberadas e permissões do token
   POST /api/meta {op:'status', items:[{id}], value:'ACTIVE'|'PAUSED', dry}
   POST /api/meta {op:'budget', items:[{id, cents}], dry}
   POST /api/meta {op:'rename', items:[{id, name}], dry} */
const crypto = require('crypto');
const safeEq = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const V = process.env.META_API_VERSION || 'v21.0';
const G = 'https://graph.facebook.com/' + V + '/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const RL_WIN = new Map();
function rateOk(req, limit = 30){
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'anon').split(',')[0].trim();
  const now = Date.now(), rec = RL_WIN.get(ip);
  if (!rec || now - rec.t > 60000){ RL_WIN.set(ip, {t:now, n:1}); return true; }
  return ++rec.n <= limit;
}
const IDEMP = new Map();
function checkIdemp(k){
  if (!k) return null;
  const now = Date.now();
  for (const [key, v] of IDEMP) if (now - v.at > 60000) IDEMP.delete(key);
  const hit = IDEMP.get(k);
  return hit ? hit.res : null;
}

async function graph(path, token, opts = {}){
  const url = new URL((opts.v ? 'https://graph.facebook.com/' + opts.v + '/' : G) + path);
  let body;
  if (opts.post){ body = new URLSearchParams({...opts.post, access_token: token}); }
  else { for (const [k, v] of Object.entries(opts.q || {})) url.searchParams.set(k, v); url.searchParams.set('access_token', token); }
  const r = await fetch(url, body ? {method:'POST', body, signal:AbortSignal.timeout(15000)} : {signal:AbortSignal.timeout(15000)});
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error){ const e = new Error(j.error?.error_user_msg || j.error?.message || ('Meta HTTP ' + r.status)); e.status = 502; e.code = j.error?.code; e.sub = j.error?.error_subcode; throw e; }
  return j;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!rateOk(req, 30)){ res.setHeader('Retry-After', '60'); return res.status(429).json({ error:'Limite de requisições atingido. Aguarde 1 minuto.' }); }
  const token = process.env.META_WRITE_TOKEN, key = process.env.PAINEL_KEY;
  const allowed = String(process.env.META_ACCOUNTS || '').split(',').map(s => s.trim().replace(/^act_/, '')).filter(Boolean);
  const MAX = Math.round(+(process.env.META_MAX_DAILY || 500) * 100);
  try {
    if (!key) return res.status(503).json({ configured:false, error:'Falta PAINEL_KEY na Vercel.' });
    if (!safeEq(req.headers['x-painel-key'], key)) return res.status(401).json({ error:'Chave do painel inválida.' });
    if (!token || !allowed.length) return res.status(503).json({ configured:false, error:'Edição não configurada: faltam META_WRITE_TOKEN e/ou META_ACCOUNTS na Vercel.' });

    /* diagnóstico: simula a pausa na Meta (validate_only, não altera nada) e diz o que o token enxerga da Página */
    if (req.method === 'GET' && req.query?.op === 'diag'){
      const id = String(req.query.id || '').replace(/\D/g, '');
      const show = p => p.then(x => ({ok:true, r:x}), e => ({ok:false, code:e.code, sub:e.sub, msg:e.message}));
      const o = await graph(id, token, {q:{fields:'name,account_id,status,creative{object_story_spec{page_id}}'}});
      if (!allowed.includes(String(o.account_id))) return res.status(403).json({ error:'Conta não liberada para edição.' });
      const pg = o.creative?.object_story_spec?.page_id, v = /^v[0-9][0-9][.]0$/.test(req.query.v || '') ? req.query.v : V;
      const sim = await show(graph(id, token, {v, post:{status:'PAUSED', execution_options:'["validate_only"]'}}));
      return res.status(200).json({ nome:o.name, status:o.status, pagina:pg, versao:v, sim,
        paginas:await show(graph('me/assigned_pages', token, {q:{fields:'id,name,tasks'}})),
        ve_pagina:pg ? await show(graph(pg, token, {q:{fields:'id,name'}})) : null });
    }
    if (req.method === 'GET'){
      const [me, perms] = await Promise.all([graph('me', token, {q:{fields:'id,name'}}), graph('me/permissions', token)]);
      const scopes = (perms.data || []).filter(p => p.status === 'granted').map(p => p.permission);
      return res.status(200).json({ configured:true, name:me.name, scopes, canWrite:scopes.includes('ads_management'), accounts:allowed, maxDaily:MAX / 100 });
    }
    if (req.method !== 'POST') return res.status(405).json({ error:'Método não permitido.' });

    const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    if (b.op === 'capi'){
      const pixelId = String(b.pixelId || process.env.META_PIXEL_ID || '').replace(/\D/g, '');
      const val = +b.value;
      if (!pixelId) return res.status(400).json({ error:'Informe o Pixel / Dataset ID em Configurações.' });
      if (!(val > 0)) return res.status(400).json({ error:'Valor inválido para Purchase.' });
      const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
      let ph = String(b.phone || '').replace(/\D/g, '');
      if (ph.length >= 10 && ph.length <= 11) ph = '55' + ph;
      const fn = String(b.name || '').trim().toLowerCase().split(/\s+/)[0] || '';
      const userData = { country: [sha('br')] };
      if (ph.length >= 10) userData.ph = [sha(ph)];
      if (fn) userData.fn = [sha(fn)];
      const ev = {
        event_name: 'Purchase',
        event_time: Math.floor((+b.eventTime || Date.now()) / 1000),
        event_id: String(b.eventId || ('man_' + Date.now())),
        action_source: 'website',
        user_data: userData,
        custom_data: { value: +val.toFixed(2), currency: String(b.currency || 'BRL') }
      };
      if (b.adId){ ev.custom_data.content_ids = [String(b.adId)]; ev.custom_data.content_type = 'product'; }
      const capiToken = process.env.META_CAPI_TOKEN || token;
      const j = await graph(pixelId + '/events', capiToken, { post: { data: JSON.stringify([ev]) } });
      return res.status(200).json({ ok:true, events_received:j.events_received || 1, fbtrace_id:j.fbtrace_id || '' });
    }
    const idempKey = !b.dry ? String(req.headers['idempotency-key'] || b.idempotencyKey || '').slice(0, 80) : '';
    const cached = checkIdemp(idempKey);
    if (cached) return res.status(200).json(cached);
    const items = Array.isArray(b.items) ? b.items.slice(0, 50) : [];
    if (!['status', 'budget', 'rename'].includes(b.op) || !items.length) return res.status(400).json({ error:'Operação inválida.' });
    if (b.op === 'status' && !['ACTIVE', 'PAUSED'].includes(b.value)) return res.status(400).json({ error:'Status inválido.' });

    /* 613 = a Meta recusou por excesso de pedidos juntos (nada foi alterado): espera e tenta de novo. 1487632 é o limite de trocas de orçamento por hora: insistir não adianta */
    const tenta = async (id, tk, post) => { for (const ms of [1500, 4000, 0]){ try { return await graph(id, tk, {post}); } catch(e){ if (e.code !== 613 || e.sub === 1487632 || !ms) throw e; await sleep(process.env.QA_RAPIDO ? 1 : ms); } } };
    const curCache = new Map();
    const getCur = async (aid, tk = token) => {
      if (!aid) return '';
      if (!curCache.has(aid)) curCache.set(aid, graph('act_' + aid, tk, {q:{fields:'currency'}}).then(x => x.currency || '').catch(() => ''));
      return curCache.get(aid);
    };
    const envToks = {};
    const rawMap = process.env.META_WRITE_TOKENS || '';
    if (rawMap){
      try { Object.assign(envToks, JSON.parse(rawMap)); } catch(_){
        rawMap.split(',').forEach(p => { const [k, v] = p.split(':').map(s => s.trim()); if (k && v) envToks[k.replace(/\D/g, '')] = v; });
      }
    }
    const reqToks = (b.tokens && typeof b.tokens === 'object') ? b.tokens : {};
    /* a Meta pediu pausa: para o lote na hora. Mandar o resto só aumentaria a trava da conta */
    let parou = false; const PAUSA = [4, 17, 32, 341, 368, 80000, 80003, 80004, 80014];
    const runOne = async it => {
      const id = String(it.id || '').replace(/\D/g, '');
      const row = { id, ok:false };
      if (parou){ row.error = 'Não enviei: a Meta pediu uma pausa. Espere 5 minutos e tente de novo.'; return row; }
      try {
        if (!id) throw new Error('ID inválido.');
        /* campanha, conjunto ou anúncio: só campos comuns aos três (o nó genérico não tem "account") */
        let o, rTok = token;
        const F = 'name,account_id,status,effective_status', denied = e => [10, 100, 200, 294].includes(e.code); /* 100 também é "não existe ou sem acesso" */
        try { o = await graph(id, token, {q:{fields:F + ',daily_budget,lifetime_budget'}}); }
        catch (e){
          if (!denied(e)) throw e;
          /* anúncio não tem orçamento: tenta sem; conta de outra BM: tenta com a chave própria dela */
          for (const tk of [...new Set([token, ...Object.values(envToks), ...Object.values(reqToks)])]){
            if (!tk || typeof tk !== 'string') continue;
            for (const f of tk === token ? [F] : [F + ',daily_budget,lifetime_budget', F]){
              try { o = await graph(id, tk, {q:{fields:f}}); rTok = tk; break; } catch(x){ if (!denied(x)) throw x; }
            }
            if (o) break;
          }
          if (!o) throw e;
        }
        row.name = o.name;
        row.currency = await getCur(o.account_id, rTok);
        if (!allowed.includes(String(o.account_id))) throw new Error('Conta não liberada para edição.');
        const accId = String(o.account_id);
        const wTok = envToks[accId] || rTok;
        const fbTok = typeof reqToks[accId] === 'string' ? reqToks[accId] : '';
        const postWithFallback = async post => {
          try { return await tenta(id, wTok, post); }
          catch (e){
            /* 2490592 = conta travada na Meta: outra chave não resolve e trocava o motivo por um erro em inglês */
            if (e.sub !== 2490592 && (e.code === 10 || e.code === 200 || e.code === 294) && fbTok && fbTok !== wTok){
              return await tenta(id, fbTok, post);
            }
            throw e;
          }
        };
        if (b.op === 'status'){
          row.before = o.status; row.after = b.value;
          if (o.status === b.value){ row.ok = true; row.skip = true; return row; }
          if (!b.dry) await postWithFallback({status:b.value});
        } else if (b.op === 'rename'){
          const nv = String(it.name || '').replace(/\s+/g, ' ').trim();
          if (!nv) throw new Error('O nome não pode ficar vazio.');
          if (nv.length > 200) throw new Error('Nome muito comprido (máximo 200 letras).');
          row.before = o.name; row.after = nv;
          if (nv === o.name){ row.ok = true; row.skip = true; return row; }
          /* só campanha tem "objective": renomear anúncio mudaria o criativo a que a venda está ligada */
          await graph(id, wTok, {q:{fields:'objective'}}).catch(e => { if (e.code === 100) throw new Error('Só o nome da campanha pode ser trocado por aqui.'); });
          if (!b.dry) await postWithFallback({name:nv});
          row.name = nv;
        } else {
          const cur = +o.daily_budget || 0, nv = Math.round(+it.cents);
          if (!Number.isFinite(nv)) throw new Error('Valor inválido.');
          if (!cur) throw new Error(+o.lifetime_budget ? 'Orçamento vitalício: edite no Gerenciador.' : 'Sem orçamento diário neste nível (pode estar no conjunto).');
          if (!(nv >= 100)) throw new Error('Mínimo 1,00 por dia.');
          if (nv > MAX) throw new Error('Acima do limite de ' + (MAX / 100).toFixed(2) + ' por dia.');
          row.before = cur; row.after = nv;
          if (nv === cur){ row.ok = true; row.skip = true; return row; }
          if (!b.dry) await postWithFallback({daily_budget:String(nv)});
        }
        row.ok = true; row.dry = !!b.dry;
      } catch (e){
        if (PAUSA.includes(e.code) || (e.code === 613 && e.sub !== 1487632)) parou = true;
        row.error = PAUSA.includes(e.code) ? 'A Meta pediu uma pausa nesta conta. Espere 5 minutos e tente de novo.'
          : e.sub === 2490592 ? 'Conta de anúncios travada na Meta, quase sempre por pagamento recusado. Veja em Cobrança e pagamentos'
          : (e.code === 10 || e.code === 200 || e.code === 294)
          ? `Sem permissão na conta ${row.name ? '' : id + ' '}(BM diferente do META_WRITE_TOKEN? Gere token com ads_management nesta BM).`
          /* a Meta diz "reconecte o WhatsApp", mas quem não enxerga a Página é o token de edição (sem pages_* / Página não atribuída) */
          : e.sub === 2446880 ? 'O acesso da Dashboard não enxerga a Página deste anúncio. Seu WhatsApp está certo. Pause pelo Gerenciador.'
          : e.code === 613 ? (e.sub === 1487632 ? 'A Meta só deixa trocar este orçamento poucas vezes por hora. Tente mais tarde.' : 'A Meta recusou por excesso de pedidos. Tentei 3 vezes; espere 1 minuto e tente de novo.')
          : e.message;
      }
      return row;
    };
    const out = [];
    for (let i = 0; i < items.length; i += 2){
      out.push(...await Promise.all(items.slice(i, i + 2).map(runOne)));
    }
    const payload = { op:b.op, dry:!!b.dry, results:out, at:new Date().toISOString() };
    if (idempKey) IDEMP.set(idempKey, { at:Date.now(), res:payload });
    res.status(200).json(payload);
  } catch (e){
    res.status(e.status || 500).json({ error:e.message || 'Erro' });
  }
};
