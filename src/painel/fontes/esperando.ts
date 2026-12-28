// "Esperando você" da Central: a lista (título, por que está ali, o que fazer, marca) e a explicação de cada item,
// lida na origem quando o Nei clica em "Explicar melhor". Só leitura. O navegador manda só a chave: todo caminho de
// arquivo sai daqui ou do estado do vigia, nunca do pedido. Texto livre passa por `mascarar`.
import { existsSync, realpathSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';

import { acaoDe, type AcaoEsperando } from '../acao-esperando.js';
import { acompanharPendencias, lerMarcas, marcaDe, type Marca } from '../marcas-esperando.js';
import type { DepsPainel } from '../tipos.js';
import { corta, lerFim, lerJson, lerTexto, paraEpoch } from '../util.js';
import { assumirLigado } from './assumir.js';
import { fluxoEsperando } from './bots.js';
import { acharTranscript, lerConversa, mascarar, perguntaPendente } from './sessoes.js';
import { pendenciasComTexto } from './terminais.js';

type J = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export type GrupoEsperando = 'pergunta' | 'ok' | 'espera' | 'pendencia';
export interface ItemCentral { chave: string; grupo: GrupoEsperando; titulo: string; sub: string; senao?: string; desde: number | null; acao: AcaoEsperando; marca: Marca | null; saiu?: true }
export interface Bloco { t: string; x: string; fechado?: true; midia?: { nome: string; tipo: 'audio' | 'video'; url: string }[] }

const LIMPA = (s: unknown, n: number) => corta(mascarar(String(s ?? '')).trim(), n);
const vigia = (d: DepsPainel, nome: string): J | null => { const e = lerJson<Record<string, J>>(d.caminhos.continua); return e && Object.hasOwn(e, nome) ? e[nome] : null; };
const nomeVigia = (chave: string) => chave.slice(7, chave.lastIndexOf(':'));

/** Por que o vigia parou, em uma frase. */
export function motivoVigia(resultado: unknown, estado = '', esperava = ''): string {
  const r = String(resultado ?? '').replace(/\s+/g, ' ').trim(), teto = r.match(/^teto: esperou (\d+) h/);
  if (teto) return esperava ? `Esperou ${teto[1]} horas ${esperava}, que não chegou.` : `Esperou ${teto[1]} horas e o que faltava não chegou.`;
  if (!r) return estado === 'esperando' ? 'Passou do tempo máximo de espera.' : 'O registro não diz o motivo.';
  return LIMPA(r.replace(/^FALHOU:\s*/, ''), 190);
}

/** Bilhete do vigia (CONTINUAR.md) e o que dele interessa: nome do trabalho em português e o que ele esperava. */
function bilheteDe(d: DepsPainel, v: J | null): { texto: string | null; nome: string; esperava: string } {
  const texto = v?.pasta ? noProjeto(d, join(String(v.pasta), 'CONTINUAR.md')) : null;
  const l = (texto?.split('\n').find((x) => x.trim()) ?? '').replace(/^#+\s*/, '').replace(/^(?:CONTINUAR\b[^—:]*[—:]|Embed:)\s*/i, '').replace(/`/g, '').trim();
  return { texto, nome: l.charAt(0).toUpperCase() + l.slice(1), esperava: texto?.includes('URL.txt') && !existsSync(join(String(v?.pasta), 'URL.txt')) ? 'pelo link do vídeo no YouTube' : '' };
}

// Itens que esta tela já mostrou: só eles podem ser marcados ou explicados. Chave inventada não vale.
const servidas = new Set<string>();
export const itemConhecido = (d: DepsPainel, chave: string) => servidas.has(chave) || Object.hasOwn(lerMarcas(d.caminhos.marcasEsperando) ?? {}, chave);

const ehMapa = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v);
/** Pergunta que a tela mostrou dessa sessão (o Jarvis usa quando a sessão já fechou). */
export const perguntaDaSessao = (sid: string) => [...servidas].filter((c) => c.startsWith(`pergunta:${sid}:`)).pop() ?? null;

/** Grupos cuja origem não deu leitura: a tela diz isso, em vez de "Nada aqui". */
export function gruposSemLeitura(d: DepsPainel, grupos: Record<string, { ok?: boolean; ausentes?: string[] } | undefined>): GrupoEsperando[] {
  const falta = (g: string, fonte: string) => !grupos[g]?.ok || !!grupos[g]?.ausentes?.includes(fonte);
  return [...(falta('terminais', 'terminais') ? ['pergunta' as const] : []), ...(falta('bots', 'inemaccbot.db') || ['zelador', 'relatorios', 'tendencias'].some((g) => !grupos[g]?.ok || !!grupos[g]?.ausentes?.length) ? ['ok' as const] : []),
    ...(falta('producao', 'continua/estado.json') || !ehMapa(lerJson(d.caminhos.continua)) ? ['espera' as const] : []), ...(lerTexto(d.caminhos.pendencias) === null ? ['pendencia' as const] : [])];
}

export function montarItens(d: DepsPainel, itens: J[], vivos: J[]): ItemCentral[] {
  const hubTxt = lerTexto(d.caminhos.pendencias), pend = pendenciasComTexto(hubTxt) ?? [];
  if (hubTxt?.trim()) acompanharPendencias(d.caminhos.marcasEsperando, new Set(pend.map((p) => `pendencia:${p.id}`)), d.agora());
  const ms = lerMarcas(d.caminhos.marcasEsperando) ?? {}, out: ItemCentral[] = [], hub = join(d.caminhos.raizProjetos, 'wifi');
  const poe = (chave: string, grupo: GrupoEsperando, titulo: string, sub: string, desde: number | null, acao: AcaoEsperando, senao?: string, vez = desde) =>
    out.push({ chave, grupo, titulo, sub, ...(senao && { senao }), desde: vez, acao, marca: marcaDe(ms, { chave, desde: vez ?? undefined }) });
  for (const i of itens) {
    const chave = String(i.chave), texto = String(i.texto), desde = typeof i.desde === 'number' ? i.desde : null;
    if (i.tipo === 'pergunta') {
      const s = vivos.find((v) => v.session_id === chave.split(':')[1]), [q, senao] = texto.replace(/^[^:]* pergunta: (\d\) )?/, '').split(/\s*Sem resposta, assumo:\s*/);
      poe(chave, 'pergunta', q.charAt(0).toUpperCase() + q.slice(1), [s?.projeto, s?.retrato?.nome].filter(Boolean).join(' · '), desde, acaoDe({ chave, texto }, { digita: !!s?.tmux && assumirLigado() }), senao, s?.transcript?.pergunta_em ?? desde);  // mensagem depois do Feito = perguntou de novo
    } else if (i.tipo === 'ok') {
      const f = chave.startsWith('ok:') ? fluxoEsperando(d.caminhos.inemaccbotDb, chave) : null;
      poe(chave, 'ok', f ? `Aprovar a fase "${f.fase}" de ${f.ref} (${f.tipo})` : texto.replace(/ — https?:\S+$/, '').replace(/ \(~\/\S+\)$/, ''), f ? LIMPA(f.assunto, 160) : '', desde, acaoDe({ chave, texto }, { ref: f?.ref }));
    } else if (i.tipo === 'espera') {
      const v = vigia(d, nomeVigia(chave)), b = bilheteDe(d, v);
      poe(chave, 'espera', LIMPA(b.nome, 170) || nomeVigia(chave), `${motivoVigia(v?.resultado, v?.estado, b.esperava)} · ${nomeVigia(chave)}`, paraEpoch(v?.fim) ?? desde, acaoDe({ chave, texto }, { bilhete: v?.pasta, pasta: hub }));
    }
  }
  // Direto do arquivo, e não dos 8 do topo: quem marca as primeiras precisa ver as seguintes.
  for (const p of pend) {
    const chave = `pendencia:${p.id}`;
    poe(chave, 'pendencia', LIMPA(p.titulo, 200), '', null, acaoDe({ chave, texto: p.titulo }, { pasta: hub }));
  }
  // Guardado ou ignorado que a origem não devolve mais continua no lugar, com a volta, até o Nei tirar.
  const vistos = new Set(out.map((o) => o.chave));
  for (const [chave, r] of Object.entries(ms)) {
    if ((r?.m !== 'depois' && r?.m !== 'ignorar') || !r.ficha || vistos.has(chave)) continue;
    out.push({ chave, grupo: r.ficha.grupo as GrupoEsperando, titulo: r.ficha.titulo, sub: r.ficha.sub, desde: null, acao: { fazer: 'Já não está mais esperando: foi resolvido ou saiu da origem. Marque Feito para tirar daqui.' }, marca: r.m, saiu: true });
  }
  for (const o of out) servidas.add(o.chave);
  return out;
}

