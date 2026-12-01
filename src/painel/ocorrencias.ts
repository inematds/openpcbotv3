// Ocorrências dos itens do painel (Nei, 01/12: "Feito não aparece até o erro surgir novamente").
// Cada alerta/item tem chave estável; aqui o servidor guarda desde quando a ocorrência atual existe.
// Um item só "acaba" quando uma leitura válida (grupo ok) não o vê por AUSENCIA_S seguidos; se voltar
// depois disso, ganha um `desde` novo e a marca Feito/Visto do navegador (anterior a ele) deixa de valer.
// Painel fechado não conta como ausência: sem leitura, nada é apagado.
import { readFileSync, renameSync, writeFileSync } from 'node:fs';

export const AUSENCIA_S = 15 * 60;

interface Registro { desde: number; visto: number; grupo: string }
type Estado = Record<string, Registro>;

function ler(arq: string): Estado {
  try { const j = JSON.parse(readFileSync(arq, 'utf8')); return j && typeof j === 'object' ? j as Estado : {}; } catch { return {}; }
}

/** Atualiza o registro e devolve chave → desde (epoch s) para os itens presentes agora. */
export function marcarOcorrencias(arq: string, presentes: { chave: string; grupo: string }[], gruposOk: (g: string) => boolean, agora: number): Map<string, number> {
  const est = ler(arq);
  let mudou = false;
  const out = new Map<string, number>();
  for (const p of presentes) {
    const r = est[p.chave];
    if (r) { r.visto = agora; r.grupo = p.grupo; } else { est[p.chave] = { desde: agora, visto: agora, grupo: p.grupo }; }
    mudou = true;
    out.set(p.chave, est[p.chave].desde);
  }
  for (const [k, r] of Object.entries(est)) {
    if (out.has(k)) continue;
    if (gruposOk(r.grupo) && agora - r.visto >= AUSENCIA_S) { delete est[k]; mudou = true; }
  }
  if (mudou) {
    try { writeFileSync(arq + '.tmp', JSON.stringify(est)); renameSync(arq + '.tmp', arq); } catch { /* sem gravar, o painel segue */ }
  }
  return out;
}
