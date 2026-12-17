/* Função Vercel: GET /api/cakto?op=ping|sales&start=YYYY-MM-DD&end=YYYY-MM-DD
   Somente leitura (escopo "read orders" da Cakto API).
   Credenciais: cabeçalhos x-cakto-id / x-cakto-secret enviados pelo painel (salvos só no navegador),
   ou variáveis CAKTO_CLIENT_ID / CAKTO_CLIENT_SECRET na Vercel (exigem PAINEL_KEY). */
const crypto = require('crypto');
const API = 'https://api.cakto.com.br/public_api';
const safeEq = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const TOK = new Map();
async function token(id, secret){
  const c = TOK.get(id);
  if (c && c.exp > Date.now() + 60e3) return c.t;
  const r = await fetch(API + '/token/', { method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body: new URLSearchParams({client_id:id, client_secret:secret}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token){ const e = new Error(r.status === 401 ? 'Credenciais da Cakto inválidas' : 'Cakto: ' + (j.error_description || j.error || 'HTTP ' + r.status)); e.status = 401; throw e; }
  TOK.set(id, {t:j.access_token, exp:Date.now() + (+j.expires_in || 36000) * 1000});
  return j.access_token;
}
/* ID do anúncio: 13 a 20 dígitos (a conta C2 $new usa 14; com 15+ a venda do Mapa de 11/12 ficou sem criativo) */
const AD_RE = /(?:^|[^\d])(\d{13,20})(?!\d)/;
function adId(o){
  for (const k of ['utm_content', 'utm_term', 'utm_medium', 'sck', 'utm_campaign']){
    const m = String(o[k] || '').match(AD_RE); if (m && (k === 'utm_content' || k === 'utm_term' || k === 'sck')) return m[1];
  }
  return '';
}
/* mesma cliente em pedidos diferentes (principal + bumps), sem mandar e-mail nem telefone para o painel */
const buyer = o => { const c = o.customer || {}, v = String(c.email || c.phone || c.docNumber || '').trim().toLowerCase(); return v ? crypto.createHash('sha256').update(v).digest('hex').slice(0, 16) : ''; };
const addDay = d => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10); };

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET') return res.status(405).json({error:'Somente leitura (GET).'});
  try {
    let id = req.headers['x-cakto-id'], secret = req.headers['x-cakto-secret'];
    if (process.env.CAKTO_CLIENT_ID){
      if (!process.env.PAINEL_KEY || !safeEq(req.headers['x-painel-key'], process.env.PAINEL_KEY)) return res.status(401).json({error:'Não autorizado.'});
      id = process.env.CAKTO_CLIENT_ID; secret = process.env.CAKTO_CLIENT_SECRET;
    }
    if (!id || !secret) return res.status(401).json({error:'Credenciais da Cakto não configuradas.'});
    const q = req.query || {};
    const t = await token(String(id), String(secret));
    if (q.op === 'ping') return res.status(200).json({ok:true});
    if (q.op !== 'sales') return res.status(400).json({error:'op inválida'});
    if (!/^\d{4}-\d{2}-\d{2}$/.test(q.start || '') || !/^\d{4}-\d{2}-\d{2}$/.test(q.end || '')) return res.status(400).json({error:'start/end inválidos'});
    const out = [];
    for (const cur of ['BRL', 'USD']){
      for (let page = 1; page <= 50; page++){
        const u = `${API}/orders/?` + new URLSearchParams({status:'paid', currency:cur, paidAt__gte:q.start, paidAt__lt:addDay(q.end), ordering:'paidAt', limit:'100', page:String(page)});
        const r = await fetch(u, {headers:{Authorization:'Bearer ' + t}});
        const j = await r.json().catch(() => ({}));
        if (!r.ok){ const e = new Error('Cakto: ' + (j.detail || 'HTTP ' + r.status)); e.status = r.status; throw e; }
        if (!Array.isArray(j.results)){ const e = new Error('Cakto respondeu sem a lista de vendas'); e.status = 502; throw e; }
        /* Valor da venda = comissão do produtor (o que cai no saldo, igual a "Vendas no período" da Cakto).
           `amount` é o que a cliente pagou, com a taxa do meio de pagamento local (PayPal, Nequi…) — não é seu. */
        (j.results || []).forEach(o => out.push({
          id: 'ck_' + o.id, product_id: String(o.product?.id || '').toLowerCase(), buyer: buyer(o),
          amount: (o.commissions || []).filter(c => c.type === 'producer').reduce((a, c) => a + (+c.commissionValue || 0), 0)
            || Math.max(0, (+o.baseAmount || 0) - (+o.discount || 0)),
          paid: +o.amount || 0, currency: o.currency || cur, sold_at: o.paidAt || o.createdAt,
          source_id: adId(o), source: 'cakto', customer_name: o.customer?.name || '', product_name: o.product?.name || '',
          utm: o.utm_content || '', utm_campaign: o.utm_campaign || '',
          base: +o.baseAmount || 0, discount: +o.discount || 0, fees: +o.fees || 0, interest: +o.interest || 0,
          add_interest: +o.additionalInstallmentInterest || 0, installments: +o.installments || 1, country: o.countryCode || '',
          payment_method: o.paymentMethod || '', offer_type: o.offer_type || '',
          net: (o.commissions || []).filter(c => c.type === 'producer').reduce((a, c) => a + (+c.commissionValue || 0), 0)
        }));
        if (!j.next) break;
        if (page === 50){ const e = new Error('Cakto: vendas demais para o intervalo'); e.status = 502; throw e; }
      }
    }
    res.status(200).json({sales:out});
  } catch(e){ res.status(e.status || 500).json({error:e.message || 'Erro no proxy da Cakto'}); }
};
