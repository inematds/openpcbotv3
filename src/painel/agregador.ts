// Agregador do /api/painel: coleta cada grupo isolado (erro de um grupo vira
// `ok:false` naquele grupo, nunca 500), deriva "Esperando você" e aplica as
// regras de alerta. Custo por chamada: leituras de /proc, SQLite com LIMIT,
// fim de arquivos e comandos curtos com cache.
import { dataHora, comConsulta } from './data-alerta.js';
import { avaliarAlertas, type GruposColetados } from './alertas.js';
import { coletarBots, falhaCompletaV3 } from './fontes/bots.js';
import { coletarCreditos } from './fontes/creditos.js';
import { coletarMaquina } from './fontes/maquina.js';
import { coletarProducao } from './fontes/producao.js';
import { coletarPublicacao } from './fontes/publicacao.js';
import { coletarEscada } from './fontes/escada.js';
import { coletarTendencias, type Oportunidades } from './fontes/tendencias.js';
import { coletarPay } from './fontes/pay.js';
import { alertasRede, coletarRede, type DadosRede } from './fontes/rede.js';
import { alertasUso, coletarInemapro, coletarPortal } from './fontes/uso.js';
import { coletarRadar } from './fontes/radar.js';
import { coletarVps } from './fontes/vps.js';
import { coletarApis } from './fontes/apis.js';
import { coletarSites } from './fontes/sites.js';
import { coletarCardPendencias, coletarPendencias, coletarTerminais } from './fontes/terminais.js';
import { coletarTemperatura } from './fontes/temperatura.js';
import { coletarVagas } from './fontes/vagas.js';
import { coletarRelatorios, coletarVigias, coletarZelador } from './fontes/rotinas.js';
import { lerLigacoes } from './fontes/metricool-ligacoes.js';
import { coletarX3 } from './fontes/x3.js';
import { coletarX4, coletarX4v } from './fontes/cortes.js';
import { coletarAgendados, coletarEngineBridge, coletarMotores } from './fontes/motores.js';
import { avisarNovos } from './telegram-alerta.js';
import { marcarOcorrencias } from './ocorrencias.js';
import type { AlertaPainel, DepsPainel, Grupo, NomeGrupo } from './tipos.js';

async function grupo<T>(d: DepsPainel, f: () => Promise<{ dados: T; ausentes: string[] }> | { dados: T; ausentes: string[] }): Promise<Grupo<T>> {
  try {
    const r = await f();
    return { ok: true, gerado_em: d.agora(), dados: r.dados, ...(r.ausentes.length ? { ausentes: r.ausentes } : {}) };
  } catch (e) {
    return { ok: false, gerado_em: d.agora(), erro: (e as Error).message };
  }
}

export interface ItemEsperando { chave: string; desde?: number; tipo: string; texto: string; nivel: 'erro' | 'aviso' | 'info'; grupo: NomeGrupo }

