import { describe, expect, it } from 'vitest';
import { avaliarAlertas, type GruposColetados } from './alertas.js';
import { montarEsperando } from './agregador.js';
import { lerContinua } from './fontes/producao.js';
import { dataHora } from './data-alerta.js';

const agora = Date.parse('2026-11-28T07:09:00Z') / 1000;
const fim = Date.parse('2026-11-27T13:06:00Z') / 1000;
const g = {
  maquina: {}, bots: {}, publicacao: {}, creditos: {}, sites: {}, terminais: {}, vps: {},
  apis: { dados: { avisos: [{ titulo: 'OAuth', vencido: true, ate: '2026-11-11' }] } },
  producao: { gerado_em: agora, dados: {
    falhas: [{ unidade: 'previsao-dia', edicao: 'ontem', fim }],
    esperas: lerContinua({ x: { estado: 'falhou', desde: '2026-11-26 08:00', fim: '2026-11-27 10:06' } }, agora),
  } },
} as unknown as GruposColetados;

describe('data dos alertas', () => {
  it('mostra o dia do evento, inclusive quando foi ontem, no fuso do Nei', () => {
    expect(dataHora(fim)).toBe('27/11/2026 às 10:06');
    const a = avaliarAlertas(g, agora);
    expect(a.find((x) => x.chave.startsWith('rodada-falhou:'))?.texto).toBe('Rodada previsao-dia falhou em 27/11/2026 às 10:06');
    expect(a.find((x) => x.chave.startsWith('espera:'))?.texto).toContain('falhou em 27/11/2026 às 10:06');
    expect(montarEsperando(g, [], []).filter((x) => x.grupo === 'producao').every((x) => x.texto.includes('27/11/2026 às 10:06'))).toBe(true);
  });
  it('não confunde a consulta com o evento e mantém a chave entre consultas', () => {
    const a = avaliarAlertas(g, agora).find((x) => x.chave === 'manual:OAuth')!;
    expect(a.texto).toContain('consultado em 28/11/2026 às 04:09; data do evento indisponível');
    expect(avaliarAlertas(g, agora + 60).find((x) => x.chave === a.chave)?.chave).toBe(a.chave);
    expect(dataHora(null)).toBe('data e hora indisponíveis');
  });
});
