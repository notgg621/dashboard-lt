/* node qa/periodo.test.js — dia único e período escolhidos no calendário (perPick, perName e range do index.html). */
const assert = require('assert'), fs = require('fs'), path = require('path');
const h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const pega = n => { const i = h.indexOf(`function ${n}(`); assert(i > 0, n); const l = h.slice(i, h.indexOf('\n', i)); return l.trimEnd().endsWith('}') ? l : h.slice(i, h.indexOf('\n}', i) + 2); };
const HOJE = '2026-12-16', D = s => new Date(s + 'T12:00:00Z'), I = d => d.toISOString().slice(0, 10);
const ctx = {today:() => HOJE, addDays:(s, n) => { const d = D(s); d.setUTCDate(d.getUTCDate() + n); return I(d); }, daysBetween:(a, b) => Math.round((D(b) - D(a)) / 864e5), brShort:s => s.slice(8) + '/' + s.slice(5, 7), S:{entries:[]}, iso:I, parseISO:D};
const {perPick, perName, range} = new Function(...Object.keys(ctx), `${pega('perPick')}\n${pega('perName')}\n${pega('range')}\nreturn {perPick, perName, range};`)(...Object.values(ctx));
const se = r => [r.start, r.end, r.prev.start, r.prev.end];
assert.equal(perPick('today'), null); assert.equal(perPick('7'), null); assert.equal(perPick(undefined), null); assert.equal(perPick('d:2026-12-01'), null);
/* dia único de ontem = botão Ontem; últimos 7 dias escolhidos à mão = botão 7d */
assert.deepEqual(se(range('d:2026-12-15:2026-12-15')), se(range('yesterday')));
const r7 = range('7'); assert.deepEqual(se(range(`d:${r7.start}:${r7.end}`)), se(r7));
/* datas invertidas e fim no futuro */
assert.deepEqual(perPick('d:2026-12-10:2026-12-03'), {start:'2026-12-03', end:'2026-12-10'});
assert.deepEqual(perPick('d:2026-12-10:2026-12-25'), {start:'2026-12-10', end:HOJE});
assert.deepEqual(perPick('d:2026-12-20:2026-12-25'), {start:HOJE, end:HOJE});
/* comparação: mesma quantidade de dias logo antes, também na virada do mês */
assert.deepEqual(se(range('d:2026-12-03:2026-12-10')), ['2026-12-03', '2026-12-10', '2026-11-25', '2026-12-02']);
assert.equal(perName('d:2026-12-05:2026-12-05'), '05/12'); assert.equal(perName('d:2026-12-01:2026-12-10'), '01/12 a 10/12');
assert.equal(perName('d:2025-12-30:2026-01-02'), '30/12/25 a 02/01'); assert.equal(perName('7'), '');
console.log('ok: dia único e período do calendário');