export function montarEsperando(g: GruposColetados, pendencias: { titulo: string }[] | null, aguardandoOk: { fluxo_id: number; fase: string; slug: string }[], oport: Oportunidades | null = null, rede: DadosRede | null = null): ItemEsperando[] {
  const out: ItemEsperando[] = [];
  // Rede INEMA (Nei, 28/11): agente da página de parceiros parado, pasta de dados acima do limite, erro ou pedido esperando.
  for (const a of alertasRede(rede ?? undefined)) out.push({ chave: a.chave, tipo: 'falha', nivel: a.nivel, grupo: 'sites', texto: a.texto });
  // Pay e bancos (Nei, 14/11): robô de pagamento com problema vai para o topo.
  for (const a of avaliarAlertas(g, g.pay?.gerado_em ?? g.producao.gerado_em).filter((a) => a.grupo === 'pay')) out.push({ chave: a.chave, tipo: 'falha', nivel: a.nivel, grupo: 'pay', texto: a.texto });
  // INEMA.PRO (Nei, 14/11): rotina do cron que falhou ou vigia de uso parado.
  for (const a of alertasUso(g.inemapro?.dados)) out.push({ chave: a.chave, tipo: 'falha', nivel: a.nivel, grupo: 'inemapro', texto: a.texto });
  // Radar de oportunidades (Nei, 13/11): pauta esperando "faz N" no v3, ou erro se não rodou.
  if (oport) {
    const esp = oport.pautas.filter((p) => p.estado === 'esperando');
    if (esp.length) out.push({ chave: `radar:esperando:${esp.map((p) => p.slug).join(',').slice(0, 300)}`, tipo: 'ok', nivel: 'aviso', grupo: 'tendencias', texto: `Radar de oportunidades: ${esp.length} pauta${esp.length > 1 ? 's' : ''} esperando seu "faz N" no v3 (${esp.map((p) => p.n + ') ' + p.slug).join(' · ')})` });
    if (oport.estado === 'erro' || oport.estado === 'nao rodou') out.push({ chave: 'radar:erro', tipo: 'falha', nivel: 'erro', grupo: 'tendencias', texto: `Radar de oportunidades: ${oport.erro ?? 'erro'}` });
    for (const p of oport.pautas.filter((x) => x.estado === 'falhou')) out.push({ chave: `radar-pauta:${p.slug}`, tipo: 'falha', nivel: 'erro', grupo: 'tendencias', texto: `Radar: pauta ${p.slug} falhou — ${p.ultima.replace(/^FALHOU:\s*/, '')}` });
  }
  for (const f of g.bots.dados?.v3?.falhas_24h ?? []) out.push({ chave: `job-falhou:v3:${f.id}`, tipo: 'falha', nivel: 'erro', grupo: 'bots', texto: `v3 #${f.id} ${f.tarefa} falhou em ${dataHora(f.quando)}` });
  for (const f of g.bots.dados?.inemaccbot?.falhas_24h ?? []) out.push({ chave: `job-falhou:inemaccbot:${f.id}`, tipo: 'falha', nivel: 'erro', grupo: 'bots', texto: `inemaccbot #${f.id} ${f.tarefa} falhou em ${dataHora(f.quando)}` });
  for (const r of g.producao.dados?.falhas ?? []) out.push({ chave: `rodada-falhou:${r.unidade}:${r.edicao ?? r.fim}`, tipo: 'falha', nivel: 'erro', grupo: 'producao', texto: `${r.unidade} falhou em ${dataHora(r.fim)}${r.motivo ? ': ' + r.motivo : ''}` });
  for (const r of g.producao.dados?.presas ?? []) out.push({ chave: `rodada-presa:${r.unidade}:${r.inicio}`, tipo: 'presa', nivel: 'erro', grupo: 'producao', texto: `${r.unidade} parada há ${r.aberta_min} min (início: ${dataHora(r.inicio)})` });
  for (const e of g.producao.dados?.esperas ?? []) if (((e.estado === 'falhou' || e.estado === 'parado') && e.recente) || e.passou_teto) out.push({ chave: `espera:${e.chave}:${e.estado}`, tipo: 'espera', nivel: 'aviso', grupo: 'producao', texto: `Espera ${e.chave}: ${e.passou_teto ? 'passou do teto' : e.estado} (${e.fim != null ? 'fim' : 'início da espera'}: ${dataHora(e.fim ?? e.desde)})` });
  for (const a of aguardandoOk) out.push({ chave: `ok:${a.fluxo_id}:${a.fase}`, tipo: 'ok', nivel: 'aviso', grupo: 'bots', texto: `inemaccbot aguarda seu OK: ${a.slug} (${a.fase})` });
  // Sessão viva que terminou a vez com pergunta (Nei, 13/11): vira item e aviso do navegador.
  for (const t of g.terminais.dados?.vivos ?? []) { const q = t.transcript?.pergunta; if (q) out.push({ chave: `pergunta:${t.session_id}:${q}`, tipo: 'pergunta', nivel: 'aviso', grupo: 'terminais', texto: `${t.projeto} pergunta: ${q}` }); }
  for (const t of g.terminais.dados?.interrompidos ?? []) out.push({ chave: `terminal-interrompido:${t.session_id}`, tipo: 'terminal', nivel: 'aviso', grupo: 'terminais', texto: `Terminal interrompido em ${t.projeto}` });
  for (const a of g.creditos.dados?.avisos ?? []) out.push({ chave: `manual:${a.titulo}`, tipo: 'manual', nivel: a.vencido || a.nivel === 'erro' ? 'erro' : a.nivel === 'info' ? 'info' : 'aviso', grupo: 'creditos', texto: a.ate && /^\d{4}-\d{2}-\d{2}/.test(a.ate) ? `${a.titulo} até ${a.ate.slice(8, 10)}/${a.ate.slice(5, 7)}` : a.ate ? `${a.titulo} até ${a.ate}` : a.titulo });
  // Pauta semanal do zelador esperando decisão e relatórios da manhã que chegaram (Nei, 01/12): marque Feito ao ler.
  const z = g.zelador?.dados;
  if (z && z.pendentes > 0 && z.semana) out.push({ chave: `zelador-pauta:${z.semana}`, tipo: 'ok', nivel: 'aviso', grupo: 'zelador', texto: `Pauta semanal do zelador (${z.semana}): ${z.pendentes} de ${z.total} propostas esperando sua decisão — ${z.link ?? 'painel do zelador'}` });
  for (const r of g.relatorios?.dados?.relatorios ?? []) if (r.chegou && r.onde !== 'v3') out.push({ chave: `relatorio-chegou:${r.nome}:${g.relatorios?.dados?.hoje}`, tipo: 'ok', nivel: 'info', grupo: 'relatorios', texto: `${r.rotulo} de hoje chegou: ${r.resumo} (${r.onde})` });
  for (const p of pendencias ?? []) out.push({ chave: `pendencia:${p.titulo}`, tipo: 'pendencia', nivel: 'info', grupo: 'esperando', texto: p.titulo });
  return out.map((a) => a.nivel === 'info' || a.tipo === 'ok' || a.tipo === 'pergunta' ? a : { ...a, texto: comConsulta(a.texto, g.producao.gerado_em) });
}

