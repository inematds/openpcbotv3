// Créditos e logins: limites do Claude (gravados pela statusline), limite do
// Codex (fim do registro mais novo de ~/.codex-2/sessions), custo do dia por
// provedor e avisos manuais (`painel-avisos.json`). `contas` traz cada login do
// Claude e cada CODEX_HOME com os dias até zerar. Do auth.json do Codex só lê o
// e-mail do payload do id_token; nenhum token é usado nem sai daqui.
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { horarioVoltaCodex } from '../../fila/cota.js';
import type { DepsPainel } from '../tipos.js';
import { lerGasto } from './gasto.js';
import { idadeArquivo, inicioDoDia, lerFim, lerJson, lerTexto, paraEpoch } from '../util.js';

export interface Limite { nome: string; pct: number; reset_em: number | null; dias?: number | null }

/** Dias de calendário até o reset (0 = hoje), como nos avisos com prazo. */
export function diasAte(resetEm: number | null, agora: number): number | null {
  return resetEm === null ? null : Math.max(0, Math.round((inicioDoDia(resetEm) - inicioDoDia(agora)) / 86400));
}

/** "nei.maldaner2014@…" → "nei"; "inematds@…" → "inematds". */
export function rotuloConta(email: string | null | undefined, reserva: string): string {
  if (!email) return reserva;
  return email.split('@')[0].split('.')[0] || reserva;
}

/** Leitura mais velha que isso = conta fora do ar: some do painel e volta quando for usada. */
export const CONTA_PARADA_S = 7 * 86400;

export interface ContaCota { servico: 'Claude' | 'Codex'; conta: string; limites: Limite[]; idade_s: number | null; plano?: string | null; parada?: boolean; padrao?: boolean; /** false = login que o motor-troca não aceita: aparece, sem botão de troca. */ trocavel?: boolean }

/** Um cache de cota por pasta de login: cc_limits_<uid>.json (~/.claude) e cc_limits_<uid>_<pasta>.json. */
export function descobrirContasClaude(pasta: string, uid: number, home: string): { arquivo: string; cfg: string; reserva: string }[] {
  let nomes: string[] = [];
  try { nomes = readdirSync(pasta); } catch { return []; }
  const re = new RegExp(`^cc_limits_${uid}(?:_([A-Za-z0-9._-]+))?\\.json$`);
  const out: { arquivo: string; cfg: string; reserva: string }[] = [];
  for (const n of nomes.sort()) {
    const m = re.exec(n);
    if (!m) continue;
    const dir = m[1];
    if (dir && (dir.includes('..') || dir.includes('/'))) continue;
    out.push({ arquivo: join(pasta, n), cfg: dir ? join(home, dir, '.claude.json') : join(home, '.claude.json'), reserva: dir ? dir.replace(/^\.claude-?/, '') || dir : 'padrão' });
  }
  return out;
}

/** Logins do Claude nesta máquina: ~/.claude.json e cada ~/.claude-<nome>/.claude.json com conta dentro. O cache de cota mora
 *  em /tmp e some ao reiniciar a máquina; o login não. */
export function loginsClaude(home: string): { cfg: string; email: string; reserva: string }[] {
  let pastas: string[] = [];
  try { pastas = readdirSync(home).filter((n) => /^\.claude-[A-Za-z0-9._-]+$/.test(n)).sort(); } catch { return []; }
  return [{ cfg: join(home, '.claude.json'), reserva: 'padrão' }, ...pastas.map((n) => ({ cfg: join(home, n, '.claude.json'), reserva: n.replace(/^\.claude-/, '') }))]
    .flatMap((x) => {
      const email = lerJson<{ oauthAccount?: { emailAddress?: string } }>(x.cfg)?.oauthAccount?.emailAddress;
      return typeof email === 'string' && email ? [{ ...x, email }] : [];
    });
}

/** Valor de CHAVE= num .env simples (claude-conta.env / codex-conta.env); null sem arquivo. */
export function valorEnv(txt: string | null, chave: string): string | null {
  const m = txt ? new RegExp(`^\\s*(?:export\\s+)?${chave}=["']?([^"'\\n]*)`, 'm').exec(txt) : null;
  return m ? m[1].trim() : null;
}

