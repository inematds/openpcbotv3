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

interface Registro { m: Marca; em: number }
export type Marcas = Record<string, Registro>;

/** Ausente = nenhuma marca. Arquivo ilegível = erro, para a gravação nunca passar por cima do que existe. */
function abrir(arq: string): Marcas {
  let txt: string;
  try { txt = readFileSync(arq, 'utf8'); } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return {}; throw e; }
  const j: unknown = JSON.parse(txt);
  if (!j || typeof j !== 'object' || Array.isArray(j)) throw new Error('marcas ilegíveis');
  return j as Marcas;
}

export function lerMarcas(arq: string): Marcas { try { return abrir(arq); } catch { return {}; } }

export function marcaDe(ms: Marcas, i: { chave: string; desde?: number }): Marca | null {
  const r = Object.hasOwn(ms, i.chave) ? ms[i.chave] : undefined;
  if (!r || !MARCAS.has(r.m)) return null;
  if (r.m === 'feito' && i.desde !== undefined && i.desde > r.em) return null;
  return r.m;
}

/** POST /api/central/esperando {chave, marca}; marca vazia traz o item de volta. */
export function marcarEsperando(arq: string, agora: number, bruto: string): { status: number; corpo: Record<string, unknown> } {
  let b: { chave?: unknown; marca?: unknown };
  try { b = (JSON.parse(bruto || '{}') ?? {}) as typeof b; } catch { return { status: 400, corpo: { erro: 'JSON inválido' } }; }
  const chave = typeof b.chave === 'string' ? b.chave : '', marca = b.marca;
  if (!CHAVE.test(chave)) return { status: 400, corpo: { erro: 'item inválido' } };
  if (typeof marca !== 'string' || (marca !== '' && !MARCAS.has(marca))) return { status: 400, corpo: { erro: 'marca inválida' } };
  try {
    const ms = abrir(arq);
    if (marca === '') delete ms[chave];
    else {
      if (!Object.hasOwn(ms, chave) && Object.keys(ms).length >= MAX) return { status: 507, corpo: { erro: 'marcas demais guardadas' } };
      ms[chave] = { m: marca as Marca, em: agora };
    }
    writeFileSync(arq + '.tmp', JSON.stringify(ms), { mode: 0o600 });
    renameSync(arq + '.tmp', arq);
  } catch (e) { return { status: 500, corpo: { erro: `não gravou: ${(e as Error).message}` } }; }
  return { status: 200, corpo: { ok: true, chave, marca } };
}
