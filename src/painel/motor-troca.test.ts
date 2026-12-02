import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';

import { trocarMotor } from './fontes/motores.js';
import { servidorPainel } from './http-painel.js';
import { caminhosPadrao, type DepsPainel } from './tipos.js';
import { Cache } from './util.js';

// Troca de motor/conta pelo card EngineBridge (02/12/2026): lista fechada e escrita só autenticada.
function deps(chamadas: string[][], token?: string): DepsPainel {
  return {
    versao: 't', caminhos: caminhosPadrao(tmpdir(), tmpdir()), token,
    exec: async (_c, args) => { chamadas.push(args); return { ok: true, stdout: '{"ok":true,"mudou":["v3"],"reiniciando":[],"pulados":{}}', stderr: '', codigo: 0 }; },
    agora: () => 1, cache: new Cache(), concorrenciaV3: {}, fetch: globalThis.fetch, sitesLigado: false,
  } as DepsPainel;
}

describe('motor-troca no painel', () => {
  it('só aceita serviço, motor e conta da lista e passa argumentos em array', async () => {
    const ch: string[][] = [];
    const d = deps(ch);
    expect((await trocarMotor(d, '{"acao":"motor","servico":"v3","motor":"codex"}')).status).toBe(200);
    expect((await trocarMotor(d, '{"acao":"tudo","plataforma":"claude","conta":"inematds"}')).status).toBe(200);
    expect((await trocarMotor(d, '{"acao":"conta","plataforma":"codex","conta":"tec"}')).status).toBe(200);
    expect((await trocarMotor(d, '{"acao":"motor","servico":"ag:clima","motor":"claude"}')).status).toBe(200);
    expect((await trocarMotor(d, '{"acao":"motor","servico":"agendados","motor":"codex"}')).status).toBe(200);
    expect(ch).toEqual([['motor', 'v3', 'codex'], ['tudo', 'claude', 'inematds'], ['conta', 'codex', 'tec'], ['motor', 'ag:clima', 'claude'], ['motor', 'agendados', 'codex']]);
    for (const ruim of ['{"acao":"motor","servico":"traducao","motor":"codex"}', '{"acao":"conta","plataforma":"claude","conta":"tec"}',
      '{"acao":"motor","servico":"v3;rm -rf","motor":"claude"}', '{"acao":"motor","servico":"ag:../etc","motor":"claude"}', '{"acao":"motor","servico":"ag:","motor":"claude"}', '{"acao":"motor","servico":"v3","motor":"openrouter"}', 'nada']) {
      expect((await trocarMotor(d, ruim)).status).toBe(400);
    }
    expect(ch.length).toBe(5);
  });

  it('na 3142 o POST exige Bearer', async () => {
    const ch: string[][] = [];
    const srv = servidorPainel(deps(ch, 'segredo'));
    await new Promise<void>((r) => srv.listen(0, '127.0.0.1', r));
    const porta = (srv.address() as { port: number }).port;
    const url = `http://127.0.0.1:${porta}/api/motores/trocar`, body = '{"acao":"motor","servico":"v3","motor":"claude"}';
    try {
      expect((await fetch(url, { method: 'POST', body })).status).toBe(401);
      expect((await fetch(url, { method: 'POST', body, headers: { Authorization: 'Bearer errado' } })).status).toBe(401);
      expect((await fetch(url)).status).toBe(405);
      expect((await fetch(url, { method: 'POST', body, headers: { Authorization: 'Bearer segredo' } })).status).toBe(200);
      expect(ch).toEqual([['motor', 'v3', 'claude']]);
    } finally { srv.close(); }
  });
});
