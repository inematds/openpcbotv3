import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import { describe, expect, it } from 'vitest';
import { aplicarMigrations } from '../db/migrations.js';
import { lerReservaAgente, reservaSePreciso } from '../config/reserva-agente.js';
import { CotaEsgotada, cotaRegistrar, recusaCotaCodex } from '../fila/cota.js';
import { falhaCodex } from '../fila/saida-codex.js';
import { FilaSqlite } from '../fila/store.js';
import { Worker } from '../fila/worker.js';
import type { Job } from '../fila/types.js';
import { AVISO_RETOMADA, criarAdiarPorCota, esperandoCota, segundosAteConferir, valeGuardar } from './espera-cota.js';
import { criarPromptDe, Sessoes } from './agente-cli.js';

const T0 = 1_800_000_000;
const perfil = { motor: 'claude', modelo: 'm', esforco: 'low' };

function cena(o: { reserva?: boolean; erro?: () => Error | null } = {}) {
  let t = T0;
  const db = new Database(':memory:'); aplicarMigrations(db, () => t);
  const fila = new FilaSqlite(db, () => t), sessoes = new Sessoes(db, () => t);
  const avisos: string[] = [], terminados: Job[] = [], prompts: string[] = [];
  const adiar = criarAdiarPorCota({ agora: () => t, temReserva: () => !!o.reserva, reservaConfigurada: () => '', guardarSessao: (id, s) => sessoes.gravarDoJob(id, s), avisar: (_e, x) => { avisos.push(x); } });
  const promptDe = criarPromptDe({ sessoes, claudeBin: 'claude', perfilDe: () => perfil });
  const w = new Worker(fila, { fila: 'agente', dono: 'x', concorrencia: 1, leaseSegundos: 60, tarefas: {}, adiar,
    promptDe: async (j) => { const c = await promptDe(j); prompts.push(c.prompt); return { ...c, interpretarSaida: (b) => b }; },
    runners: { claude: { nome: 'claude', iniciar: () => ({ aguardar: async () => { const e = o.erro?.(); if (e) throw e; return 'ok'; }, cancelar: async () => {}, limpar: async () => {} }) } },
    aoTerminar: async (j) => { terminados.push(j); } }, () => t);
  const pedir = (texto: string) => fila.enfileirar({ fila: 'agente', kind: 'agent', tarefa: 'agente:lead', perfil, max_tentativas: 1, flow_ref: 'telegram:1', input: JSON.stringify({ chatId: '1', canal: 'telegram', texto, agente: 'lead' }) });
  return { fila, w, pedir, avisos, terminados, prompts, sessoes, ir: (n: number) => { t = n; } };
}

describe('pedido sem cota', () => {
  it('produção: guarda, avisa UMA vez, volta em ordem e termina', async () => {
    let semCota = true;
    const c = cena({ erro: () => (semCota ? new CotaEsgotada('claude', T0 + 7200) : null) });
    const a = c.pedir('faça um vídeo sobre X'), b = c.pedir('publica o guia');
    await c.w.passo(); await c.w.passo();
    expect(c.fila.obter(a.id)).toMatchObject({ status: 'queued', iniciado_em: null });
    expect(esperandoCota(c.fila.obter(a.id)!)).toBe(true);
    expect(c.avisos).toHaveLength(2);
    expect(c.avisos[0]).toMatch(/ficou guardado.*Sem reserva configurada/s);
    expect(await c.w.passo()).toBe(false);                 // não fica tentando
    c.ir(T0 + 1800); await c.w.passo(); await c.w.passo(); // reconfere calado
    expect(c.avisos).toHaveLength(2);
    expect(c.terminados).toHaveLength(0);
    semCota = false; c.ir(T0 + 7300); await c.w.passo(); await c.w.passo();
    expect(c.terminados.map((j) => [j.id, j.status, j.erro])).toEqual([[a.id, 'done', null], [b.id, 'done', null]]);
  });
  it('pergunta curta não espera: falha na hora com o motivo', async () => {
    const c = cena({ erro: () => new CotaEsgotada('claude', T0 + 7200) });
    c.pedir('qual a capital do Peru?'); await c.w.passo();
    expect(c.terminados[0]).toMatchObject({ status: 'failed' });
    expect(c.terminados[0].erro).toMatch(/sem cota/);
    expect(c.avisos).toHaveLength(0);
  });
  it('com reserva livre assume na hora, sem aviso, até em pergunta curta', async () => {
    let n = 0;
    const c = cena({ reserva: true, erro: () => (n++ ? null : new CotaEsgotada('claude', T0 + 7200)) });
    c.pedir('qual a capital do Peru?');
    await c.w.passo(); c.ir(T0 + 1); await c.w.passo();
    expect(c.terminados[0].status).toBe('done');
    expect(c.avisos).toHaveLength(0);
  });
  it('parou no meio: guarda a conversa e manda conferir antes de repetir', async () => {
    let n = 0;
    const c = cena({ erro: () => (n++ ? null : Object.assign(new CotaEsgotada('claude', T0 + 600), { comecou: true, sessao: 's-1' })) });
    const j = c.pedir('faça um vídeo'); await c.w.passo();
    expect(c.avisos[0]).toMatch(/parou no meio/);
    expect(c.sessoes.doJob(j.id)).toBe('s-1');
    c.ir(T0 + 1800); await c.w.passo();
    expect(c.prompts[0]).not.toContain(AVISO_RETOMADA);
    expect(c.prompts[1]).toContain(AVISO_RETOMADA);
    expect(c.terminados[0].status).toBe('done');
  });
  it('erro comum continua falhando; espera desiste depois de 8 dias', async () => {
    const c = cena({ erro: () => new Error('boom') });
    c.pedir('faça um vídeo'); await c.w.passo();
    expect(c.terminados[0].erro).toBe('boom');
    const d = cena({ erro: () => new CotaEsgotada('claude', undefined, true) });
    d.pedir('faça um vídeo'); await d.w.passo(); d.ir(T0 + 9 * 86400); await d.w.passo();
    expect(d.terminados[0].status).toBe('failed');
  });
  it('todos acordam na mesma hora; a volta mais cedo vence a grade', () => {
    expect(T0 + 10 + segundosAteConferir(T0 + 10)).toBe(T0 + 900 + segundosAteConferir(T0 + 900));
    expect(segundosAteConferir(T0, T0 + 300)).toBe(360);
  });
});

