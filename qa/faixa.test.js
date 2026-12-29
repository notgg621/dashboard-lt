/* faixa de avisos de Campanhas: fechou, não volta; problema novo aparece */
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'criativos.js'), 'utf8').replace(/\r\n/g, '\n');
const i = src.indexOf("const FXK = "), j = src.indexOf('function fxFecha(');
const {fxChave, fxFiltra} = new Function('jget', src.slice(i, j) + '; return {fxChave, fxFiltra};')(() => ({}));
const N = 1e12, D = 864e5, ks = r => r.out.map(a => a.k).join();
assert.strictEqual(fxChave('av', 'C2: dados de 35 min'), fxChave('av', 'C2: dados de 7 min'), 'minutos mudando não reabrem o aviso');
assert.notStrictEqual(fxChave('av', 'C2: x'), fxChave('av', 'C3: x'), 'fechar o da C2 não fecha o da C3');
const av = {k:fxChave('av', 'x')}, sit = {k:'sit|c2|prazo'}, trava = {k:'sit|c2|pag'}, q1 = {k:'num|Ana|1'}, q2 = {k:'num|Ana|2'}, er = {k:'err|y'};
assert.strictEqual(ks(fxFiltra([av, sit, q1, er], {}, N, {})), [av, sit, q1, er].map(a => a.k).join(), 'nada fechado: mostra tudo');
assert.strictEqual(ks(fxFiltra([av], {}, N + 90 * D, {[av.k]:N})), '', 'fechado não volta nem depois de meses');
assert.strictEqual(ks(fxFiltra([sit, trava], {c2:{s:9}}, N, {[sit.k]:N})), trava.k, 'pagamento pendente fechado, conta travada aparece');
assert.strictEqual(fxFiltra([], {c2:{s:1}}, N, {[sit.k]:N}).F[sit.k], undefined, 'conta liberada: o próximo problema aparece');
assert.strictEqual(ks(fxFiltra([q1, q2], {}, N, {[q1.k]:N})), q2.k, 'WhatsApp que caiu de novo aparece');
assert.strictEqual(ks(fxFiltra([er], {}, N + D, {[er.k]:N})), '', 'mesmo erro no dia seguinte continua fechado');
assert.strictEqual(ks(fxFiltra([er], {}, N + 4 * D, {[er.k]:N})), er.k, 'erro que voltou depois de dias aparece');
console.log('faixa ok');