/** Texto de um arquivo só se ele estiver mesmo dentro da raiz (atalho para fora não passa). */
function estaDentro(raiz: string, arq: string): boolean {
  try { return realpathSync(arq).startsWith(realpathSync(raiz) + sep); } catch { return false; }
}
/** Pastas de ~/projetos/output costumam ser atalho para o HD de arquivo: vale o que está dentro da pasta que o atalho
 * de primeiro nível aponta. Atalho mais fundo, ou fora de output, não passa. */
function noOutput(d: DepsPainel, arq: string): boolean {
  const raiz = join(d.caminhos.raizProjetos, 'output'), [pasta, ...resto] = relative(raiz, arq).split(sep);
  return !!pasta && pasta !== '..' && resto.length > 0 && estaDentro(join(raiz, pasta), arq);
}
const noProjeto = (d: DepsPainel, arq: string): string | null => (estaDentro(d.caminhos.raizProjetos, arq) || noOutput(d, arq) ? lerTexto(arq) : null);
const dentro = (raiz: string, arq: string): string | null => (estaDentro(raiz, arq) ? lerTexto(arq) : null);

function daPergunta(d: DepsPainel, sid: string, pergunta: string): Bloco[] | null {
  const arq = acharTranscript(d.caminhos.claudeProjetos, sid);
  if (!arq || !estaDentro(d.caminhos.claudeProjetos, arq)) return null;
  const conv = [...lerConversa(lerFim(arq, 1_500_000) ?? '', 400, 9000)].reverse();
  const resp = conv.find((m) => m.quem === 'claude'), ped = conv.find((m) => m.quem === 'voce' && !/^\s*</.test(m.texto));
  return [...(resp ? [{ t: perguntaPendente([...conv].reverse()) === pergunta ? 'O que a sessão escreveu, com a pergunta no fim' : 'A sessão já andou depois desta pergunta. A última mensagem dela', x: resp.texto }] : []), ...(ped ? [{ t: 'Seu último pedido nessa sessão', x: corta(ped.texto, 1500) }] : [])];
}

