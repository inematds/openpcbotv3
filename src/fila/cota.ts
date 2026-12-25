// Trava de cota compartilhada (17/11/2026). Mesma tabela `pools` do EngineBridge e do
// `ia_motor.py` dos crons (~/.local/state/enginebridge/state.sqlite): quando uma assinatura
// recusa por cota, TODOS os sistemas da máquina param de abrir o programa até o horário de
// volta. Só `blocked`/`until`; nunca a concessão exclusiva (lease), que serializaria os jobs.
// Motivo: lote-135 fez 12.619 chamadas recusadas (429) em 15–16/11 sem trava nenhuma.
import { existsSync, mkdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import Database from 'better-sqlite3';

export const COTA_PADRAO_S = 3600;   // recusa de cota sem horário legível
export const LIMITE_CURTO_S = 300;   // 429 momentâneo (sem usage_limit_reached)

export class CotaEsgotada extends Error {
  /** O programa chegou a abrir: pode ter feito parte do trabalho. */
  comecou = false;
  /** Conversa em que parou, para retomar. */
  sessao?: string;
  constructor(readonly motor: string, readonly ate?: number, readonly manual = false) {
    super(`${motor} sem cota (${manual ? 'bloqueio manual' : ate ? `até ${formatar(ate)}` : 'sem horário de volta'})`
      + ' — use /motor para trocar de assinatura ou aguarde');
    this.name = 'CotaEsgotada';
  }
}

function formatar(ate: number): string {
  const d = new Date(ate * 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function cotaDb(env: NodeJS.ProcessEnv = process.env): string {
  return env.INEMA_COTA_DB || resolve(homedir(), '.local/state/enginebridge/state.sqlite');
}

/** Identidade da cota: motor + perfil de login. Mesmas chaves do `ia_motor.py`. */
export function poolDe(motor: string, env: NodeJS.ProcessEnv): string {
  if (motor === 'claude') return 'claude:' + (env.CLAUDE_CONFIG_DIR || resolve(homedir(), '.claude'));
  const home = env.CODEX_HOME || resolve(homedir(), '.codex');
  try { return 'codex:' + realpathSync(home); } catch { return 'codex:' + resolve(home); }
}

function abrir(env: NodeJS.ProcessEnv): Database.Database {
  const p = cotaDb(env);
  mkdirSync(dirname(p), { recursive: true, mode: 0o700 });
  const db = new Database(p, { timeout: 10_000 });
  db.exec('CREATE TABLE IF NOT EXISTS pools (pool TEXT PRIMARY KEY, blocked INTEGER DEFAULT 0, until REAL DEFAULT 0, owner TEXT, lease REAL DEFAULT 0)');
  return db;
}

// Soltura automática (Nei, 22/12/2026): a cota pode voltar ANTES do horário da recusa (trava falsa da
// inematds, 21–22/12). Mesma regra do `ia_motor.py`; mudou aqui, mudar lá.
export const SOLTAR_ABAIXO_PCT = 90;     // todo limite medido precisa estar abaixo disto
export const MEDICAO_MAX_S = 1800;       // medição mais velha que isto não vale
export const SOLTAR_INTERVALO_S = 3600;  // 1 h desde a última recusa ou soltura da conta (freio contra laço de recusas)

const SOLTURAS = 'CREATE TABLE IF NOT EXISTS solturas (pool TEXT PRIMARY KEY, em REAL)';

/** Maior uso (%) medido da conta do Claude, do cache da linha de status; undefined se ausente, velho ou ilegível. */
export function usoMedido(pool: string, env: NodeJS.ProcessEnv, agora = Date.now() / 1000): number | undefined {
  if (!pool.startsWith('claude:')) return undefined;
  const dir = resolve(pool.slice('claude:'.length));
  const sufixo = dir === resolve(homedir(), '.claude') ? '' : `_${basename(dir)}`;
  const arq = join(env.INEMA_COTA_USO_DIR || '/tmp', `cc_limits_${process.getuid?.() ?? 0}${sufixo}.json`);
  try {
    if (agora - statSync(arq).mtimeMs / 1000 > MEDICAO_MAX_S) return undefined;
    const limites = (JSON.parse(readFileSync(arq, 'utf8')) as { limits?: { percent?: unknown }[] }).limits;
    if (!Array.isArray(limites) || !limites.length) return undefined;
    const pct = limites.map((l) => l.percent);
    return pct.every((x): x is number => typeof x === 'number') ? Math.max(...pct) : undefined;
  } catch { return undefined; }
}

/**
 * Solta a trava com prazo `ate` se o uso medido mostra folga. Sem medição recente (nenhum terminal aberto na
 * conta), a própria chamada serve de sonda: se for recusada, a trava volta. Só 1 h depois da última recusa ou soltura.
 * Só Claude; bloqueio manual e trava curta (429) nunca.
 */
function soltarSeSobra(pool: string, ate: number, env: NodeJS.ProcessEnv, agora: number): boolean {
  if (!pool.startsWith('claude:') || ate - agora <= LIMITE_CURTO_S) return false;
  const uso = usoMedido(pool, env, agora);
  if (uso !== undefined && uso >= SOLTAR_ABAIXO_PCT) return false;
  try {
    const db = abrir(env);
    try {
      db.exec(SOLTURAS);
      return db.transaction(() => {
        const ultima = db.prepare('SELECT em FROM solturas WHERE pool=?').get(pool) as { em: number } | undefined;
        if (ultima && agora - ultima.em < SOLTAR_INTERVALO_S) return false;
        if (!db.prepare('UPDATE pools SET until=0 WHERE pool=? AND until=? AND blocked=0').run(pool, ate).changes) return false;
        db.prepare('INSERT OR REPLACE INTO solturas(pool, em) VALUES (?, ?)').run(pool, agora);
        return true;
      }).immediate();
    } finally { db.close(); }
  } catch { return false; }
}

/** Antes de abrir o programa. Falha do banco nunca impede a chamada (a trava é proteção, não portão). */
export function cotaConferir(motor: string, env: NodeJS.ProcessEnv, agora = Date.now() / 1000): void {
  let linha: { blocked: number; until: number } | undefined;
  if (!existsSync(cotaDb(env))) return;      // ninguém gravou trava ainda: livre, sem criar nada
  try {
    const db = abrir(env);
    try { linha = db.prepare('SELECT blocked, until FROM pools WHERE pool=?').get(poolDe(motor, env)) as typeof linha; }
    finally { db.close(); }
  } catch { return; }
  if (linha?.blocked) throw new CotaEsgotada(motor, undefined, true);
  if (linha && linha.until > agora && !soltarSeSobra(poolDe(motor, env), linha.until, env, agora)) throw new CotaEsgotada(motor, linha.until);
}

/** A trava em vigor nesta conta, sem lançar. */
export function travaAtual(motor: string, env: NodeJS.ProcessEnv, agora = Date.now() / 1000): CotaEsgotada | undefined {
  try { cotaConferir(motor, env, agora); return undefined; }
  catch (e) { if (e instanceof CotaEsgotada) return e; throw e; }
}

export function cotaRegistrar(motor: string, env: NodeJS.ProcessEnv, ate: number, agora = Date.now() / 1000): void {
  try {
    const db = abrir(env);
    try {
      db.prepare('INSERT INTO pools(pool, until) VALUES (?, ?) ON CONFLICT(pool) DO UPDATE SET until=MAX(pools.until, excluded.until)')
        .run(poolDe(motor, env), ate);
      if (ate - agora > LIMITE_CURTO_S) {     // recusa longa: a soltura automática só tenta daqui a 1 h
        db.exec(SOLTURAS);
        db.prepare('INSERT OR REPLACE INTO solturas(pool, em) VALUES (?, ?)').run(poolDe(motor, env), agora);
      }
    } finally { db.close(); }
  } catch { /* sem banco: segue sem trava */ }
}

const MESES: Record<string, number> = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };

/** Diferença (ms) entre o relógio de parede do fuso e o UTC, no instante dado. */
function deslocamento(tz: string, instante: number): number {
  const partes = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(instante)).map((p) => [p.type, p.value]));
  const comoUtc = Date.UTC(+partes.year, +partes.month - 1, +partes.day, +partes.hour, +partes.minute, +partes.second);
  return comoUtc - Math.floor(instante / 1000) * 1000;
}

