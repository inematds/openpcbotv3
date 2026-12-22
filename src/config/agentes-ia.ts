import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import yaml from 'js-yaml';
import { RAIZ } from './env.js';
import { ehNivel, nivel } from './modelos.js';
import type { Prefs } from './prefs.js';
import type { Perfil } from '../fila/types.js';

export type MotorAgente = 'claude' | 'codex';
export const CHAVE_MOTOR = 'agente_motor';
export interface ConfigAgentesIA { motor: MotorAgente; codex: { modelo: string; esforco: string } }

export function ehMotor(v: unknown): v is MotorAgente { return v === 'claude' || v === 'codex'; }

/** Só vale se o modelos.env não tiver o nível: um arquivo central ausente não pode calar o bot. */
const RESERVA_CODEX = 'gpt-6.2-sol';

/** `modelo: TOPO` (ou super|executor|menor) segue INEMA_CODEX_<NIVEL>; `esforco` igual ao nível segue o _EFFORT dele. */
function resolverCodex(codex: { modelo?: unknown; esforco?: unknown } | undefined): { modelo: string; esforco: string } {
  const modelo = String(codex?.modelo ?? ''), esforco = String(codex?.esforco ?? '');
  const n = modelo.toLowerCase();
  if (!ehNivel(n)) return { modelo, esforco };
  const central = nivel('codex', n);
  return { modelo: central.modelo ?? RESERVA_CODEX, esforco: esforco.toLowerCase() === n ? central.esforco ?? 'medium' : esforco };
}

export function lerAgentesIA(arquivo = resolve(RAIZ, 'config/agentes-ia.yaml')): ConfigAgentesIA {
  const c = yaml.load(readFileSync(arquivo, 'utf8')) as ConfigAgentesIA;
  const codex = resolverCodex(c?.codex);
  if (!c || !ehMotor(c.motor) || !/^gpt-[\w.-]+$/.test(codex.modelo) ||
      !['minimal', 'low', 'medium', 'high', 'xhigh'].includes(codex.esforco)) {
    throw new Error('config/agentes-ia.yaml inválido: motor claude|codex, modelo Codex (nível ou gpt-…) e esforço');
  }
  return { ...c, codex };
}

export function perfilAgente(prefs: Prefs | undefined, chat: string, claude: { modelo: string; esforco: string }, config = lerAgentesIA()): Perfil {
  const motor = prefs?.resolver(chat, CHAVE_MOTOR, config.motor) ?? config.motor;
  if (!ehMotor(motor)) throw new Error('Motor de agente inválido; use /motor codex ou /motor claude');
  return { motor, ...(motor === 'codex' ? config.codex : claude) };
}
