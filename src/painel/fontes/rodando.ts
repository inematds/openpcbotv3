// Tela Rodando da Central (Nei, 26/12/2026: "saber o que temos de vigias ou de sistemas rodando, com ou sem os terminais
// abertos"). Junta trabalhos soltos do systemd, timers em execução, chamadas de IA, trabalhos do vigia `continua` e
// terminais. Só leitura: não chama modelo, não abre nem encerra nada.
import { readlinkSync } from 'node:fs';
import { join } from 'node:path';

import type { Painel } from '../agregador.js';
import type { DepsPainel } from '../tipos.js';
import { corta, lerJson, lerTexto, paraEpoch } from '../util.js';

type J = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export interface Unid { nome: string; descricao: string; estado: string; solta: boolean; minha: boolean; tipo: string; desde: number | null }

/** Blocos do `systemctl show` (um por unidade, separados por linha vazia). */
export function lerShow(txt: string, home: string): Unid[] {
  return txt.split(/\n\s*\n/).map((b) => {
    const o: Record<string, string> = {};
    for (const l of b.split('\n')) { const i = l.indexOf('='); if (i > 0) o[l.slice(0, i)] = l.slice(i + 1); }
    const t = /^@(\d+)$/.exec(o.ExecMainStartTimestamp ?? '');
    return { nome: (o.Id ?? '').replace(/\.service$/, ''), descricao: o.Description ?? '', estado: o.ActiveState ?? '', solta: o.Transient === 'yes', minha: o.Transient === 'yes' || (o.FragmentPath ?? '').startsWith(home + '/'), tipo: o.Type ?? '', desde: t ? Number(t[1]) : null };
  }).filter((u) => u.nome);
}

