// Tokens do Claude e do Codex por conta (Nei, 24/12/2026: "coloca no painel do v3 todo dia"). Quem mede é o gasto-tokens
// (~/projetos/wifi/gasto-tokens, timer 1×/dia: telemetria, sessões do Codex e VPS por SSH). Aqui só leitura do JSON.
import { lerJson } from '../util.js';

export interface JanelaGasto { chamadas: number; novo: number; cache: number; saida: number; usd: number; total: number }
type Janelas = { ontem?: JanelaGasto; d7?: JanelaGasto; d30?: JanelaGasto; mes?: JanelaGasto };
export interface GastoTokens {
  atualizado: number; parado: boolean; erros: string[];
  contas: (Janelas & { servico: string; conta: string })[];
  vps: (Janelas & { id: string })[];
  dias: { dia: string; claude: number; codex: number }[];
}

const PARADO_S = 30 * 3600; // diário: mais de 30 h sem atualizar = timer parado
const lista = (v: unknown): never[] => (Array.isArray(v) ? (v.filter((x) => x && typeof x === 'object') as never[]) : []);

export function lerGasto(arq: string | undefined, agora: number): GastoTokens | null {
  const j = arq ? lerJson<Record<string, unknown>>(arq) : null;
  if (!j || typeof j.atualizado !== 'number') return null;
  return {
    atualizado: j.atualizado, parado: agora - j.atualizado > PARADO_S,
    erros: Array.isArray(j.erros) ? j.erros.map((e) => String(e).slice(0, 160)).slice(0, 10) : [],
    contas: lista(j.contas), vps: lista(j.vps), dias: lista(j.dias),
  };
}
