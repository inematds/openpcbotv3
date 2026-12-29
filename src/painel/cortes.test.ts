// Cards x4v e x4: leitura dos painéis locais, sem rede no teste.
import { describe, expect, it } from 'vitest';

import { coletarX4, coletarX4v, fraseX4v, LINK_X4V } from './fontes/cortes.js';
import type { DepsPainel } from './tipos.js';

const com = (f: (u: string, o?: RequestInit) => Response | Promise<Response>) => ({ fetch: f as unknown as typeof fetch }) as DepsPainel;
const maq = { id: 'm', nome: 'Lives', entrada: { canal: 'lives1' }, entregar: true, liberada: '', x3_corta: false, numeros: { lives_cortadas: 2, cortes_feitos: 22, prontos: 19, entregues: 0, publicados: 0, x3: { publicados: 103, na_fila: 229 } } };

describe('cards x4v e x4', () => {
  it('lê os números com GET e diz que ninguém corta quando os dois estão parados', async () => {
    const pedidos: [string, string][] = [];
    const r = await coletarX4v(com((u, o) => { pedidos.push([u, o?.method ?? 'GET']); return Response.json({ versao: '0.3.2', maquinas: [maq] }); }));
    expect(pedidos).toEqual([['http://127.0.0.1:8241/api/estado', 'GET']]);
    expect(r).toMatchObject({ ausentes: [], dados: { link: LINK_X4V, maquinas: [{ prontos: 19, publicados: 0, x3: { na_fila: 229 } }] } });
    const m = r.dados.maquinas[0]!;
    expect(fraseX4v(m)).toContain('ninguém corta o lives1');
    expect(fraseX4v({ ...m, x3_corta: true })).toContain('o x3 corta o lives1');
    expect(fraseX4v({ ...m, liberada: '2026-12-30 09:00:00' })).toBe('Trabalhando desde 2026-12-30 09:00');
  });

  it('publicador sem resposta não vira zero', async () => {
    const r = await coletarX4v(com(() => Response.json({ maquinas: [{ ...maq, numeros: { prontos: 1, publicados: null, x3: {} } }] })));
    expect(r.dados.maquinas[0]).toMatchObject({ publicados: null, x3: null });
  });

  it('painel fora do ar, com erro ou com resposta estranha fica sem leitura', async () => {
    for (const f of [() => { throw new Error('fora'); }, () => new Response('', { status: 500 }), () => Response.json({}), () => new Response('<html>')]) {
      const r = await coletarX4v(com(f));
      expect([r.dados.maquinas.length, r.ausentes.length]).toEqual([0, 1]);
    }
    expect((await coletarX4(com(() => new Response('', { status: 502 })))).dados.no_ar).toBe(false);
    expect((await coletarX4(com(() => new Response('ok')))).dados.no_ar).toBe(true);
  });
});
