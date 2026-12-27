import { describe, expect, it } from 'vitest';

import { acaoDe } from './acao-esperando.js';

describe('o que fazer em cada item de Esperando você', () => {
  it('leva ao lugar certo pelo começo da chave', () => {
    expect(acaoDe({ chave: 'pergunta:s1:x', tipo: 'pergunta', texto: 'p pergunta: x' }).mosaico).toBe(true);
    expect(acaoDe({ chave: 'rodada-presa:u:1', tipo: 'presa', texto: 'u parada' }).aba).toBe('producao');
    expect(acaoDe({ chave: 'zelador-pauta:s', tipo: 'ok', texto: 'Pauta — https://exemplo.test/z' }).url).toBe('https://exemplo.test/z');
    expect(acaoDe({ chave: 'novo:x', tipo: 'falha', texto: 'algo' }).url).toBe('/jarvis');
  });
});