describe('reserva do agente', () => {
  const env = () => ({ INEMA_COTA_DB: join(mkdtempSync(join(tmpdir(), 'res-')), 's.sqlite'), CLAUDE_CONFIG_DIR: '' });
  const ag = { modelo: 'm', esforco: 'low' };
  it('só com a principal travada, com a reserva ligada, livre e em outra conta', () => {
    const e = env();
    expect(reservaSePreciso(perfil, ag, e, 'claude:inematds')).toBeUndefined();
    cotaRegistrar('claude', { ...e, CLAUDE_CONFIG_DIR: undefined }, Date.now() / 1000 + 7200);
    expect(reservaSePreciso(perfil, ag, e, '')).toBeUndefined();
    expect(reservaSePreciso(perfil, ag, e, 'claude:nei')).toBeUndefined();
    const r = reservaSePreciso(perfil, ag, e, 'claude:inematds')!;
    expect(r.vars.CLAUDE_CONFIG_DIR).toMatch(/\.claude-inematds$/);
    expect(reservaSePreciso(perfil, ag, e, 'codex')!.perfil.motor).toBe('codex');
    cotaRegistrar('claude', { ...e, ...r.vars }, Date.now() / 1000 + 7200);
    expect(reservaSePreciso(perfil, ag, e, 'claude:inematds')).toBeUndefined();
  });
  it('variável: vazia, ausente ou fora da lista = sem reserva', () => {
    const f = join(mkdtempSync(join(tmpdir(), 'res-')), 'm.env');
    for (const [txt, v] of [['INEMA_AGENTE_RESERVA=codex\n', 'codex'], ['INEMA_AGENTE_RESERVA=\n', ''], ['X=1\n', ''], ['INEMA_AGENTE_RESERVA=openrouter\n', '']]) { writeFileSync(f, txt); expect(lerReservaAgente(f)).toBe(v); }
  });
});

describe('erro do Codex', () => {
  const j = (...e: object[]) => e.map((x) => JSON.stringify(x)).join('\n');
  it('mostra o motivo do turn.failed e reconhece a cota só em evento de falha', () => {
    const f = falhaCodex(j({ type: 'thread.started', thread_id: 't' }, { type: 'turn.failed', error: { message: "You've hit your usage limit. Try again later." } }))!;
    expect(f).toMatchObject({ sessao: 't', trabalhou: false });
    expect(recusaCotaCodex(f, 1000)).toBe(4600);
    expect(recusaCotaCodex(falhaCodex(j({ type: 'error', message: 'stream disconnected' })))).toBeUndefined();
    expect(falhaCodex(j({ type: 'item.completed', item: { type: 'agent_message', text: "You've hit your usage limit" } }))).toBeUndefined();
  });
});

describe('o que fica guardado (pedidos reais do Nei, 12/2026)', () => {
  it.each(['https://x.com/r/1ET7HMU1Db/', 'crie um projeto a verdade de IA-First.', 'faça um app de lista de compras', 'monta um site para a padaria',
    'ajuste o guincho amarelo por este', 'coloca junto com o projeto de medir velocidade do carro', 'pode publicar o guia?',
    '[Complemento do pedido #1, mesmo assunto] sobre velocidade', '[anexo recebido: documento] veja', 'quero que analise esse conteúdo'])('guarda: %s', (t) => expect(valeGuardar(t)).toBe(true));
  it.each(['qual situação do alemão', 'ficou pronto o vídeo?', 'sim', 'pode fazer', 'manda aqui', 'qual a capital do Peru?', 'teve várias falhas pq',
    '[Mensagem pelo painel do Nei (Jarvis: curta). Se for sobre o painel, publicar não.]\n\n[Na tela agora: 7 erros]\n\no que está rodando agora?'])('não guarda: %s', (t) => expect(valeGuardar(t)).toBe(t.startsWith('teve')));
});
