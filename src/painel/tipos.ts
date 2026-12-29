// Contratos do painel: dependências injetadas (para o bot e para o servidor de
// teste isolado) e o formato de cada grupo do /api/painel.
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import type Database from 'better-sqlite3';

import { Cache, executar, type Executor } from './util.js';

export interface Caminhos {
  rodadas: string;
  continua: string;
  ytHistorico: string;
  filaEspanhol: string;
  filaCidades: string;
  filaR7ex: string;
  filaLives11: string;
  filaAventuras: string;
  raizProjetos: string;
  ccLimites: string;
  /** Pasta dos caches de cota da statusline: um cc_limits_<uid>[_<pasta-de-login>].json por conta. */
  ccLimitesPasta: string;
  home: string;
  codexSessoes: string;
  /** Uma pasta por conta do Codex (CODEX_HOME). */
  codexHomes: string[];
  avisos: string;
  sites: string;
  vagasJson: string;
  scriptFilaVaga: string;
  scriptVagas: string;
  /** EngineBridge: mostra e troca motor/conta (02/12/2026). */
  scriptMotorTroca: string;
  scriptTerminais: string;
  claudeProjetos: string;
  terminaisEstado: string;
  pendencias: string;
  inemaccbotDb: string;
  inemaccbotFilas: string;
  estadoTelegram: string;
  /** Início de cada ocorrência de alerta/item (Feito some até o item voltar). */
  ocorrencias: string;
  /** Feito, Guardar para depois e Ignorar da Central. */
  marcasEsperando: string;
  vpsInventario: string;
  vpsCpuHist: string;
  sshDir: string;
  apisLista: string;
  v2Db: string;
  escada: string;
  bombando: string;
  oportunidades: string;
  pay: string;
  rede: string;
  uso: string;
  gasto: string;
  /** CSV por dia do temperatura.timer e log da guarda de calor. */
  temperaturas: string;
  sensores: string;
  hwmon: string;
  calorConfig: string;
  calorEstado: string;
}

/** Toda pasta ~/.codex ou ~/.codex-<nome> com login (auth.json) é uma conta (Nei, 01/12: o inematec, ~/.codex-tec, não tinha card). */
export function pastasCodex(home: string): string[] {
  let nomes: string[] = [];
  try { nomes = readdirSync(home).filter((n) => /^\.codex(-[\w.-]+)?$/.test(n)).sort(); } catch { /* sem home */ }
  const com = nomes.map((n) => resolve(home, n)).filter((p) => existsSync(join(p, 'auth.json')));
  return com.length ? com : [resolve(home, '.codex'), resolve(home, '.codex-2')];
}

export function caminhosPadrao(home = homedir(), raizBot = process.cwd()): Caminhos {
  const h = (p: string) => resolve(home, p);
  return {
    rodadas: h('.local/share/inema/rodadas.jsonl'),
    continua: h('projetos/wifi/continua/estado.json'),
    ytHistorico: h('.local/share/yt-pubx/historico.jsonl'),
    filaEspanhol: h('projetos/wifi/fila-espanhol/fila.json'),
    filaCidades: h('projetos/wifi/fila-cidades/fila.json'),
    filaR7ex: h('projetos/r7ex/fila/fila.json'),
    filaLives11: h('projetos/metricool-pub2/lives11/fila.json'),
    filaAventuras: h('projetos/aventurasinemavideo/privado/fila_publicar.txt'),
    raizProjetos: h('projetos'),
    ccLimites: `/tmp/cc_limits_${process.getuid?.() ?? 1000}.json`,
    ccLimitesPasta: '/tmp',
    home,
    codexSessoes: h('.codex-2/sessions'),
    codexHomes: pastasCodex(home),
    avisos: h('.config/inema/painel-avisos.json'),
    sites: h('.config/inema/painel-sites.json'),
    // Mesmo override do comando `vagas` (VAGAS_ARQ troca o arquivo).
    vagasJson: process.env.VAGAS_ARQ || h('.config/inema/vagas.json'),
    scriptFilaVaga: h('projetos/wifi/scripts/fila-vaga'),
    scriptVagas: h('projetos/wifi/scripts/vagas'),
    scriptMotorTroca: h('projetos/enginebridge/scripts/motor-troca'),
    scriptTerminais: h('projetos/wifi/scripts/terminais'),
    claudeProjetos: h('.claude/projects'),
    terminaisEstado: resolve(process.env.TERMINAIS_DIR || h('.local/share/inema/terminais'), 'estado'),
    pendencias: h('projetos/wifi/pendencias.md'),
    inemaccbotDb: h('projetos/inemaccbot/inemaccbot.db'),
    inemaccbotFilas: h('projetos/inemaccbot/src/fila/filas.ts'),
    estadoTelegram: resolve(raizBot, 'store/painel-avisados.json'),
    ocorrencias: resolve(raizBot, 'store/painel-ocorrencias.json'),
    marcasEsperando: resolve(raizBot, 'store/painel-marcas-esperando.json'),
    vpsInventario: h('projetos/ccdashboard/telemetria/painel/vps.json'),
    vpsCpuHist: h('.local/share/inema/painel-vps-cpu.json'),
    sshDir: h('.ssh'),
    apisLista: h('.config/inema/painel-apis.json'),
    v2Db: h('projetos/openpcbotv2/store/openpcbot.db'),
    escada: h('.local/share/minha-escada/escada.json'),
    bombando: process.env.BOMBANDO_DIR || h('projetos/youtube-bombando/painel'),
    oportunidades: process.env.OPORTUNIDADES_JSON || h('projetos/wifi/radar-oportunidades/painel.json'),
    pay: process.env.PAY_JSON || h('.local/share/inema/pay.json'),
    rede: process.env.REDE_JSON || h('.local/share/inema/rede.json'),
    uso: process.env.USO_INEMA_JSON || h('.local/share/inema/uso-inema.json'),
    gasto: process.env.GASTO_TOKENS_JSON || h('.local/share/inema/gasto-tokens.json'),
    temperaturas: h('projetos/wifi/logs/temperatura'),
    sensores: '/sys/class/thermal',
    hwmon: '/sys/class/hwmon',
    calorConfig: h('.config/inema/calor.json'),
    calorEstado: h('.cache/inema/calor-teto.json'),
  };
}

