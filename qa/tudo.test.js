/* "Tudo" nunca pode dar menos que 90 dias: começa no 1º gasto, não no 1º lançamento à mão */
const fs = require('fs'), path = require('path'), assert = require('assert');
const s = fs.readFileSync(path.join(__dirname, '..', 'criativos.js'), 'utf8').replace(/\r\n/g, '\n');
const corpo = s.slice(s.indexOf('let iniP = null'), s.indexOf('function crRange(){'));
const T = '2026-12-31', add = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10), lista = (a, b) => { const l = []; for (let d = a; d <= b; d = add(d, 1)) l.push(d); return l; };
function cria({gasto = '2026-10-01', guardado = '2026-08-12', falha} = {}){
  const banco = {}, C = {accounts:[{id:'a'}], period:'all'}, st = {pediu:0, quick:0}, linha = d => ({rows:d >= gasto ? [{sp:5}] : []});
  lista(guardado, T).forEach(d => { banco['a|' + d] = linha(d); });
  const dep = {C, S:{entries:[{date:'2026-11-01'}]}, SALES:{x:{d:'2026-08-12'}, y:{d:T}}, SEC:{tokens:{a:1}}, tToday:() => T, addDays:add, dayList:lista, actId:a => a.id, saveC(){}, quickPeriod(){ st.quick++; }, chunks:f => [{start:f[0], end:f[f.length - 1]}],
    IDB:{getMany:async k => Object.fromEntries(k.filter(x => banco[x]).map(x => [x, banco[x]]))}, loadAccount:async (a, c) => { st.pediu++; if (falha) throw new Error('17'); lista(c.start, c.end).forEach(d => { banco['a|' + d] = linha(d); }); }};
  return {f:new Function(...Object.keys(dep), corpo + ';return inicio;')(...Object.values(dep)), C, st};
}
const espera = () => new Promise(r => setTimeout(r, 30));
(async () => {
  let x = cria(); assert(x.f() <= '2026-10-03'); await espera(); assert.equal(x.f(), '2026-10-01'); assert.equal(x.st.pediu, 0); assert.equal(x.st.quick, 1); await espera(); assert.equal(x.st.quick, 1);
  x = cria({guardado:'2026-11-15', gasto:'2026-09-20'}); x.f(); await espera(); assert.equal(x.f(), '2026-09-20'); assert.equal(x.st.pediu, 1); /* navegador novo: baixa o que falta uma vez */
  x = cria({gasto:'2026-12-20'}); x.f(); await espera(); assert.equal(x.f(), '2026-10-03'); /* nunca menor que 90 dias */
  x = cria({guardado:'2026-11-15', falha:true}); x.f(); await espera(); x.f(); await espera(); assert.equal(x.st.pediu, 1); assert(x.f() <= '2026-10-03'); /* Meta recusou: não insiste e não encolhe */
  console.log('ok tudo');
})().catch(e => { console.error(e); process.exit(1); });
