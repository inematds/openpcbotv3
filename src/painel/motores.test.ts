import { describe, expect, it } from 'vitest';

import { quarentenas } from './fontes/motores.js';
import { epochSystemd } from './fontes/rotinas.js';

const ex = (t: number, modelo: string, status = 'ok') => ({ data: '', t, etapa: 'roteiro', motor: 'codex', modelo, esforco: 'medium', status, projeto: 'finviral' });

describe('quarentena de motor (mudou modelo/motor e ainda não provou)', () => {
  it('troca de modelo entra em quarentena e sai com 10 limpas seguidas', () => {
    const base = [ex(1, 'gpt-6.1'), ex(2, 'gpt-6.1'), ex(3, 'gpt-6.2'), ex(4, 'gpt-6.2')];
    expect(quarentenas(base)).toEqual([{ etapa: 'roteiro', de: 'codex gpt-6.1 medium', para: 'codex gpt-6.2 medium', desde: 3, limpas: 2, precisa: 10 }]);
    expect(quarentenas([...base, ...[5, 6, 7, 8, 9, 10, 11, 12].map((t) => ex(t, 'gpt-6.2'))])).toEqual([]);
    expect(quarentenas([...base, ...[5, 6, 7, 8, 9, 10, 11].map((t) => ex(t, 'gpt-6.2'))])[0].limpas).toBe(9);
  });

  it('uma falha depois da troca zera a contagem', () => {
    const l = [ex(1, 'a'), ex(2, 'b'), ex(3, 'b'), ex(4, 'b'), ex(5, 'b', 'erro'), ex(6, 'b'), ex(7, 'b'), ex(8, 'b')];
    expect(quarentenas(l)[0].limpas).toBe(3);
  });

  it('o OK do Nei depois da troca tira da quarentena; OK antigo não vale', () => {
    const l = [ex(1, 'a'), ex(2, 'b')];
    expect(quarentenas(l, () => 2)).toEqual([]);
    expect(quarentenas(l, () => 1)).toHaveLength(1);
  });

  it('sem troca na janela não há quarentena', () => {
    expect(quarentenas([ex(1, 'a'), ex(2, 'a', 'erro')])).toEqual([]);
  });

  it('lê as datas do systemctl show', () => {
    expect(epochSystemd('@1796045400')).toBe(1796045400);
    expect(epochSystemd('Tue 2026-12-01 10:30:00 -03')).toBe(Date.parse('2026-12-01T10:30:00-03:00') / 1000);
    expect(epochSystemd('n/a')).toBeNull();
  });
});
