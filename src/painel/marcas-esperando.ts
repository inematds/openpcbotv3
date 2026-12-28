// Marcas de "Esperando você" na Central (Nei, 28/12/2026: "teria que ter um ignora, feito, salva para depois").
// Ficam no servidor, então valem no PC e no celular. Só mudam o que a tela mostra: não respondem sessão, não
// aprovam fluxo e não riscam pendencias.md.
//   feito   = some até acontecer de novo (ocorrência com `desde` depois da marca)
//   depois  = vai para "Guardados para depois" e fica lá até ser trazido de volta
//   ignorar = some de vez, mesmo que aconteça de novo
import { readFileSync, renameSync, writeFileSync } from 'node:fs';

export type Marca = 'feito' | 'depois' | 'ignorar';
const MARCAS = new Set<string>(['feito', 'depois', 'ignorar']);
const CHAVE = /^[a-z-]+:[^\u0000-\u001f]{1,400}$/;
const MAX = 5000;

/** `sumiu` = desde quando uma pendência marcada Feito não está aberta em pendencias.md.
 * `ficha` = o que mostrar de um guardado ou ignorado quando a origem não o devolve mais (relatório de ontem, sessão fechada). */
export interface Ficha { grupo: string; titulo: string; sub: string }
interface Registro { m: Marca; em: number; ficha?: Ficha; sumiu?: number }
export type Marcas = Record<string, Registro>;

/** Ausente = nenhuma marca. Arquivo ilegível = erro, para a gravação nunca passar por cima do que existe. */
function abrir(arq: string): Marcas {
  let txt: string;
  try { txt = readFileSync(arq, 'utf8'); } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return {}; throw e; }
  const j: unknown = JSON.parse(txt);
  if (!j || typeof j !== 'object' || Array.isArray(j)) throw new Error('marcas ilegíveis');
  return j as Marcas;
}

/** `null` = o arquivo existe e não dá para ler: a tela avisa, em vez de fingir que nada foi marcado. */
export function lerMarcas(arq: string): Marcas | null { try { return abrir(arq); } catch { return null; } }

export function marcaDe(ms: Marcas, i: { chave: string; desde?: number }): Marca | null {
  const r = Object.hasOwn(ms, i.chave) ? ms[i.chave] : undefined;
  if (!r || !MARCAS.has(r.m)) return null;
  if (r.m === 'feito' && i.desde !== undefined && i.desde > r.em) return null;
  return r.m;
}

function gravar(arq: string, ms: Marcas): void { writeFileSync(arq + '.tmp', JSON.stringify(ms), { mode: 0o600 }); renameSync(arq + '.tmp', arq); }

const FORA_S = 15 * 60;
/** Pendência não tem data de ocorrência: se ela saiu das abertas por 15 min e voltou, foi reaberta, e o Feito cai.
 * Ausência curta (arquivo no meio de uma gravação) não conta. */
export function acompanharPendencias(arq: string, abertas: Set<string>, agora: number): void {
  const ms = lerMarcas(arq);
  if (!ms || !abertas.size) return;
  let mudou = false;
  for (const [chave, r] of Object.entries(ms)) {
    if (!chave.startsWith('pendencia:') || r?.m !== 'feito') continue;
    if (!abertas.has(chave)) { if (r.sumiu === undefined) { r.sumiu = agora; mudou = true; } continue; }
    if (r.sumiu === undefined) continue;
    if (agora - r.sumiu >= FORA_S) delete ms[chave]; else delete r.sumiu;
    mudou = true;
  }
  if (mudou) try { gravar(arq, ms); } catch { /* sem gravar, a lista segue com as marcas de antes */ }
}

const texto = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : '');

/** POST /api/central/esperando {chave, marca, visto, ficha}; marca vazia traz o item de volta. `visto` é a hora da
 * leitura que estava na tela: o Feito vale para o que o Nei viu, não para o que chegou depois numa aba velha. */
export function marcarEsperando(arq: string, agora: number, bruto: string): { status: number; corpo: Record<string, unknown> } {
  let b: { chave?: unknown; marca?: unknown; visto?: unknown; ficha?: Record<string, unknown> };
  try { b = (JSON.parse(bruto || '{}') ?? {}) as typeof b; } catch { return { status: 400, corpo: { erro: 'JSON inválido' } }; }
  const chave = typeof b.chave === 'string' ? b.chave : '', marca = b.marca;
  if (!CHAVE.test(chave)) return { status: 400, corpo: { erro: 'item inválido' } };
  if (typeof marca !== 'string' || (marca !== '' && !MARCAS.has(marca))) return { status: 400, corpo: { erro: 'marca inválida' } };
  try {
    const ms = abrir(arq);
    if (marca === '') delete ms[chave];
    else {
      if (!Object.hasOwn(ms, chave) && Object.keys(ms).length >= MAX) return { status: 507, corpo: { erro: 'marcas demais guardadas' } };
      const em = typeof b.visto === 'number' && b.visto > 0 ? Math.min(agora, b.visto) : agora, f = b.ficha;
      ms[chave] = { m: marca as Marca, em, ...(marca !== 'feito' && f && typeof f === 'object' && { ficha: { grupo: texto(f.grupo, 20), titulo: texto(f.titulo, 300), sub: texto(f.sub, 300) } }) };
    }
    gravar(arq, ms);
  } catch (e) { return { status: 500, corpo: { erro: `não gravou: ${(e as Error).message}` } }; }
  return { status: 200, corpo: { ok: true, chave, marca } };
}
