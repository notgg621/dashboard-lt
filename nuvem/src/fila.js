import { chaves, diaSP, soma, limpa, MIN, HORA } from './util.js';
import * as F from './fontes.js';

/* cada tarefa é pequena: uma fonte e poucos dias por vez, uma por minuto */
export function tarefas(ch){
  const T = {}, hoje = () => diaSP(Date.now()), faixa = (i, n) => { const b = soma(hoje(), -i); return [soma(b, 1 - n), b]; };
  for (const acc of Object.keys(ch.tokens || {})){
    T[`meta:${acc}:hoje`] = {cada:15 * MIN, peso:0, f:env => F.gasto(env, ch, acc, hoje(), hoje())};
    T[`meta:${acc}:ontem`] = {cada:2 * HORA, peso:1, f:env => F.gasto(env, ch, acc, ...faixa(1, 3))};
    for (let i = 0; i < 4; i++) T[`meta:${acc}:s${i}`] = {cada:24 * HORA, peso:2, f:env => F.gasto(env, ch, acc, ...faixa(4 + i * 7, 7))};
  }
  if (ch.leona){
    T['leona:hoje'] = {cada:5 * MIN, peso:0, f:env => F.leona(env, ch, ...faixa(0, 2))};
    T['leona:contatos'] = {cada:15 * MIN, peso:1, f:env => F.contatos(env, ch, 1)};
    T['leona:contatos3'] = {cada:6 * HORA, peso:2, f:env => F.contatos(env, ch, 4)};
    for (let i = 0; i < 6; i++) T[`leona:s${i}`] = {cada:(i ? 24 : 6) * HORA, peso:2, f:env => F.leona(env, ch, ...faixa(2 + i * 8, 8))};
  }
  if (ch.caktoId && ch.caktoSecret){
    T['cakto:hoje'] = {cada:5 * MIN, peso:0, f:env => F.cakto(env, ch, ...faixa(0, 2))};
    for (let i = 0; i < 3; i++) T[`cakto:s${i}`] = {cada:(i ? 24 : 6) * HORA, peso:2, f:env => F.cakto(env, ch, ...faixa(2 + i * 15, 15))};
  }
  return T;
}

/* deixa a fila igual às contas ligadas: entra o que é novo, sai o que foi desligado */
export async function sincFila(env, ch){
  const K = Object.keys(tarefas(ch)), now = Date.now(), tem = (await env.DB.prepare('SELECT k FROM tarefa').all()).results.map(x => x.k);
  const novo = K.filter(k => !tem.includes(k)), fora = tem.filter(k => !K.includes(k));
  if (novo.length) await env.DB.prepare('INSERT INTO tarefa (k, prox) SELECT value, ? FROM json_each(?)').bind(now, JSON.stringify(novo)).run();
  if (fora.length) await env.DB.prepare('DELETE FROM tarefa WHERE k IN (SELECT value FROM json_each(?))').bind(JSON.stringify(fora)).run();
}

export async function roda(env, so){
  const ch = await chaves(env); if (!ch) return {parado:'sem chaves'};
  const T = tarefas(ch), now = Date.now();
  const L = (await env.DB.prepare('SELECT k, prox, falhas FROM tarefa WHERE prox <= ? ORDER BY prox').bind(so ? 9e15 : now).all()).results.filter(x => T[x.k] && (!so || x.k === so));
  if (!L.length) return {parado:'nada na hora'};
  /* o de hoje passa na frente; releitura antiga só quando sobra minuto. Espera de mais de 30 min sobe na fila */
  const t = L.sort((a, b) => (T[a.k].peso - Math.floor((now - a.prox) / (30 * MIN))) - (T[b.k].peso - Math.floor((now - b.prox) / (30 * MIN))) || a.prox - b.prox)[0];
  /* reserva: duas rodadas ao mesmo tempo nunca fazem a mesma tarefa */
  const r = await env.DB.prepare('UPDATE tarefa SET prox = ?, ult = ? WHERE k = ? AND prox = ?').bind(now + 5 * MIN, now, t.k, t.prox).run();
  if (!r.meta.changes) return {parado:'já em andamento'};
  try {
    const n = await T[t.k].f(env), fim = Date.now();
    await env.DB.prepare('UPDATE tarefa SET prox = ?, ok = ?, falhas = 0, erro = NULL, ms = ?, n = ? WHERE k = ?').bind(now + T[t.k].cada, fim, fim - now, n, t.k).run();
    return {k:t.k, n};
  } catch(e){
    /* falhou: espera cada vez mais, até 2 h; aviso de limite da Meta espera no mínimo 30 min */
    const f = t.falhas + 1, esp = Math.max(e.espera ? 30 * MIN : 0, Math.min(2 * HORA, 2 * MIN * 2 ** Math.min(f, 6)));
    await env.DB.prepare('UPDATE tarefa SET prox = ?, falhas = ?, erro = ?, ms = ? WHERE k = ?').bind(now + esp, f, limpa(e.message), Date.now() - now, t.k).run();
    return {k:t.k, erro:limpa(e.message)};
  }
}