export interface DepsPainel {
  /** Banco do próprio v3 (pode faltar no teste). */
  db?: Database.Database;
  versao: string;
  caminhos: Caminhos;
  exec: Executor;
  /** Epoch em segundos. */
  agora: () => number;
  cache: Cache;
  /** Concorrência interna do v3 (lanes da fila). */
  concorrenciaV3: Record<string, number>;
  /** `fetch` injetável (teste dos sites sem rede). */
  fetch: typeof fetch;
  /** Sites ligados? (`PAINEL_SITES=0` desliga). */
  sitesLigado: boolean;
  /** Conversa com o bot pelo painel (PAINEL_CHAT=1). */
  conversa?: import('./conversa.js').Conversa;
  /** Token Bearer que libera o POST /api/vagas; sem token = 403. */
  token?: string;
  /** Servidor do painel com login (3143): a sessão autentica o POST /api/vagas. */
  porSessao?: boolean;
  /** Envio de alerta ao Telegram (só usado com PAINEL_ALERTA_TELEGRAM=1). */
  enviarTelegram?: (texto: string) => void;
}

export function depsPadrao(p: Partial<DepsPainel> & { versao: string; concorrenciaV3: Record<string, number> }): DepsPainel {
  return {
    caminhos: caminhosPadrao(),
    exec: executar,
    agora: () => Math.floor(Date.now() / 1000),
    cache: new Cache(),
    fetch: globalThis.fetch,
    sitesLigado: process.env.PAINEL_SITES !== '0',
    token: process.env.DASHBOARD_TOKEN_V3 || undefined,
    ...p,
  };
}

export type NomeGrupo = 'maquina' | 'bots' | 'producao' | 'publicacao' | 'creditos' | 'sites' | 'vagas' | 'radar' | 'escada' | 'tendencias' | 'pay' | 'inemapro' | 'portal' | 'terminais' | 'esperando' | 'vps' | 'apis' | 'v3' | 'inemaccbot' | 'v2' | 'relatorios' | 'zelador' | 'vigias' | 'enginebridge' | 'agendados' | 'motores' | 'pendencias' | 'temperatura' | 'x3' | 'metricool' | 'x4v' | 'x4';

export interface Grupo<T = Record<string, unknown>> {
  ok: boolean;
  gerado_em: number;
  dados?: T;
  erro?: string;
  /** Fontes que não existiam/sem acesso nesta leitura (o cartão mostra "sem dados"). */
  ausentes?: string[];
}

export type Nivel = 'erro' | 'aviso';
export interface AlertaPainel {
  /** Chave estável `regra:sujeito` — nunca com número que varia (a voz e o Telegram deduplicam por ela). */
  chave: string;
  nivel: Nivel;
  grupo: NomeGrupo;
  texto: string;
  /** false = falha de um trabalho (vídeo, job, rodada): vai à lista de erros e ao Telegram, mas não pinta o quadro.
   *  O quadro só fica vermelho quando o sistema cai ou trava (Nei, 21/11). */
  quadro?: boolean;
  /** Início da ocorrência atual (epoch s), posto pelo agregador. */
  desde?: number;
}