/** E-mail do id_token do Codex (só o payload público; nenhum token sai daqui). */
export function emailCodex(authJson: unknown): string | null {
  try {
    const t = (authJson as { tokens?: { id_token?: string } })?.tokens?.id_token;
    if (typeof t !== 'string') return null;
    const p = JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString('utf8')) as { email?: unknown };
    return typeof p.email === 'string' ? p.email : null;
  } catch { return null; }
}

export function lerLimitesClaude(j: Record<string, unknown> | null): Limite[] {
  if (!j) return [];
  const out: Limite[] = [];
  const lim = Array.isArray(j.limits) ? j.limits as { kind?: string; percent?: number; resets_at?: string; scope?: { model?: { display_name?: string } } | null }[] : [];
  for (const l of lim) {
    if (typeof l?.percent !== 'number') continue;
    const modelo = l.scope?.model?.display_name;
    const nome = l.kind === 'weekly_all' ? 'Semana (todos)' : l.kind === 'weekly_scoped' ? `Semana · ${modelo ?? 'escopo'}` : l.kind === 'five_hour' || l.kind === 'session' ? '5 horas' : String(l.kind ?? 'limite');
    out.push({ nome, pct: Math.round(l.percent), reset_em: paraEpoch(l.resets_at) });
  }
  if (!out.length) {
    const sd = j.seven_day as { utilization?: number; resets_at?: string } | null;
    if (sd && typeof sd.utilization === 'number') out.push({ nome: 'Semana (todos)', pct: Math.round(sd.utilization), reset_em: paraEpoch(sd.resets_at) });
    const fh = j.five_hour as { utilization?: number; resets_at?: string } | null;
    if (fh && typeof fh.utilization === 'number') out.push({ nome: '5 horas', pct: Math.round(fh.utilization), reset_em: paraEpoch(fh.resets_at) });
  }
  // five_hour null = janela de 5 h sem uso: mostra 0% em vez de sumir (Nei, 02/12: "% das 5 horas no painel").
  if (out.length && !out.some((l) => l.nome === '5 horas') && 'five_hour' in j && j.five_hour === null) out.push({ nome: '5 horas', pct: 0, reset_em: null });
  return out;
}

/** Último dir em ordem lexical (AAAA → MM → DD), sem varrer a árvore. */
function ultimoDir(p: string): string | null {
  try {
    const d = readdirSync(p, { withFileTypes: true }).filter((e) => e.isDirectory() && /^\d+$/.test(e.name)).map((e) => e.name).sort();
    return d.length ? join(p, d[d.length - 1]) : null;
  } catch { return null; }
}

/** Extrai o objeto `"rate_limits":{…}` (chaves balanceadas) num ponto do texto. */
function rateLimitsEm(texto: string, i: number): Record<string, unknown> | null {
  let p = i + '"rate_limits":'.length, prof = 0, emStr = false;
  for (let k = p; k < texto.length; k++) {
    const c = texto[k];
    if (emStr) { if (c === '\\') k++; else if (c === '"') emStr = false; continue; }
    if (c === '"') emStr = true;
    else if (c === '{') prof++;
    else if (c === '}') { prof--; if (prof === 0) { try { return JSON.parse(texto.slice(p, k + 1)) as Record<string, unknown>; } catch { return null; } } }
  }
  return null;
}

/** Último `"rate_limits"` COM cota (primary). 01/12: o Codex passou a gravar por último um bloco
 *  `limit_id:"premium"` com primary null; lendo só o último, o inematec sumia do painel. */
export function extrairRateLimits(texto: string): Record<string, unknown> | null {
  let primeiro: Record<string, unknown> | null = null;
  for (let i = texto.lastIndexOf('"rate_limits":{'); i >= 0; i = i > 0 ? texto.lastIndexOf('"rate_limits":{', i - 1) : -1) {
    const rl = rateLimitsEm(texto, i);
    if (!rl) continue;
    if (rl.primary && typeof rl.primary === 'object') return rl;
    primeiro ??= rl;
  }
  return primeiro;
}

/** O bloco mais novo do registro diz que a conta está barrada ("workspace_owner_credits_depleted" e afins)? Ele vem
 *  com primary null, e sem olhar isso o painel mostrava a leitura antiga como se houvesse cota (Nei, 22/12). */
export function codexBarrado(texto: string): boolean {
  const i = texto.lastIndexOf('"rate_limits":{');
  return i >= 0 && typeof rateLimitsEm(texto, i)?.rate_limit_reached_type === 'string';
}