/** 'resets 9pm (America/Sao_Paulo)' ou 'resets Nov 16, 9pm (…)' → epoch (s); undefined se ilegível ou absurdo. */
export function horarioVolta(texto: string, agora = Date.now() / 1000): number | undefined {
  const m = /resets\s+(?:([A-Z][a-z]{2})\s+(\d{1,2}),\s*)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\s*\(([A-Za-z_]+\/[A-Za-z_/]+)\)/.exec(texto ?? '');
  if (!m) return undefined;
  const tz = m[6];
  let desl: number;
  try { desl = deslocamento(tz, agora * 1000); } catch { return undefined; }
  const hoje = new Date(agora * 1000 + desl);   // campos UTC = relógio de parede do fuso
  const h = (+m[3] % 12) + (m[5] === 'pm' ? 12 : 0);
  const min = +(m[4] ?? 0);
  let ano = hoje.getUTCFullYear(), mes = hoje.getUTCMonth() + 1, dia = hoje.getUTCDate();
  if (m[1]) {
    if (!MESES[m[1]]) return undefined;
    mes = MESES[m[1]]; dia = +m[2];
  }
  let alvo = (Date.UTC(ano, mes - 1, dia, h, min) - desl) / 1000;
  if (!m[1] && alvo <= agora) alvo += 86400;
  return alvo > agora && alvo <= agora + 8 * 86400 ? alvo : undefined;
}

