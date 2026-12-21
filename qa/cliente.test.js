/* node qa/cliente.test.js — oferta de cliente: o espaço dela e o do Rhuan nunca se enxergam. Dados inventados. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const ler = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
const src = ler('cliente.js'), s = ler('criativos.js'), h = ler('index.html');
const pega = (t, re) => { const m = t.match(re); assert.ok(m, 'não achei ' + re); return m[0]; };
/* navegador de mentira: os dois espaços dividem o mesmo armazenamento, como na vida real */
const disco = new Map(), sessao = new Map(), bancos = [], canais = [], travas = [];
function abre(busca){
  class Storage { constructor(m){ Object.defineProperty(this, 'm', {value:m}); } getItem(k){ return this.m.has(String(k)) ? this.m.get(String(k)) : null; } setItem(k, v){ this.m.set(String(k), String(v)); } removeItem(k){ this.m.delete(String(k)); } clear(){ this.m.clear(); } key(i){ return [...this.m.keys()][i] ?? null; } get length(){ return this.m.size; } }
  class IDBFactory { open(n){ bancos.push(n); } deleteDatabase(n){ bancos.push('-' + n); } }
  class LockManager { request(n){ travas.push(n); } }
  class BroadcastChannel { constructor(n){ canais.push(n); } }
  const ouv = [], g = {Storage, IDBFactory, LockManager, BroadcastChannel, location:{search:busca, href:''}, document:{title:'Dashboard'}, localStorage:new Storage(disco), sessionStorage:new Storage(sessao),
    addEventListener:(t, f) => ouv.push(f), dispatchEvent:e => { for (const f of ouv){ f(e); if (e.parou) break; } }};
  class StorageEvent { constructor(t, o){ Object.assign(this, o); } stopImmediatePropagation(){ this.parou = true; } }
  new Function('window', 'StorageEvent', 'URLSearchParams', src)(g, StorageEvent, URLSearchParams);
  g.chega = (key, newValue) => g.dispatchEvent(new StorageEvent('storage', {key, newValue})); return g;
}
const eu = abre(''); eu.localStorage.setItem('painel-criativos-vendas-v1', 'MINHAS'); eu.localStorage.setItem('painel-criativos-secrets-v1', 'MINHA-CHAVE'); eu.localStorage.setItem('painel-bg-v1', 'fundo'); eu.sessionStorage.setItem('cache', 'meu');
const antes = JSON.stringify([...disco]);
const cli = abre('?cliente=porteira');
assert.equal(cli.CLIENTE.atual.id, 'porteira'); assert.equal(eu.CLIENTE.atual, null); assert.equal(abre('?cliente=outra').CLIENTE.atual, null, 'cliente que não existe abre o do Rhuan');
for (const k of ['painel-criativos-vendas-v1', 'painel-criativos-secrets-v1']) assert.equal(cli.localStorage.getItem(k), null, 'cliente não lê ' + k);
assert.equal(cli.sessionStorage.getItem('cache'), null); assert.equal(cli.localStorage.getItem('painel-bg-v1'), 'fundo', 'só o visual acompanha');
const S = JSON.parse(cli.localStorage.getItem('painel-lt-v1')), C = JSON.parse(cli.localStorage.getItem('painel-criativos-v1'));
assert.deepEqual(S.offers.map(o => o.name), ['Porteira']); assert.equal(C.accounts.length, 1); assert.equal(C.accounts[0].offerId, S.offers[0].id); assert.ok(!/token|EAA/i.test(JSON.stringify(C)), 'nenhuma chave no código');
cli.localStorage.setItem('painel-criativos-vendas-v1', 'DELE'); assert.equal(eu.localStorage.getItem('painel-criativos-vendas-v1'), 'MINHAS'); assert.equal(cli.localStorage.getItem('painel-criativos-vendas-v1'), 'DELE');
cli.localStorage.setItem('x', '1'); assert.ok([...Array(cli.localStorage.length).keys()].every(i => cli.localStorage.getItem(cli.localStorage.key(i)) !== null));
cli.localStorage.clear(); assert.equal(JSON.stringify([...disco]), antes, 'limpar o do cliente não toca no do Rhuan');
new cli.IDBFactory().open('painel-criativos-hist', 1); new cli.LockManager().request('dash-aviso-venda'); new cli.BroadcastChannel('painel-sync-v1');
for (const [l, n] of [[bancos, 'painel-criativos-hist'], [travas, 'dash-aviso-venda'], [canais, 'painel-sync-v1']]) assert.deepEqual(l, ['cliente-porteira:' + n]);
const viu = []; cli.addEventListener('storage', e => viu.push(e.key + '=' + e.newValue)); cli.chega('painel-lt-v1', 'MEU'); cli.chega('cliente-porteira:painel-lt-v1', 'DELE');
assert.deepEqual(viu, ['painel-lt-v1=DELE'], 'aviso de outra aba do Rhuan não entra');
/* é o primeiro script da página, e nada sai para a Leona, a Cakto ou a edição na Meta */
assert.ok(h.indexOf('cliente.js?v=') > 0 && h.indexOf('cliente.js?v=') < h.search(/<script(?! src="cliente)/), 'cliente.js vem antes de todos');
for (const re of [/async function leona\(params, ov\)\{\n  if \(window\.CLIENTE\?\.atual\) return/, /const caktoOn = \(\) => !window\.CLIENTE\?\.atual &&/, /async function metaW\(method, body\)\{\n  if \(window\.CLIENTE\?\.atual\) throw/]) assert.ok(re.test(s), String(re));
assert.ok(/isDirectOffer = [^\n]*CLIENTE\?\.atual\) return true/.test(ler('wg.js')), 'cliente usa a tela de página, sem WhatsApp');
/* planilha: só pedido pago entra, o anúncio vem do utm, repetir não duplica e devolvido sai */
{
  const f = n => pega(s, new RegExp(`function ${n}\\([\\s\\S]*?\\n\\}`)), num = v => parseFloat(String(v).replace(/[R$\s.]/g, '').replace(',', '.'));
  const T = new Function('num', `const SALES = {}, saveSales = () => {}, lkKey = (a, b) => a + '¦' + b, tzParts = d => ({date:new Date(d - 108e5).toISOString().slice(0, 10), hour:0, min:0, wd:0});
    ${pega(s, /const utmAd = .*/)}\n${['parseCSV', 'parseDateBR', 'normSale', 'importSales'].map(f).join('\n')}\nreturn {SALES, importSales};`)(num);
  const cab = '\ufeffPedido;Cliente;Telefone;Sorteio;Quantidade;Valor;Status;Criado em;Pago em;utm_content\n', l = (id, st, v = '19,90') => `${id};Ana;5511;Chácara;10;${v};${st};20/12/2026 23:50;21/12/2026 00:10;ctv 4|120212345678901234\n`;
  let r = T.importSales(cab + l(1, 'Pago') + l(2, 'Pendente') + l(3, 'Não pago') + l(4, 'Cancelado') + l(5, 'approved', '1.250,00') + l(6, 'Expirado'));
  assert.deepEqual(r, {add:2, upd:0, ign:4}); assert.equal(T.SALES[1].d, '2026-12-21', 'vale a data do pagamento'); assert.equal(T.SALES[1].sid, '120212345678901234'); assert.equal(T.SALES[5].v, 1250); assert.equal(T.SALES[1].pr, 'Chácara');
  assert.deepEqual(T.importSales(cab + l(1, 'Pago') + l(5, 'Reembolsado')), {add:0, upd:1, ign:1}); assert.deepEqual(Object.keys(T.SALES), ['1']);
  assert.throws(() => T.importSales('PK\u0003\u0004'), /Excel/);
}
console.log('oferta de cliente separada ok');
