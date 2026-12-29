// Tela Central: JS válido, sem dado embutido, sem API de fora, e o recorte dos dados (inclusive com fontes ausentes).
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { etapasIaYaml, montarCentral, sistemasCentral } from './fontes/central.js';
import { coletarEngineBridge, trocarMotor } from './fontes/motores.js';
import { CENTRAL_HTML } from './tela/central.js';
import { JARVIS_HTML } from './tela/jarvis.js';
import type { Painel } from './agregador.js';
import { caminhosPadrao, type DepsPainel } from './tipos.js';
import { Cache } from './util.js';

const deps = (home: string): DepsPainel => ({ caminhos: { ...caminhosPadrao(home), home, raizProjetos: join(home, 'projetos') }, cache: new Cache(), agora: () => 1_798_157_015, exec: async () => ({ ok: true, stdout: '', stderr: '', codigo: 0 }) } as unknown as DepsPainel);
const vazio = { versao: 'x', gerado_em: 1, ms: 1, alertas: [], grupos: {} } as unknown as Painel;

describe('tela Central', () => {
  it('o JS compila, não traz dado embutido e só escreve pela troca de motor, com a marca do painel', () => {
    const js = CENTRAL_HTML.match(/<script>([\s\S]*)<\/script>/)?.[1] ?? '';
    expect(() => new Function(js)).not.toThrow();
    expect(js).toContain('let D=null');
    expect(js.match(/method:'POST'/g)?.length).toBe(4);
    expect([...js.matchAll(/await manda\('([^']+)'/g)].map((m) => m[1])).toEqual(['/api/central/esperando', '/api/painel/terminal/novo']);
    expect(js).toMatch(/fetch\('\/api\/calor',\{method:'POST'[^}]*'X-Painel':'1'/);
    expect(js).toMatch(/'X-Painel':'1'/);
    expect(js).not.toMatch(/fetch\('https?:/);
    expect(JARVIS_HTML).toContain('href="/central"');
    expect(CENTRAL_HTML).toMatch(/<link rel="icon" type="image\/svg\+xml" href="data:image\/svg\+xml,/);
  });
  it('texto da explicação: endereço em negrito vira link certo e HTML não passa', () => {
    const js = CENTRAL_HTML, pega = (n: string) => js.match(new RegExp(`const ${n}=t=>.*`))![0];
    const rico = new Function(`const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));${pega('rico')};return rico`)() as (t: string) => string;
    expect(rico('**https://exemplo.test/a**')).toContain('href="https://exemplo.test/a"');
    expect(rico('<img src=x onerror=1> https://x.test/"onmouseover=1')).not.toMatch(/<img|"onmouseover/);
  });
  it('trocar a conta do Claude leva os papéis no rascunho, e voltar à conta aplicada desfaz', () => {
    const js = CENTRAL_HTML, ini = js.indexOf('const R=new Map()'), fim = js.indexOf('const listaEsf=');
    const t = new Function(`const D={papeis:{traducao:{},critico:{},revisor:{}}},S={'ativa:claude':'nei','reserva:critico':'','papel:traducao':{motor:'claude',conta:'segue'},'papel:critico':{motor:'codex',conta:'nei'},'papel:revisor':{motor:'claude',conta:'nei'}};${js.slice(ini, fim)};return{mexe,contaP,rasc:()=>[...R.keys()].sort()}`)() as { mexe: (k: string, c: string | null, v: string) => void; contaP: (k: string) => string; rasc: () => string[] };
    t.mexe('ativa:claude', null, 'inematds');
    expect(t.rasc()).toEqual(['ativa:claude', 'papel:critico', 'papel:revisor']);
    expect([t.contaP('traducao'), t.contaP('revisor')]).toEqual(['inematds', 'inematds']);
    t.mexe('ativa:claude', null, 'nei');
    expect(t.rasc()).toEqual([]);
    // O que já estava no rascunho antes da troca geral continua depois de desistir dela.
    t.mexe('papel:revisor', 'conta', 'inematds'); t.mexe('ativa:claude', null, 'inematds'); t.mexe('ativa:claude', null, 'nei');
    expect(t.rasc()).toEqual(['papel:revisor']);
  });
  it('conta trocada pelo Jarvis leva tradutor, crítico e revisor; sem o pedido, nada muda', async () => {
    const h = mkdtempSync(join(tmpdir(), 'central-')); mkdirSync(join(h, '.config/inema'), { recursive: true });
    const arq = join(h, '.config/inema/modelos.env'), ler = async () => (await import('node:fs')).readFileSync(arq, 'utf8'), txt = 'INEMA_TRADUCAO_CLAUDE_DIR=~/.claude-inematds\nINEMA_CRITICO_CLAUDE_DIR=\nINEMA_REVISOR_CLAUDE_DIR=\n';
    writeFileSync(arq, txt);
    await trocarMotor(deps(h), '{"acao":"conta","plataforma":"claude","conta":"inematds"}'); expect(await ler()).toBe(txt);
    await trocarMotor(deps(h), '{"acao":"conta","plataforma":"codex","conta":"tec","papeis":true}'); expect(await ler()).toBe(txt);
    expect((await trocarMotor(deps(h), '{"acao":"conta","plataforma":"claude","conta":"inematds","papeis":true}')).status).toBe(200);
    expect(await ler()).toBe('INEMA_TRADUCAO_CLAUDE_DIR=\nINEMA_CRITICO_CLAUDE_DIR=~/.claude-inematds\nINEMA_REVISOR_CLAUDE_DIR=~/.claude-inematds\n');
    expect(JARVIS_HTML).toContain('href="/central#chave"'); expect(JARVIS_HTML).not.toContain('data-eb="tudo"');
  });
  it('lê as etapas de um ia.yaml e ignora o resto', () => {
    expect(etapasIaYaml('api:\n  autorizada: false\netapas:\n  roteiro: # x\n    motor: codex\n    modelo: EXECUTOR # y\n  capa:\n    motor: claude\noutro:\n  z:\n    motor: codex\n'))
      .toEqual([{ etapa: 'roteiro', motor: 'codex', modelo: 'EXECUTOR' }, { etapa: 'capa', motor: 'claude', modelo: '' }]);
  });
  it('fonte ausente vira "sem leitura", sem derrubar a tela', async () => {
    const c = await montarCentral(deps(mkdtempSync(join(tmpdir(), 'central-'))), vazio);
    expect(c.ok).toBe(false);
    expect(c.sis.length).toBe(28);
    expect(c.sis.every((s) => s.estado === 'semdados')).toBe(true);
  });
  it('papel sem conta gravada vai marcado para a tela avisar (29/12/2026)', async () => {
    const h = mkdtempSync(join(tmpdir(), 'central-')); mkdirSync(join(h, '.config/inema'), { recursive: true });
    const grava = (x: string) => writeFileSync(join(h, '.config/inema/modelos.env'), 'INEMA_CLAUDE_TOPO=claude-opus-5-6\n' + x), le = async () => (await coletarEngineBridge(deps(h))).dados as unknown as Record<string, { conta_claude: string; conta_gravada: boolean }>;
    grava('');
    expect([(await le()).critico, (await le()).revisor].map((x) => [x.conta_claude, x.conta_gravada])).toEqual([['inematds', false], ['inematds', false]]);
    grava('INEMA_CRITICO_CLAUDE_DIR=\nINEMA_REVISOR_CLAUDE_DIR=~/.claude-inematds\n');
    expect([(await le()).critico, (await le()).revisor].map((x) => [x.conta_claude, x.conta_gravada])).toEqual([['nei', true], ['inematds', true]]);
  });
  it('produção com falha aparece como erro', () => {
    const p = { ...vazio, grupos: { producao: { ok: true, dados: { hoje: [1, 2], falhas: [1], presas: [] } } } } as unknown as Painel;
    expect(sistemasCentral(p)[0]).toMatchObject({ id: 'producao', estado: 'erro', n: [2, 'rodadas hoje'] });
  });
  it('a conta do tradutor entra só da lista, e sem conta no pedido a linha não muda', async () => {
    const h = mkdtempSync(join(tmpdir(), 'central-')); mkdirSync(join(h, '.config/inema'), { recursive: true });
    const arq = join(h, '.config/inema/modelos.env'), ler = async () => (await import('node:fs')).readFileSync(arq, 'utf8');
    writeFileSync(arq, 'INEMA_CLAUDE_TOPO=claude-opus-5-6\nINEMA_TRADUCAO_MOTOR=claude\nINEMA_TRADUCAO_CLAUDE_DIR=~/.claude-inematds\n');
    const b = { acao: 'traducao', motor: 'claude', modelo: 'claude-opus-5-6', esforco: 'low' };
    expect((await trocarMotor(deps(h), JSON.stringify(b))).status).toBe(200);
    expect(await ler()).toContain('INEMA_TRADUCAO_CLAUDE_DIR=~/.claude-inematds');
    expect((await trocarMotor(deps(h), JSON.stringify({ ...b, conta: 'nei' }))).status).toBe(200);
    expect(await ler()).toMatch(/INEMA_TRADUCAO_CLAUDE_DIR=\n/);
    for (const conta of ['tec', '../x', 'constructor']) expect((await trocarMotor(deps(h), JSON.stringify({ ...b, conta }))).status).toBe(400);
  });
  it('limites de uso: lê o padrão, grava só valor válido e mostra a situação do vigia', async () => {
    const { readFileSync, existsSync } = await import('node:fs');
    const h = mkdtempSync(join(tmpdir(), 'central-')), arq = join(h, '.config/inema/chaveamento.json'); mkdirSync(join(h, '.config/inema'), { recursive: true });
    expect((await montarCentral(deps(h), vazio)).limites).toMatchObject({ cfg: { ligado: false, aviso_pct: 90, troca_pct: 98 }, em: null, contas: [] });
    const b = { acao: 'chaveamento', ligado: true, aviso_pct: 85, troca_pct: 95, longos: 'segurar', outro_motor: false, voltar: true };
    for (const ruim of [{ aviso_pct: 95 }, { aviso_pct: 49 }, { troca_pct: 101 }, { aviso_pct: '85' }, { aviso_pct: 85.5 }, { ligado: 'sim' }, { longos: 'x' }, { voltar: undefined }]) expect((await trocarMotor(deps(h), JSON.stringify({ ...b, ...ruim }))).status).toBe(400);
    expect(existsSync(arq)).toBe(false);
    expect((await trocarMotor(deps(h), JSON.stringify({ ...b, extra: 1 }))).status).toBe(200);
    expect(JSON.parse(readFileSync(arq, 'utf8'))).toEqual({ ligado: true, aviso_pct: 85, troca_pct: 95, longos: 'segurar', outro_motor: false, voltar: true });
    expect((await montarCentral(deps(h), vazio)).limites.cfg.aviso_pct).toBe(85);
  });
  it('menus novos: reserva do crítico, voz, OK da quarentena e baixa de aviso só aceitam a lista', async () => {
    const { readFileSync, existsSync } = await import('node:fs');
    const h = mkdtempSync(join(tmpdir(), 'central-')), c = join(h, '.config/inema'); mkdirSync(c, { recursive: true });
    const pj = join(h, 'projetos/p1'); mkdirSync(pj, { recursive: true });
    writeFileSync(join(c, 'modelos.env'), 'INEMA_CLAUDE_OPCOES=claude-opus-5-6\nINEMA_CRITICO_RESERVA=\n');
    writeFileSync(join(c, 'painel-avisos.json'), JSON.stringify([{ titulo: 'A', ate: '2026-11-11', nivel: 'aviso' }, { titulo: 'B', ate: '2026-12-31', nivel: 'aviso' }]));
    const ex = (data: string, modelo: string) => JSON.stringify({ data, etapa: 'e1', motor: 'claude', modelo, esforco: '', status: 'ok' });
    writeFileSync(join(pj, 'ia-execucoes.jsonl'), [ex('2026-12-24T10:00:00-03:00', 'a'), ex('2026-12-24T11:00:00-03:00', 'b')].join('\n') + '\n');
    const d = { ...deps(h), exec: async () => ({ ok: true, stdout: join(pj, 'ia-execucoes.jsonl') + '\n', stderr: '', codigo: 0 }) } as unknown as DepsPainel;
    const pede = async (b: unknown) => (await trocarMotor(d, JSON.stringify(b))).status, env = () => readFileSync(join(c, 'modelos.env'), 'utf8');
    expect(await pede({ acao: 'critico_reserva', valor: 'claude:claude-opus-5-6:low' })).toBe(200);
    expect(env()).toContain('INEMA_CRITICO_RESERVA=claude:claude-opus-5-6:low');
    for (const valor of ['codex:gpt-6.2-sol:low', 'claude:outro:low', 'claude:claude-opus-5-6:low:x', 'claude:claude-opus-5-6:low\nX=1']) expect(await pede({ acao: 'critico_reserva', valor })).toBe(400);
    expect(await pede({ acao: 'voz', principal: 'inemavox:bella', reserva: 'edge:pt-BR-FranciscaNeural' })).toBe(200);
    expect(env()).toMatch(/INEMA_VOZ_MOTOR=inemavox\nINEMA_VOZ_MODELO=bella\nINEMA_VOZ_RESERVA=edge:pt-BR-FranciscaNeural/);
    expect(await pede({ acao: 'voz', principal: 'inemavox:bella', reserva: 'inemavox:bella' })).toBe(400);
    expect(await pede({ acao: 'voz', principal: 'inemavox:../x', reserva: '' })).toBe(400);
    expect(await pede({ acao: 'quarentena_ok', projeto: 'p1', etapa: 'outra' })).toBe(400);
    expect(existsSync(join(c, 'motores-quarentena-ok.json'))).toBe(false);
    expect(await pede({ acao: 'quarentena_ok', projeto: 'p1', etapa: 'e1' })).toBe(200);
    expect(Object.keys(JSON.parse(readFileSync(join(c, 'motores-quarentena-ok.json'), 'utf8')) as object)).toEqual(['p1/e1']);
    expect(await pede({ acao: 'quarentena_ok', projeto: 'p1', etapa: 'e1' })).toBe(400);
    expect(await pede({ acao: 'aviso_baixa', titulo: 'A', ate: 'x' })).toBe(400);
    expect(await pede({ acao: 'aviso_baixa', titulo: 'A', ate: '2026-11-11' })).toBe(200);
    expect(JSON.parse(readFileSync(join(c, 'painel-avisos.json'), 'utf8'))).toEqual([{ titulo: 'B', ate: '2026-12-31', nivel: 'aviso' }]);
  });
});