/**
 * Só a recusa ESTRUTURADA do Claude Code (JSON is_error + campos de API) conta; texto de uma
 * resposta normal nunca. Devolve o epoch (s) de volta, ou undefined. Exemplo real em cota.test.ts.
 */
export function recusaCotaClaude(bruto: string | undefined, agora = Date.now() / 1000): number | undefined {
  let j: Record<string, unknown>;
  try { j = JSON.parse((bruto ?? '').trim()) as Record<string, unknown>; } catch { return undefined; }
  if (!j || typeof j !== 'object' || j.is_error !== true) return undefined;
  if (j.api_error === 'usage_limit_reached') return horarioVolta(String(j.result ?? ''), agora) ?? agora + COTA_PADRAO_S;
  if (j.api_error_status === 429 || j.api_error_type === 'rate_limit_error') return agora + LIMITE_CURTO_S;
  return undefined;
}

/**
 * 'try again at 10:24 PM' ou 'try again at Dec 25th, 2026 3:24 AM' → epoch (s), com 1 min de folga. O Codex escreve na
 * hora da máquina e sem dizer o fuso. undefined se ilegível ou absurdo.
 */
export function horarioVoltaCodex(texto: string, agora = Date.now() / 1000): number | undefined {
  const m = /try again at (?:([A-Z][a-z]{2}) (\d{1,2})(?:st|nd|rd|th)?, (\d{4}),? )?(\d{1,2}):(\d{2})\s*(AM|PM)\b/i.exec(texto ?? '');
  if (!m || +m[4] < 1 || +m[4] > 12 || +m[5] > 59) return undefined;
  const h = (+m[4] % 12) + (m[6].toUpperCase() === 'PM' ? 12 : 0);
  const d = new Date(agora * 1000);
  if (m[1]) {
    const mes = MESES[m[1]];
    if (!mes) return undefined;
    const alvo = new Date(+m[3], mes - 1, +m[2], h, +m[5]).getTime() / 1000;
    return alvo > agora && alvo <= agora + 8 * 86400 ? alvo + 60 : undefined;
  }
  d.setHours(h, +m[5], 0, 0);
  if (d.getTime() / 1000 <= agora - 300) d.setDate(d.getDate() + 1);   // até 5 min atrás = acabou de voltar, não amanhã
  return Math.max(d.getTime() / 1000, agora) + 60;
}

/**
 * Recusa de cota do Codex: só evento de falha do JSONL (`turn.failed`/`error`), nunca texto do modelo. A mensagem real
 * vem com apóstrofo curvo (’) e quase sempre com a hora de volta; sem hora legível, vale o padrão de 1 h.
 * Amostras reais (24/12/2026, codex-cli 0.179.0) em cota.test.ts.
 */
export function recusaCotaCodex(falha: { mensagem: string; codigo?: string } | undefined, agora = Date.now() / 1000): number | undefined {
  if (!falha) return undefined;
  if (falha.codigo === 'usage_limit_reached' || /^(You.ve hit your usage limit|Your workspace is out of credits)\b/i.test(falha.mensagem)) {
    return horarioVoltaCodex(falha.mensagem, agora) ?? agora + COTA_PADRAO_S;
  }
  if (falha.codigo === 'rate_limit_exceeded') return agora + LIMITE_CURTO_S;
  return undefined;
}
