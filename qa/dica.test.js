/* Balão do mouse: um só para a Dashboard inteira, sempre dentro da tela e sem os jeitos antigos */
const fs = require('fs'), path = require('path'), assert = require('assert'); const ler = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
require('../dica.js'); const {varia, card, lugar} = globalThis.DC;
assert(/pos.*↑ 20%/.test(varia(120, 100))); assert(/neg.*↑ 20%/.test(varia(120, 100, 'down')), 'custo que sobe é vermelho'); assert(!/pos|neg/.test(varia(120, 100, ''))); assert.strictEqual(varia(5, 0), ''); assert.strictEqual(varia(null, 3), ''); assert(/pos.*↑/.test(varia(-10, -50)), 'prejuízo menor é melhora');
assert(!/dc-r/.test(card({t:'x', r:[['a', '—'], ['b', ''], null, false]})), 'linha sem dado não aparece'); assert(/dc-r pos.*<b>1<\/b>/.test(card({t:'x', r:[['Lucro', 1, 'pos']]})));
assert(!/DC\.barras|dc-v|DC\.card\(\{[^\n]{0,160}, v:/.test(ler('resumo.js') + ler('criativos.js') + ler('index.html')), 'balão enxuto: sem número grande nem barrinhas (pedido dele, 28/12)'); assert(/r\.unshift\(\[um && D\.prevLabel/.test(ler('resumo.js')), 'ontem até o mesmo horário aparece em valor');
for (const lado of [true, false]) for (const l of [0, 480, 960]) for (const t of [0, 300, 580]){ const p = lugar({l, r:l + 40, t, b:t + 20}, 320, 260, 1000, 600, lado); assert(p.x >= 0 && p.x + 320 <= 1000 && p.y >= 0 && p.y + 260 <= 600, JSON.stringify([lado, l, t, p])); }
/* toda chave usada na tela tem quem responda */
const js = ['criativos.js', 'resumo.js', 'index.html', 'ganchos.js'].map(ler).join('\n'), tem = new Set([...js.matchAll(/DC\.on\('(\w+)'/g)].map(m => m[1])), usa = new Set([...js.matchAll(/data-dc="(\w+):/g)].map(m => m[1])); assert(usa.size >= 12); for (const k of usa) assert(tem.has(k), 'balão sem conteúdo: ' + k);
/* cada coluna da tabela tem explicação em português */
const c = ler('criativos.js'), exp = c.slice(c.indexOf('const EXP = {'), c.indexOf('\n', c.indexOf('const EXP = {'))); const cols = c.slice(c.indexOf('const COLS = ['), c.indexOf('\n];', c.indexOf('const COLS = ['))); for (const [, k] of cols.matchAll(/\{k:'(\w+)'/g)) if (k !== 'accs') assert(new RegExp(`[{,]${k}:'`).test(exp), 'coluna sem explicação: ' + k); assert(!/\(Meta\)|landing_page_view/.test(exp));
for (const f of ['index.html', 'criativos.js', 'resumo.js', 'mtm.css', 'criativos.css']) assert(!/class="tip"|#fp\b|placeTip|attr\(data-tip\)/.test(ler(f)), 'balão antigo em ' + f);
assert(/pts\.map\(p => p\.date < r\.start \? null : acc \+= p\.l\)/.test(ler('index.html')), 'somado no período não conta dias de antes dele'); console.log('dica ok');
