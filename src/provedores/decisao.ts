// Modelo de decisão: qual usar (Jev, Gemini ou nenhum) vem do modelos.env, relido a cada consulta.
// INEMA_DECISAO_MOTOR / _MODELO / _RESERVA (reserva = motor:modelo; vazio = falhou, para). Painel: exb, bloco Recursos.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { validarPedidoJev, validarRespostaJev, type PedidoJev, type RespostaJev } from './jev.js';

export interface EscolhaDecisao { motor: string; modelo: string }
export interface ConfigDecisao { principal: EscolhaDecisao; reserva?: EscolhaDecisao }
export const OPCOES_DECISAO = ['jev:latest', 'jev:1.16', 'gemini:gemini-decision-2', 'desligado:nenhum'];
const PADRAO: Record<string, string> = { jev: 'latest', gemini: 'gemini-decision-2', desligado: 'nenhum' };
const MODELOS_ENV = join(homedir(), '.config/inema/modelos.env');
const ENV_WIFI = join(homedir(), 'projetos/wifi/.env');

function ler(arquivo: string): string { try { return readFileSync(arquivo, 'utf8'); } catch { return ''; } }
function valor(texto: string, chave: string): string {
  return (texto.match(new RegExp(`^${chave}=(.*)$`, 'm'))?.[1] ?? '').trim().replace(/^(["'])(.*)\1$/, '$2');
}

/** Lê o arquivo, não o process.env: o systemd congela o valor da partida e a troca no painel só valeria após reiniciar. */
export function lerDecisao(texto = ler(MODELOS_ENV)): ConfigDecisao {
  const motor = valor(texto, 'INEMA_DECISAO_MOTOR') || 'jev';
  const [rm, rmod] = valor(texto, 'INEMA_DECISAO_RESERVA').split(':');
  return {
    principal: { motor, modelo: valor(texto, 'INEMA_DECISAO_MODELO') || PADRAO[motor] || '' },
    ...(rm ? { reserva: { motor: rm, modelo: rmod || PADRAO[rm] || '' } } : {}),
  };
}

/** Nome do modelo no OpenRouter: `latest` segue a versão mais nova; `1.16` fixa. */
export const modeloJev = (m: string): string => m === 'latest' ? '~typesafe/jev-latest' : `typesafe/jev-${m}`;

/** Chave da camada grátis (wifi/.env), lida na hora e nunca copiada. */
export const chaveGemini = (): string => valor(ler(ENV_WIFI), 'GEMINI_API_KEY');

const MOTIVOS: Record<string, string> = {
  401: 'chave recusada', 402: 'sem saldo', 403: 'chave bloqueada ou no teto de gasto', 404: 'modelo ou endereço não existe', 429: 'limite de uso atingido',
};
/** Motivo que pode ser gravado: só mensagens nossas ("Jev:"/"Gemini:"), nunca o texto devolvido pelo provedor. */
export function motivoDecisao(e: unknown): string {
  const msg = e instanceof Error ? e.message : '';
  if (!/^(Jev|Gemini|Decisão): /.test(msg)) return 'motivo não identificado';
  const http = msg.match(/HTTP (\d{3})$/)?.[1];
  return http && MOTIVOS[http] ? `${msg}, ${MOTIVOS[http]}` : msg;
}

const PRECO_GEMINI_POR_TOKEN = 0.1 / 1e6;

/** Gemini Decisions API; devolve no mesmo contrato do Jev. Custo = preço de tabela (na camada grátis o cobrado é zero). */
export async function consultarGemini(apiKey: string, modelo: string, p: PedidoJev, fetchFn: typeof fetch = fetch): Promise<RespostaJev> {
  if (!apiKey) throw new Error('Gemini: GEMINI_API_KEY ausente no wifi/.env');
  if (!/^gemini-decision-[a-z0-9.-]+$/.test(modelo)) throw new Error('Gemini: modelo inválido');
  validarPedidoJev({ ...p, modelo: undefined });
  const prazo = AbortSignal.timeout(p.timeoutMs ?? 3000);
  const signal = p.sinal ? AbortSignal.any([prazo, p.sinal]) : prazo;
  let bruto: unknown;
  try {
    const r = await fetchFn('https://generativelanguage.googleapis.com/v1beta/decisions', {
      method: 'POST', signal, headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: modelo, input: JSON.stringify(p.state), questions: p.questions }),
    });
    if (!r.ok) throw new Error(`Gemini: HTTP ${r.status}`);
    bruto = await r.json();
  } catch (e) {
    if (signal.aborted) throw new Error('Gemini: tempo esgotado ou cancelado');
    if (e instanceof Error && e.message.startsWith('Gemini: ')) throw e;
    throw new Error('Gemini: conexão ou resposta inválida');
  }
  const d = bruto as { answers?: Record<string, { probabilities?: Record<string, number> }>; usage?: { total_input_tokens?: number; total_output_tokens?: number } } | null;
  // O Google arredonda as probabilidades: renormaliza antes da validação (que exige soma 1).
  const answers = Object.fromEntries(Object.entries(d?.answers ?? {}).map(([id, a]) => {
    const pr = Object.entries(a?.probabilities ?? {}), soma = pr.reduce((x, [, v]) => x + v, 0);
    return [id, Math.abs(soma - 1) < .02 ? { ...a, probabilities: Object.fromEntries(pr.map(([k, v]) => [k, v / soma])) } : a];
  }));
  const tin = d?.usage?.total_input_tokens;
  try {
    return validarRespostaJev(p, { model: modelo, answers, usage: { input_tokens: tin, output_tokens: d?.usage?.total_output_tokens ?? 0, cost: (tin ?? 0) * PRECO_GEMINI_POR_TOKEN } });
  } catch (e) { throw new Error(e instanceof Error ? e.message.replace(/^Jev: /, 'Gemini: ') : 'Gemini: resposta inválida'); }
}
