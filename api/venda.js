/* Função Vercel: /api/venda — avisa a Meta (API de Conversões) de cada Pix/boleto PAGO na Cakto. Uma chave só para todos os pixels.
   DESLIGADO por padrão: só envia quando existir na Cakto um webhook "purchase_approved" apontando para o link assinado da oferta.
   Ligar/desligar uma oferta = ativar/pausar o webhook dela. Uma oferta nunca afeta a outra.

   POST /api/venda?produto=<uuid>&pixel=<id>&k=<assinatura>   ← chamado pela Cakto (funciona com a dashboard fechada)
     - O link carrega o produto e o pixel, assinados com PAINEL_KEY. Sem link certo, nada é enviado; não existe pixel padrão.
     - Só o produto do link, só BRL, só Pix/boleto, só status pago. Cartão fica com o navegador da Cakto.
     - event_id = id do pedido, o mesmo que o checkout da Cakto usa: se os dois avisarem, a Meta conta uma vez (janela de 48 h).
   Com o cabeçalho x-painel-key:
     GET  ?op=link&produto=&pixel=       → monta o link da oferta
     GET  ?op=check&pixels=1,2           → validade/permissões da chave e quais pixels ela enxerga (não envia nada)
     GET  ?op=teste&pixel=&codigo=TEST1  → envia o evento "TesteDashboard" (nunca Purchase: a Meta conta evento de teste na medição)
     POST ?simular=1&produto=&pixel=     → devolve o evento montado, sem enviar
     GET  ?op=zapcheck&pagina=&pixels=   → pixels que a chave enxerga nas contas e na Página, e se o envio é aceito (não envia nada)
   Chave: META_PIXEL_TOKEN; sem ela, META_WRITE_TOKEN ("Painel Edicao"). */
const crypto = require('crypto');
const V = process.env.META_API_VERSION || 'v21.0';
const G = 'https://graph.facebook.com/' + V + '/';
const PAGO_DEPOIS = ['pix', 'pix_auto', 'boleto'];
const MAX_IDADE = 7 * 86400; // a Meta recusa evento com mais de 7 dias

const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const safeEq = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const assina = (key, produto, pixel) => crypto.createHmac('sha256', key).update(`venda|${produto}|${pixel}`).digest('hex').slice(0, 40);
const digits = s => String(s ?? '').replace(/[^0-9]/g, '');
const uuid = s => (String(s || '').toLowerCase().match(/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/) || [''])[0];
const plain = s => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const erro = (status, msg) => Object.assign(new Error(msg), {status});

async function graph(path, token, {q, post} = {}){
  const url = new URL(G + path);
  for (const [k, v] of Object.entries(q || {})) url.searchParams.set(k, v);
  if (!post) url.searchParams.set('access_token', token);
  const r = await fetch(url, {...(post ? {method:'POST', body:new URLSearchParams({...post, access_token:token})} : {}), signal:AbortSignal.timeout(6000)});
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw Object.assign(erro(502, j.error?.error_user_msg || j.error?.message || 'Meta HTTP ' + r.status), {code:j.error?.code, sub:j.error?.error_subcode});
  return j;
}

