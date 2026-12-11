/* node qa/venda.test.js — testa api/venda.js sem internet (Meta simulada). Nada é enviado de verdade. */
const assert = require('assert'), crypto = require('crypto');
process.env.PAINEL_KEY = 'chave-de-teste'; process.env.META_WRITE_TOKEN = 'token-falso'; delete process.env.META_PIXEL_TOKEN;
let chamadas = [], meta = () => ({ok:true, status:200, json:async () => ({events_received:1, fbtrace_id:'x'})});
global.fetch = async (u, o) => { chamadas.push({u:String(u), o}); return meta(); };
const h = require('../api/venda.js');
const P1 = '60752c64-7731-459d-b9c8-f30aa7acc073', P2 = 'bff5b986-69ed-4643-9947-9e76ecb19920', X1 = '1947230022913056', X2 = '1494760332609659';
const call = async ({method = 'POST', query = {}, body, headers = {}}) => { let st, js; chamadas = [];
  const res = {setHeader(){}, status(s){ st = s; return this; }, json(j){ js = j; return this; }};
  await h({method, query, body, headers:{host:'dash.test', ...headers}}, res); return {st, js, n:chamadas.length, c:chamadas}; };
const dono = {'x-painel-key':'chave-de-teste'};
const pedido = (x = {}) => ({id:'b3df956e-1998-4322-b091-ac0c54f7b4ba', status:'paid', offer_type:'main', paymentMethod:'pix', amount:25.89, currency:'BRL',
  createdAt:new Date(Date.now() - 9e5).toISOString(), paidAt:new Date(Date.now() - 6e4).toISOString(),
  checkoutUrl:'https://pay.cakto.com.br/nwdvt7r_1439462?fbclid=IwAbc123&utm_content=1', fbc:'fb.1.1764000000000.IwAbc123', fbp:'fb.2.1764000000000.987',
  customer:{id:7, name:'José da Silva', email:' Jose@Teste.com ', phone:'41999998888'}, product:{id:P1}, offer:{id:'of1'}, ...x});
const ap = d => ({secret:'s', event:'purchase_approved', data:d});
(async () => {
  let ok = 0; const t = async (n, f) => { await f(); ok++; console.log('ok  ' + n); };
  const link = async (p, x) => Object.fromEntries(new URL((await call({method:'GET', query:{op:'link', produto:p, pixel:x}, headers:dono})).js.url).searchParams);
  const L1 = await link(P1, X1);
  const ev = r => JSON.parse(r.c[0].o.body.get('data'))[0];
  await t('Pix pago envia 1 vez, só para o pixel da oferta', async () => { const r = await call({query:L1, body:ap(pedido())}); assert.equal(r.n, 1); assert(r.c[0].u.includes('/' + X1 + '/events')); assert.equal(r.js.enviado, true); });
  await t('leva fbc, fbp, e-mail e telefone; event_id = pedido', async () => { const e = ev(await call({query:L1, body:ap(pedido())})); assert.equal(e.user_data.fbc, 'fb.1.1764000000000.IwAbc123'); assert.equal(e.user_data.fbp, 'fb.2.1764000000000.987');
    assert.equal(e.user_data.em[0], crypto.createHash('sha256').update('jose@teste.com').digest('hex')); assert.equal(e.user_data.ph[0], crypto.createHash('sha256').update('5541999998888').digest('hex'));
    assert.equal(e.event_id, pedido().id); assert.equal(e.custom_data.value, 25.89); assert(!JSON.stringify(e).includes('Jose@')); });
  await t('mesma venda repetida usa o mesmo event_id', async () => { const a = ev(await call({query:L1, body:ap(pedido())})), b = ev(await call({query:L1, body:ap(pedido())})); assert.equal(a.event_id, b.event_id); });
  await t('fbc vazio na Cakto: monta pelo fbclid', async () => { const e = ev(await call({query:L1, body:ap(pedido({fbc:null}))})); assert(/^fb\.1\.\d+\.IwAbc123$/.test(e.user_data.fbc)); });
  await t('lista (V2): soma o bump num evento só', async () => { const r = await call({query:L1, body:ap([pedido(), pedido({id:'b', offer_type:'orderbump', amount:9.9, product:{id:P2}})])}); assert.equal(r.n, 1); assert.equal(ev(r).custom_data.value, 35.79); });
  await t('boleto pago envia', async () => assert.equal((await call({query:L1, body:ap(pedido({paymentMethod:'boleto'}))})).n, 1));
  for (const [n, d] of [['cartão', {paymentMethod:'credit_card'}], ['Pix gerado sem pagar', {status:'waiting_payment'}], ['reembolso', {status:'refunded'}], ['venda em dólar (LATAM)', {currency:'USD'}], ['outro produto', {product:{id:P2}}], ['pago há 8 dias', {paidAt:new Date(Date.now() - 8 * 864e5).toISOString()}]])
    await t('não envia: ' + n, async () => { const r = await call({query:L1, body:ap(pedido(d))}); assert.equal(r.n, 0); assert.equal(r.st, 200); });
  await t('não envia: outro evento', async () => assert.equal((await call({query:L1, body:{event:'pix_gerado', data:pedido()}})).n, 0));
  await t('não envia: pixel trocado no link', async () => { const r = await call({query:{...L1, pixel:X2}, body:ap(pedido())}); assert.equal(r.st, 401); assert.equal(r.n, 0); });
  await t('não envia: produto trocado no link', async () => { const r = await call({query:{...L1, produto:P2}, body:ap(pedido({product:{id:P2}}))}); assert.equal(r.st, 401); assert.equal(r.n, 0); });
  await t('não envia: link sem pixel (nunca cai num padrão)', async () => { const r = await call({query:{produto:P1, k:L1.k}, body:ap(pedido())}); assert.equal(r.st, 400); assert.equal(r.n, 0); });
  await t('não envia: sem assinatura', async () => { const r = await call({query:{produto:P1, pixel:X1}, body:ap(pedido())}); assert.equal(r.st, 401); assert.equal(r.n, 0); });
  await t('link só sai com a chave do painel', async () => assert.equal((await call({method:'GET', query:{op:'link', produto:P1, pixel:X1}})).st, 401));
  await t('simular não envia', async () => { const r = await call({query:{simular:'1', produto:P1, pixel:X1}, body:ap(pedido()), headers:dono}); assert.equal(r.n, 0); assert.equal(r.js.evento.event_name, 'Purchase'); });
  await t('teste nunca manda Purchase', async () => { const r = await call({method:'GET', query:{op:'teste', pixel:X1, codigo:'TEST123'}, headers:dono}); assert.equal(ev(r).event_name, 'TesteDashboard'); assert.equal(r.c[0].o.body.get('test_event_code'), 'TEST123'); });
  await t('erro da Meta volta como falha', async () => { const m = meta; meta = () => ({ok:false, status:400, json:async () => ({error:{message:'x', code:190}})}); const r = await call({query:L1, body:ap(pedido())}); meta = m; assert.equal(r.st, 502); });
  console.log(`\n${ok} testes passaram`);
})().catch(e => { console.error('FALHOU', e); process.exit(1); });