export interface Painel {
  versao: string; gerado_em: number; ms: number;
  grupos: GruposColetados & { vagas: Grupo<Awaited<ReturnType<typeof coletarVagas>>['dados']>; radar: Grupo<ReturnType<typeof coletarRadar>['dados']>; escada: Grupo<ReturnType<typeof coletarEscada>['dados']>; tendencias: Grupo<ReturnType<typeof coletarTendencias>['dados']>; pay: Grupo<ReturnType<typeof coletarPay>['dados']>; motores: Grupo<Awaited<ReturnType<typeof coletarMotores>>['dados']>; pendencias: Grupo<ReturnType<typeof coletarCardPendencias>['dados']>; portal: Grupo<ReturnType<typeof coletarPortal>['dados']>; temperatura: Grupo<Awaited<ReturnType<typeof coletarTemperatura>>['dados']>; x3: Grupo<ReturnType<typeof coletarX3>['dados']>; metricool: Grupo<{ marcas: ReturnType<typeof coletarX3>['dados']['marcas']; sem_marca: string[] }>; x4v: Grupo<Awaited<ReturnType<typeof coletarX4v>>['dados']>; x4: Grupo<Awaited<ReturnType<typeof coletarX4>>['dados']>; esperando: Grupo<{ itens: ItemEsperando[] }>; v3: Grupo<unknown>; inemaccbot: Grupo<unknown>; v2: Grupo<unknown> };
  alertas: AlertaPainel[];
}

