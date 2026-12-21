/* node qa/planilha.test.js — importar vendas por planilha. Dados inventados. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const s = fs.readFileSync(path.join(__dirname, '..', 'criativos.js'), 'utf8').replace(/\r\n/g, '\n');
const pega = (t, re) => { const m = t.match(re); assert.ok(m, 'não achei ' + re); return m[0]; };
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
console.log('ok: planilha de vendas');
