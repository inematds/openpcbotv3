// Cards x4v (máquina de cortes) e x4 (painel novo do x3, na VPS6), Nei, 29/12/2026. Só leitura: um GET em cada painel, pelas portas daqui.
// Os dois só atendem neste computador; o botão abre /x4v/ e /x4/ do próprio ccc, com o login dele (repasse.ts).
// Liberar a máquina é clique do dono no painel dela: daqui não sai nenhum POST.
import type { DepsPainel } from '../tipos.js';

export const LINK_X4V = '/x4v/';
export const LINK_X4 = '/x4/';
const URL_X4V = 'http://127.0.0.1:8241/', URL_X4 = 'http://127.0.0.1:8240/';

export interface MaquinaX4v {
  id: string; nome: string; canal: string; liberada: string; x3_corta: boolean; entregar: boolean;
  lives_cortadas: number; feitos: number; prontos: number; entregues: number; publicados: number | null;
  x3: { publicados: number; na_fila: number } | null;
}
export interface DadosX4v { link: string; versao: string; maquinas: MaquinaX4v[] }
export interface DadosX4 { link: string; no_ar: boolean }

async function pegar(d: DepsPainel, url: string): Promise<Response> {
  const r = await d.fetch(url, { signal: AbortSignal.timeout(4000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r;
}

type J = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

function maquina(m: J): MaquinaX4v {
  const q: J = m.numeros ?? {}, x: J | null = q.x3 && typeof q.x3 === 'object' && 'publicados' in q.x3 ? q.x3 : null;
  return {
    id: String(m.id), nome: String(m.nome ?? m.id), canal: String(m.entrada?.canal ?? ''), liberada: String(m.liberada ?? ''),
    x3_corta: m.x3_corta === true, entregar: m.entregar === true,
    lives_cortadas: n(q.lives_cortadas), feitos: n(q.cortes_feitos), prontos: n(q.prontos), entregues: n(q.entregues),
    publicados: typeof q.publicados === 'number' ? q.publicados : null,  // o publicador não respondeu: não vira zero
    x3: x ? { publicados: n(x.publicados), na_fila: n(x.na_fila) } : null,
  };
}

/** Em uma frase, o que a máquina está fazendo e quem corta as lives do canal agora. */
export function fraseX4v(m: MaquinaX4v): string {
  if (m.liberada) return `Trabalhando desde ${m.liberada.slice(0, 16)}`;
  return `Parada até você clicar em Liberar; ${m.x3_corta ? `o x3 corta o ${m.canal}` : `ninguém corta o ${m.canal} agora`}`;
}

export async function coletarX4v(d: DepsPainel): Promise<{ dados: DadosX4v; ausentes: string[] }> {
  try {
    const j = await (await pegar(d, URL_X4V + 'api/estado')).json() as J;
    return { dados: { link: LINK_X4V, versao: String(j.versao ?? ''), maquinas: (j.maquinas as J[]).map(maquina) }, ausentes: [] };
  } catch { return { dados: { link: LINK_X4V, versao: '', maquinas: [] }, ausentes: ['painel da x4v (porta 8241)'] }; }
}

export async function coletarX4(d: DepsPainel): Promise<{ dados: DadosX4; ausentes: string[] }> {
  try {
    const r = await pegar(d, URL_X4);
    try { await r.body?.cancel(); } catch { /* corpo já fechado */ }
    return { dados: { link: LINK_X4, no_ar: true }, ausentes: [] };
  } catch { return { dados: { link: LINK_X4, no_ar: false }, ausentes: ['painel do x4 (porta 8240)'] }; }
}
