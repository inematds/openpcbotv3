import { validarPedidoJev, type PedidoJev, type RespostaJev } from '../provedores/jev.js';
import { chaveGemini, consultarGemini, lerDecisao, modeloJev, motivoDecisao, type ConfigDecisao, type EscolhaDecisao } from '../provedores/decisao.js';
// O ÚNICO ponto por onde uma chamada de LLM passa (regra de ouro 2).
// Escolhe o provedor pelo tier, checa orçamento, faz preflight de RAM no
// Ollama, mede latência, calcula custo e grava em `chamadas_llm`.
import { calcularCusto } from './precos.js';
import type { Orcamento } from './orcamento.js';
import type { RegistroCusto, Tier } from './registro.js';
import type { ConfigPrecos } from '../config/yaml.js';
import type { GestorOllama } from '../ollama/gestor.js';
import type { MensagemLLM, Provedor, RespostaLLM } from '../provedores/tipos.js';
import type { Runner } from '../fila/runner.js';
import { interpretarSaidaCli } from '../fila/saida-claude.js';
import { falhaCodex, interpretarSaidaCodex } from '../fila/saida-codex.js';
import { ambienteAssinatura } from '../fila/ambiente-assinatura.js';
import { cotaConferir, cotaRegistrar, CotaEsgotada, recusaCotaClaude, recusaCotaCodex } from '../fila/cota.js';

export interface PedidoGateway {
  tier: Tier;
  mensagens: MensagemLLM[];
  /** Sobrescreve o modelo do tier (ex.: papel `roteador`/`embed` do Ollama). */
  modelo?: string;
  temperatura?: number;
  maxTokens?: number;
  timeoutMs?: number;
  sinal?: AbortSignal;
  json?: boolean;
  keepAlive?: string | number;
  agente?: string;
  jobId?: number;
  chatId?: string;
  traceId?: string;
  /** Obrigatório quando tier != local: por que subiu de tier (fica registrado). */
  motivoTier?: string;
}

export interface RespostaGateway extends RespostaLLM {
  provedor: string;
  modelo: string;
  tier: Tier;
  custoUsd: number;
  latenciaMs: number;
  /** Tier efetivamente usado pode ter caído (orçamento/RAM). */
  rebaixado?: string;
}

/** `num_turns` da saída JSON do Claude; 0 se ilegível. */
function turnosClaude(saida: string | undefined): number {
  try { return Number((JSON.parse(saida ?? '') as { num_turns?: unknown }).num_turns) || 0; } catch { return 0; }
}

export class TravaOrcamento extends Error {}

export interface OpcoesGateway {
  provedores: Partial<Record<Provedor['nome'], Provedor>>;
  /** Escolha do modelo de decisão; padrão: modelos.env. */
  decisao?: () => ConfigDecisao;
  precos: ConfigPrecos;
  registro: RegistroCusto;
  orcamento: Orcamento;
  ollama: GestorOllama;
  log?: (m: string) => void;
}

export class GatewayLLM {
  constructor(private readonly o: OpcoesGateway) {}

