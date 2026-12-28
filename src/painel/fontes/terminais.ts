// Terminais: sessões vivas do Claude Code e as interrompidas, pelo comando
// `terminais --json` (do hub wifi). Mais as pendências do topo do hub.
import type { DepsPainel } from '../tipos.js';
import { corta, lerTexto, paraEpoch } from '../util.js';
import { assumirLigado, paneDaSessao, panesTmux } from './assumir.js';
import { detalharSessoes, type InfoSessao } from './sessoes.js';

export interface Terminal { session_id: string; pid: number | null; cwd: string; projeto: string; inicio: number | null; tipo: string; tty: string | null }

export function lerTerminais(saida: string): Terminal[] | null {
  let j: unknown;
  try { j = JSON.parse(saida); } catch { return null; }
  const lista = Array.isArray(j) ? j : (j && typeof j === 'object' ? ((j as { sessoes?: unknown[] }).sessoes ?? (j as { terminais?: unknown[] }).terminais ?? (j as { interrompidos?: unknown[] }).interrompidos) : null);
  if (!Array.isArray(lista)) return null;
  return (lista as Record<string, unknown>[]).filter((t) => t && typeof t === 'object').map((t) => {
    const cwd = String(t.cwd ?? '');
    return {
      session_id: String(t.session_id ?? t.sessao ?? t.id ?? ''),
      pid: typeof t.pid === 'number' ? t.pid : null,
      cwd, projeto: String(t.projeto ?? (cwd.split('/').filter(Boolean).pop() || '?')),
      inicio: paraEpoch(t.inicio ?? t.desde ?? t.started_at), tipo: String(t.tipo ?? 'terminal'), tty: typeof t.tty === 'string' ? t.tty : null,
    };
  });
}

export async function coletarTerminais(d: DepsPainel) {
  const ausentes: string[] = [];
  const vivos = await d.cache.obter('term:vivos', 20_000, async () => {
    const r = await d.exec(d.caminhos.scriptTerminais, ['--json'], 5000);
    return r.stdout.trim() ? lerTerminais(r.stdout) : null;
  });
  const interrompidos = await d.cache.obter('term:interr', 60_000, async () => {
    const r = await d.exec(d.caminhos.scriptTerminais, ['--interrompidos', '--json'], 5000);
    return r.stdout.trim() ? lerTerminais(r.stdout) : null;
  });
  const info: Record<string, InfoSessao> = await d.cache.obter('term:info', 20_000, async () => ({
    ...(await detalharSessoes(d, vivos ?? [], true)),
    ...(await detalharSessoes(d, interrompidos ?? [], false)),
  }));
  const panes = await d.cache.obter('term:panes', 5_000, () => panesTmux(d));
  const junta = (t: Terminal) => ({ ...t, ...(info[t.session_id] ?? {}), tmux: paneDaSessao(t.pid, panes) });
  if (vivos === null) ausentes.push('terminais');
  if (interrompidos === null) ausentes.push('terminais interrompidos');
  return { dados: { assumir: assumirLigado(), vivos: (vivos ?? []).map(junta), interrompidos: (interrompidos ?? []).map((t) => ({ ...t, ...(info[t.session_id] ?? {}), tmux: null })), miniatura: null as string | null }, ausentes };
}

/** Itens do topo de pendencias.md: cada `- **título**` ou `### título` antes de "## Resolvidas". */
export function lerPendencias(texto: string | null, max = 8): { titulo: string }[] | null {
  return pendenciasComTexto(texto, max)?.map((p) => ({ titulo: p.titulo })) ?? null;
}

/** As mesmas, com o texto inteiro da anotação (a linha e as que vêm abaixo dela, até a próxima). */
export function pendenciasComTexto(texto: string | null, max = 1000): { id: string; titulo: string; texto: string }[] | null {
  if (texto === null) return null;
  const out: { id: string; titulo: string; texto: string }[] = [], vistos = new Map<string, number>();
  let aberta = false;
  for (const l of texto.split('\n')) {
    if (/^##\s+Resolvidas/i.test(l)) break;
    // Formatos do hub: "- [ ] **título**" (novo), "- **título**" (antigo) e "### título". Riscado (~~) ou [x] = resolvida.
    let m = /^- (?:\[ \] )?\*\*(.+?)\*\*/.exec(l);
    if (!m) m = /^###\s+(.+)/.exec(l);
    // Item resolvido ou título de seção fecha a anotação anterior, sem abrir outra.
    if (!m) { if (/^(- (\[x\]|~~)|#)/i.test(l)) aberta = false; else if (aberta) out[out.length - 1].texto += '\n' + l; continue; }
    if (out.length >= max) break;
    // "07/11/2026 — assunto" vira "07/11 · assunto" (o ano come espaço na TV).
    const t = m[1].replace(/\*\*/g, '').trim().replace(/^(\d{2}\/\d{2})\/\d{4}\s*[—·-]\s*/, '$1 · ');
    // `id` = título inteiro, com o ano; repetido ganha número. O `titulo` é só para mostrar.
    const cheio = m[1].replace(/\*\*/g, '').trim().slice(0, 360), vez = (vistos.get(cheio) ?? 0) + 1;
    vistos.set(cheio, vez);
    out.push({ id: vez > 1 ? `${cheio} (${vez})` : cheio, titulo: corta(t, 140), texto: l.replace(/^(?:- (?:\[ \] )?|### )/, '') });
    aberta = true;
  }
  return out;
}

export function coletarPendencias(d: DepsPainel) {
  return lerPendencias(lerTexto(d.caminhos.pendencias));
}

/** Card Pendências (Nei, 01/12: "quero um card de pendências, número"): todas as abertas do hub. */
export function coletarCardPendencias(d: DepsPainel) {
  const l = lerPendencias(lerTexto(d.caminhos.pendencias), 1000);
  if (l === null) return { dados: { abertas: 0, novas_7d: 0, itens: [] as { titulo: string }[] }, ausentes: ['pendencias.md'] };
  const agora = d.agora(), ano = new Date(agora * 1000).getFullYear();
  const novas = l.filter((p) => {
    const m = /^(\d{2})\/(\d{2})/.exec(p.titulo.replace(/^\D*?(?=\d{2}\/\d{2})/, ''));
    if (!m) return false;
    const t = Date.parse(`${ano}-${m[2]}-${m[1]}T12:00:00-03:00`) / 1000;
    return t <= agora + 86400 && agora - t <= 7 * 86400;
  }).length;
  return { dados: { abertas: l.length, novas_7d: novas, itens: l.slice(0, 40) }, ausentes: [] };
}
