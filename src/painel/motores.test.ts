import { describe, expect, it } from 'vitest';

import { quarentenas } from './fontes/motores.js';
import { epochSystemd } from './fontes/rotinas.js';

const ex = (t: number, modelo: string, status = 'ok') => ({ data: '', t, etapa: 'roteiro', motor: 'codex', modelo, esforco: 'medium', status, projeto: 'finviral' });

describe('quarentena de motor (mudou modelo/motor e ainda não provou)', () => {
  it('troca de modelo entra em quarentena e sai com 5 limpas seguidas', () => {
    const base = [ex(1, 'gpt-6.1'), ex(2, 'gpt-6.1'), ex(3, 'gpt-6.2'), ex(4, 'gpt-6.2')];
    expect(quarentenas(base)).toEqual([{ etapa: 'roteiro', de: 'codex gpt-6.1 medium', para: 'codex gpt-6.2 medium', desde: 3, limpas: 2, precisa: 5 }]);
    expect(quarentenas([...base, ex(5, 'gpt-6.2'), ex(6, 'gpt-6.2'), ex(7, 'gpt-6.2')])).toEqual([]);
  });

  it('uma falha depois da troca zera a contagem', () => {
    const l = [ex(1, 'a'), ex(2, 'b'), ex(3, 'b'), ex(4, 'b'), ex(5, 'b', 'erro'), ex(6, 'b'), ex(7, 'b'), ex(8, 'b')];
    expect(quarentenas(l)[0].limpas).toBe(3);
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