  /** Agentes CLI também entram no gateway; assinatura não consome orçamento de API. */
  runnerAssinatura(base: Runner): Runner {
    return { nome: base.nome, iniciar: ctx => {
      if (!['claude', 'codex'].includes(ctx.perfil.motor)) throw new Error('Gateway: assinatura desconhecida');
      const t0 = Date.now();
      const registrar = (ok: boolean, uso: { tokensIn?: number; tokensOut?: number; custoUsd?: number; tokensCache?: number } = {}) => this.o.registro.gravar({
        ...ctx.chamada, provedor: `${ctx.perfil.motor}-cli`, modelo: ctx.perfil.modelo,
        tier: 'premium', tokensIn: uso.tokensIn ?? 0, tokensOut: uso.tokensOut ?? 0,
        tokensCache: uso.tokensCache, custoUsd: uso.custoUsd ?? 0, latenciaMs: Date.now() - t0,
        ok, erro: ok ? undefined : 'Execução da assinatura falhou; consulte o erro saneado do job', motivoTier: 'agente CLI pela assinatura',
      });
      // Trava de cota compartilhada (fila/cota.ts): conta sem cota falha na hora, sem abrir o programa.
      const envCota = ambienteAssinatura(ctx.perfil.motor, { ...process.env, ...ctx.vars });
      let exec;
      try { cotaConferir(ctx.perfil.motor, envCota); exec = base.iniciar(ctx); } catch (e) { registrar(false); throw e; }
      /** Recusa estruturada do Claude (stdout JSON) → grava a trava e troca o erro por um claro. */
      const recusa = (saida: string | undefined): CotaEsgotada | undefined => {
        const motor = ctx.perfil.motor;
        const codex = motor === 'codex' ? falhaCodex(saida) : undefined;
        const ate = motor === 'claude' ? recusaCotaClaude(saida) : recusaCotaCodex(codex);
        if (!ate) return undefined;
        cotaRegistrar(motor, envCota, ate);
        const e = new CotaEsgotada(motor, ate);
        e.comecou = codex ? codex.trabalhou : turnosClaude(saida) > 1 || Date.now() - t0 > 60_000;   // recusa na largada: 1 turno, em segundos
        e.sessao = codex ? codex.sessao : interpretarSaidaCli(saida ?? '').sessionId;
        return e;
      };
      return { cancelar: () => exec.cancelar(), limpar: () => exec.limpar(), aguardar: async () => {
        let bruto: string;
        try {
          bruto = await exec.aguardar();
          const r = recusa(bruto);
          if (r) throw r;
          const uso = ctx.perfil.motor === 'codex' ? interpretarSaidaCodex(bruto) : interpretarSaidaCli(bruto);
          registrar(true, uso);
        } catch (e) {
          registrar(false);
          if (e instanceof CotaEsgotada) throw e;
          const saida = (e as { saida?: string })?.saida;
          const cota = recusa(saida);
          if (cota) throw cota;
          const f = ctx.perfil.motor === 'codex' ? falhaCodex(saida) : undefined;
          throw f ? new Error(`Codex: ${f.mensagem.slice(0, 400)}`) : e;
        }
        return bruto;
      } };
    } };
  }

  private alvo(tier: Tier, modelo?: string): { provedor: Provedor; modelo: string } {
    const t = this.o.precos.tiers[tier];
    const prov = this.o.provedores[t.provedor];
    if (!prov) throw new Error(`provedor ${t.provedor} indisponível para o tier ${tier} (key ausente?)`);
    return { provedor: prov, modelo: modelo ?? t.modelo };
  }

  async chamar(p: PedidoGateway): Promise<RespostaGateway> {
    let tier = p.tier;
    let rebaixado: string | undefined;

    // 1. Orçamento: trava dura só deixa passar o local.
    if (tier !== 'local') {
      const d = this.o.orcamento.avaliar(tier);
      if (!d.permitido) {
        if (this.o.provedores.ollama) { rebaixado = d.motivo; tier = 'local'; }
        else throw new TravaOrcamento(d.motivo);
      }
    }

    let { provedor, modelo } = this.alvo(tier, tier === 'local' ? p.modelo : undefined);

    // 2. Preflight de RAM no Ollama: modelo não residente só sobe com folga.
    if (tier === 'local') {
      const pf = await this.o.ollama.preflight(modelo);
      if (!pf.ok) {
        const barato = this.o.provedores[this.o.precos.tiers.barato.provedor];
        if (barato && this.o.orcamento.avaliar('barato').permitido) {
          rebaixado = `Ollama sem RAM para ${modelo}: ${pf.motivo} → barato`;
          tier = 'barato';
          ({ provedor, modelo } = this.alvo('barato'));
        } else {
          throw new Error(`Ollama não pode carregar ${modelo}: ${pf.motivo}`);
        }
      }
    }

    const t0 = Date.now();
    let resposta: RespostaLLM | undefined;
    let erro: string | undefined;
    try {
      resposta = await provedor.chamar({
        modelo, mensagens: p.mensagens, temperatura: p.temperatura, maxTokens: p.maxTokens,
        timeoutMs: p.timeoutMs, sinal: p.sinal, json: p.json, keepAlive: p.keepAlive,
      });
      if (provedor.nome === 'ollama') this.o.ollama.marcarMeu(modelo);
    } catch (e) {
      erro = (e as Error).message;
    }
    const latenciaMs = Date.now() - t0;
    const custoUsd = resposta
      ? (resposta.custoUsdInformado ?? calcularCusto(this.o.precos, provedor.nome, modelo, resposta.tokensIn, resposta.tokensOut, resposta.tokensCache))
      : 0;

    this.o.registro.gravar({
      traceId: p.traceId, provedor: provedor.nome, modelo, tier, agente: p.agente, jobId: p.jobId, chatId: p.chatId,
      tokensIn: resposta?.tokensIn ?? 0, tokensOut: resposta?.tokensOut ?? 0, tokensCache: resposta?.tokensCache ?? 0,
      custoUsd, latenciaMs, ok: !erro, erro, motivoTier: rebaixado ?? p.motivoTier,
    });
    if (rebaixado) this.o.log?.(`[llm] tier rebaixado: ${rebaixado}`);

    if (erro || !resposta) throw new Error(erro ?? 'resposta vazia');
    return { ...resposta, provedor: provedor.nome, modelo, tier, custoUsd, latenciaMs, rebaixado };
  }