/** Pasta do trabalho dentro de ~/projetos ("output/x" conta com o segundo nível). */
export function projetoDoCaminho(txt: string, raiz: string): string {
  const i = txt.lastIndexOf(raiz + '/');
  if (i < 0) return '';
  const p = txt.slice(i + raiz.length + 1).split(/[\s"']/)[0].split('/').filter(Boolean);
  return (p[0] === 'output' ? p.slice(0, 2) : p.slice(0, 1)).join('/');
}

const TIPO: [RegExp, string][] = [[/^continua-/, 'Sessão aberta pelo vigia'], [/^baixa-/, 'Baixando vídeo'], [/^render-/, 'Render'], [/-cadeia$/, 'Sequência de vídeos'], [/^lote-/, 'Lote']];

/** Linhas do `ps -eo pid=,etimes=,args=` que são chamadas automáticas do Claude (-p) ou do Codex (exec). */
export function lerIAs(ps: string): { pid: number; seg: number; motor: 'claude' | 'codex'; modelo: string }[] {
  const out: { pid: number; seg: number; motor: 'claude' | 'codex'; modelo: string }[] = [];
  for (const l of ps.split('\n')) {
    const m = /^\s*(\d+)\s+(\d+)\s+(\S+)(.*)$/.exec(l);
    if (!m) continue;
    const bin = m[3].split('/').pop(), resto = m[4];
    const motor = bin === 'claude' && /^\s(?:.*?\s)?(-p|--print)(\s|$)/.test(resto.slice(0, 400)) ? 'claude' : bin === 'codex' && /^\s+exec(\s|$)/.test(resto) ? 'codex' : null;
    if (motor) out.push({ pid: Number(m[1]), seg: Number(m[2]), motor, modelo: /\s(?:--model|-m)[\s=](\S+)/.exec(resto)?.[1] ?? '' });
  }
  return out;
}

/** O que o trabalho espera, pelo título do bilhete. */
export function esperaDe(titulo: string, id: string): string {
  if (/^embed\b/i.test(titulo) || /-embed/.test(id)) return 'O vídeo sair, para ligar ao guia e ao portal';
  if (/^v[íi]deos do guia/i.test(titulo)) return 'A vez na fila dos vídeos de guia';
  if (/fase ?\d|avatar pronto/i.test(titulo) || /-(f2|fase2)$/.test(id)) return 'O avatar ficar pronto, para montar o vídeo';
  return 'Outros';
}

export async function coletarRodando(d: DepsPainel, p: Painel) {
  const agora = d.agora(), raiz = d.caminhos.raizProjetos;
  const g = (n: string): J => ((p.grupos as unknown as Record<string, { dados?: J | null }>)[n]?.dados ?? {});
  const un = await d.cache.obter('rodando:unidades', 20_000, async () => {
    const r = await d.exec('systemctl', ['--user', 'show', '*.service', '--timestamp=unix', '-p', 'Id,Description,ActiveState,Transient,Type,FragmentPath,ExecMainStartTimestamp'], 5000);
    return lerShow(r.stdout, d.caminhos.home);
  });
  const ias = await d.cache.obter('rodando:ias', 20_000, async () => {
    const r = await d.exec('ps', ['-eo', 'pid=,etimes=,args='], 4000);
    return lerIAs(r.stdout).map((x) => { let cwd = ''; try { cwd = readlinkSync(`/proc/${x.pid}/cwd`); } catch { /* já terminou */ } return { motor: x.motor, modelo: x.modelo, desde: agora - x.seg, projeto: projetoDoCaminho(cwd, raiz) }; });
  });
  const minhas = un.filter((u) => u.minha);
  const vivo = (u: Unid) => u.estado === 'active' || u.estado === 'activating';

  // Vigia `continua`: o título vem da 1ª linha do bilhete (mudou pouco: cache de 10 min).
  const est = lerJson<Record<string, J>>(d.caminhos.continua);
  const titulos = await d.cache.obter('rodando:titulos', 600_000, async () => {
    const o: Record<string, string> = {};
    for (const [id, v] of Object.entries(est ?? {})) {
      if (v?.estado !== 'esperando' && v?.estado !== 'rodando') continue;
      o[id] = corta((lerTexto(join(String(v.pasta ?? ''), 'CONTINUAR.md')) ?? '').split('\n')[0].replace(/^#+\s*/, '').replace(/^CONTINUAR(?:\s*\(\w+\)|\s+\d+\/\d+)?\s*[:—-]\s*/i, ''), 140);
    }
    return o;
  });
  const trabalho = (u: Unid) => ({ nome: u.nome, tipo: TIPO.find(([re]) => re.test(u.nome))?.[1] ?? (u.solta ? 'Trabalho solto' : 'Rotina de horário'), desde: u.desde, detalhe: titulos[u.nome.replace(/^continua-/, '')] && u.nome.startsWith('continua-') ? titulos[u.nome.slice(9)] : u.descricao.startsWith('/') ? projetoDoCaminho(u.descricao, raiz) : corta(u.descricao, 120) });
  const grupos = new Map<string, J[]>(), sessoes: J[] = [], ruins: J[] = [];
  for (const [id, v] of Object.entries(est ?? {})) {
    if (!v || typeof v !== 'object') continue;
    const desde = paraEpoch(v.desde), fim = paraEpoch(v.fim), titulo = titulos[id] || id;
    if (v.estado === 'esperando') {
      const k = esperaDe(titulo, id), teto = typeof v.teto_h === 'number' ? v.teto_h : null;
      const nota = Number(v.nao_antes) > agora ? 'parado por falta de cota' : v.guardado_em ? 'guardado até liberar' : teto !== null && desde !== null && agora - desde > teto * 3600 ? 'passou do prazo' : null;
      grupos.set(k, [...(grupos.get(k) ?? []), { id, titulo, desde, nota }]);
    } else if (v.estado === 'rodando') sessoes.push({ id, titulo, desde: paraEpoch(v.inicio) ?? desde });
    else if ((v.estado === 'falhou' || v.estado === 'parado') && fim !== null && agora - fim < 86400) ruins.push({ nome: id, quando: fim, motivo: corta(String(v.resultado ?? ''), 220), origem: 'vigia' });
  }
  const term = (t: J) => ({ nome: t.retrato?.nome || t.projeto, projeto: t.projeto, modelo: t.retrato?.modelo ?? null, desde: t.inicio ?? null, visto: t.retrato?.em ?? null });
  const vivos: J[] = g('terminais').vivos ?? [], inter: J[] = g('terminais').interrompidos ?? [];
  const nosAbertos = new Set(vivos.map(term).map((t) => `${t.nome}|${t.projeto}`));  // conversa retomada: o registro antigo não conta como fechada
  const recentes = inter.map(term).filter((t) => !nosAbertos.has(`${t.nome}|${t.projeto}`) && agora - (t.visto ?? t.desde ?? 0) < 7 * 86400).sort((a, b) => (b.visto ?? b.desde ?? 0) - (a.visto ?? a.desde ?? 0));
  const v3 = g('v3').bot?.jobs ?? {}, acc = g('inemaccbot').bot ?? {};
  return {
    lido: un.length > 0 && est !== null,
    trabalhos: minhas.filter((u) => vivo(u) && (u.solta || u.estado === 'activating') && !/^(motor-troca-|ver-)/.test(u.nome)).map(trabalho).sort((a, b) => (b.desde ?? 0) - (a.desde ?? 0)),
    ias, sessoes,
    bots: { v3: { rodando: v3.rodando ?? 0, fila: v3.na_fila ?? 0 }, inemaccbot: { fluxos: (acc.fluxos_abertos ?? []).length, ok: (acc.aguardando_ok ?? []).length } },
    esperando: [...grupos].map(([espera, itens]) => ({ espera, itens: itens.sort((a, b) => (a.desde ?? 0) - (b.desde ?? 0)) })).sort((a, b) => Number(a.espera === 'Outros') - Number(b.espera === 'Outros') || b.itens.length - a.itens.length),
    abertos: vivos.map(term).sort((a, b) => (b.visto ?? b.desde ?? 0) - (a.visto ?? a.desde ?? 0)), fechados: recentes.slice(0, 20), fechados_total: inter.length,
    ruins: [...minhas.filter((u) => u.estado === 'failed').map((u) => ({ nome: u.nome, quando: u.desde, motivo: u.descricao.startsWith('/') ? projetoDoCaminho(u.descricao, raiz) : corta(u.descricao, 160), origem: 'serviço' })), ...ruins].sort((a, b) => (b.quando ?? 0) - (a.quando ?? 0)),
    ligados: minhas.filter((u) => !u.solta && u.estado === 'active' && u.tipo !== 'oneshot').map((u) => ({ nome: u.nome, descricao: corta(u.descricao, 110) })).sort((a, b) => a.nome.localeCompare(b.nome)),
  };
}