/* Pedido da Cakto → evento Purchase. Devolve {skip:motivo} quando a venda não é desta oferta. */
function montaEvento(body, produto, agora = Date.now()){
  if (body?.event !== 'purchase_approved') return {skip:'evento ' + (body?.event || 'vazio')};
  const lista = [].concat(body.data || []).filter(Boolean);       // Webhook V2 manda uma lista (principal + bumps)
  const o = lista.find(x => uuid(x.product?.id) === produto);
  if (!o) return {skip:'outro produto'};
  if (o.status !== 'paid') return {skip:'status ' + o.status};
  if (!PAGO_DEPOIS.includes(o.paymentMethod)) return {skip:'pagamento ' + o.paymentMethod};
  if ((o.currency || 'BRL') !== 'BRL') return {skip:'moeda ' + o.currency};
  if (!o.id) return {skip:'pedido sem id'};
  const pagos = lista.filter(x => x.status === 'paid');
  const value = +pagos.reduce((a, x) => a + (+x.amount || 0), 0).toFixed(2);
  if (!(value > 0)) return {skip:'valor zerado'};
  const now = Math.floor(agora / 1000), t = Math.floor(Date.parse(o.paidAt || '') / 1000) || now;
  if (now - t > MAX_IDADE) return {skip:'pago há mais de 7 dias'};

  let u = null; try { u = new URL(o.checkoutUrl); } catch(_){}
  const par = k => u?.searchParams.get(k) || '';
  const criado = Date.parse(o.createdAt || '') || t * 1000;
  const fb = s => /^fb\.\d\.\d+\..+/.test(s || '') ? s : '';
  const fbclid = par('fbclid');
  const fbc = fb(o.fbc) || fb(par('fbc')) || (fbclid ? `fb.1.${criado}.${fbclid}` : '');
  const fbp = fb(o.fbp) || fb(par('fbp'));
  const c = o.customer || {}, ad = o.address || {}, ud = {};
  const h = (k, v) => { if (v) ud[k] = [sha(v)]; };
  let ph = digits(c.phone); if (ph.length === 10 || ph.length === 11) ph = '55' + ph;
  const nome = plain(c.name).split(/\s+/).filter(Boolean);
  h('em', String(c.email || '').trim().toLowerCase());
  if (ph.length >= 12) h('ph', ph);
  h('fn', nome[0]); if (nome.length > 1) h('ln', nome[nome.length - 1]);
  h('ct', plain(ad.city).replace(/[^a-z]/g, '')); h('zp', digits(ad.zipcode)); h('country', 'br');
  h('external_id', c.id);
  if (fbc) ud.fbc = fbc;
  if (fbp) ud.fbp = fbp;
  if (par('ua')) ud.client_user_agent = par('ua').slice(0, 500);
  return {ev:{
    event_name:'Purchase', event_time:Math.min(t, now), event_id:String(o.id), action_source:'website',
    event_source_url:u ? u.origin + u.pathname : 'https://pay.cakto.com.br/',
    user_data:ud, custom_data:{value, currency:'BRL', content_type:'product', content_ids:pagos.map(x => String(x.offer?.id || x.product?.id || '')).filter(Boolean), order_id:String(o.id)}
  }};
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  try {
    const key = process.env.PAINEL_KEY, token = process.env.META_PIXEL_TOKEN || process.env.META_WRITE_TOKEN;
    if (!key) throw erro(503, 'Falta PAINEL_KEY na Vercel.');
    const q = req.query || {}, dono = safeEq(req.headers['x-painel-key'], key);
    const produto = uuid(q.produto), pixel = /^\d{10,20}$/.test(q.pixel || '') ? q.pixel : '';

    if (req.method === 'GET'){
      if (!dono) throw erro(401, 'Não autorizado.');
      if (q.op === 'link'){
        if (!produto || !pixel) throw erro(400, 'Informe o produto (Cakto) e o pixel.');
        return res.status(200).json({url:`https://${req.headers.host}/api/venda?produto=${produto}&pixel=${pixel}&k=${assina(key, produto, pixel)}`});
      }
      if (!token) throw erro(503, 'Falta a chave na Vercel.');
      const show = p => p.then(r => ({ok:true, ...r}), e => ({ok:false, erro:e.message, code:e.code, sub:e.sub}));
      if (q.op === 'check'){
        const d = await show(graph('debug_token', token, {q:{input_token:token}}));
        const ids = String(q.pixels || '').split(',').filter(x => /^\d{10,20}$/.test(x)).slice(0, 10);
        /* envio: pedido vazio, sem nenhum evento; a resposta da Meta diz se é falta de permissão ou só falta de dados */
        const px = await Promise.all(ids.map(async id => ({id, ...(await show(graph(id, token, {q:{fields:'id,name'}}))),
          envio:await show(graph(id + '/events', token, {post:{data:'[]'}}))})));
        return res.status(200).json({chave:process.env.META_PIXEL_TOKEN ? 'META_PIXEL_TOKEN' : 'META_WRITE_TOKEN',
          valida:d.data?.is_valid ?? d, vence:d.data ? (d.data.expires_at ? new Date(d.data.expires_at * 1000).toISOString() : 'nunca') : null, permissoes:d.data?.scopes, pixels:px});
      }
      if (q.op === 'teste'){
        if (!pixel || !/^TEST\w{1,20}$/.test(q.codigo || '')) throw erro(400, 'Informe o pixel e o código de teste (Gerenciador de Eventos → Testar eventos).');
        const ev = {event_name:'TesteDashboard', event_time:Math.floor(Date.now() / 1000), event_id:'teste_' + Date.now(), action_source:'website',
          event_source_url:'https://pay.cakto.com.br/', user_data:{external_id:[sha('teste-dashboard')], client_user_agent:'TesteDashboard'}};
        return res.status(200).json(await show(graph(pixel + '/events', token, {post:{data:JSON.stringify([ev]), test_event_code:q.codigo}})));
      }
      /* venda do WhatsApp: acha o pixel da Página. Pedido vazio no envio, como no op=check: nenhum evento sai daqui */
      if (q.op === 'zapcheck'){
        const contas = String(process.env.META_ACCOUNTS || '').split(',').map(s => s.trim().replace(/^act_/, '')).filter(x => /^\d{8,20}$/.test(x));
        const pagina = /^\d{8,20}$/.test(q.pagina || '') ? q.pagina : '';
        const [d, pg, ...cs] = await Promise.all([show(graph('debug_token', token, {q:{input_token:token}})), pagina ? show(graph(pagina + '/dataset', token)) : null,
          ...contas.map(async c => ({conta:c, ...(await show(graph('act_' + c + '/adspixels', token, {q:{fields:'id,name', limit:50}})))}))]);
        const ids = [...new Set([...String(q.pixels || '').split(','), pg?.id, pg?.dataset_id].filter(x => /^\d{10,20}$/.test(x || '')))].slice(0, 6);
        return res.status(200).json({permissoes:d.data?.scopes, pagina:pg, contas:cs.map(c => ({conta:c.conta, erro:c.erro, pixels:(c.data || []).map(p => p.id + ' ' + p.name)})),
          envio:await Promise.all(ids.map(async id => ({id, ...(await show(graph(id + '/events', token, {post:{data:'[]'}})))})))});
      }
      throw erro(400, 'Operação inválida.');
    }

    if (req.method !== 'POST') throw erro(405, 'Método não permitido.');
    if (!produto || !pixel) throw erro(400, 'Link sem produto ou pixel.');
    const simular = q.simular === '1';
    if (simular ? !dono : !safeEq(q.k, assina(key, produto, pixel))) throw erro(401, 'Link inválido.');
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const {ev, skip} = montaEvento(body, produto);
    if (skip) return res.status(200).json({ok:true, enviado:false, motivo:skip});
    if (simular) return res.status(200).json({ok:true, enviado:false, pixel, evento:ev});
    if (!token) throw erro(503, 'Falta a chave na Vercel.');
    /* erro da Meta volta como 502: aparece como falha no histórico do webhook e dá para reenviar por lá (event_id igual, não duplica) */
    const j = await graph(pixel + '/events', token, {post:{data:JSON.stringify([ev])}});
    return res.status(200).json({ok:true, enviado:true, recebidos:j.events_received, fbtrace_id:j.fbtrace_id});
  } catch(e){
    res.status(e.status || 500).json({ok:false, error:e.status ? e.message : 'Erro ao avisar a Meta'});
  }
};
module.exports.montaEvento = montaEvento;
