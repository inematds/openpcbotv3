import { describe, expect, it, vi } from 'vitest';
import { consultarGemini, lerDecisao, modeloJev, motivoDecisao } from './decisao.js';
import { GatewayLLM } from '../custo/gateway.js';
import type { PedidoJev } from './jev.js';
const pedido: PedidoJev = { state: { mensagem: 'fictícia' }, questions: { rota: { type: 'choice', instructions: 'Escolha', criteria: { direto: 'Direta', incerto: 'Faltam dados' } } } };
const google = () => ({ answers: { rota: { type: 'choice', choice: 'direto', confidence: .99, probabilities: { direto: .99, incerto: .005 } } }, usage: { total_input_tokens: 100, total_output_tokens: 0 } });
const ok = { modelo: 'm', answers: {}, tokensIn: 1, tokensOut: 0, custoUsdInformado: 0 };
function gw(decisao: object, decidirJev: () => Promise<unknown>) {
  const gravar = vi.fn();
  return { gravar, g: new GatewayLLM({ decisao: () => decisao, provedores: { openrouter: { decidirJev } }, orcamento: { avaliar: () => ({ permitido: true }) }, registro: { gravar } } as never) };
}
describe('modelo de decisão', () => {
  it('sem variável usa o Jev; com variável usa motor, modelo e reserva', () => {
    expect(lerDecisao('')).toEqual({ principal: { motor: 'jev', modelo: 'latest' } });
    expect(lerDecisao('INEMA_DECISAO_MOTOR=gemini\nINEMA_DECISAO_MODELO=gemini-decision-2\nINEMA_DECISAO_RESERVA=jev:1.16\n'))
      .toEqual({ principal: { motor: 'gemini', modelo: 'gemini-decision-2' }, reserva: { motor: 'jev', modelo: '1.16' } });
    expect(modeloJev('latest')).toBe('~typesafe/jev-latest'); expect(modeloJev('1.16')).toBe('typesafe/jev-1.16');
  });
  it('Gemini: mesmo contrato do Jev, probabilidade arredondada aceita, custo de tabela', async () => {
    const fn = vi.fn(async () => new Response(JSON.stringify(google())));
    const r = await consultarGemini('k', 'gemini-decision-2', pedido, fn as unknown as typeof fetch);
    expect(r.answers.rota.choice).toBe('direto'); expect(r.custoUsdInformado).toBeCloseTo(1e-5, 10);
    await expect(consultarGemini('', 'gemini-decision-2', pedido, fn as unknown as typeof fetch)).rejects.toThrow('ausente');
  });
  it('erro mostra o motivo sem vazar o texto do provedor', async () => {
    const fn = vi.fn(async () => new Response('segredo', { status: 403 }));
    const e = await consultarGemini('k', 'gemini-decision-2', pedido, fn as unknown as typeof fetch).catch((x) => x);
    expect(motivoDecisao(e)).toBe('Gemini: HTTP 403, chave bloqueada ou no teto de gasto');
    expect(motivoDecisao(new Error('segredo'))).not.toContain('segredo');
  });
  it('desligado não consulta; sem reserva para; com reserva declarada troca e registra as duas', async () => {
    const chama = vi.fn(async () => ok);
    const off = gw({ principal: { motor: 'desligado', modelo: 'nenhum' } }, chama);
    expect(off.g.decisaoLigada()).toBe(false); await expect(off.g.decidirJev(pedido)).rejects.toThrow('desligada'); expect(chama).not.toHaveBeenCalled();
    const falha = vi.fn(async () => { throw new Error('Jev: HTTP 403'); });
    await expect(gw({ principal: { motor: 'jev', modelo: 'latest' } }, falha).g.decidirJev(pedido)).rejects.toThrow('teto de gasto');
    expect(falha).toHaveBeenCalledTimes(1);
    const duas = vi.fn().mockRejectedValueOnce(new Error('Jev: HTTP 403')).mockResolvedValueOnce(ok);
    const r = gw({ principal: { motor: 'jev', modelo: 'latest' }, reserva: { motor: 'jev', modelo: '1.16' } }, duas);
    expect((await r.g.decidirJev(pedido)).modelo).toBe('m'); expect(r.gravar).toHaveBeenCalledTimes(2);
    expect(duas.mock.calls[1][0].modelo).toBe('typesafe/jev-1.16');
  });
});
