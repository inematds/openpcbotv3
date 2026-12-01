// Relatórios da manhã, zelador (pauta semanal para aprovação) e vigias (Nei, 01/12/2026).
// Só lê: arquivos de relatório, a pauta do zelador e o estado das unidades do systemd.
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

import type { DepsPainel } from '../tipos.js';
import { lerJson, lerTexto } from '../util.js';

/** AAAA-MM-DD no fuso do Nei. */
export function diaSP(t: number): string {
  return new Date(t * 1000).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

// "Tue 2026-12-01 10:30:00 -03" → epoch s.
export function epochSystemd(v: string | undefined): number | null {
  if (!v) return null;
  if (/^@\d+$/.test(v)) return Number(v.slice(1));
  const m = v.match(/(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) ([+-]\d{2})(\d{2})?/);
  if (!m) return null;
  const t = Date.parse(`${m[1]}T${m[2]}${m[3]}:${m[4] ?? '00'}`);
  return Number.isFinite(t) ? Math.round(t / 1000) : null;
}

export interface Unidade { nome: string; ligado: boolean; rodando: boolean; resultado: string | null; codigo: number | null; inicio: number | null; fim: number | null; proxima: number | null; ultima: number | null }

/** Estado de cada par timer/serviço, numa chamada só ao systemctl. */
export async function lerUnidades(d: DepsPainel, nomes: string[]): Promise<Unidade[]> {
  if (!nomes.length) return [];
  const args = ['--user', 'show', '--timestamp=unix', '-p', 'Id,ActiveState,UnitFileState,Result,ExecMainStatus,ExecMainStartTimestamp,ExecMainExitTimestamp,LastTriggerUSec,NextElapseUSecRealtime',
    ...nomes.flatMap((n) => [`${n}.service`, `${n}.timer`])];
  const r = await d.exec('systemctl', args, 4000);
  // Sem systemctl (teste, outra máquina): unidades vazias; nada vira alerta.
  const blocos = new Map<string, Record<string, string>>();
  for (const b of r.stdout.split(/\n\s*\n/)) {
    const o: Record<string, string> = {};
    for (const l of b.split('\n')) { const i = l.indexOf('='); if (i > 0) o[l.slice(0, i)] = l.slice(i + 1); }
    if (o.Id) blocos.set(o.Id, o);
  }
  return nomes.map((nome) => {
    const s = blocos.get(`${nome}.service`) ?? {}, t = blocos.get(`${nome}.timer`) ?? {};
    const cod = s.ExecMainStatus != null && s.ExecMainStatus !== '' ? Number(s.ExecMainStatus) : null;
    return {
      nome, ligado: t.UnitFileState === 'enabled' || t.ActiveState === 'active', rodando: s.ActiveState === 'activating' || s.ActiveState === 'active',
      resultado: s.Result ?? null, codigo: Number.isFinite(cod) ? cod : null,
      inicio: epochSystemd(s.ExecMainStartTimestamp), fim: epochSystemd(s.ExecMainExitTimestamp),
      proxima: epochSystemd(t.NextElapseUSecRealtime), ultima: epochSystemd(t.LastTriggerUSec),
    };
  });
}

const ok = (u: Unidade | undefined) => !!u && (u.resultado === 'success' || u.resultado === null) && (u.codigo === 0 || u.codigo === null);

/** Relatórios que chegam de manhã: críticos 07:00, madrugada do zelador 04:20 e vistoria do dia 08:00. */
export async function coletarRelatorios(d: DepsPainel) {
  const agora = d.agora(), hoje = diaSP(agora), h = d.caminhos.home, ausentes: string[] = [];
  const meiaNoite = Date.parse(hoje + 'T00:00:00-03:00') / 1000;
  const un = await d.cache.obter('rotinas:relatorios', 60_000, () => lerUnidades(d, ['relatorio-criticos', 'zelador-noite', 'continua-vistoria-dia']));
  const por = (n: string) => un.find((u) => u.nome === n);
  const arq = (p: string) => (existsSync(p) ? p : null);
  const crit = arq(join(h, '.local/share/explicavideos/relatorios', `${hoje}.md`));
  const noiteJ = lerJson<{ grave?: string[]; atencao?: string[] }>(join(h, '.local/share/zelador/noite', `${hoje}.json`));
  if (!existsSync(join(h, '.local/share/explicavideos/relatorios'))) ausentes.push('relatórios dos críticos');
  // Primeira linha útil do relatório dos críticos: quantos vídeos entraram.
  const critTxt = crit ? (lerTexto(crit) ?? '') : '';
  const videos = (critTxt.match(/^\s*\d+\)/gm) ?? []).length;
  const item = (nome: string, rotulo: string, hora: string, chegou: boolean, resumo: string, onde: string) => {
    const u = por(nome);
    return { nome, rotulo, hora, chegou, resumo, onde, falhou: !!u && !u.rodando && !ok(u), rodando: !!u?.rodando, ultima: u?.fim ?? u?.ultima ?? null, proxima: u?.proxima ?? null, existe: !!u && (u.ligado || u.ultima != null) };
  };
  const lista = [
    item('zelador-noite', 'Madrugada do zelador', '04:20', !!noiteJ, noiteJ ? `${(noiteJ.grave ?? []).length} grave(s), ${(noiteJ.atencao ?? []).length} de atenção` : 'ainda não chegou hoje', `~/.local/share/zelador/noite/${hoje}.md`),
    item('relatorio-criticos', 'Relatório dos críticos (vídeos com notas)', '07:00', !!crit, crit ? `${videos} vídeo(s) com notas de chamada, conteúdo e fecho` : 'ainda não chegou hoje', `~/.local/share/explicavideos/relatorios/${hoje}.md`),
    item('continua-vistoria-dia', 'Vistoria do dia (vigias e bots)', '08:00', (por('continua-vistoria-dia')?.fim ?? 0) >= meiaNoite && ok(por('continua-vistoria-dia')), (por('continua-vistoria-dia')?.fim ?? 0) >= meiaNoite ? 'enviada no v3' : 'ainda não saiu hoje', 'v3'),
  ];
  return { dados: { hoje, relatorios: lista }, ausentes };
}

