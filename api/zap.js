/* Função Vercel: /api/zap — venda do WhatsApp (crochê X1) que só ganhou o anúncio DEPOIS.
   A Leona avisa a Meta na hora da venda. Se o contato chegou sem o clique (1ª mensagem presa no celular), o aviso vai sem ele e a
   Meta não conta a venda no anúncio. Quando o clique aparece no contato, esta função manda a compra de novo, agora com ele.
   DESLIGADO enquanto não existir META_ZAP_TOKEN na Vercel (chave com page_events na Página da Rose; quem cria e cola é o Rhuan).
   Tudo com o cabeçalho x-painel-key:
     GET  ?op=check                    → diz se está ligado e se a chave alcança o pixel certo. Não envia nada.
     POST {itens:[{id, d, ad}]}        → reenvia. O navegador só aponta a venda: valor, hora, produto, anúncio e clique são relidos na Leona.
   A Meta NÃO tira repetida neste tipo de evento: quem garante "uma vez só" é o registro da Dashboard (zapEnvia) e o FEITAS abaixo. */
const crypto = require('crypto');
const { callTool } = require('./_leona-core');
const V = process.env.META_API_VERSION || 'v21.0';
const PAGINA = '1124438724094804', CONEXAO = 69236, PRODUTOS = [16397, 36994]; /* Professora Rose Bianco; wpp1; Biblioteca e Papai Noel */
const PIXEL = /^1850\d+2234$/; /* o mesmo "pixel pagina wpp" da Leona: outro pixel não recebe nada */
const MAX_IDADE = 7 * 86400e3 - 3600e3; /* a Meta recusa com mais de 7 dias, e um evento velho derruba o pedido inteiro */
const FEITAS = new Set();
const safeEq = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const digits = s => String(s ?? '').replace(/\D/g, '');
const erro = (status, msg) => Object.assign(new Error(msg), {status});

async function graph(path, token, post){
  const url = new URL('https://graph.facebook.com/' + V + '/' + path);
  if (!post) url.searchParams.set('access_token', token);
  const r = await fetch(url, {...(post ? {method:'POST', body:new URLSearchParams({...post, access_token:token})} : {}), signal:AbortSignal.timeout(8000)});
  const j = await r.json().catch(() => null);
  if (j?.error) throw Object.assign(erro(502, j.error.error_user_msg || j.error.message || 'Meta recusou'), {code:j.error.code, recusou:true}); /* recusa clara: nada foi gravado */
  if (!r.ok || !j) throw erro(502, 'Meta HTTP ' + r.status);
  return j;
}
async function pixelDaPagina(token){
  const j = await graph(PAGINA + '/dataset', token), id = String(j.id || j.dataset_id || j.data?.[0]?.id || '');
  if (!PIXEL.test(id)) throw Object.assign(erro(502, id ? 'O pixel da Página não é o que a Leona usa.' : 'A Meta não devolveu o pixel da Página.'), {recusou:true});
  return id;
}

/* venda + contato da Leona → evento. Devolve {skip:motivo} quando não é caso de reenviar */
function montaZap(s, c, ad, agora = Date.now()){
  if (!s) return {skip:'venda não achada'};
  if (s.connection_id !== CONEXAO || !PRODUTOS.includes(s.product_id)) return {skip:'outra oferta'};
  if (!['approved_sale', 'ai_receipt'].includes(s.source)) return {skip:'venda lançada à mão'};
  if (s.currency !== 'BRL' || !(+s.amount > 0)) return {skip:'valor'};
  if (String(s.source_id || '').trim()) return {skip:'a Leona já mandou com o anúncio'};
  const t = Date.parse(s.sold_at || ''); if (!t || t > agora + 60e3) return {skip:'hora'};
  if (agora - t > MAX_IDADE) return {skip:'mais de 7 dias'};
  if (!c || digits(c.phone_number) !== digits(s.lead_number)) return {skip:'contato não achado'};
  if (!/^\d{6,}$/.test(String(c.source_id || '')) || String(c.source_id) !== String(ad)) return {skip:'anúncio do contato é outro'};
  const clid = String(c.ctwa_clid || '').trim(); if (clid.length < 20 || /[{}\s]/.test(clid)) return {skip:'contato sem o clique'};
  if (Date.parse(c.created_at || '') > t + 60e3) return {skip:'contato chegou depois da venda'};
  return {ev:{event_name:'Purchase', event_time:Math.floor(t / 1000), event_id:'leona_' + s.id, action_source:'business_messaging', messaging_channel:'whatsapp',
    user_data:{page_id:PAGINA, ctwa_clid:clid}, custom_data:{currency:'BRL', value:+(+s.amount).toFixed(2)}}};
}

