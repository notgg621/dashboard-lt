/* Ritmo de Hoje: lucro (vendas − MED − gasto por hora) de hoje contra a média dos 7 dias antes, no mesmo horário */
const fs = require('fs'), path = require('path'), assert = require('assert');
const s = fs.readFileSync(path.join(__dirname, '..', 'criativos.js'), 'utf8').replace(/\r\n/g, '\n');
const corpo = s.slice(s.indexOf('const RTH = {}'), s.indexOf('/* ---------- Saúde dos dados'));
const T = '2026-12-31', add = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const dias = [...Array(7)].map((_, i) => add(T, i - 7));
function cria({falha} = {}){
  const banco = {}, pedidos = [], MEM = {['h|a|' + T]:{at:Date.now(), rows:[{h:8, cid:'1', sp:10, cur:'BRL'}, {h:10, cid:'1', sp:5, cur:'BRL'}, {h:9, cid:'outra', sp:99, cur:'BRL'}]}};
  const SALES = {}; let i = 0; const v = (d, h, m, val, of = 'o') => { SALES[i++] = {d, h, m, v:val, of}; };
  dias.forEach(d => { v(d, 9, 0, 40); v(d, 20, 0, 60); v(d, 9, 0, 500, 'outra'); }); v(T, 9, 30, 50);
  const dep = {SALES, MEM, S:{offers:[{id:'o'}]}, C:{accounts:[], excludedProducts:[]}, SEC:{tokens:{a:'x'}}, window:{}, IDB:{getMany:async k => Object.fromEntries(k.filter(x => banco[x]).map(x => [x, banco[x]])), putMany:async o => { Object.assign(banco, o); }},
    actId:a => a.id, tToday:() => T, addDays:add, dayList:(a, b) => { const l = []; for (let d = a; d <= b; d = add(d, 1)) l.push(d); return l; }, hrKey:(a, d) => 'h|a|' + d, fimDia:d => Date.parse(d + 'T00:00:00Z') - 1e12, urlHora:(a, d) => d,
    gall:async d => { pedidos.push(d); if (falha) throw new Error('17'); return [{hourly_stats_aggregated_by_advertiser_time_zone:'08:00:00 - 08:59:59', campaign_id:'1', spend:'20', account_currency:'BRL'}, {hourly_stats_aggregated_by_advertiser_time_zone:'10:00:00 - 10:59:59', campaign_id:'1', spend:'10', account_currency:'BRL'}, {hourly_stats_aggregated_by_advertiser_time_zone:'08:00:00 - 08:59:59', campaign_id:'outra', spend:'77', account_currency:'BRL'}]; },
    hourRows:async () => ({ok:true}), accsForOffer:() => [{id:'a'}], accSetOf:() => 0, isMain:() => false, rateFor:() => 1, iofF:() => 1, rowMine:x => x.cid === '1', saleMine:q => q.of === 'o', medDe:d => d === T ? [{h:9, m:45, v:5}] : [], tzParts:() => ({hour:10, min:30})};
  return {f:new Function(...Object.keys(dep), corpo + ';return ritmoLucro;')(...Object.values(dep)), pedidos, banco};
}
const espera = () => new Promise(r => setTimeout(r, 60));
(async () => {
  const x = cria(); assert(x.f('o').loading); await espera(); const q = x.f('o');
  assert.equal(q.dias, 7); assert.equal(q.hoje, 50 - 5 - 10 - 5); /* vendas − MED − gasto, sem a outra oferta */
  assert.equal(q.H[9].n, -20); assert.equal(q.H[10].n, 20); assert.equal(q.H[24].n, 70); assert(Math.abs(q.normal - (20 - 10 * 31 / 60)) < 1e-9); /* a hora em andamento conta só a parte que já passou */
  assert.equal(q.H[9].x, -10); assert.equal(q.H[10].x, 35); assert.equal(q.H[11].x, null);
  x.f('o'); await espera(); assert.equal(x.pedidos.length, 7); assert.equal(Object.keys(x.banco).length, 7); /* dia fechado: lido uma vez só */
  const y = cria({falha:true}); y.f('o'); await espera(); const z = y.f('o'); await espera(); assert.equal(y.pedidos.length, 1); assert.equal(z.dias, 0); /* a Meta recusou: para na primeira e não insiste */
  console.log('ok ritmo');
})().catch(e => { console.error(e); process.exit(1); });
