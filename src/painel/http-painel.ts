// Rotas do painel. Chamado pelo `http.ts` DEPOIS do portão de token que já
// existe (não mexe nele) e pelo servidor de teste isolado (`src/cli/painel-teste.ts`).
//   GET  /painel                     tela (HTML/CSS/JS inline)
//   GET  /jarvis                     mesma leitura no visual JARVIS (núcleo, voz, bom dia)
//   GET  /api/painel                 todos os grupos + alertas
//   GET  /api/painel/<grupo>         um grupo
//   GET  /api/painel/terminal?id=&n= conversa de uma sessão registrada, só leitura
//   GET  /api/painel/falha?bot=&id=  resultado completo de uma falha (aberto no clique)
//   GET  /api/painel/esperando/detalhe?chave= explicação de um item de Esperando você (ou ?sessao=, a pergunta dela)
//   GET  /api/painel/esperando/arquivo?chave=&n=  áudio ou vídeo de uma aprovação
//   POST /api/central/esperando {chave, marca}  Feito, Guardar para depois, Ignorar: Bearer aqui, login na 3143
//   POST /api/vagas {classe, valor}  única escrita: exige Bearer SEMPRE (sem token = 403)
import { conversaLigada } from './conversa.js';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';

import { montarPainel, type Painel } from './agregador.js';
import { falhaCompletaAccbot, falhaCompletaV3 } from './fontes/bots.js';
import { detalheEsperando, itemConhecido, midiasDoOk, montarItens, perguntaDaSessao } from './fontes/esperando.js';
import { acharTranscript, lerConversa, SID } from './fontes/sessoes.js';
import { enviarAoPane, paneDoId, telaDoPane } from './fontes/assumir.js';
import { lerFim } from './util.js';
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { marcarEsperando } from './marcas-esperando.js';
import { irAoLocal } from './repasse.js';
import { mudarCalor } from './fontes/temperatura.js';
import { mudarVagas } from './fontes/vagas.js';
import { trocarMotor } from './fontes/motores.js';
import { montarCentral } from './fontes/central.js';
import { CENTRAL_HTML } from './tela/central.js';
import { jarvisHtml } from './tela/jarvis.js';
import { PAINEL_HTML } from './tela/pagina.js';
import type { DepsPainel } from './tipos.js';

const GRUPOS = new Set(['maquina', 'temperatura', 'bots', 'producao', 'publicacao', 'creditos', 'sites', 'vagas', 'radar', 'escada', 'tendencias', 'pay', 'inemapro', 'portal', 'terminais', 'esperando', 'vps', 'apis', 'v3', 'inemaccbot', 'v2', 'x3', 'metricool', 'x4v', 'x4']);