async function vendasDoDia(leona, d){
  const out = [];
  for (let page = 1; page <= 5; page++){
    const r = await callTool(leona, 'list_sales_history', {start_date:d, end_date:d, connection_id:CONEXAO, limit:100, page, skip_total_count:true});
    if (!Array.isArray(r.sales)) throw erro(502, 'A Leona respondeu sem a lista de vendas.');
    out.push(...r.sales); if (!r.pagination?.has_more) break;
  }
  return out;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  try {
    const key = process.env.PAINEL_KEY, token = process.env.META_ZAP_TOKEN;
    if (!key) throw erro(503, 'Falta PAINEL_KEY na Vercel.');
    if (!safeEq(req.headers['x-painel-key'], key)) throw erro(401, 'Não autorizado.');
    if (req.method === 'GET'){
      if (!token) return res.status(200).json({ok:true, ligado:false, motivo:'Falta META_ZAP_TOKEN na Vercel.'});
      const show = p => p.then(r => ({ok:true, r}), e => ({ok:false, erro:e.message, code:e.code}));
      const px = await show(pixelDaPagina(token));
      /* pedido vazio: a resposta diz se a chave pode enviar, sem gravar evento */
      const envio = px.ok ? await show(graph(px.r + '/events', token, {data:'[]'})) : null;
      return res.status(200).json({ok:true, ligado:true, pixel:px.ok ? px.r.slice(0, 4) + '...' + px.r.slice(-4) : px, pode:!!envio && /non-empty/.test(envio.erro || ''), envio});
    }
    if (req.method !== 'POST') throw erro(405, 'Método não permitido.');
    if (!token) throw erro(503, 'Falta META_ZAP_TOKEN na Vercel.');
    const leona = process.env.LEONA_MCP_TOKEN || req.headers['x-leona-token'];
    if (!leona) throw erro(503, 'Token da Leona não configurado.');
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const itens = (Array.isArray(body.itens) ? body.itens : []).filter(x => /^\d{5,12}$/.test(x?.id) && /^\d{4}-\d{2}-\d{2}$/.test(x?.d) && /^\d{6,20}$/.test(x?.ad)).slice(0, 5);
    if (!itens.length) throw erro(400, 'Nenhuma venda válida.');
    let pixel; try { pixel = await pixelDaPagina(token); } catch(e){ throw erro(503, 'Pixel: ' + e.message); } /* 503 = nada foi enviado */
    const dias = {}, out = [];
    for (const x of itens){
      let ev = null, skip = '';
      try {
        const s = (dias[x.d] ||= await vendasDoDia(leona, x.d)).find(v => String(v.id) === x.id), n = digits(s?.lead_number);
        const r = n.length >= 10 ? await callTool(leona, 'list_customers', {search:n, limit:3, compact:false}) : {};
        ({ev, skip} = montaZap(s, (r.customers || []).find(c => digits(c.phone_number) === n), x.ad));
      } catch(e){ out.push({id:x.id, r:'erro', motivo:e.status ? e.message : 'Leona'}); continue; } /* parou antes do envio */
      if (skip){ out.push({id:x.id, r:'fora', motivo:skip}); continue; }
      if (FEITAS.has(x.id)){ out.push({id:x.id, r:'ok'}); continue; }
      FEITAS.add(x.id);
      try { const j = await graph(pixel + '/events', token, {data:JSON.stringify([ev])}); out.push(j.events_received === 1 ? {id:x.id, r:'ok'} : {id:x.id, r:'duvida'}); } /* um por vez: um recusado não derruba os outros */
      catch(e){ if (e.recusou) FEITAS.delete(x.id); out.push({id:x.id, r:e.recusou ? 'erro' : 'duvida', motivo:e.status ? e.message : 'sem resposta da Meta'}); }
    }
    return res.status(200).json({ok:true, itens:out});
  } catch(e){
    res.status(e.status || 500).json({ok:false, error:e.status ? e.message : 'Erro no reenvio'});
  }
};
module.exports.montaZap = montaZap;
