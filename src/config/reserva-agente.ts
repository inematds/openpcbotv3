// Reserva do agente quando a conta principal fica sem cota (Nei, 24/12/2026: "se tiver configurado o backup ele assume;
// se não tem, ou está desativado, ele só avisa"). INEMA_AGENTE_RESERVA no modelos.env, relido a cada pedido. Vazio = só avisa.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import type { Perfil } from '../fila/types.js';
import { ambienteAssinatura } from '../fila/ambiente-assinatura.js';
import { poolDe, travaAtual } from '../fila/cota.js';
import { lerAgentesIA } from './agentes-ia.js';

export const OPCOES_RESERVA_AGENTE = ['claude:nei', 'claude:inematds', 'codex'];
const MODELOS_ENV = join(homedir(), '.config/inema/modelos.env');

export function lerReservaAgente(arquivo = MODELOS_ENV): string {
  try {
    const v = readFileSync(arquivo, 'utf8').match(/^INEMA_AGENTE_RESERVA=(.*)$/m)?.[1].trim() ?? '';
    return OPCOES_RESERVA_AGENTE.includes(v) ? v : '';
  } catch { return ''; }
}

export interface Rota { perfil: Perfil; vars: Record<string, string> }

/** Variáveis que apontam a conta. '' = pasta padrão (ambienteAssinatura tira a variável herdada do serviço). */
function rotaDaReserva(opcao: string, claude: { modelo: string; esforco: string }): Rota {
  if (opcao === 'codex') return { perfil: { motor: 'codex', ...lerAgentesIA().codex }, vars: {} };
  const conta = opcao.split(':')[1];
  return { perfil: { motor: 'claude', modelo: claude.modelo, esforco: claude.esforco },
    vars: { CLAUDE_CONFIG_DIR: conta === 'nei' ? '' : resolve(homedir(), `.claude-${conta}`) } };
}

/** A reserva, só se a principal está travada e a reserva é outra conta com cota. `undefined` = segue na principal. */
export function reservaSePreciso(
  principal: Perfil, claude: { modelo: string; esforco: string }, env: NodeJS.ProcessEnv = process.env, opcao = lerReservaAgente(),
): Rota | undefined {
  if (!opcao) return undefined;
  const envP = ambienteAssinatura(principal.motor, env);
  if (!travaAtual(principal.motor, envP)) return undefined;
  const r = rotaDaReserva(opcao, claude);
  const envR = ambienteAssinatura(r.perfil.motor, { ...env, ...r.vars });
  if (poolDe(r.perfil.motor, envR) === poolDe(principal.motor, envP) || travaAtual(r.perfil.motor, envR)) return undefined;
  return r;
}
