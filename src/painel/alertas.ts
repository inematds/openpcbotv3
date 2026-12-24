// Regras de alerta do painel — ÚNICO lugar. Cada regra lê os grupos já
// coletados e devolve alertas com chave estável `regra:sujeito` (a voz da tela
// e o aviso no Telegram deduplicam por ela). Fonte ausente nunca dispara alerta.
//
// Janelas escolhidas para a TV não nascer vermelha com o histórico:
//   job/rodada falhou → últimas 24 h · fila com erro → item com data nas últimas 48 h
//   reinício → últimas 6 h · erro de memória da GPU → última hora.
import { dataHora, comConsulta } from './data-alerta.js';
import type { AlertaPainel, Grupo, NomeGrupo } from './tipos.js';
import type { DadosMaquina } from './fontes/maquina.js';
import type { coletarBots, Falha } from './fontes/bots.js';
import type { coletarProducao } from './fontes/producao.js';
import type { coletarPublicacao } from './fontes/publicacao.js';
import type { coletarCreditos } from './fontes/creditos.js';
import type { coletarSites } from './fontes/sites.js';
import type { coletarTerminais } from './fontes/terminais.js';
import type { coletarVps } from './fontes/vps.js';
import type { coletarApis } from './fontes/apis.js';
import { alertasPay, type DadosPay } from './fontes/pay.js';
import { alertasUso, type DadosUso } from './fontes/uso.js';
import type { coletarRelatorios, coletarVigias, coletarZelador } from './fontes/rotinas.js';
import type { coletarAgendados, coletarEngineBridge } from './fontes/motores.js';

type D<F extends (...a: never[]) => unknown> = Awaited<ReturnType<F>> extends { dados: infer X } ? X : never;
export interface GruposColetados {
  maquina: Grupo<DadosMaquina>;
  bots: Grupo<D<typeof coletarBots>>;
  producao: Grupo<D<typeof coletarProducao>>;
  publicacao: Grupo<D<typeof coletarPublicacao>>;
  creditos: Grupo<D<typeof coletarCreditos>>;
  sites: Grupo<D<typeof coletarSites>>;
  terminais: Grupo<D<typeof coletarTerminais>>;
  vps: Grupo<D<typeof coletarVps>>;
  apis: Grupo<D<typeof coletarApis>>;
  pay?: Grupo<DadosPay>;
  inemapro?: Grupo<DadosUso>;
  relatorios?: Grupo<D<typeof coletarRelatorios>>;
  zelador?: Grupo<D<typeof coletarZelador>>;
  vigias?: Grupo<D<typeof coletarVigias>>;
  enginebridge?: Grupo<D<typeof coletarEngineBridge>>;
  agendados?: Grupo<D<typeof coletarAgendados>>;
}

export const LIMITES = { discoPct: 90, memoriaGb: 10, reinicioH: 6, limitePct: 80 };

interface Regra { id: string; grupo: NomeGrupo; avaliar: (g: GruposColetados, agora: number) => Omit<AlertaPainel, 'grupo'>[] }

