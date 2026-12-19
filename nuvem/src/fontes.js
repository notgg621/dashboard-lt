/* Leitura das fontes. Só lê: nada aqui altera campanha, venda ou conversa.
   Leona e Cakto usam o MESMO código da Dashboard (api/), para as duas nunca lerem diferente. */
import leonaCore from '../../api/_leona-core.js';
import caktoApi from '../../api/cakto.js';
import { diaSP, soma, erro } from './util.js';

const V = 'v26.0', CONV = 'onsite_conversion.messaging_conversation_started_7d';
/* mesmos campos e mesma conta de normRow() em criativos.js (qa/nuvem.test.js confere que continuam iguais) */
const CAMPOS = ['ad_id','ad_name','adset_name','campaign_name','campaign_id','objective','account_currency','spend','impressions','clicks','inline_link_clicks','outbound_clicks','actions',
  'video_thruplay_watched_actions','video_p25_watched_actions','video_p50_watched_actions','video_p75_watched_actions','video_p100_watched_actions','video_avg_time_watched_actions'];
const av = (a, t) => { const x = (a || []).find(y => y.action_type === t); return x ? +x.value || 0 : 0; };
const avSum = a => (a || []).reduce((s, x) => s + (+x.value || 0), 0);
export const linha = x => ({ad:x.ad_id, n:x.ad_name, camp:x.campaign_name, cid:x.campaign_id, set:x.adset_name, obj:x.objective,
  cur:x.account_currency || 'USD', d:x.date_start, sp:+x.spend || 0, im:+x.impressions || 0,
  cl:Math.max(+x.inline_link_clicks || 0, av(x.actions, 'link_click'), avSum(x.outbound_clicks)), clt:+x.clicks || 0,
  ob:avSum(x.outbound_clicks), lpv:av(x.actions, 'landing_page_view'),
  ic:av(x.actions, 'initiate_checkout') || av(x.actions, 'offsite_conversion.fb_pixel_initiate_checkout'),
  ld:av(x.actions, 'lead') || av(x.actions, 'offsite_conversion.fb_pixel_lead') || av(x.actions, CONV),
  cv:av(x.actions, CONV), v3:av(x.actions, 'video_view'), th:avSum(x.video_thruplay_watched_actions),
  p25:avSum(x.video_p25_watched_actions), p50:avSum(x.video_p50_watched_actions), p75:avSum(x.video_p75_watched_actions),
  p100:avSum(x.video_p100_watched_actions), at:avSum(x.video_avg_time_watched_actions),
  pu:Math.max(av(x.actions, 'omni_purchase'), av(x.actions, 'purchase'), av(x.actions, 'offsite_conversion.fb_pixel_purchase'), av(x.actions, 'onsite_conversion.purchase'))});

/* a chave vai no cabeçalho, nunca no endereço; a próxima página é pedida pelo cursor, não pelo link da Meta (que traz a chave) */
async function metaPag(path, q, token){
  const out = []; let after = '', lim = +q.limit || 100;
  for (let i = 0; i < 60; i++){
    const u = new URL(`https://graph.facebook.com/${V}/${path}`);
    for (const [k, v] of Object.entries({...q, limit:lim, ...(after ? {after} : {})})) u.searchParams.set(k, v);
    const r = await fetch(u, {headers:{Authorization:'Bearer ' + token}, signal:AbortSignal.timeout(25e3)});
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.error){
      const e = j.error || {};
      if (/reduce the amount of data/i.test(e.message || '') && lim > 10){ lim = Math.max(10, lim >> 1); i--; continue; }
      throw Object.assign(erro(502, 'Meta: ' + (e.message || 'HTTP ' + r.status)), {code:e.code, espera:[4, 17, 32, 613, 80000, 80004].includes(e.code)});
    }
    out.push(...(j.data || []));
    after = j.paging?.next ? j.paging.cursors?.after : '';
    if (!after) return out;
  }
  throw erro(502, 'Meta: a lista não terminou');
}

export async function gasto(env, ch, acc, a, b){
  const token = ch.tokens?.[acc]; if (!token) throw erro(400, 'Conta sem chave: ' + acc);
  const L = (await metaPag(`act_${acc}/insights`, {level:'ad', time_increment:1, time_range:JSON.stringify({since:a, until:b}), limit:100, fields:CAMPOS.join(',')}, token)).map(linha);
  const por = {}; for (let d = a; d <= b; d = soma(d, 1)) por[d] = [];
  for (const x of L) (por[x.d] ||= []).push(x);
  /* dia que já tinha gasto e voltou vazio é falha da fonte: mantém o salvo */
  const tem = Object.fromEntries((await env.DB.prepare('SELECT d, sp FROM dia WHERE acc = ? AND d BETWEEN ? AND ?').bind(acc, a, b).all()).results.map(x => [x.d, x.sp]));
  const now = Date.now(), G = [];
  for (const d in por){
    const R = por[d].sort((x, y) => x.ad < y.ad ? -1 : 1), sp = R.reduce((s, x) => s + x.sp, 0);
    if (!R.length && tem[d] > 0) continue;
    G.push({acc, d, at:now, sp, n:R.length, cur:R[0]?.cur || '', j:JSON.stringify(R)});
  }
  if (G.length) await env.DB.prepare(`INSERT INTO dia (acc, d, at, sp, n, cur, j) SELECT x.value ->> 'acc', x.value ->> 'd', x.value ->> 'at', x.value ->> 'sp', x.value ->> 'n', x.value ->> 'cur', x.value ->> 'j' FROM json_each(?) x WHERE true
    ON CONFLICT (acc, d) DO UPDATE SET at=excluded.at, sp=excluded.sp, n=excluded.n, cur=excluded.cur, j=excluded.j`).bind(JSON.stringify(G)).run();
  return L.length;
}