/** Pauta semanal do zelador (proposta para aprovar) + o que ficou sem decisão. */
export async function coletarZelador(d: DepsPainel) {
  const h = d.caminhos.home, dados = join(h, '.local/share/zelador'), ausentes: string[] = [];
  let pautas: string[] = [];
  try { pautas = readdirSync(join(dados, 'pautas')).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort(); } catch { ausentes.push('pautas do zelador'); }
  const ult = pautas.at(-1);
  const p = ult ? await d.cache.obter(`zelador:pauta:${ult}:${statSync(join(dados, 'pautas', ult)).mtimeMs}`, 600_000, () => lerJson<{ semana?: string; gerada?: string; itens?: { id: string; prioridade?: string; fonte?: string }[]; resumo?: string | { texto?: string } }>(join(dados, 'pautas', ult))) : null;
  const dec = lerJson<Record<string, { decisao?: string }>>(join(dados, 'decisoes.json')) ?? {};
  const itens = p?.itens ?? [];
  const decididos = itens.filter((i) => dec[i.id]?.decisao).length;
  const porPrio: Record<string, number> = {};
  for (const i of itens) if (!dec[i.id]?.decisao) porPrio[i.prioridade || 'sem'] = (porPrio[i.prioridade || 'sem'] ?? 0) + 1;
  const toml = lerTexto(join(h, '.config/zelador/zelador.toml')) ?? '';
  const secao = toml.split(/^\[painel\]\s*$/m)[1]?.split(/^\[[^\]]+\]\s*$/m)[0] ?? '';
  const link = secao.match(/^link\s*=\s*"([^"]+)"/m)?.[1] || 'http://127.0.0.1:8810/';
  const un = await d.cache.obter('rotinas:zelador', 60_000, () => lerUnidades(d, ['zelador-pauta', 'zelador-noite']));
  const pauta = un.find((u) => u.nome === 'zelador-pauta');
  return { dados: { semana: p?.semana ?? null, gerada: p?.gerada ?? null, total: itens.length, decididos, pendentes: itens.length - decididos, por_prioridade: porPrio, resumo: (typeof p?.resumo === 'string' ? p.resumo : p?.resumo?.texto ?? '').slice(0, 600), link: /^https?:\/\//.test(link) ? link : null, proxima_pauta: pauta?.proxima ?? null, servicos: un }, ausentes };
}

/** Vigias: toda unidade com timer cujo nome tem "vigia" ou "continua". */
export async function coletarVigias(d: DepsPainel) {
  const nomes = await d.cache.obter('rotinas:vigias:nomes', 600_000, async () => {
    const r = await d.exec('systemctl', ['--user', 'list-timers', '--all', '--no-pager', '--output=json'], 4000);
    try { return (JSON.parse(r.stdout) as { unit?: string }[]).map((t) => String(t.unit ?? '').replace(/\.timer$/, '')).filter((n) => /vigia|continua/.test(n)).sort(); } catch { return []; }
  });
  const un = await d.cache.obter('rotinas:vigias', 60_000, () => lerUnidades(d, nomes));
  return { dados: { vigias: un.map((u) => ({ ...u, ok: ok(u) })) }, ausentes: nomes.length ? [] : ['timers dos vigias'] };
}
