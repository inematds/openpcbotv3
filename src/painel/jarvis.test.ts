// Versão JARVIS do painel: JS do cliente válido, sem interpolação perdida, e a rota /jarvis.
import { tmpdir } from 'node:os';
import type { AddressInfo } from 'node:net';

import { describe, expect, it } from 'vitest';

import { servidorPainel } from './http-painel.js';
import { jarvisHtml, JARVIS_HTML, JARVIS_JS } from './tela/jarvis.js';
import { caminhosPadrao, type DepsPainel } from './tipos.js';
import { Cache } from './util.js';

describe('tela JARVIS', () => {
  it('o JS do cliente compila e não tem crase nem ${ sobrando', () => {
    expect(() => new Function(JARVIS_JS)).not.toThrow();
    expect(JARVIS_JS).not.toContain('`');
    expect(JARVIS_JS).not.toContain('${');
  });

  it('a página lê /api/painel, não tem mais o botão do clássico e só escreve pelo Assumir, pela conversa e pela troca de motor do EngineBridge (com X-Painel)', () => {
    expect(JARVIS_HTML).toContain("fetch('/api/painel'");
    // Clássico desativado em 20/11 (/painel leva ao Jarvis): o botão ficou sem função e saiu em 01/12.
    expect(JARVIS_HTML).not.toContain('href="/painel"');
    expect(JARVIS_JS).not.toContain('/api/vagas');
    expect(JARVIS_JS.match(/method:'POST'/g)?.length).toBe(4);
    expect(JARVIS_JS).toMatch(/'X-Painel':'1'\}[\s\S]{0,200}fetch\('\/api\/calor'/);
    // 02/12: troca de motor/conta no card EngineBridge; o cabeçalho X-Painel vai no objeto hd.
    expect(JARVIS_JS).toMatch(/hd=\{'Content-Type':'application\/json','X-Painel':'1'\}[\s\S]{0,200}fetch\('\/api\/motores\/trocar',\{method:'POST'[^}]*headers:hd/);
    expect(JARVIS_JS).toMatch(/fetch\('\/api\/painel\/chat',\{method:'POST'[^}]*'X-Painel':'1'/);
    expect(JARVIS_JS).toMatch(/fetch\('\/api\/painel\/terminal\/enviar',\{method:'POST'[^}]*'X-Painel':'1'/);
  });

  it('GET /jarvis responde a tela', async () => {
    const d: DepsPainel = { versao: 't', caminhos: caminhosPadrao(tmpdir(), tmpdir()), exec: async () => ({ ok: false, stdout: '', stderr: '', codigo: null }), agora: () => 1, cache: new Cache(), concorrenciaV3: {}, fetch: globalThis.fetch, sitesLigado: false };
    const srv = servidorPainel(d);
    await new Promise<void>((r) => srv.listen(0, '127.0.0.1', r));
    const p = (srv.address() as AddressInfo).port;
    const r = await fetch(`http://127.0.0.1:${p}/jarvis`);
    const t = await r.text();
    await new Promise((ok) => srv.close(ok));
    expect(r.status).toBe(200);
    expect(t).toContain('JARVIS · INEMA');
  });
});

describe('link do Mosaico no Jarvis', () => {
  it('aparece só com endereço válido no .env', () => {
    expect(jarvisHtml('http://10.0.0.1:8796')).toContain('href="http://10.0.0.1:8796"');
    for (const ruim of ['', 'javascript:alert(1)', 'http://x"onclick="y']) expect(jarvisHtml(ruim)).not.toContain('>Terminais</a>');
  });
});
