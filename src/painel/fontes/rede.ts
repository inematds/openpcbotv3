// Rede INEMA (Nei, 28/11/2026): agente da página de parceiros (repo privado inematds/rede-inema-pro, timer
// rede-inema-agente de hora em hora). A cada rodada ele grava ~/.local/share/inema/rede.json; aqui só leitura.
// Alerta: agente parado (> 2h15 sem rodar), pasta de dados acima do limite, erro na rodada, pedidos esperando.
import type { DepsPainel } from '../tipos.js';
import { corta, lerJson } from '../util.js';

export interface DadosRede {
  atualizado: number | null; parado: boolean; dados_mb: number | null; limite_mb: number | null;
  erros: string[]; contagem: Record<string, number>;
}
type AlertaRede = { chave: string; nivel: 'erro' | 'aviso'; texto: string };

const PARADO_S = 135 * 60;
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export function normalizarRede(b: Record<string, unknown> | null, agora: number): DadosRede {
  const atualizado = num(b?.atualizado);
  const contagem: Record<string, number> = {};
  if (b?.contagem && typeof b.contagem === 'object') for (const [k, v] of Object.entries(b.contagem as Record<string, unknown>)) if (num(v) != null) contagem[corta(k, 20)] = v as number;
  return {
    atualizado, parado: atualizado == null || agora - atualizado > PARADO_S,
    dados_mb: num(b?.dados_mb), limite_mb: num(b?.limite_mb),
    erros: (Array.isArray(b?.erros) ? (b!.erros as unknown[]) : []).map((e) => corta(String(e), 160)).slice(0, 5),
    contagem,
  };
}

export function coletarRede(d: DepsPainel): { dados: DadosRede; ausentes: string[] } {
  const b = lerJson<Record<string, unknown>>(d.caminhos.rede);
  if (!b || typeof b !== 'object') return { ausentes: ['~/.local/share/inema/rede.json (agente da Rede)'], dados: normalizarRede(null, d.agora()) };
  return { ausentes: [], dados: normalizarRede(b, d.agora()) };
}

export function alertasRede(r: DadosRede | undefined): AlertaRede[] {
  if (!r) return [];
  const out: AlertaRede[] = [];
  if (r.parado) out.push({ chave: 'rede:parado', nivel: 'erro', texto: 'Rede INEMA: o agente da página de parceiros não roda há mais de 2 h (timer rede-inema-agente)' });
  if (r.dados_mb != null && r.limite_mb != null && r.dados_mb > r.limite_mb)
    out.push({ chave: 'rede:dados', nivel: 'aviso', texto: `Rede INEMA: a pasta de dados do agente tem ${r.dados_mb} MB (limite ${r.limite_mb} MB): limpar os detalhes antigos` });
  if (r.erros.length) out.push({ chave: 'rede:erro', nivel: 'erro', texto: `Rede INEMA: erro na última rodada — ${r.erros[0]}` });
  const esperando = r.contagem.aguardando ?? 0;
  if (esperando > 0 && !r.parado) out.push({ chave: 'rede:aguardando', nivel: 'aviso', texto: `Rede INEMA: ${esperando} pedido${esperando > 1 ? 's' : ''} aguardando a próxima rodada` });
  return out;
}