/** Hora de volta quando a última coisa do registro é "bateu no limite" (plano Plus: o bloco vem com primary null e sem
 *  rate_limit_reached_type; o inematec ficava sem barra, Nei, 25/12). `quando` = data do registro. */
export function codexNoLimite(texto: string, quando: number): number | undefined {
  const erro = [...texto.matchAll(/"message":"((?:[^"\\]|\\.)*)","codex_error_info":"usage_limit_exceeded"/g)].pop();
  return erro ? horarioVoltaCodex(erro[1], quando) : undefined;
}

/** Últimos .jsonl de sessão do Codex (ano/mês/dia), do mais novo para o mais velho, olhando até 3 dias. */
function sessoesCodex(raiz: string, max = 12): string[] {
  const dias: string[] = [];
  const subs = (p: string) => { try { return readdirSync(p, { withFileTypes: true }).filter((e) => e.isDirectory() && /^\d+$/.test(e.name)).map((e) => join(p, e.name)).sort().reverse(); } catch { return []; } };
  for (const a of subs(raiz)) for (const m of subs(a)) for (const d of subs(m)) { dias.push(d); if (dias.length >= 3) break; }
  const out: { f: string; m: number }[] = [];
  for (const d of dias.slice(0, 3)) {
    try { for (const f of readdirSync(d)) if (f.endsWith('.jsonl')) out.push({ f: join(d, f), m: statSync(join(d, f)).mtimeMs }); } catch { /* sem pasta */ }
  }
  return out.sort((a, b) => b.m - a.m).slice(0, max).map((x) => x.f);
}

export interface JanelaCodex { pct: number; reset_em: number | null; janela_h: number | null }

export function lerCodex(raiz: string, agora: number): { pct: number; reset_em: number | null; janela_h: number | null; janelas: JanelaCodex[]; plano: string | null; idade_s: number | null; barrado?: boolean; volta?: number } | null {
  // Sessão recém-aberta ainda não tem "rate_limits": segue para a anterior (10/11: o quadro perdia o Codex à toa).
  for (const arq of sessoesCodex(raiz)) {
    const texto = lerFim(arq, 96 * 1024) ?? '';
    if (codexBarrado(texto)) return { pct: 100, reset_em: null, janela_h: null, janelas: [], plano: null, idade_s: idadeArquivo(arq, agora), barrado: true };
    const idade = idadeArquivo(arq, agora);
    const volta = codexNoLimite(texto, agora - (idade ?? 0));
    if (volta !== undefined && volta > agora) return { pct: 100, reset_em: volta, janela_h: null, janelas: [], plano: null, idade_s: idade, barrado: true, volta };
    const rl = extrairRateLimits(texto);
    const pri = rl?.primary as { used_percent?: number; resets_at?: number; window_minutes?: number } | undefined;
    if (!pri || typeof pri.used_percent !== 'number') continue;
    // Plano Plus: primária = 5 h, secundária = semana (01/12: o inematec ficava sem data de zerar). Business: primária já é a semana.
    const jan = (w: { used_percent?: number; resets_at?: number; window_minutes?: number } | undefined): JanelaCodex[] => (w && typeof w.used_percent === 'number' ? [{ pct: Math.round(w.used_percent), reset_em: paraEpoch(w.resets_at), janela_h: w.window_minutes ? Math.round(w.window_minutes / 60) : null }] : []);
    const janelas = [...jan(pri), ...jan(rl?.secondary as typeof pri)].sort((a, b) => (b.janela_h ?? 0) - (a.janela_h ?? 0));
    return { pct: Math.round(pri.used_percent), reset_em: paraEpoch(pri.resets_at), janela_h: pri.window_minutes ? Math.round(pri.window_minutes / 60) : null, janelas, plano: typeof rl?.plan_type === 'string' ? rl.plan_type : null, idade_s: idadeArquivo(arq, agora) };
  }
  return null;
}

export interface AvisoManual { titulo: string; ate: string | null; nivel: 'erro' | 'aviso' | 'info'; vencido: boolean; dias: number | null }

