// Tela Central: JS válido, sem dado embutido, sem API de fora, e o recorte dos dados (inclusive com fontes ausentes).
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { etapasIaYaml, montarCentral, sistemasCentral } from './fontes/central.js';
import { trocarMotor } from './fontes/motores.js';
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
    expect(js.match(/method:'POST'/g)?.length).toBe(1);
    expect(js).toMatch(/'X-Painel':'1'/);
    expect(js).not.toMatch(/fetch\('https?:/);
    expect(JARVIS_HTML).toContain('href="/central"');
  });
  it('lê as etapas de um ia.yaml e ignora o resto', () => {
    expect(etapasIaYaml('api:\n  autorizada: false\netapas:\n  roteiro: # x\n    motor: codex\n    modelo: EXECUTOR # y\n  capa:\n    motor: claude\noutro:\n  z:\n    motor: codex\n'))
      .toEqual([{ etapa: 'roteiro', motor: 'codex', modelo: 'EXECUTOR' }, { etapa: 'capa', motor: 'claude', modelo: '' }]);
  });
  it('fonte ausente vira "sem leitura", sem derrubar a tela', async () => {
    const c = await montarCentral(deps(mkdtempSync(join(tmpdir(), 'central-'))), vazio);
    expect(c.ok).toBe(false);
    expect(c.sis.length).toBe(25);
    expect(c.sis.every((s) => s.estado === 'semdados')).toBe(true);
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
});