const TIPO_MIDIA: Record<string, string> = { mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', mp4: 'video/mp4' };
const artefato = (d: DepsPainel, dados: string | null) => (dados && /\.(txt|md|json)$/.test(dados) ? dentro(join(d.caminhos.raizProjetos, 'inemaccbot'), dados) : null);

/** Áudios e vídeos que o fluxo citou no artefato e que existem em ~/projetos/output: é o que o Nei vai aprovar. */
export function midiasDoOk(d: DepsPainel, chave: string): { arq: string; mime: string }[] {
  const f = chave.startsWith('ok:') ? fluxoEsperando(d.caminhos.inemaccbotDb, chave) : null, txt = f && artefato(d, f.dados);
  if (!txt) return [];
  return [...new Set(txt.match(/\/[^\s"'`]+\.(?:mp3|m4a|wav|mp4)\b/g) ?? [])].filter((a) => noOutput(d, a)).slice(0, 6)
    .map((arq) => ({ arq, mime: TIPO_MIDIA[arq.split('.').pop()!] }));
}

function doOk(d: DepsPainel, chave: string): Bloco[] | null {
  const f = fluxoEsperando(d.caminhos.inemaccbotDb, chave);
  if (!f) return null;
  const txt = artefato(d, f.dados), midia = midiasDoOk(d, chave).map((m, n) => ({ nome: basename(m.arq), tipo: m.mime.split('/')[0] as 'audio' | 'video', url: `/api/painel/esperando/arquivo?n=${n}&chave=${encodeURIComponent(chave)}` }));
  return [{ t: 'O pedido', x: LIMPA(f.assunto, 3000) }, { t: 'O que está parado', x: `O fluxo ${f.ref} (${f.tipo}) terminou a fase "${f.fase}" e só segue com a sua aprovação.` }, ...(midia.length ? [{ t: 'Ouça ou veja antes de aprovar', x: '', midia }] : []), ...(txt ? [{ t: 'O que ele fez para você aprovar', x: LIMPA(txt, 8000) }] : [])];
}

function doVigia(d: DepsPainel, nome: string): Bloco[] | null {
  const v = vigia(d, nome);
  if (!v) return null;
  const { texto: b, nome: trabalho, esperava } = bilheteDe(d, v);
  const falta = b?.match(/^#{2,}\s+(?:[^\n]*\bfalta\b|Fazer\b)[^\n]*\n([\s\S]*?)(?=^#{1,2} |(?![\s\S]))/im)?.[1];
  // O trabalho que devia entregar o que este esperava deixa o motivo num arquivo falhou-X, citado no bilhete.
  const antes = b?.match(/\/[^\s`]*\/falhou-\w+/)?.[0], erroAntes = antes ? noProjeto(d, antes) : null;
  const r = String(v.resultado ?? '');
  return [
    ...(b ? [{ t: 'O trabalho', x: LIMPA(trabalho, 400) }] : []),
    { t: 'Por que parou', x: /^teto:/.test(r) || !r ? motivoVigia(r, v.estado, esperava) : LIMPA(r.replace(/^FALHOU:\s*/, ''), 5000) },
    ...(erroAntes ? [{ t: 'Por que não chegou: o que o trabalho anterior registrou', x: LIMPA(erroAntes, 2500) }] : []),
    ...(falta ? [{ t: 'O que falta', x: LIMPA(falta, 5000) }] : []),
    { t: 'Quando', x: `Começou a esperar em ${v.desde ?? '?'}${v.fim ? `, parou em ${v.fim}` : ''}. Tentativa ${v.tentativa ?? 1}.` },
    ...(b ? [{ t: 'Bilhete completo', x: LIMPA(b, 12000), fechado: true as const }] : []),
  ];
}

function doZelador(d: DepsPainel, semana: string): Bloco[] | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(semana)) return null;
  const raiz = join(d.caminhos.home, '.local/share/zelador'), arq = join(raiz, 'pautas', `${semana}.json`), p = estaDentro(raiz, arq) ? lerJson<J>(arq) : null, dec = lerJson<Record<string, J>>(join(raiz, 'decisoes.json')) ?? {};
  if (!p) return null;
  const abertos = (Array.isArray(p.itens) ? p.itens as J[] : []).filter((x) => x && !dec[x.id]?.decisao);
  return [
    { t: 'Resumo da semana', x: LIMPA(typeof p.resumo === 'string' ? p.resumo : p.resumo?.texto, 3000) },
    { t: `As primeiras de ${abertos.length} propostas abertas`, x: abertos.slice(0, 12).map((x) => `- ${LIMPA(x.titulo, 160)}: ${LIMPA(x.proposta_simples ?? x.proposta, 260)}`).join('\n') },
  ].filter((x) => x.x);
}

function doRelatorio(d: DepsPainel, nome: string, dia: string): Bloco[] | null {
  const pasta = nome === 'zelador-noite' ? '.local/share/zelador/noite' : nome === 'relatorio-criticos' ? '.local/share/explicavideos/relatorios' : null;
  if (!pasta || !/^\d{4}-\d{2}-\d{2}$/.test(dia)) return null;
  const txt = dentro(join(d.caminhos.home, pasta), join(d.caminhos.home, pasta, `${dia}.md`));
  if (txt) return [{ t: 'O relatório', x: LIMPA(txt, 60_000) }];
  // O zelador grava o .json antes do .md: sem o texto, mostra as listas.
  const arqJ = join(d.caminhos.home, pasta, `${dia}.json`), j = estaDentro(join(d.caminhos.home, pasta), arqJ) ? lerJson<J>(arqJ) : null, lista = (v: unknown) => (Array.isArray(v) ? v.map((x) => `- ${typeof x === 'string' ? x : JSON.stringify(x)}`).join('\n') : '');
  return j && (lista(j.grave) || lista(j.atencao)) ? [{ t: 'Grave', x: LIMPA(lista(j.grave), 20_000) || 'nada' }, { t: 'Atenção', x: LIMPA(lista(j.atencao), 20_000) || 'nada' }] : null;
}

/** Explicação de um item pela chave; `null` se a origem sumiu ou o tipo não tem mais a dizer. */
export function detalheEsperando(d: DepsPainel, chave: string): Bloco[] | null {
  const [tipo, a = '', b = ''] = chave.split(':');
  if (tipo === 'pergunta') return daPergunta(d, a, chave.slice(tipo.length + a.length + 2));
  if (tipo === 'ok') return doOk(d, chave);
  if (tipo === 'espera') return doVigia(d, nomeVigia(chave));
  if (tipo === 'zelador-pauta') return doZelador(d, a);
  if (tipo === 'relatorio-chegou') return doRelatorio(d, a, b);
  if (tipo === 'pendencia') {
    const p = pendenciasComTexto(lerTexto(d.caminhos.pendencias))?.find((x) => x.id === chave.slice(10));
    return p ? [{ t: 'O que está anotado', x: LIMPA(p.texto, 6000) }] : null;
  }
  if (tipo === 'radar') {
    const ps = (lerJson<J>(d.caminhos.oportunidades)?.pautas ?? []) as J[];
    return ps.length ? [{ t: 'As pautas', x: ps.filter((p) => p.estado === 'esperando').map((p) => `${p.n}) ${LIMPA(p.titulo ?? p.slug, 200)}${p.ultima ? `: ${LIMPA(p.ultima, 300)}` : ''}`).join('\n') }] : null;
  }
  return null;
}
