const TZ = 'America/Sao_Paulo';
const FD = new Intl.DateTimeFormat('en-CA', {timeZone:TZ, year:'numeric', month:'2-digit', day:'2-digit'});
export const diaSP = at => FD.format(at instanceof Date ? at : new Date(at));
export const soma = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const MIN = 60e3, HORA = 3600e3;
export const erro = (status, msg) => Object.assign(new Error(msg), {status});
const b64 = u => { let s = ''; for (const x of new Uint8Array(u)) s += String.fromCharCode(x); return btoa(s); };
const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('');
/* as chaves ficam cifradas no banco; quem abre é o segredo COFRE, que só existe dentro do servidor */
const cofre = async env => { if (!env.COFRE || env.COFRE.length < 32) throw erro(503, 'Falta o segredo do servidor.');
  return crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new TextEncoder().encode(env.COFRE)), 'AES-GCM', false, ['encrypt', 'decrypt']); };
export async function fecha(env, obj){ const iv = crypto.getRandomValues(new Uint8Array(12)); const c = await crypto.subtle.encrypt({name:'AES-GCM', iv}, await cofre(env), new TextEncoder().encode(JSON.stringify(obj))); return b64(iv) + '.' + b64(c); }
export async function abre(env, s){ const [iv, c] = s.split('.'); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM', iv:un64(iv)}, await cofre(env), un64(c)))); }
export const lerCfg = (env, k) => env.DB.prepare('SELECT v FROM cfg WHERE k = ?').bind(k).first('v');
export const porCfg = (env, k, v) => env.DB.prepare('INSERT INTO cfg (k, v, at) VALUES (?1, ?2, ?3) ON CONFLICT (k) DO UPDATE SET v = ?2, at = ?3').bind(k, v, Date.now()).run();
export const chaves = async env => { const s = await lerCfg(env, 'chaves'); return s ? abre(env, s) : null; };
/* mensagem de erro nunca leva chave nem endereço com chave */
export const limpa = m => String(m || 'erro').replace(/https?:\/\/\S+/g, '[endereço]').replace(/\b(EA[A-Za-z0-9]{20,}|[A-Za-z0-9_-]{40,})\b/g, '[chave]').slice(0, 200);
