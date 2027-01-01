// Ligações do Metricool (Nei, 01/01/2027: "no jarvis e no central coloque o número de ligações do metricool também"):
// quantas redes estão conectadas em cada marca. A lista vem da conferência de conta que a coleta do verdade-das-redes já
// faz no Metricool todo dia às 06:30; o painel só lê o arquivo. As fichas do x3 não servem de conta: não têm o que ele não usa.
import { statSync } from 'node:fs';
import { join } from 'node:path';

import type { DepsPainel } from '../tipos.js';
import { lerJson } from '../util.js';
import type { MarcaX3 } from './x3.js';

/** A coleta é diária; passou de um dia e meio, o número é velho. */
const FRESCA_S = 36 * 3600;
const NOMES: Record<string, string> = { tiktok: 'TikTok', instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', youtube: 'YouTube', threads: 'Threads', pinterest: 'Pinterest', twitter: 'X', bluesky: 'Bluesky' };
const nome = (r: string) => NOMES[r] ?? r;

export interface LigacoesMarca { marca: string; n: number; sem_uso: string[]; faltam: string[] }
export interface Ligacoes { total: number; lido_em: number; fresca: boolean; por_rede: { rede: string; n: number }[]; marcas: LigacoesMarca[] }

/** null = não deu para ler (não é zero). `marcas` são as das fichas do x3, para dizer o que ele não usa e o que espera e não está ligado. */
export function lerLigacoes(d: DepsPainel, marcas: MarcaX3[]): Ligacoes | null {
  const arq = join(d.caminhos.raizProjetos, 'verdade-das-redes', 'dados', 'metricool', 'marcas.json');
  const j = lerJson<{ ok?: boolean; marcas?: { label?: unknown; redes?: unknown }[] }>(arq);
  if (!j || j.ok !== true || !Array.isArray(j.marcas) || !j.marcas.length) return null;
  let lido: number;
  try { lido = Math.floor(statSync(arq).mtimeMs / 1000); } catch { return null; }
  const conta = new Map<string, number>(), out: LigacoesMarca[] = [];
  for (const m of j.marcas) {
    if (!m || typeof m.label !== 'string' || !Array.isArray(m.redes)) return null;  // formato mudou: melhor "sem leitura" que conta errada
    const redes = [...new Set(m.redes.map(String))], x3 = marcas.find((x) => x.marca === m.label);
    const usa = (['tiktok', 'instagram', 'facebook'] as const).filter((r) => x3?.[r].length);
    for (const r of redes) conta.set(r, (conta.get(r) ?? 0) + 1);
    out.push({ marca: m.label, n: redes.length, sem_uso: redes.filter((r) => !(usa as string[]).includes(r)).map(nome).sort(), faltam: usa.filter((r) => !redes.includes(r)).map(nome) });
  }
  return {
    total: out.reduce((a, m) => a + m.n, 0), lido_em: lido, fresca: d.agora() - lido <= FRESCA_S,
    por_rede: [...conta].map(([r, n]) => ({ rede: nome(r), n })).sort((a, b) => b.n - a.n || a.rede.localeCompare(b.rede)), marcas: out,
  };
}