export function lerAvisos(j: unknown, agora: number): AvisoManual[] {
  const lista = Array.isArray(j) ? j : (j && typeof j === 'object' && Array.isArray((j as { avisos?: unknown[] }).avisos) ? (j as { avisos: unknown[] }).avisos : []);
  return (lista as Record<string, unknown>[]).filter((a) => a && typeof a.titulo === 'string').map((a) => {
    const ate = typeof a.ate === 'string' ? a.ate : null;
    const t = ate ? paraEpoch(/^\d{4}-\d{2}-\d{2}$/.test(ate) ? ate + 'T23:59:59' : ate) : null;
    const nivel = a.nivel === 'erro' || a.nivel === 'info' ? a.nivel : 'aviso';
    // Dias de calendário: em 09/11 um prazo de 11/11 faltam 2 dias (não 3).
    const dias = t !== null ? Math.round((inicioDoDia(t) - inicioDoDia(agora)) / 86400) : null;
    return { titulo: String(a.titulo), ate, nivel, vencido: t !== null && agora > t, dias };
  });
}

export async function coletarCreditos(d: DepsPainel) {
  const agora = d.agora();
  const ausentes: string[] = [];
  const cc = lerJson<Record<string, unknown>>(d.caminhos.ccLimites);
  if (!cc) ausentes.push('limites do Claude');
  const claude = { limites: lerLimitesClaude(cc), idade_s: idadeArquivo(d.caminhos.ccLimites, agora) };
  const codex = await d.cache.obter('cred:codex', 60_000, () => lerCodex(d.caminhos.codexSessoes, agora));
  if (!codex) ausentes.push('limite do Codex');
  let porProvedor: { provedor: string; chamadas: number; usd: number }[] = [];
  if (d.db) {
    try {
      porProvedor = (d.db.prepare('SELECT provedor, count(*) chamadas, coalesce(sum(custo_usd),0) usd FROM chamadas_llm WHERE created_at >= ? GROUP BY provedor ORDER BY usd DESC').all(inicioDoDia(agora)) as { provedor: string; chamadas: number; usd: number }[])
        .map((r) => ({ ...r, usd: Math.round(r.usd * 1000) / 1000 }));
    } catch { ausentes.push('custo do v3'); }
  } else ausentes.push('custo do v3');
  const avj = lerJson(d.caminhos.avisos);
  if (avj === null) ausentes.push('painel-avisos.json');
  // Todas as contas (20/11): cada login do Claude e cada CODEX_HOME, com os dias até zerar.
  const contas: ContaCota[] = [];
  // Conta padrão de cada plataforma (claude-conta / codex-conta), marcada no gráfico (Nei, 08/12/2026).
  const h = d.caminhos.home;
  const ccPadrao = valorEnv(lerTexto(join(h, '.config/inema/claude-conta.env')), 'CONTA') || 'nei';
  const cxPadrao = valorEnv(lerTexto(join(h, '.config/inema/codex-conta.env')), 'CODEX_HOME');
  const uid = process.getuid?.() ?? 1000;
  // A troca aceita só estas duas, e pelo nome: a pasta e o nome precisam bater, senão o botão seria recusado.
  const trocaveis: Record<string, string> = { nei: join(h, '.claude.json'), inematds: join(h, '.claude-inematds', '.claude.json') };
  const comLeitura = new Set<string>(), emails = new Set<string>();
  for (const c of descobrirContasClaude(d.caminhos.ccLimitesPasta, uid, d.caminhos.home)) {
    const j = lerJson<Record<string, unknown>>(c.arquivo);
    const lim = lerLimitesClaude(j);
    if (!lim.length) continue;
    const idade = idadeArquivo(c.arquivo, agora);
    if (idade !== null && idade > CONTA_PARADA_S) continue;
    const email = (lerJson<{ oauthAccount?: { emailAddress?: string } }>(c.cfg))?.oauthAccount?.emailAddress;
    const padrao = ccPadrao === 'nei' ? c.cfg === join(h, '.claude.json') : c.cfg === join(h, '.claude-' + ccPadrao, '.claude.json');
    const conta = rotuloConta(email, c.reserva);
    comLeitura.add(c.cfg); if (email) emails.add(email);
    contas.push({ servico: 'Claude', conta, padrao, limites: lim.map((l) => ({ ...l, dias: l.nome === '5 horas' ? null : diasAte(l.reset_em, agora) })), idade_s: idadeArquivo(c.arquivo, agora), trocavel: trocaveis[conta] === c.cfg });
  }
  // Conta do Claude com login e sem leitura (cache vazio, apagado ou de mais de 7 dias): aparece como parada, não some,
  // como já era no Codex (Nei, 29/12/2026).
  const caches = descobrirContasClaude(d.caminhos.ccLimitesPasta, uid, h);
  for (const l of loginsClaude(h)) {
    if (comLeitura.has(l.cfg) || emails.has(l.email)) continue;
    emails.add(l.email);
    // Dois logins com o mesmo apelido (nei.a@ e nei.b@): o segundo leva o nome da pasta, para não sumir.
    const apelido = rotuloConta(l.email, l.reserva), conta = contas.some((c) => c.conta === apelido) ? `${apelido} (${l.reserva})` : apelido;
    const cache = caches.find((c) => c.cfg === l.cfg);
    const padrao = l.cfg === (ccPadrao === 'nei' ? join(h, '.claude.json') : join(h, '.claude-' + ccPadrao, '.claude.json'));
    contas.push({ servico: 'Claude', conta, padrao, limites: [], idade_s: cache ? idadeArquivo(cache.arquivo, agora) : null, parada: true, trocavel: trocaveis[conta] === l.cfg });
  }
  // Sempre na mesma ordem (a de ~/.claude primeiro), com ou sem leitura.
  const ordem = loginsClaude(h).map((l) => rotuloConta(l.email, l.reserva)), pos = (c: ContaCota) => { const i = ordem.indexOf(c.conta); return i < 0 ? 99 : i; };
  contas.sort((a, b) => pos(a) - pos(b));
  // Duas pastas podem ser o mesmo login (.codex e .codex-2): um cartão só, com a leitura mais nova (Nei, 22/12).
  const porLogin = new Map<string, ContaCota>();
  const juntar = (login: string, c: ContaCota) => {
    const a = porLogin.get(login);
    if (!a) { porLogin.set(login, c); contas.push(c); return; }
    const padrao = a.padrao || c.padrao;
    if ((c.idade_s ?? Infinity) < (a.idade_s ?? Infinity)) { delete a.parada; Object.assign(a, c, { plano: c.plano ?? a.plano }); }
    a.padrao = padrao;
  };
  for (const ch of d.caminhos.codexHomes) {
    const x = await d.cache.obter(`cred:codex:${ch}`, 60_000, () => lerCodex(join(ch, 'sessions'), agora));
    const auth = lerJson<{ tokens?: { account_id?: string } }>(join(ch, 'auth.json'));
    const email = emailCodex(auth);
    const nome = rotuloConta(email, ch.split('/').pop() || ch);
    const login = email ? `${email}|${auth?.tokens?.account_id ?? ''}` : ch;
    // Conta com login mas sem uso há mais de 7 dias (ou sem leitura de cota): aparece como parada, não some
    // (Nei, 21/11: "o codex nei não está no ar"; 01/12: o inematec não tinha card).
    if (!x || (x.idade_s !== null && x.idade_s > CONTA_PARADA_S)) {
      if (!existsSync(join(ch, 'auth.json'))) continue;
      juntar(login, { servico: 'Codex', conta: nome, limites: [], idade_s: x?.idade_s ?? null, plano: x?.plano ?? null, parada: true, padrao: ch === cxPadrao });
      continue;
    }
    // Leitura velha cuja janela já passou: a cota zerou e não houve uso depois (Codex parado há dias).
    const limites = x.barrado ? [{ nome: x.volta ? 'Limite atingido' : 'Sem créditos', pct: 100, reset_em: x.volta ?? null, dias: diasAte(x.volta ?? null, agora) }] : x.janelas.map((j) => {
      const zerou = j.reset_em !== null && j.reset_em < agora;
      const nomeJ = j.janela_h === 168 ? 'Semana' : j.janela_h ? `Janela de ${j.janela_h} h` : 'Janela';
      return { nome: nomeJ + (zerou ? ' (zerou)' : ''), pct: zerou ? 0 : j.pct, reset_em: zerou ? null : j.reset_em, dias: zerou ? null : diasAte(j.reset_em, agora) };
    });
    juntar(login, { servico: 'Codex', conta: nome, limites, idade_s: x.idade_s, plano: x.plano, padrao: ch === cxPadrao });
  }
  return { dados: { claude, codex, contas, custo_hoje: porProvedor, avisos: lerAvisos(avj, agora), tokens: lerGasto(d.caminhos.gasto, agora) }, ausentes };
}