const ID_AD = /(?:^|[^\d])(\d{13,20})(?!\d)/;
/* guarda as vendas do intervalo. Venda que a fonte parou de mandar fica marcada, nunca apagada */
async function guarda(env, o, L, a, b){
  const V = L.map(x => ({x, d:diaSP(x.sold_at), v:+x.amount || 0})).filter(s => s.x.id && s.d >= a && s.d <= b);
  const antes = (await env.DB.prepare('SELECT id, j, sumiu FROM venda WHERE o = ? AND d BETWEEN ? AND ?').bind(o, a, b).all()).results;
  if (!V.length && antes.filter(x => !x.sumiu).length >= 3) throw erro(502, `${o}: respondeu sem nenhuma venda num período que já tinha vendas`);
  const A = new Map(antes.map(x => [x.id, x])), vi = new Set(), now = Date.now(), G = [], S = [];
  for (const {x, d, v} of V){
    const id = String(x.id), j = JSON.stringify(x), h = A.get(id); vi.add(id);
    if (h && h.j === j && !h.sumiu) continue; /* igual: não regrava */
    G.push({id, d, v, cur:x.currency || 'BRL', j});
  }
  const foi = antes.filter(x => !vi.has(x.id) && !x.sumiu).map(x => x.id);
  /* uma gravação só para a lista toda: o plano grátis aceita 50 por rodada */
  if (G.length) S.push(env.DB.prepare(`INSERT INTO venda (id,o,d,v,cur,j,ini,upd,sumiu) SELECT x.value ->> 'id', ?2, x.value ->> 'd', x.value ->> 'v', x.value ->> 'cur', x.value ->> 'j', ?3, ?3, NULL FROM json_each(?1) x WHERE true
    ON CONFLICT (id) DO UPDATE SET d=excluded.d, v=excluded.v, cur=excluded.cur, j=excluded.j, upd=excluded.upd, sumiu=NULL`).bind(JSON.stringify(G), o, now));
  if (foi.length) S.push(env.DB.prepare('UPDATE venda SET sumiu = ?1, upd = ?1 WHERE id IN (SELECT value FROM json_each(?2))').bind(now, JSON.stringify(foi)));
  if (S.length) await env.DB.batch(S);
  return V.length;
}

/* só o necessário: sem comprovante nem dado a mais */
const LEO = x => ({id:String(x.id), amount:+x.amount || 0, currency:x.currency || 'BRL', sold_at:x.sold_at || x.at || x.created_at, status:x.status || x.sale_status || '', source_id:x.source_id != null ? String(x.source_id) : '',
  source:x.source || '', lead_number:String(x.lead_number || ''), customer_name:x.customer_name || '', product_name:x.product_name || '', ...(x.product_id ? {product_id:String(x.product_id)} : {})});
export async function leona(env, ch, a, b){
  if (!ch.leona) throw erro(400, 'Leona sem chave');
  const L = [];
  for (let page = 1; ; page++){
    if (page > 60) throw erro(502, 'Leona: a lista não terminou');
    const r = await leonaCore.handle({op:'sales', start:soma(a, -1), end:soma(b, 1), page}, ch.leona);
    L.push(...r.sales.map(LEO)); if (!r.has_more) break;
  }
  return guarda(env, 'leona', L, a, b);
}

export async function cakto(env, ch, a, b){
  if (!ch.caktoId || !ch.caktoSecret) throw erro(400, 'Cakto sem chave');
  let st = 200, out = null;
  const res = {setHeader(){}, status(s){ st = s; return res; }, json(j){ out = j; return res; }};
  await caktoApi({method:'GET', headers:{'x-cakto-id':ch.caktoId, 'x-cakto-secret':ch.caktoSecret}, query:{op:'sales', start:soma(a, -1), end:soma(b, 1)}}, res);
  if (st !== 200) throw erro(st, out?.error || 'Cakto: HTTP ' + st);
  return guarda(env, 'cakto', out.sales, a, b);
}

/* contatos novos: o anúncio às vezes chega horas depois, então relê as páginas recentes e completa */
export async function contatos(env, ch, paginas){
  if (!ch.leona) throw erro(400, 'Leona sem chave');
  let n = 0;
  for (let page = 1; page <= paginas; page++){
    const r = await leonaCore.handle({op:'leads', page}, ch.leona), now = Date.now();
    /* primeiro anúncio do contato e, na falta, o da Leona: mesma ordem de adLead() na Dashboard */
    const G = r.leads.filter(l => l.id && l.c).map(l => ({id:String(l.id), d:diaSP(l.c), c:String(l.c), ad:(String(l.a || '').match(ID_AD) || String(l.s || '').match(ID_AD) || [])[1] || ''}));
    if (G.length) await env.DB.prepare(`INSERT INTO contato (id,d,c,ad,upd) SELECT x.value ->> 'id', x.value ->> 'd', x.value ->> 'c', x.value ->> 'ad', ?2 FROM json_each(?1) x WHERE true
      ON CONFLICT (id) DO UPDATE SET ad=excluded.ad, upd=excluded.upd WHERE contato.ad <> excluded.ad AND excluded.ad <> ''`).bind(JSON.stringify(G), now).run();
    n += G.length; if (!r.has_more) break;
  }
  return n;
}
