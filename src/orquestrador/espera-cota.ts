// Pedido sem cota não morre (Nei, 24/12/2026). Com reserva livre, ela assume. Sem reserva: avisa uma vez e, se é
// produção, o pedido fica guardado e roda quando a cota volta; pergunta curta falha na hora com o motivo.
import type { Job } from '../fila/types.js';
import { ehPerguntaStatus } from './situacao.js';
import { CotaEsgotada, LIMITE_CURTO_S } from '../fila/cota.js';
import { TIMEOUT_CONVERSA_MS, timeoutDoPedido, type EntradaAgente } from './agente-cli.js';

export const ESPERA = 'esperando a cota voltar';
export const PAROU_NO_MEIO = 'parou no meio por cota';
/** Reconfere de tempos em tempos: a trava pode soltar antes, ou o Nei pode ligar a reserva. */
export const RECONFERE_S = 1800;
const MAX_ESPERA_S = 8 * 86400;

export const esperandoCota = (j: Pick<Job, 'status' | 'erro'>): boolean => j.status === 'queued' && !!j.erro?.includes(ESPERA);

const PEDE = /^(pode|poderia|consegue|d[áa] para|d[áa] pra|quero|preciso|faz|fa[çc]a|cria|crie)(?![\p{L}])/iu;

/**
 * O pedido espera a cota? Lista de palavras de produção é frágil ("ajuste o guincho", "coloca junto com o projeto", só um
 * link), então a regra é ao contrário: guarda tudo, menos situação, pergunta e resposta solta ("sim", "manda aqui"),
 * que horas depois já não servem.
 */
export function valeGuardar(texto: string): boolean {
  if (/https?:\/\/|\[anexo recebido/i.test(texto)) return true;
  const complemento = /^\s*\[Complemento do pedido/.test(texto);
  const t = texto.replace(/^(\s*\[[^\]]*\])+\s*/, '').trim();   // prefixos do bot e do painel
  if (ehPerguntaStatus(t)) return false;
  if (timeoutDoPedido(t) !== TIMEOUT_CONVERSA_MS && !(t.endsWith('?') && !PEDE.test(t))) return true;
  if (t.endsWith('?') && t.length <= 200 && !PEDE.test(t)) return false;
  if (/^(qual|quais|quando|onde|como|quanto|quantos|quem|o que|oq|cad[êe]|por ?que|pq|me diz|me explica|verifica se)(?![\p{L}])/iu.test(t) && t.length <= 200) return false;
  return complemento || t.split(/\s+/).length >= 4;
}

/** Todos os que esperam acordam na MESMA hora cheia/meia: a fila volta a valer por ordem de chegada. */
export function segundosAteConferir(agora: number, ate?: number): number {
  const grade = (Math.floor(agora / RECONFERE_S) + 1) * RECONFERE_S;
  return Math.max(30, Math.ceil(Math.min(grade, ate && ate > agora ? ate + 60 : grade)) - agora);
}

function hora(epoch: number): string {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(epoch * 1000)).replace(',', '');
}

export function criarAdiarPorCota(o: {
  agora: () => number;
  temReserva: (job: Job, e: EntradaAgente) => boolean;
  reservaConfigurada: () => string;
  guardarSessao: (jobId: number, sessao: string) => void;
  avisar: (e: EntradaAgente, texto: string) => void;
  log?: (m: string) => void;
}) {
  return (job: Job, erro: Error): { emSegundos: number; motivo: string } | undefined => {
    if (!(erro instanceof CotaEsgotada) || job.kind !== 'agent') return undefined;
    const e = JSON.parse(job.input) as EntradaAgente;
    const agora = o.agora();
    const parou = erro.comecou || !!job.erro?.includes(PAROU_NO_MEIO);
    if (erro.comecou && erro.sessao && !e.somenteLeitura) o.guardarSessao(job.id, erro.sessao);
    const marca = parou ? ` · ${PAROU_NO_MEIO}` : '';
    if (o.temReserva(job, e)) {
      o.log?.(`[cota] job ${job.id}: ${erro.motor} sem cota, a reserva assume`);
      return { emSegundos: 0, motivo: `${erro.motor} sem cota: a reserva assume${marca}` };
    }
    if (!job.tarefa.startsWith('agente:') || !valeGuardar(e.texto) || agora - job.criado_em > MAX_ESPERA_S) return undefined;
    const emSegundos = segundosAteConferir(agora, erro.ate);
    if (erro.ate && erro.ate - agora <= LIMITE_CURTO_S) return { emSegundos, motivo: `limite curto do ${erro.motor}${marca}` };
    if (erro.comecou || !job.erro?.includes(ESPERA)) {
      const r = o.reservaConfigurada();
      o.avisar(e, `⚠️ ${erro.motor} sem cota (${erro.manual ? 'bloqueio manual' : erro.ate ? `volta prevista ${hora(erro.ate)}` : 'sem horário de volta'}). `
        + `O pedido #${job.id} ${erro.comecou ? 'parou no meio e ficou guardado' : 'ficou guardado'}; roda sozinho quando a cota voltar. /cancelar ${job.id} desiste.\n`
        + (r ? `A reserva (${r}) também não está disponível.` : 'Sem reserva configurada (painel, card do exb, Recursos).'));
    }
    return { emSegundos, motivo: `${ESPERA} (${erro.motor}${erro.ate ? `, até ${hora(erro.ate)}` : ''})${marca}` };
  };
}

/** Vai na frente do pedido que já tinha começado: o que saiu não pode sair de novo. */
export const AVISO_RETOMADA = '[Este pedido já tinha começado e parou por falta de cota. Antes de agir, confira arquivos, commits, publicações e envios já feitos; continue do ponto em que parou e não repita nada que já saiu.]\n';