  /** Modelo de decisão ligado? (`desligado` no modelos.env/painel não gera consulta nem erro.) */
  decisaoLigada(): boolean { return (this.o.decisao ?? lerDecisao)().principal.motor !== 'desligado'; }

  /** Decisão tipada (Jev ou Gemini, pelo modelos.env): orçamento e registro iguais ao chat; só troca para a reserva declarada. */
  async decidirJev(p: PedidoJev & { chatId?: string; traceId?: string }): Promise<RespostaJev & { latenciaMs: number }> {
    validarPedidoJev(p);
    const { principal, reserva } = (this.o.decisao ?? lerDecisao)();
    if (principal.motor === 'desligado') throw new Error('Decisão: desligada na configuração');
    try { return await this.decidirCom(principal, p); }
    catch (e) {
      if (e instanceof TravaOrcamento || !reserva || reserva.motor === 'desligado') throw e;
      this.o.log?.(`[decisao] ${principal.motor} falhou; usando a reserva ${reserva.motor}`);
      return this.decidirCom(reserva, p);
    }
  }

  private async decidirCom(e: EscolhaDecisao, p: PedidoJev & { chatId?: string; traceId?: string }): Promise<RespostaJev & { latenciaMs: number }> {
    const d = this.o.orcamento.avaliar('barato');
    if (!d.permitido) throw new TravaOrcamento(d.motivo);
    if (e.motor !== 'jev' && e.motor !== 'gemini') throw new Error('Decisão: INEMA_DECISAO_MOTOR inválido');
    const modelo = e.motor === 'jev' ? modeloJev(e.modelo) : e.modelo;
    const prov = this.o.provedores.openrouter;
    if (e.motor === 'jev' && !prov?.decidirJev) throw new Error('Jev: OpenRouter indisponível');
    const t0=Date.now();
    let resposta: RespostaJev | undefined;
    let erro: string | undefined;
    try { resposta = e.motor === 'jev' ? await prov!.decidirJev!({ ...p, modelo }) : await consultarGemini(chaveGemini(), modelo, p); }
    catch (x) { erro=`Decisão: consulta falhou (${motivoDecisao(x)}); custo não confirmado`; }
    const latenciaMs=Date.now()-t0;
    this.o.registro.gravar({
      chatId:p.chatId, traceId:p.traceId, agente:'jev-roteador', provedor:e.motor === 'jev' ? 'openrouter' : 'gemini',
      modelo:resposta?.modelo ?? modelo, tier:'barato',
      tokensIn:resposta?.tokensIn ?? 0, tokensOut:resposta?.tokensOut ?? 0,
      custoUsd:resposta?.custoUsdInformado ?? 0, latenciaMs, ok:!!resposta && !erro,
      erro, motivoTier:'Observação de roteamento com decisões estruturadas',
    });
    if (erro || !resposta) throw new Error(erro ?? 'Decisão: resposta vazia');
    return { ...resposta, latenciaMs };
  }

  /** Embedding local (bge-m3). Também passa pelo registro (tokens e tempo). */
  async embed(textos: string[], modelo: string, traceId?: string): Promise<number[][]> {
    const prov = this.o.provedores.ollama;
    if (!prov) throw new Error('Ollama indisponível para embeddings');
    const pf = await this.o.ollama.preflight(modelo);
    if (!pf.ok) throw new Error(`sem RAM para ${modelo}: ${pf.motivo}`);
    const t0 = Date.now();
    const { ollamaEmbed } = await import('../ollama/cliente.js');
    try {
      const r = await ollamaEmbed(modelo, textos);
      this.o.ollama.marcarMeu(modelo);
      this.o.registro.gravar({ traceId, provedor: 'ollama', modelo, tier: 'local', agente: 'embed', tokensIn: r.promptTokens, tokensOut: 0, custoUsd: 0, latenciaMs: Date.now() - t0, ok: true });
      return r.embeddings;
    } catch (e) {
      this.o.registro.gravar({ traceId, provedor: 'ollama', modelo, tier: 'local', agente: 'embed', tokensIn: 0, tokensOut: 0, custoUsd: 0, latenciaMs: Date.now() - t0, ok: false, erro: (e as Error).message });
      throw e;
    }
  }
}