function json(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function corpo(req: IncomingMessage, max = 4096): Promise<string> {
  return new Promise((resolve, reject) => {
    let s = ''; req.on('data', (c) => { s += c; if (s.length > max) { reject(new Error('corpo grande demais')); req.destroy(); } });
    req.on('end', () => resolve(s)); req.on('error', reject);
  });
}

/** Envio do Assumir: acha o pane pelo id do corpo e digita. Usado pela 3142 e pela 3143. */
export async function enviarComId(d: DepsPainel, bruto: string, quem: string) {
  let id = '';
  try { id = String((JSON.parse(bruto || '{}') as { id?: unknown }).id ?? ''); } catch { return { status: 400, corpo: { erro: 'JSON inválido' } }; }
  if (!SID.test(id)) return { status: 400, corpo: { erro: 'id inválido' } };
  const pane = paneDoId((await painelEmCache(d)).grupos.terminais.dados?.vivos ?? [], id);
  if (!pane) return { status: 404, corpo: { erro: 'esta sessão não está no tmux (abra com cct)' } };
  return enviarAoPane(d, pane, bruto, quem, id);
}

// Painel do youtube-bombando (Tendências de rede): arquivos estáticos de ~/projetos/youtube-bombando/painel,
// só index.html, dados.json e historico/AAAA-MM-DD.html (nome validado: nada de '..' nem caminho livre).
const ARQ_BOMBANDO = /^(?:index\.html|dados\.json|historico\/\d{4}-\d{2}-\d{2}\.html)$/;
export function servirBombando(res: ServerResponse, p: string, dir: string): void {
  if (p === '/bombando') { res.writeHead(302, { Location: '/bombando/' }); res.end(); return; }
  const nome = p.slice('/bombando/'.length) || 'index.html';
  if (!ARQ_BOMBANDO.test(nome)) { json(res, 404, { erro: 'arquivo' }); return; }
  let corpo: Buffer;
  try { corpo = readFileSync(join(dir, nome)); } catch { json(res, 404, { erro: 'painel do youtube-bombando ainda não gerado' }); return; }
  res.writeHead(200, { 'Content-Type': nome.endsWith('.json') ? 'application/json; charset=utf-8' : 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(corpo);
}

/** Painel inteiro com cache de 5 s (várias telas abertas dividem a mesma coleta). */
export function painelEmCache(d: DepsPainel): Promise<Painel> {
  return d.cache.obter('painel', 5000, () => montarPainel(d));
}

/** Áudio ou vídeo de uma aprovação, com pedaços (o iPhone só toca assim). O navegador manda a chave e o número, nunca o caminho. */
function servirMidia(req: IncomingMessage, res: ServerResponse, m: { arq: string; mime: string }): void {
  const tam = statSync(m.arq).size, r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
  let ini = 0, fim = tam - 1;
  if (r && (r[1] || r[2])) { if (r[1]) { ini = Number(r[1]); if (r[2]) fim = Math.min(fim, Number(r[2])); } else ini = Math.max(0, tam - Number(r[2])); }
  if (ini > fim) { res.writeHead(416, { 'Content-Range': `bytes */${tam}` }); res.end(); return; }
  res.writeHead(r ? 206 : 200, { 'Content-Type': m.mime, 'Content-Length': fim - ini + 1, 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, no-store', ...(r && { 'Content-Range': `bytes ${ini}-${fim}/${tam}` }) });
  createReadStream(m.arq, { start: ini, end: fim }).on('error', () => res.destroy()).pipe(res);
}

/** O item está (ou esteve) em Esperando você? Logo depois de reiniciar, monta a lista uma vez antes de responder. */
async function daLista(d: DepsPainel, chave: string): Promise<boolean> {
  if (itemConhecido(d, chave)) return true;
  const g = (await painelEmCache(d)).grupos;
  montarItens(d, g.esperando.dados?.itens ?? [], g.terminais.dados?.vivos ?? []);
  return itemConhecido(d, chave);
}

/** Marca um item da lista. Usado pela 3142 e pela 3143. */
export async function marcarItem(d: DepsPainel, bruto: string): Promise<{ status: number; corpo: Record<string, unknown> }> {
  let chave: unknown;
  try { chave = (JSON.parse(bruto || '{}') as { chave?: unknown } | null)?.chave; } catch { return { status: 400, corpo: { erro: 'JSON inválido' } }; }
  if (typeof chave !== 'string' || !(await daLista(d, chave))) return { status: 409, corpo: { erro: 'este item não está mais na lista: atualize a página' } };
  return marcarEsperando(d.caminhos.marcasEsperando, d.agora(), bruto);
}

/** Trata as rotas do painel. Devolve `true` se a rota era dele. */
export async function tratarPainel(req: IncomingMessage, res: ServerResponse, url: URL, d: DepsPainel): Promise<boolean> {
  const p = url.pathname;
  // Clássico desativado (Nei, 20/11: "só estou usando o painel jarvis"): /painel leva ao Jarvis.
  // Para voltar, sirva PAINEL_HTML aqui de novo.
  if (p === '/painel' && req.method === 'GET') {
    res.writeHead(302, { Location: '/jarvis' + url.search, 'Cache-Control': 'no-store' });
    res.end();
    return true;
  }
  if ((p === '/bombando' || p.startsWith('/bombando/')) && req.method === 'GET') {
    servirBombando(res, p, d.caminhos.bombando);
    return true;
  }
  if (p === '/api/painel/central') { json(res, 200, await montarCentral(d, await painelEmCache(d))); return true; }
  if (p === '/central' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(CENTRAL_HTML);
    return true;
  }
  if (p === '/jarvis' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(jarvisHtml());
    return true;
  }
  if (p === '/api/calor') {
    if (req.method !== 'POST') { json(res, 405, { erro: 'use POST' }); return true; }
    let bruto = '';
    try { bruto = await corpo(req); } catch { json(res, 413, { erro: 'corpo grande demais' }); return true; }
    const r = mudarCalor(d, req.headers.authorization, bruto);
    json(res, r.status, r.corpo);
    return true;
  }
  if (p === '/api/vagas') {
    if (req.method !== 'POST') { json(res, 405, { erro: 'use POST' }); return true; }
    let bruto = '';
    try { bruto = await corpo(req); } catch { json(res, 413, { erro: 'corpo grande demais' }); return true; }
    const r = await mudarVagas(d, req.headers.authorization, bruto);
    json(res, r.status, r.corpo);
    return true;
  }
  if (p === '/api/motores/trocar') {
    // Troca de motor/conta do card EngineBridge (02/12): na 3142 só com Bearer; a 3143 trata antes (sessão + CSRF).
    if (req.method !== 'POST') { json(res, 405, { erro: 'use POST' }); return true; }
    if (!d.token || req.headers.authorization !== `Bearer ${d.token}`) { json(res, 401, { erro: 'token Bearer obrigatório' }); return true; }
    let bruto = '';
    try { bruto = await corpo(req); } catch { json(res, 413, { erro: 'corpo grande demais' }); return true; }
    const r = await trocarMotor(d, bruto);
    json(res, r.status, r.corpo); return true;
  }
  if (p === '/api/central/esperando') {
    if (req.method !== 'POST') { json(res, 405, { erro: 'use POST' }); return true; }
    if (!d.token || req.headers.authorization !== `Bearer ${d.token}`) { json(res, 401, { erro: 'token Bearer obrigatório' }); return true; }
    let bruto = '';
    try { bruto = await corpo(req); } catch { json(res, 413, { erro: 'corpo grande demais' }); return true; }
    const r = await marcarItem(d, bruto);
    json(res, r.status, r.corpo); return true;
  }
  if (p === '/api/painel/esperando/arquivo') {
    const chave = url.searchParams.get('chave') ?? '', m = await daLista(d, chave) ? midiasDoOk(d, chave)[Number(url.searchParams.get('n'))] : undefined;
    if (m) servirMidia(req, res, m); else json(res, 404, { erro: 'arquivo não está nesta aprovação' });
    return true;
  }
  if (p === '/api/painel/esperando/detalhe') {
    const sessao = url.searchParams.get('sessao'), chave = (sessao ? perguntaDaSessao(sessao) : url.searchParams.get('chave')) ?? '';
    const blocos = await daLista(d, chave) ? detalheEsperando(d, chave) : null;
    if (blocos?.length) json(res, 200, { blocos }); else json(res, 404, { erro: 'não achei mais detalhes na origem deste item' });
    return true;
  }
  if (p === '/api/painel/chat' && req.method === 'GET') {
    json(res, 200, { ligado: conversaLigada() && !!d.conversa, msgs: d.conversa ? d.conversa.desde(Number(url.searchParams.get('desde')) || 0) : [] });
    return true;
  }
  if (p === '/api/painel/terminal/tela' || p === '/api/painel/terminal/enviar') {
    // Tela ao vivo e Assumir: só sessões abertas com `cct` (tmux "inema"). Ver: GET. Digitar: POST
    // (na 3142 exige o Bearer; a 3143 trata o POST antes, com sessão + CSRF).
    const id = (p.endsWith('/tela') ? url.searchParams.get('id') : null) ?? '';
    if (p.endsWith('/enviar')) {
      if (req.method !== 'POST') { json(res, 405, { erro: 'use POST' }); return true; }
      if (!d.token || req.headers.authorization !== `Bearer ${d.token}`) { json(res, 401, { erro: 'token Bearer obrigatório' }); return true; }
      let bruto = '';
      try { bruto = await corpo(req, 8192); } catch { json(res, 413, { erro: 'corpo grande demais' }); return true; }
      const r = await enviarComId(d, bruto, 'token:3142');
      json(res, r.status, r.corpo); return true;
    }
    const pane = paneDoId((await painelEmCache(d)).grupos.terminais.dados?.vivos ?? [], id);
    if (!pane) { json(res, 404, { erro: 'esta sessão não está no tmux (abra com cct)' }); return true; }
    const r = await telaDoPane(d, pane);
    json(res, r.status, r.corpo); return true;
  }
  if (p === '/api/painel/terminal') {
    // Conversa de uma sessão registrada, SÓ LEITURA (últimas mensagens, segredos mascarados).
    const id = url.searchParams.get('id') ?? '';
    const n = Math.min(300, Math.max(10, Number(url.searchParams.get('n')) || 80));
    if (!SID.test(id)) { json(res, 400, { erro: 'id inválido' }); return true; }
    const painel = await painelEmCache(d);
    const t = painel.grupos.terminais.dados;
    const conhecida = [...(t?.vivos ?? []), ...(t?.interrompidos ?? [])].some((s) => s.session_id === id);
    if (!conhecida) { json(res, 404, { erro: 'sessão não registrada' }); return true; }
    const arq = acharTranscript(d.caminhos.claudeProjetos, id);
    if (!arq) { json(res, 404, { erro: 'conversa não encontrada' }); return true; }
    json(res, 200, { id, mensagens: lerConversa(lerFim(arq, 1_500_000) ?? '', n) });
    return true;
  }
  if (p === '/api/painel/falha') {
    const id = Number(url.searchParams.get('id'));
    const bot = url.searchParams.get('bot');
    if (!Number.isInteger(id) || id < 1) { json(res, 400, { erro: 'id inválido' }); return true; }
    try {
      const f = bot === 'inemaccbot' ? falhaCompletaAccbot(d.caminhos.inemaccbotDb, id) : d.db ? falhaCompletaV3(d.db, id) : null;
      if (f) json(res, 200, f); else json(res, 404, { erro: 'não achei esse job' });
    } catch (e) { json(res, 200, { erro: 'sem dados', detalhe: (e as Error).message }); }
    return true;
  }
  if (p === '/api/painel' || p.startsWith('/api/painel/')) {
    const painel = await painelEmCache(d);
    if (p === '/api/painel') { json(res, 200, painel); return true; }
    const nome = p.slice('/api/painel/'.length);
    if (nome === 'alertas') { json(res, 200, painel.alertas); return true; }
    if (!GRUPOS.has(nome)) { json(res, 404, { erro: 'grupo' }); return true; }
    json(res, 200, painel.grupos[nome as keyof Painel['grupos']]);
    return true;
  }
  return false;
}

/** Servidor SÓ do painel (teste isolado, sem bot nem Telegram). */
export function servidorPainel(d: DepsPainel): Server {
  return createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://x');
    try {
      if (url.pathname === '/') { res.writeHead(302, { Location: '/jarvis' + url.search }); res.end(); return; }
      if (irAoLocal(req, res, url.pathname)) return;
      if (!(await tratarPainel(req, res, url, d))) json(res, 404, { erro: 'rota' });
    } catch (e) { json(res, 500, { erro: (e as Error).message }); }
  });
}
