// Dados da tela Central (Nei, 24/12/2026: painel novo em /central, ao lado do Jarvis). Recorta o painel já coletado no
// formato da tela e junta o que o Jarvis não mostra: voz e som, reserva do crítico, última resposta certa de cada motor
// e os sistemas que têm ia.yaml mas o motor-troca não conhece. Só leitura: nada aqui grava, chama modelo ou API.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import type { Painel } from '../agregador.js';
import { lerMarcas } from '../marcas-esperando.js';
import { fraseX4v } from './cortes.js';
import type { DepsPainel } from '../tipos.js';
import { lerTexto } from '../util.js';
import { gruposSemLeitura, montarItens } from './esperando.js';
import { execucoesRecentes, lerLimites, VOZES } from './motores.js';
import { coletarRodando } from './rodando.js';

type J = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export interface SisCentral { id: string; nome: string; estado: 'ok' | 'erro' | 'aviso' | 'rodando' | 'semdados'; n: [string | number, string]; frase: string }

const env = (txt: string | null): Record<string, string> => Object.fromEntries([...(txt ?? '').matchAll(/^(INEMA_[A-Z0-9_]+)=(.*)$/gm)].map((m) => [m[1], m[2].trim()]));

/** Etapas de um ia.yaml (só etapa, motor e modelo). */
export function etapasIaYaml(txt: string): { etapa: string; motor: string; modelo: string }[] {
  const out: { etapa: string; motor: string; modelo: string }[] = [];
  let dentro = false;
  for (const l of txt.split('\n')) {
    if (/^etapas:/.test(l)) { dentro = true; continue; }
    if (dentro && /^[^\s#]/.test(l)) dentro = false;
    if (!dentro) continue;
    const e = l.match(/^ {2}([A-Za-z0-9_-]+):\s*(#.*)?$/);
    if (e) { out.push({ etapa: e[1], motor: '?', modelo: '' }); continue; }
    const c = l.match(/^ {4}(motor|modelo):\s*([^\s#]+)/);
    if (c && out.length) out[out.length - 1][c[1] as 'motor' | 'modelo'] = c[2];
  }
  return out.filter((e) => e.motor === 'claude' || e.motor === 'codex');
}

/** Sistemas com ia.yaml fora do motor-troca que rodaram nos últimos 7 dias: uma troca geral não chega neles. */
function foraDoExb(d: DepsPainel, conhecidos: Set<string>, usados: Set<string>) {
  const raiz = d.caminhos.raizProjetos, out: { nome: string; arquivo: string; etapas: ReturnType<typeof etapasIaYaml> }[] = [];
  const por = (nome: string, arq: string, mostra: string) => { if (!existsSync(arq)) return; const etapas = etapasIaYaml(lerTexto(arq) ?? ''); if (etapas.length) out.push({ nome, arquivo: mostra, etapas }); };
  let pastas: string[] = [];
  try { pastas = readdirSync(raiz); } catch { /* sem projetos */ }
  for (const p of pastas) {
    if (!usados.has(p)) continue;
    for (const rel of ['ia.yaml', 'auto/ia.yaml', 'producao/ia.yaml']) { const r = `~/projetos/${p}/${rel}`; if (!conhecidos.has(r)) por(p, join(raiz, p, rel), r); }
  }
  por('yt-pubx', join(d.caminhos.home, '.config/yt-pubx/ia.yaml'), '~/.config/yt-pubx/ia.yaml');
  return out;
}

const pl = (n: number, a: string, b: string) => `${n} ${n === 1 ? a : b}`;
const NOMES: [string, string, (g: J, t: J) => [string | number, string, string]][] = [
  ['producao', 'Produção', (g) => [g.hoje.length, 'rodadas hoje', `${pl(g.falhas.length, 'falha', 'falhas')} em 24 h, ${pl(g.presas.length, 'presa', 'presas')}`]],
  ['publicacao', 'Publicação', (g) => [g.hoje, 'vídeos hoje', Object.entries(g.hoje_por_canal ?? {}).map(([c, n]) => `${c}: ${n}`).join(', ')]],
  ['x3', 'x3', (g) => [g.fila ? g.fila.youtube : '–', g.fila ? 'vídeos na fila' : 'sem leitura da fila', `${g.fila ? `${g.fila.hoje} no YouTube hoje, ${g.fila.hoje_redes} enviados às redes. ${g.fila.travas?.length ? `${pl(g.fila.travas.length, 'destino travado', 'destinos travados')}. ` : ''}` : ''}${g.canais.filter((c: J) => c.youtube).length} com YouTube, ${g.canais.filter((c: J) => c.redes_ligadas).length} com redes`]],
  ['metricool', 'Metricool', (g) => [g.ligacoes ? g.ligacoes.total : '–', g.ligacoes ? (g.ligacoes.total === 1 ? 'ligação' : 'ligações') : 'sem leitura das ligações', `${g.ligacoes ? `${g.ligacoes.por_rede.map((r: J) => `${r.rede} ${r.n}`).join(', ')}. ` : ''}${pl(g.ligacoes?.marcas.length ?? g.marcas.length, 'marca', 'marcas')}, ${pl(g.sem_marca.length, 'live sem marca', 'lives sem marca')}`]],
  ['x4v', 'x4v (cortes)', (g) => [g.maquinas.reduce((a: number, m: J) => a + m.prontos, 0), 'cortes prontos', g.maquinas.map(fraseX4v).join('. ')]],
  ['x4', 'x4 (painel)', (g) => [g.no_ar ? 'no ar' : '–', 'na VPS6', 'O painel novo do x3, sobre a mesma fila']],
  ['radar', 'Radar Viral', (g) => [g.no_x3 ?? 0, 'na fila', `${pl(g.hoje ?? 0, 'publicado', 'publicados')} hoje`]],
  ['tendencias', 'Tendências de rede', (g) => [g.videos, 'vídeos lidos', (g.assuntos ?? []).slice(0, 3).map((a: J) => a.assunto ?? a.nome ?? a.termo ?? '').filter(Boolean).join(', ')]],
  ['agendados', 'Agendados', (g) => [g.agendados.length, 'com IA', 'Cron e timers que chamam Claude ou Codex']],
  ['v3', 'Bot v3', (g) => [g.bot?.jobs?.criados_hoje ?? 0, 'trabalhos hoje', `${g.servico === 'active' ? 'ativo' : 'parado'}, ${g.bot?.jobs?.rodando ?? 0} rodando, ${g.bot?.jobs?.na_fila ?? 0} na fila`]],
  ['inemaccbot', 'inemaccbot', (g) => [g.bot?.aguardando_ok?.length ?? 0, 'esperando seu OK', `${g.servico === 'active' ? 'ativo' : 'parado'}, ${pl(g.bot?.fluxos_abertos?.length ?? 0, 'fluxo aberto', 'fluxos abertos')}`]],
  ['v2', 'Bot v2', (g) => [g.bot?.msgs_24h ?? 0, 'mensagens em 24 h', g.servico === 'active' ? 'ativo' : 'parado']],
  ['enginebridge', 'EngineBridge', (g) => { const ok = g.execucoes_24h.reduce((a: number, e: J) => a + e.ok, 0), er = g.execucoes_24h.reduce((a: number, e: J) => a + e.erro, 0); return [ok + er, 'execuções em 24 h', `${ok} certas, ${er} com erro`]; }],
  ['motores', 'Motores e níveis', (g) => [g.motores.reduce((a: number, m: J) => a + m.quarentena.length, 0), 'etapas em quarentena', `${g.motores.length} projetos chamam IA`]],
  ['creditos', 'Claude e Codex', (g) => [g.contas.length, 'contas', g.contas.map((c: J) => `${c.servico} ${c.conta}`).join(', ')]],
  ['apis', 'Outras APIs', (g) => [g.hoje.reduce((a: number, x: J) => a + x.chamadas, 0), 'chamadas hoje', g.hoje.map((x: J) => `${x.provedor}: ${x.chamadas}`).join(', ')]],
  ['escada', 'Minha escada', (g) => [`${Math.round(Number(g.parcela_ia))}%`, 'conduzido pela IA', g.missao?.titulo ? `Missão: ${g.missao.titulo}` : '']],
  ['maquina', 'Máquina', (g) => [`${Math.round(g.memoria.disponivel_gb)} GB`, 'memória livre', `Disco em ${g.disco.usado_pct}%, ${pl(g.gpu_oom.ultimas_24h, 'falha', 'falhas')} de memória da GPU em 24 h`]],
  ['temperatura', 'Temperatura', (g) => [g.agora_c == null ? '–' : `${g.agora_c} °C`, 'agora', `${g.pico ? `Pico de ${g.pico.c} °C em 24 h. ` : ''}${g.guarda.ativa === false ? 'Guarda de calor parada' : g.guarda.nivel ? 'Renders segurados pela guarda de calor' : 'Renders livres'}`]],
  ['vagas', 'Vagas', (g) => { const c = (g.classes ?? []).filter((x: J) => x.classe === 'gpu' || x.classe === 'render'); return [`${c.reduce((a: number, x: J) => a + x.ocupadas, 0)}/${c.reduce((a: number, x: J) => a + x.vagas, 0)}`, 'gpu e render', c.filter((x: J) => x.dono).map((x: J) => `${x.classe}: ${x.dono}`).join(', ')]; }],
  ['vps', 'VPS', (g) => [g.vps.length, 'acompanhadas', '']],
  ['sites', 'Sites', (g) => { const f = g.sites.filter((s: J) => !s.ok); if (!g.sites.length) return ['–', 'conferindo', '']; return [`${g.sites.length - f.length}/${g.sites.length}`, 'no ar', f.map((s: J) => s.url).join(', ')]; }],
  ['terminais', 'Terminais', (g) => [g.vivos.length, 'abertos', pl(g.interrompidos.length, 'interrompido', 'interrompidos')]],
  ['vigias', 'Vigias', (g) => { const r = g.vigias.filter((v: J) => !(v.ok && v.ligado)); return [`${g.vigias.length - r.length}/${g.vigias.length}`, 'vigias ok', r.map((v: J) => v.nome).join(', ')]; }],
  ['portal', 'Portal', (g) => [g.visitas_24h?.visitas ?? 0, 'visitas em 24 h', `${g.visitas_7d?.visitas ?? 0} em 7 dias`]],
  ['inemapro', 'INEMA.PRO', (g) => [g.acessos_7d?.pessoas ?? 0, 'pessoas em 7 dias', pl(g.pedidos_abertos ?? 0, 'pedido aberto', 'pedidos abertos')]],
  ['pay', 'Pay e bancos', (g, t) => { const a = t.alertas.filter((x: J) => x.grupo === 'pay'); return [a.length, a.length === 1 ? 'aviso' : 'avisos', a.length ? a.map((x: J) => x.texto).join('. ') : payResumo(g.robos)]; }],
  ['relatorios', 'Relatórios da manhã', (g) => { const f = g.relatorios.filter((r: J) => !r.chegou); return [`${g.relatorios.length - f.length}/${g.relatorios.length}`, 'chegaram hoje', f.length ? `Falta: ${f.map((r: J) => r.rotulo).join(', ')}` : '']; }],
  ['zelador', 'Zelador', (g) => [g.pendentes, 'sem decisão', `${g.decididos} de ${g.total} decididas nesta semana`]],
  ['pendencias', 'Pendências', (g) => [g.abertas, 'abertas', `${g.novas_7d} novas em 7 dias`]],
];

/** Uma frase por robô de pagamento; sem número lido, diz "sem leitura" (Nei, 01/01/2027: aviso de renovação no Jarvis e na Central). */
function payResumo(robos: J[] = []): string {
  return robos.map((r) => `${r.nome}: ${r.pix_7d == null ? 'sem leitura' : `${r.pix_7d} ${r.rotulo} em 7 dias`}`).join('. ');
}

export function sistemasCentral(p: Painel): SisCentral[] {
  const gr = p.grupos as unknown as Record<string, { ok: boolean; erro?: string; dados: J | null }>, al = p.alertas as unknown as J[];
  return NOMES.map(([id, nome, f]) => {
    const g = gr[id];
    if (!g?.ok || !g.dados) return { id, nome, estado: 'semdados', n: ['–', 'sem leitura'], frase: g?.erro ?? 'fonte ausente' };
    let n: [string | number, string] = ['–', ''], frase = '';
    try { const r = f(g.dados, { alertas: al }); n = [r[0], r[1]]; frase = r[2]; } catch { frase = 'não consegui ler'; }
    const meus = al.filter((a) => a.grupo === id && a.quadro !== false);
    let estado: SisCentral['estado'] = meus.some((a) => a.nivel === 'erro') ? 'erro' : meus.length ? 'aviso' : 'ok';
    if (id === 'producao' && g.dados.falhas?.length) estado = 'erro';
    if (estado === 'ok' && id === 'vagas' && (g.dados.classes ?? []).some((c: J) => c.ocupadas)) estado = 'rodando';
    if ((id === 'x3' && !g.dados.canais.length) || (id === 'metricool' && !g.dados.marcas.length && !g.dados.sem_marca.length)) estado = 'semdados';
    if ((id === 'x4v' && !g.dados.maquinas.length) || (id === 'x4' && !g.dados.no_ar)) { estado = 'semdados'; n = ['–', 'sem leitura']; frase = 'O painel não respondeu'; }
    if (estado === 'ok' && id === 'x4v' && g.dados.maquinas.some((m: J) => !m.liberada)) estado = 'aviso';
    if (estado === 'ok' && id === 'temperatura') estado = g.dados.estado;
    return { id, nome, estado, n, frase };
  });
}

export async function montarCentral(d: DepsPainel, p: Painel) {
  const dados = (n: string): J => ((p.grupos as unknown as Record<string, { dados?: J | null }>)[n]?.dados ?? {});
  const e = dados('enginebridge'), cr = dados('creditos'), pr = dados('producao'), ag: J[] = dados('agendados').agendados ?? [], mo: J[] = dados('motores').motores ?? [], itens: J[] = dados('esperando').itens ?? [];
  const v = env(lerTexto(join(d.caminhos.home, '.config/inema/modelos.env')));
  const cxNome = (c: string | null) => (c === 'tec' ? 'inematec' : c);  // o login do Codex diz inematec; o motor-troca, tec
  const pasta = (arq: string) => (arq ?? '').replace(/^~\/projetos\//, '').split('/')[0];
  const q: Record<string, unknown[]> = {};
  for (const m of mo) for (const x of m.quarentena) q[`${m.projeto}/${x.etapa}`] = [x.limpas, x.precisa, x.de, x.para];
  // Última resposta certa e erros seguidos de cada motor, nas últimas 24 h.
  const motores: Record<string, { ultimo_ok: number | null; erros_depois: number; erros: Record<string, number> }> = {};
  for (const x of (await execucoesRecentes(d).catch(() => [])).filter((y) => y.t >= d.agora() - 86400)) {
    const s = (motores[x.motor] ??= { ultimo_ok: null, erros_depois: 0, erros: {} });
    if (x.status === 'ok') { s.ultimo_ok = x.t; s.erros_depois = 0; } else { s.erros_depois++; s.erros[x.etapa] = (s.erros[x.etapa] ?? 0) + 1; }
  }
  const conhecidos = new Set<string>([...ag, ...((e.servicos ?? []) as J[])].map((a) => a.arquivo).filter(Boolean));
  return {
    em: p.gerado_em, versao: p.versao, ok: !!e.niveis && !!e.servicos?.length && ag.length > 0,  // sem o motor-troca a leitura é parcial: a tela guarda a anterior
    contas: ((cr.contas ?? []) as J[]).map((c) => ({ plat: String(c.servico).toLowerCase(), conta: c.conta, ativa: !!c.padrao, parada: !!c.parada, limites: c.limites, idade_s: c.idade_s, trocavel: c.trocavel !== false })),
    ativa: { claude: e.conta_claude ?? 'nei', codex: cxNome(e.conta_codex) },
    padrao: { claude: { modelo: e.padrao_claude?.id ?? e.padrao_claude?.modelo ?? null, esforco: e.padrao_claude?.esforco ?? null }, codex: e.padrao_codex },
    niveis: e.niveis ?? [], modelos: { claude: e.modelos_claude ?? [], codex: e.modelos_codex ?? [] }, modelo_imagem: e.modelo_imagem,
    papeis: { traducao: e.traducao, critico: e.critico, revisor: e.revisor }, critico_reserva: v.INEMA_CRITICO_RESERVA ?? '',
    destinos: e.destinos ?? [], recursos: e.recursos ?? [], usos_imagem: e.usos_imagem ?? { motores: [], usos: [] },
    voz: { atual: [v.INEMA_VOZ_MOTOR, v.INEMA_VOZ_MODELO].filter(Boolean).join(':'), reserva: v.INEMA_VOZ_RESERVA ?? '', opcoes: VOZES }, som: v.INEMA_SOM_MOTOR ?? '',
    servicos: e.servicos ?? [],
    sistemas: ag.map((a) => ({ id: a.id, nome: a.nome, etapas: (a.etapas as J[]).map((x) => ({ etapa: x.etapa, motor: x.motor, modelo: x.modelo, esforco: x.esforco, nivel: x.nivel ?? null, esforco_proprio: !!x.esforco_proprio, ajuste: x.ajuste ?? null, motivo: x.motivo ?? null, contas_fixas: Object.fromEntries(Object.entries((x.contas_fixas ?? {}) as Record<string, string>).map(([m, c]) => [m, cxNome(c)])), contas_sem: ((x.contas_sem ?? []) as string[]).map(cxNome), q: q[`${pasta(a.arquivo)}/${x.etapa}`] ?? null })) })),
    fora: foraDoExb(d, conhecidos, new Set(mo.filter((m) => m.execucoes_7d).map((m) => m.projeto))),
    pools: e.pools ?? [], exec24: e.execucoes_24h ?? [], exec7: e.execucoes_7d ?? [], dias: e.por_dia_7d ?? [], proj7: e.projetos_7d ?? [], proj24: e.projetos_24h ?? [], mudou: e.modelos_mudou_em ?? null, motores,
    hoje: ((pr.hoje ?? []) as J[]).map((h) => ({ unidade: h.unidade, inicio: h.inicio, fim: h.fim, resultado: h.resultado, motivo: h.motivo, interrompida: h.interrompida })),
    falhas: ((pr.falhas ?? []) as J[]).map((h) => ({ unidade: h.unidade, fim: h.fim, motivo: h.motivo ?? '' })),
    presas: ((pr.presas ?? []) as J[]).map((h) => ({ unidade: h.unidade, inicio: h.inicio })), timers: pr.timers ?? [],
    filas: ((dados('publicacao').filas ?? []) as J[]).map((f) => ({ nome: f.nome, total: f.total, por_estado: f.por_estado })), ultimos: ((dados('publicacao').ultimos ?? []) as J[]).map((u) => ({ quando: u.quando, canal: u.canal, titulo: u.titulo, url: u.url })),
    quarentenas: mo.flatMap((m) => (m.quarentena as J[]).map((x) => ({ projeto: m.projeto, etapa: x.etapa, de: x.de, para: x.para, desde: x.desde, limpas: x.limpas, precisa: x.precisa }))),
    esperando: montarItens(d, itens, dados('terminais').vivos ?? []), sem_leitura: gruposSemLeitura(d, p.grupos as unknown as Parameters<typeof gruposSemLeitura>[1]), marcas_ok: lerMarcas(d.caminhos.marcasEsperando) !== null, avisos: cr.avisos ?? [],
    pendencias: dados('pendencias').abertas ?? 0, interrompidos: (dados('terminais').interrompidos ?? []).length, vivos: (dados('terminais').vivos ?? []).length,
    maquina: dados('maquina').memoria ? dados('maquina') : null, temperatura: dados('temperatura').limites ? dados('temperatura') : null, vagas: dados('vagas').classes ?? [], publicados: dados('publicacao').hoje ?? 0,
    quarentena: mo.reduce((a, m) => a + m.quarentena.length, 0), quar_sis: mo.filter((m) => m.quarentena.length).length, alertas: p.alertas.length, sis: sistemasCentral(p),
    limites: lerLimites(d),
    x3: dados('x3').canais ?? [], x3fila: dados('x3').fila ?? null, pay: dados('pay').robos ?? [], marcas: dados('metricool').marcas ?? [], ligacoes: dados('metricool').ligacoes ?? null, x4v: ((v4) => ({ ...v4, maquinas: (v4.maquinas ?? []).map((m: J) => ({ ...m, frase: fraseX4v(m as never) })) }))(dados('x4v')), x4: dados('x4'),
    rodando: await coletarRodando(d, p).catch(() => null),
  };
}