export async function montarPainel(d: DepsPainel): Promise<Painel> {
  const t0 = Date.now();
  const [maquina, bots, producao, publicacao, creditos, sites, vagas, terminais, radar, vps, apis, escada, tendencias, pay, inemapro, portal, relatorios, zelador, vigias, enginebridge, motores, pendencias, agendados, temperatura, x3, x4v, x4] = await Promise.all([
    grupo(d, async () => ({ dados: await coletarMaquina(d), ausentes: [] })),
    grupo(d, () => coletarBots(d)),
    grupo(d, () => coletarProducao(d)),
    grupo(d, () => coletarPublicacao(d)),
    grupo(d, () => coletarCreditos(d)),
    grupo(d, () => coletarSites(d)),
    grupo(d, () => coletarVagas(d)),
    grupo(d, () => coletarTerminais(d)),
    grupo(d, () => coletarRadar(d)),
    grupo(d, () => coletarVps(d)),
    grupo(d, () => coletarApis(d)),
    grupo(d, () => coletarEscada(d)),
    grupo(d, () => coletarTendencias(d)),
    grupo(d, () => coletarPay(d)),
    grupo(d, () => coletarInemapro(d)),
    grupo(d, () => coletarPortal(d)),
    grupo(d, () => coletarRelatorios(d)),
    grupo(d, () => coletarZelador(d)),
    grupo(d, () => coletarVigias(d)),
    grupo(d, () => coletarEngineBridge(d)),
    grupo(d, () => coletarMotores(d)),
    grupo(d, () => coletarCardPendencias(d)),
    grupo(d, () => coletarAgendados(d)),
    grupo(d, () => coletarTemperatura(d)),
    grupo(d, () => coletarX3(d)),
    grupo(d, () => coletarX4v(d)),
    grupo(d, () => coletarX4(d)),
  ]);
  const g: GruposColetados = { maquina, bots, producao, publicacao, creditos, sites, terminais, vps, apis, pay, inemapro, relatorios, zelador, vigias, enginebridge, agendados };
  const esperando = await grupo(d, () => {
    const pend = coletarPendencias(d);
    return { dados: { itens: montarEsperando(g, pend, bots.dados?.inemaccbot?.aguardando_ok ?? [], tendencias.dados?.oportunidades ?? null, ((r) => (r.ausentes.length ? null : r.dados))(coletarRede(d))) }, ausentes: pend === null ? ['pendencias.md'] : [] };
  });
  const alertas = avaliarAlertas(g, d.agora());
  // Início de cada ocorrência (Feito some até o item voltar). Pendência do pendencias.md não entra: é lista fixa.
  try {
    const itens = esperando.dados?.itens ?? [];
    const okDe = (nome: string) => nome === 'esperando' || (g as unknown as Record<string, { ok?: boolean } | undefined>)[nome]?.ok !== false;
    const desde = marcarOcorrencias(d.caminhos.ocorrencias, [...alertas, ...itens].map((x) => ({ chave: x.chave, grupo: x.grupo })), okDe, d.agora());
    for (const x of [...alertas, ...itens]) x.desde = desde.get(x.chave);
  } catch { /* nunca derruba o painel */ }
  if (d.enviarTelegram) {
    try { avisarNovos(alertas, d.caminhos.estadoTelegram, d.enviarTelegram, d.agora()); } catch { /* nunca derruba o painel */ }
  }
  const metricool = { ...x3, dados: x3.dados ? { ligacoes: lerLigacoes(d, x3.dados.marcas), marcas: x3.dados.marcas, sem_marca: x3.dados.canais.filter((c) => !c.marca).map((c) => c.live) } : undefined };
  // Um quadro por bot (Nei, 11/11): mesmos dados do grupo "bots", fatiados.
  const fatia = <T>(f: (b: NonNullable<typeof bots.dados>) => T) => ({ ...bots, dados: bots.dados ? f(bots.dados) : undefined });
  const v3 = fatia((b) => ({ servico: b.servicos.openpcbotv3 ?? 'desconhecido', bot: b.v3 }));
  const inemaccbot = fatia((b) => ({ servico: b.servicos.inemaccbot ?? 'desconhecido', bot: b.inemaccbot }));
  const v2 = fatia((b) => ({ servico: b.servicos.openpcbot ?? 'desconhecido', bot: b.v2 }));
  return { versao: d.versao, gerado_em: d.agora(), ms: Date.now() - t0, grupos: { ...g, vagas, radar, escada, tendencias, pay, portal, esperando, v3, inemaccbot, v2, motores, pendencias, temperatura, x3, metricool, x4v, x4 }, alertas };
}

export { falhaCompletaV3 };
