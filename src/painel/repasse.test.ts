// /x4v e /x4 dentro do ccc: sempre com login, destino fixo. O painel de trás é falso: nenhum teste toca os verdadeiros.
import { mkdtempSync } from 'node:fs';
import { createServer, type IncomingHttpHeaders, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { gerarHash, gravarHash } from './auth/senha.js';
import { Sessoes } from './auth/sessoes.js';
import { servidorPainel } from './http-painel.js';
import { acharAlvo, ajustarPagina, ALVOS, LIMITES, repassar } from './repasse.js';
import { criarServidorPainel } from './servidor-painel.js';
import { caminhosPadrao, type DepsPainel } from './tipos.js';
import { Cache } from './util.js';

const dir = mkdtempSync(join(tmpdir(), 'repasse-')), arqSenha = join(dir, 's.json'), SENHA = 'senha-de-teste-forte-123';
const sobe = async (s: Server) => { await new Promise<void>((r) => s.listen(0, '127.0.0.1', r)); return (s.address() as AddressInfo).port; };
const deps = (): DepsPainel => ({ versao: 't', caminhos: caminhosPadrao(dir, dir), exec: async () => ({ ok: false, stdout: '', stderr: '', codigo: null }), agora: () => 1, cache: new Cache(), concorrenciaV3: {}, fetch: (async () => { throw new Error('fora'); }) as unknown as typeof fetch, sitesLigado: false, porSessao: true });

describe('repasse /x4v e /x4', () => {
  const vistos: { qual: string; m: string; u: string; h: IncomingHttpHeaders; c: string }[] = [], portas = { x4v: ALVOS.x4v!.porta, x4: ALVOS.x4!.porta };
  let tras: Server, tras4: Server, soltar: (() => void) | undefined, srv: Server, base = '', ck = '';
  beforeAll(async () => {
    const falso = (qual: string) => createServer((q, r) => {
      let c = ''; q.on('data', (x) => { c += x; }); q.on('end', () => {
        vistos.push({ qual, m: q.method!, u: q.url!, h: q.headers, c });
        if (q.url === '/api/presa') { r.writeHead(200, { 'Content-Type': 'video/mp4' }); r.write('1'); soltar = () => r.end(); return; }
        if (q.url === '/api/enorme') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end('x'.repeat(5000)); return; }
        if (q.url === '/') { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Set-Cookie': 'intruso=1', 'Content-Security-Policy': "default-src 'self' 'unsafe-inline'" }); r.end('<p>é</p><script>fetch(\'/api/estado\');a=`/api/video/${1}`</script><video src="/api/v">'); return; }
        if (q.url === '/api/video/1') { r.writeHead(206, { 'Content-Type': 'video/mp4', 'Content-Range': 'bytes 2-4/10', 'Accept-Ranges': 'bytes', 'Content-Length': '3', 'Cache-Control': 'private, max-age=86400' }); r.end('234'); return; }
        r.writeHead(q.url === '/api/ruim' ? 409 : 200, { 'Content-Type': 'application/json' }); r.end('{"ok":true}');
      });
    });
    tras = falso('x4v'); tras4 = falso('x4');
    ALVOS.x4v!.porta = await sobe(tras); ALVOS.x4!.porta = await sobe(tras4);
    gravarHash(await gerarHash(SENHA), arqSenha);
    srv = criarServidorPainel({ deps: deps(), sessoes: new Sessoes(null), arqSenha });
    base = `http://127.0.0.1:${await sobe(srv)}`;
    const l = await fetch(`${base}/login`, { method: 'POST', redirect: 'manual', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ senha: SENHA }) });
    ck = (l.headers.get('set-cookie') ?? '').split(';')[0]!;
  });
  afterAll(async () => { Object.assign(ALVOS.x4v!, { porta: portas.x4v }); Object.assign(ALVOS.x4!, { porta: portas.x4 }); srv.close(); tras.close(); tras4.close(); });
  beforeEach(() => { vistos.length = 0; });
  const pede = (p: string, o: RequestInit = {}, h: Record<string, string> = {}) => fetch(base + p, { redirect: 'manual', ...o, headers: { Cookie: ck, ...h } });

  it('sem login nada chega ao painel: tela vai ao login, API e escrita dão 401', async () => {
    for (const n of ['x4v', 'x4']) {
      for (const p of [`/${n}`, `/${n}/`]) { const r = await fetch(base + p, { redirect: 'manual' }); expect([r.status, r.headers.get('location')]).toEqual([303, '/login']); }
      expect((await fetch(`${base}/${n}/api/estado`)).status).toBe(401);
      expect((await fetch(`${base}/${n}/api/estado`, { headers: { Cookie: 'painel_sessao=inventado' } })).status).toBe(401);
      expect((await fetch(`${base}/${n}/api/maquina/m/liberar`, { method: 'POST', headers: { 'X-Cortes': '1', 'X-X3': '1' }, body: '{}' })).status).toBe(401);
    }
    expect(vistos).toEqual([]);
  });

  it('com login abre a página, com os endereços no lugar certo e sem cookie indo ou vindo', async () => {
    expect((await pede('/x4v')).headers.get('location')).toBe('/x4v/');
    const r = await pede('/x4v/', {}, { Authorization: 'Bearer segredo' }), t = await r.text();
    expect(t).toBe('<p>é</p><script>fetch(\'/x4v/api/estado\');a=`/x4v/api/video/${1}`</script><video src="/x4v/api/v">');
    expect(r.headers.get('set-cookie')).toBeNull();
    expect(r.headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
    expect(vistos[0]!.h).toMatchObject({ host: '127.0.0.1' });
    expect([vistos[0]!.h.cookie, vistos[0]!.h.authorization]).toEqual([undefined, undefined]);
    expect(await (await pede('/x4/')).text()).toContain("fetch('/x4/api/estado')");
    expect(vistos.map((v) => v.qual)).toEqual(['x4v', 'x4']);  // cada endereço no seu painel
  });

  it('pelo túnel sem https vai para o https antes de pedir senha; na rede local, não', async () => {
    const { request } = await import('node:http');
    const vai = (h: Record<string, string>) => new Promise<[number?, string?]>((ok, ruim) => {
      request(`${base}/x4v/?a=1`, { headers: h }, (r) => { r.resume(); ok([r.statusCode, r.headers.location]); }).on('error', ruim).end();
    });
    expect(await vai({ Host: 'ccc.exemplo.pro', 'X-Forwarded-Proto': 'http' })).toEqual([302, 'https://ccc.exemplo.pro/x4v/?a=1']);
    expect(await vai({ Host: 'ccc.exemplo.pro', 'X-Forwarded-Proto': 'https' })).toEqual([303, '/login']);
    expect(await vai({ Host: '192.168.2.99:3143' })).toEqual([303, '/login']);
    expect(vistos).toEqual([]);
  });

  it('vídeo em pedaços, busca e código de erro passam como vieram', async () => {
    const v = await pede('/x4v/api/video/1', {}, { Range: 'bytes=2-4' });
    expect([v.status, v.headers.get('content-range'), await v.text(), vistos[0]!.h.range]).toEqual([206, 'bytes 2-4/10', '234', 'bytes=2-4']);
    expect(v.headers.get('cache-control')).toBe('no-store');  // nada fica no navegador depois de Sair
    await pede('/x4/api/filas?q=a%20b&tipo=');
    expect(vistos[1]!.u).toBe('/api/filas?q=a%20b&tipo=');
    expect((await pede('/x4/api/ruim')).status).toBe(409);
  });

  it('escrita: só com a marca daquele painel, da mesma origem e em tamanho normal', async () => {
    const post = (h: Record<string, string>, corpo = '{"a":1}', p = '/x4v/api/maquina/m') => pede(p, { method: 'POST', body: corpo }, h);
    expect((await post({})).status).toBe(403);
    expect((await post({ 'X-X3': '1' })).status).toBe(403);
    expect((await post({ 'X-Cortes': '1', Origin: 'https://malicioso.example' })).status).toBe(403);
    expect((await post({ 'X-Cortes': '1' }, 'x'.repeat(70_000))).status).toBe(413);
    expect((await pede('/x4v/api/maquina/m', { method: 'DELETE' })).status).toBe(405);
    expect(vistos).toEqual([]);
    expect((await post({ 'X-Cortes': '1', Origin: base })).status).toBe(200);
    expect(vistos[0]).toMatchObject({ m: 'POST', u: '/api/maquina/m', c: '{"a":1}', h: { 'x-cortes': '1' } });
    expect((await post({ 'X-X3': '1' }, '', '/x4/api/entrega/1/pausar')).status).toBe(200);
  });

  it('só a tela e /api/: o resto não chega lá', async () => {
    for (const p of ['/x4v/segredo', '/x4v/api/%2e%2e%2fx', '/x4v/http://outro.example/', '/x4v//outro.example/api/x', '/x4vv/', '/x5/']) expect((await pede(p)).status, p).toBe(404);
    expect(vistos).toEqual([]);
    expect(acharAlvo('/x3/')).toMatchObject({ alvo: { nome: 'x3', porta: 8090, marca: 'x-x3' }, resto: '/' });
    expect(acharAlvo('/x3x')).toBeNull();
    expect(acharAlvo('/x4')).toMatchObject({ alvo: { nome: 'x4' }, resto: '' });
    expect(ajustarPagina('"/apis/" "/api/x"', 'x4')).toBe('"/apis/" "/x4/api/x"');
    expect(ajustarPagina('<a href="/">a</a><a href=\'/\'>b</a><a href="/x">c</a>', 'x4')).toBe('<a href="/x4/">a</a><a href=\'/x4/\'>b</a><a href="/x">c</a>');
  });

  it('tem teto de pedidos juntos, de tempo e de tamanho, e devolve a vaga', async () => {
    const antes = { ...LIMITES };
    try {
      LIMITES.juntos = 1;
      const preso = await pede('/x4/api/presa');
      expect((await pede('/x4/api/estado')).status).toBe(503);
      soltar!(); await preso.text(); await new Promise((r) => setTimeout(r, 20));
      expect((await pede('/x4/api/estado')).status).toBe(200);
      LIMITES.tempoMs = 60;
      await expect((await pede('/x4/api/presa')).text()).rejects.toThrow();
      await new Promise((r) => setTimeout(r, 20)); LIMITES.tempoMs = antes.tempoMs;
      expect((await pede('/x4/api/estado')).status).toBe(200);
      const sumiu = { destroyed: true } as unknown as ServerResponse;  // aba fechada durante o login: não ocupa a vaga
      await repassar({ method: 'GET', headers: {} } as IncomingMessage, sumiu, new URL('http://x/x4/'), ALVOS.x4!, '/');
      expect((await pede('/x4/api/estado')).status).toBe(200);
      LIMITES.paginaMax = 1000;
      expect((await pede('/x4/api/enorme')).status).toBe(502);
    } finally { Object.assign(LIMITES, antes); }
  });

  it('painel fora do ar vira aviso, e a 3142 manda direto ao painel local', async () => {
    const p = ALVOS.x4!.porta, pv = ALVOS.x4v!.porta; ALVOS.x4!.porta = 1;
    const r = await pede('/x4/'); ALVOS.x4!.porta = p;
    expect([r.status, ((await r.json()) as { erro: string }).erro]).toEqual([502, 'o painel do x4 não respondeu']);
    const l = servidorPainel(deps()), b = `http://127.0.0.1:${await sobe(l)}`;
    expect((await fetch(`${b}/x4v/`, { redirect: 'manual' })).headers.get('location')).toBe(`http://localhost:${pv}/`);
    expect((await fetch(`${b}/x4v/api/estado`)).status).toBe(404);
    l.close();
    expect(vistos).toEqual([]);
  });
});
