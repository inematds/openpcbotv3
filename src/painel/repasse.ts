// /x4v e /x4 dentro do ccc (Nei, 29/12/2026: "dentro do ccc.inema.pro/x4v, o mesmo para o ccc.inema.pro/x4").
// /x3 entrou em 01/01/2027: x3 e x4 publicam e rodam na VPS6, e as portas 8090 e 8240 daqui são a ponte até lá.
// Os dois painéis só escutam em 127.0.0.1 e não têm senha: quem chega aqui JÁ passou pelo login da 3143.
// Destinos fixos (o pedido nunca escolhe endereço nem porta) e só a tela e /api/. O cookie do ccc não vai para eles,
// e nada que eles mandem vira cookie aqui. Escrita exige a marca própria de cada painel; a origem é conferida por quem chama.
import { request, type IncomingMessage, type ServerResponse } from 'node:http';

export interface Alvo { nome: string; porta: number; marca: string }
export const ALVOS: Record<string, Alvo> = {
  x4v: { nome: 'x4v', porta: 8241, marca: 'x-cortes' },
  x4: { nome: 'x4', porta: 8240, marca: 'x-x3' },
  x3: { nome: 'x3', porta: 8090, marca: 'x-x3' },
};
const CAMINHO = /^\/(?:api\/[\w/-]+)?$/;
const CORPO_MAX = 65_536;
// Este processo também é o bot: o repasse tem teto de conexões, de tempo total e de tamanho de página.
export const LIMITES = { juntos: 64, tempoMs: 15 * 60_000, paginaMax: 4_000_000 };
let abertos = 0;
const DEVOLVE = ['content-type', 'content-length', 'content-range', 'accept-ranges'];
const CSP = "default-src 'self' 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";

/** O painel de destino e o caminho lá dentro; null se a rota não é destes painéis. */
export function acharAlvo(p: string): { alvo: Alvo; resto: string } | null {
  const m = /^\/(x4v|x4|x3)(\/.*)?$/.exec(p);
  return m ? { alvo: ALVOS[m[1]!]!, resto: m[2] ?? '' } : null;
}

/** A página chama '/api/…' e volta para '/' da raiz; aqui ela mora em /x4v/ ou /x4/. */
export const ajustarPagina = (html: string, nome: string) =>
  html.replace(/(["'`])\/api\//g, `$1/${nome}/api/`).replace(/\bhref=(["'])\/\1/g, `href=$1/${nome}/$1`);

/** Na 3142 (só neste computador) o botão vai direto ao painel local. Só um endereço fixo, por isso vem antes do token. */
export function irAoLocal(req: IncomingMessage, res: ServerResponse, p: string): boolean {
  const a = req.method === 'GET' ? acharAlvo(p) : null;
  if (!a || a.resto.length > 1) return false;
  res.writeHead(302, { Location: `http://localhost:${a.alvo.porta}/`, 'Cache-Control': 'no-store' }); res.end();
  return true;
}

function erro(res: ServerResponse, status: number, texto: string): void {
  if (res.writableEnded) return;  // já respondido: o erro que chega depois não corta a resposta
  if (res.headersSent) { res.destroy(); return; }
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ erro: texto }));
}

export function repassar(req: IncomingMessage, res: ServerResponse, url: URL, alvo: Alvo, resto: string): Promise<void> {
  const m = req.method ?? 'GET';
  if (resto === '' && m === 'GET') { res.writeHead(302, { Location: `/${alvo.nome}/${url.search}` }); res.end(); return Promise.resolve(); }
  if (!CAMINHO.test(resto)) { erro(res, 404, 'rota'); return Promise.resolve(); }
  if (m !== 'GET' && m !== 'POST') { erro(res, 405, 'método'); return Promise.resolve(); }
  if (m === 'POST' && req.headers[alvo.marca] !== '1') { erro(res, 403, 'pedido sem a marca do painel (CSRF)'); return Promise.resolve(); }

  if (res.destroyed || req.socket?.destroyed) return Promise.resolve();  // fechou a aba durante a conferência do login
  if (abertos >= LIMITES.juntos) { erro(res, 503, 'muitos pedidos ao mesmo tempo; tente de novo'); return Promise.resolve(); }
  abertos++;

  return new Promise((fim) => {
    let preso = true;
    const devolver = () => { if (preso) { preso = false; clearTimeout(prazo); abertos--; fim(); } };
    // No prazo a vaga volta mesmo que o 'close' já tenha passado. O vídeo continua: o navegador pede o resto de novo.
    const prazo = setTimeout(() => { res.destroy(); devolver(); }, LIMITES.tempoMs);
    res.on('close', devolver);
    const cab: Record<string, string> = { Host: '127.0.0.1' };
    for (const k of ['range', 'content-type']) { const v = req.headers[k]; if (typeof v === 'string') cab[k] = v; }
    const ligar = (corpo?: Buffer) => {
      if (corpo) { cab[alvo.marca] = '1'; cab['content-length'] = String(corpo.length); }
      const la = request({ host: '127.0.0.1', port: alvo.porta, method: m, path: resto + url.search, headers: cab, timeout: 90_000 }, (r) => {
        const h: Record<string, string> = {};
        for (const k of DEVOLVE) { const v = r.headers[k]; if (typeof v === 'string') h[k] = v; }
        h['cache-control'] = 'no-store';  // miniatura guardada no navegador sobreviveria ao Sair
        r.on('error', () => erro(res, 502, `a resposta do ${alvo.nome} foi interrompida`));
        if (!/^text\/html/.test(h['content-type'] ?? '')) { res.writeHead(r.statusCode ?? 502, h); r.pipe(res); return; }
        const partes: Buffer[] = []; let t = 0;
        r.on('data', (c: Buffer) => { t += c.length; if (t > LIMITES.paginaMax) { erro(res, 502, 'página grande demais'); la.destroy(); } else partes.push(c); });
        r.on('end', () => {
          if (res.headersSent) return;
          const pagina = Buffer.from(ajustarPagina(Buffer.concat(partes).toString('utf8'), alvo.nome));
          res.writeHead(r.statusCode ?? 502, { ...h, 'content-length': String(pagina.length), 'content-security-policy': CSP });
          res.end(pagina);
        });
      });
      la.on('timeout', () => la.destroy(new Error('demorou')));
      la.on('error', () => erro(res, 502, `o painel do ${alvo.nome} não respondeu`));
      res.on('close', () => la.destroy());  // fechou o vídeo ou a aba: solta o painel
      la.end(corpo);
    };
    if (m === 'GET') { ligar(); return; }
    const partes: Buffer[] = []; let n = 0;
    req.on('data', (c: Buffer) => { n += c.length; if (n > CORPO_MAX) { if (!res.headersSent) erro(res, 413, 'corpo grande demais'); return; } partes.push(c); });
    req.on('end', () => { if (n <= CORPO_MAX) ligar(Buffer.concat(partes)); });
    req.on('error', () => res.destroy());
  });
}
