import { describe, expect, it } from 'vitest';

import { alertasRede, normalizarRede } from './fontes/rede.js';
import { montarEsperando } from './agregador.js';

const AGORA = 1_794_700_000;

describe('Rede INEMA (agente da página de parceiros)', () => {
  it('rodada recente, sem erro, pasta pequena: sem alerta', () => {
    const r = normalizarRede({ atualizado: AGORA - 600, dados_mb: 3, limite_mb: 200, erros: [], contagem: { publicado: 2 } }, AGORA);
    expect(alertasRede(r)).toEqual([]);
  });
  it('agente parado há mais de 2 h: erro', () => {
    const r = normalizarRede({ atualizado: AGORA - 3 * 3600, dados_mb: 1, limite_mb: 200 }, AGORA);
    expect(alertasRede(r).map((a) => a.chave)).toEqual(['rede:parado']);
  });
  it('pasta acima do limite, erro na rodada e pedidos aguardando', () => {
    const r = normalizarRede({ atualizado: AGORA - 60, dados_mb: 250, limite_mb: 200, erros: ['publicar: push recusado'], contagem: { aguardando: 2 } }, AGORA);
    const a = alertasRede(r);
    expect(a.map((x) => x.chave)).toEqual(['rede:dados', 'rede:erro', 'rede:aguardando']);
    expect(a[0].texto).toContain('250 MB');
  });
  it('entra no quadro de pendências (grupo sites); sem arquivo, nada', () => {
    const r = normalizarRede({ atualizado: AGORA - 3 * 3600 }, AGORA);
    const itens = montarEsperando({ bots: {}, producao: {}, creditos: {}, terminais: {} } as never, [], [], null, r);
    expect(itens.some((i) => i.grupo === 'sites' && i.texto.includes('Rede INEMA'))).toBe(true);
    expect(montarEsperando({ bots: {}, producao: {}, creditos: {}, terminais: {} } as never, [], [], null, null).some((i) => i.texto.includes('Rede INEMA'))).toBe(false);
  });
});