// "hoje às 10:00", "amanhã às 10:00" ou "sáb 21/11 às 09:00".
const quando = (t: number) => {
  const d = new Date(t * 1000), h = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const dia = (x: Date) => x.toDateString(), hoje = new Date(), amanha = new Date(Date.now() + 86400e3);
  if (dia(d) === dia(hoje)) return `hoje às ${h}`;
  if (dia(d) === dia(amanha)) return `amanhã às ${h}`;
  return `${d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')} ${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} às ${h}`;
};
const host = (u: string) => u.replace(/^https?:\/\//, '').replace(/\/$/, '');

export const REGRAS: Regra[] = [
  { id: 'disco', grupo: 'maquina', avaliar: (g) => {
    const x = g.maquina.dados?.disco;
    return x && x.usado_pct > LIMITES.discoPct ? [{ chave: 'disco:raiz', nivel: 'erro', texto: `Disco da raiz em ${x.usado_pct}% (livres ${x.livre_gb} GB)` }] : [];
  } },
  { id: 'memoria', grupo: 'maquina', avaliar: (g) => {
    const m = g.maquina.dados?.memoria;
    return m && m.disponivel_gb < LIMITES.memoriaGb ? [{ chave: 'memoria:baixa', nivel: 'erro', texto: `Memória disponível baixa: ${m.disponivel_gb} GB` }] : [];
  } },
  { id: 'gpu', grupo: 'maquina', avaliar: (g) => {
    const x = g.maquina.dados?.gpu_oom;
    const m = g.maquina.dados?.memoria;
    // A GPU usa a RAM do sistema: com muito cache de disco o driver nega bloco grande mesmo com RAM "disponível".
    const cache = m?.cache_gb != null && m.cache_gb >= 16 ? ` — ${m.cache_gb} GB da RAM presos em cache de disco (a vaga gpu limpa antes de cada trabalho, se a regra de sudo estiver instalada)` : '';
    return x && x.ultima_hora > 0 ? [{ chave: 'gpu:oom', nivel: 'erro', texto: `Falhas de memória da GPU: ${x.ultima_hora} falha(s) na última hora (último ${dataHora(x.ultima_em)})${cache}` }] : [];
  } },
  { id: 'reinicio', grupo: 'maquina', avaliar: (g, agora) => {
    const b = g.maquina.dados?.boot_em;
    return b && agora - b < LIMITES.reinicioH * 3600 ? [{ chave: `reinicio:${b}`, nivel: 'aviso', texto: `A máquina reiniciou em ${dataHora(b)}` }] : [];
  } },
  // Um quadro por bot (11/11): cada regra cai no quadro do seu bot; as chaves não mudaram.
  ...([['openpcbotv3', 'v3'], ['inemaccbot', 'inemaccbot'], ['openpcbot', 'v2']] as const).map(([svc, grupo]): Regra => ({ id: `servico-${grupo}`, grupo, avaliar: (g) => {
    const st = g.bots.dados?.servicos?.[svc];
    return st && st !== 'active' && st !== 'desconhecido' ? [{ chave: `servico:${svc}`, nivel: 'erro' as const, texto: `Serviço ${svc} está ${st}` }] : [];
  } })),
  ...([['v3', 'v3'], ['inemaccbot', 'inemaccbot']] as const).map(([bot, grupo]): Regra => ({ id: `job-falhou-${grupo}`, grupo, avaliar: (g) => {
    const l: Falha[] = (bot === 'v3' ? g.bots.dados?.v3?.falhas_24h : g.bots.dados?.inemaccbot?.falhas_24h) ?? [];
    return l.map((j) => ({ chave: `job-falhou:${bot}:${j.id}`, nivel: 'erro' as const, quadro: false, texto: `${bot}: job #${j.id} (${j.tarefa}) falhou em ${dataHora(j.quando)}` }));
  } })),
  { id: 'rodada-falhou', grupo: 'producao', avaliar: (g) => (g.producao.dados?.falhas ?? [])
    .map((r) => ({ chave: `rodada-falhou:${r.unidade}:${r.edicao ?? r.fim}`, nivel: 'erro' as const, quadro: false, texto: `Rodada ${r.unidade} falhou em ${dataHora(r.fim)}${r.motivo ? ': ' + r.motivo : ''}` })) },
  { id: 'rodada-presa', grupo: 'producao', avaliar: (g) => (g.producao.dados?.presas ?? [])
    .map((r) => ({ chave: `rodada-presa:${r.unidade}:${r.inicio}`, nivel: 'erro' as const, texto: `Rodada ${r.unidade} começou em ${dataHora(r.inicio)} e não terminou` })) },
  { id: 'rodada-interrompida', grupo: 'producao', avaliar: (g) => (g.producao.dados?.interrompidas ?? [])
    .map((r) => ({ chave: `rodada-interrompida:${r.unidade}:${r.inicio}`, nivel: 'aviso' as const, quadro: false, texto: `${r.unidade} começou em ${dataHora(r.inicio)} e foi interrompida (a máquina reiniciou no meio)${r.proxima ? ' — vai rodar de novo ' + quando(r.proxima) : ''}` })) },
  { id: 'espera', grupo: 'producao', avaliar: (g) => (g.producao.dados?.esperas ?? [])
    .filter((e) => e.passou_teto || (e.estado === 'falhou' && e.recente))
    .map((e) => ({ chave: `espera:${e.chave}:${e.estado}`, nivel: 'aviso' as const, quadro: false, texto: e.estado === 'falhou' ? `Espera ${e.chave} falhou${e.fim != null ? ` em ${dataHora(e.fim)}` : ` (início da espera: ${dataHora(e.desde)}; fim sem registro)`}` : `Espera ${e.chave} passou do teto de ${e.teto_h} h (início: ${dataHora(e.desde)})` })) },
  { id: 'fila-erro', grupo: 'publicacao', avaliar: (g) => (g.publicacao.dados?.filas ?? [])
    .flatMap((f) => f.erros_recentes.map((e) => ({ chave: `fila-erro:${f.nome}:${e.id}`, nivel: 'aviso' as const, texto: `Fila ${f.nome}: "${e.nome}" deu erro em ${dataHora(e.quando)}` }))) },
  // continua com estado.json vazio/corrompido = vigia parado (10/11 00:29: disco cheio zerou o arquivo e ninguém viu).
  { id: 'fila-ilegivel', grupo: 'publicacao', avaliar: (g) => (g.publicacao.dados?.filas_itens ?? [])
    .filter((f) => f.problema && /VAZIO|corrompido/.test(f.problema))
    .map((f) => ({ chave: `fila-ilegivel:${f.chave}`, nivel: 'erro' as const, texto: `${f.nome}: ${f.problema}` })) },
  { id: 'site-fora', grupo: 'sites', avaliar: (g) => (g.sites.dados?.sites ?? [])
    .filter((s) => !s.ok).map((s) => ({ chave: `site-fora:${host(s.url)}`, nivel: 'erro' as const, texto: `${host(s.url)} fora do ar (${s.erro ?? 'sem resposta'})` })) },
  { id: 'limite', grupo: 'creditos', avaliar: (g) => {
    const c = g.creditos.dados;
    const out = (c?.claude.limites ?? []).filter((l) => l.pct > LIMITES.limitePct)
      .map((l) => ({ chave: `limite-claude:${l.nome}`, nivel: 'aviso' as const, texto: `Claude ${l.nome}: ${l.pct}% usado` }));
    if (c?.codex && c.codex.pct > LIMITES.limitePct) out.push({ chave: 'limite-codex:semana', nivel: 'aviso', texto: `Codex: ${c.codex.pct}% do limite usado` });
    if (c?.tokens?.parado) out.push({ chave: 'gasto:parado', nivel: 'aviso', texto: `Tokens por conta: sem atualizar desde ${dataHora(c.tokens.atualizado)} (timer gasto-tokens)` });
    return out;
  } },
  { id: 'aviso-manual', grupo: 'apis', avaliar: (g) => (g.apis.dados?.avisos ?? [])
    .filter((a) => a.vencido || a.nivel === 'erro' || (a.dias !== null && a.dias <= 2))
    .map((a) => {
      const ate = a.ate && /^\d{4}-\d{2}-\d{2}/.test(a.ate) ? a.ate.slice(8, 10) + '/' + a.ate.slice(5, 7) : a.ate;
      return { chave: `manual:${a.titulo}`, nivel: a.nivel === 'erro' || a.vencido ? 'erro' as const : 'aviso' as const, texto: a.vencido ? `${a.titulo}: prazo passou (${ate})` : `${a.titulo}${ate ? ` até ${ate}` : ''}` };
    }) },
  // VPS sem resposta no SSH ou com disco quase cheio (Nei, 10/11: "quero card das 6 vps").
  { id: 'vps', grupo: 'vps', avaliar: (g) => (g.vps.dados?.vps ?? []).flatMap((v) => {
    const m = v.medida;
    if (!m) return [];
    if (!m.ok) return [{ chave: `vps-fora:${v.id}`, nivel: 'aviso' as const, texto: `${v.id.toUpperCase()} (${v.nome}) não respondeu: ${m.erro ?? 'sem resposta'}` }];
    if (m.disco_pct !== null && m.disco_pct >= LIMITES.discoPct) return [{ chave: `vps-disco:${v.id}`, nivel: m.disco_pct >= 95 ? 'erro' as const : 'aviso' as const, texto: `${v.id.toUpperCase()} (${v.nome}) com disco em ${m.disco_pct}%` }];
    return [];
  }) },
  // Pay e bancos (Nei, 14/11): robô de pagamento parado é sempre erro.
  { id: 'pay', grupo: 'pay', avaliar: (g) => alertasPay(g.pay?.dados).map((a) => {
    const p = g.pay?.dados;
    const robo = p?.robos.find((x) => a.chave === `pay:${x.nome}:${x.estado}`);
    const t = robo?.ultima_execucao ?? p?.atualizado;
    return { ...a, texto: `${a.texto} (${robo ? 'última execução' : 'última atualização'}: ${dataHora(t)})` };
  }) },
  // INEMA.PRO (Nei, 14/11): rotina do cron com erro ou uso-inema parado.
  { id: 'inemapro', grupo: 'inemapro', avaliar: (g) => alertasUso(g.inemapro?.dados) },
  // Relatórios da manhã (Nei, 01/12): rotina que falhou ou relatório que não chegou 45 min depois da hora.
  { id: 'relatorio', grupo: 'relatorios', avaliar: (g, agora) => {
    const r = g.relatorios?.dados;
    if (!r) return [];
    const meia = Date.parse(r.hoje + 'T00:00:00-03:00') / 1000;
    return r.relatorios.flatMap((x) => {
      if (!x.existe) return [];
      if (x.falhou) return [{ chave: `relatorio-falhou:${x.nome}:${x.ultima}`, nivel: 'aviso' as const, quadro: false, texto: `${x.rotulo}: a rotina ${x.nome} terminou com erro em ${dataHora(x.ultima)}` }];
      const [hh, mm] = x.hora.split(':').map(Number);
      if (!x.chegou && !x.rodando && agora > meia + hh * 3600 + mm * 60 + 45 * 60) return [{ chave: `relatorio-atrasado:${x.nome}:${r.hoje}`, nivel: 'aviso' as const, quadro: false, texto: `${x.rotulo} não chegou hoje (previsto às ${x.hora})` }];
      return [];
    });
  } },
  // Vigias (Nei, 01/12): timer desligado ou última rodada com erro.
  { id: 'vigia', grupo: 'vigias', avaliar: (g) => (g.vigias?.dados?.vigias ?? []).flatMap((v) => {
    if (!v.ligado) return [{ chave: `vigia-desligado:${v.nome}`, nivel: 'aviso' as const, texto: `Vigia ${v.nome}: o timer está desligado` }];
    if (!v.ok && !v.rodando) return [{ chave: `vigia-falhou:${v.nome}:${v.fim}`, nivel: 'aviso' as const, texto: `Vigia ${v.nome} terminou com erro em ${dataHora(v.fim)} (código ${v.codigo ?? '?'})` }];
    return [];
  }) },
  // EngineBridge (Nei, 01/12): conta suspensa por cota ou bloqueada à mão não recebe trabalho.
  { id: 'enginebridge', grupo: 'enginebridge', avaliar: (g) => (g.enginebridge?.dados?.pools ?? []).flatMap((p) => [
    ...(p.bloqueada ? [{ chave: `eb-bloqueada:${p.pool}`, nivel: 'aviso' as const, texto: `EngineBridge: ${p.pool} bloqueada à mão (não recebe trabalho)` }] : []),
    ...(p.suspensa_ate ? [{ chave: `eb-suspensa:${p.pool}`, nivel: 'aviso' as const, texto: `EngineBridge: ${p.pool} suspensa por cota até ${dataHora(p.suspensa_ate)}` }] : []),
  ]) },
  // Agendados (Nei, 02/12): etapa MCP numa conta sem login no conector vai recusar (não publica).
  { id: 'agendados', grupo: 'agendados', avaliar: (g) => (g.agendados?.dados?.agendados ?? []).flatMap((a) => (a.alertas ?? [])
    .map((t) => ({ chave: `agendado-conector:${a.id}:${t.split(':')[0]}`, nivel: 'aviso' as const, texto: `Agendado ${a.nome}: ${t}` }))) },
  { id: 'terminal-interrompido', grupo: 'terminais', avaliar: (g) => (g.terminais.dados?.interrompidos ?? [])
    .map((t) => ({ chave: `terminal-interrompido:${t.session_id}`, nivel: 'aviso' as const, texto: `Terminal interrompido em ${t.projeto}` })) },
];

export function avaliarAlertas(g: GruposColetados, agora: number): AlertaPainel[] {
  const out: AlertaPainel[] = [];
  for (const r of REGRAS) {
    try { for (const a of r.avaliar(g, agora)) out.push({ ...a, texto: comConsulta(a.texto, agora), grupo: r.grupo }); } catch { /* regra nunca derruba o painel */ }
  }
  return out.sort((a, b) => (a.nivel === b.nivel ? 0 : a.nivel === 'erro' ? -1 : 1));
}
