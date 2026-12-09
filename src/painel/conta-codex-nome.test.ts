import { describe, it, expect } from 'vitest';
import { contaCodexNome } from './fontes/motores.js';

describe('contaCodexNome', () => {
  it('traduz a pasta do Codex no nome da conta', () => {
    expect(contaCodexNome('/home/x/.codex-2')).toBe('inematds');
    expect(contaCodexNome('/home/x/.codex-tec/')).toBe('tec');
    expect(contaCodexNome('/home/x/.codex')).toBe('nei');
    expect(contaCodexNome('/home/x/.codex-outra')).toBe('.codex-outra');
  });
});

import { valorEnv } from './fontes/creditos.js';
describe('valorEnv', () => {
  it('lê a conta dos .env do claude-conta e do codex-conta', () => {
    expect(valorEnv('CONTA=inematds\n', 'CONTA')).toBe('inematds');
    expect(valorEnv('# x\nexport CODEX_HOME="/h/.codex-tec"\n', 'CODEX_HOME')).toBe('/h/.codex-tec');
    expect(valorEnv(null, 'CONTA')).toBeNull();
  });
});

import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { trocarEsforco } from './fontes/motores.js';
describe('trocarEsforco', () => {
  const novoHome = () => {
    const h = mkdtempSync(join(tmpdir(), 'esf-'));
    mkdirSync(join(h, '.config/inema'), { recursive: true });
    writeFileSync(join(h, '.config/inema/modelos.env'), '# x\nINEMA_CLAUDE_EXECUTOR_EFFORT=low\nINEMA_CODEX_TOPO_EFFORT=high\nINEMA_CLAUDE_EFFORT=low\n');
    return h;
  };
  const deps = (h: string) => ({ caminhos: { home: h }, cache: { apagar: () => {} } }) as never;
  it('grava o esforço do nível e mantém o resto', () => {
    const h = novoHome();
    expect(trocarEsforco(deps(h), 'claude', 'EXECUTOR', 'max').status).toBe(200);
    expect(trocarEsforco(deps(h), 'codex', 'TOPO', '').status).toBe(200);
    expect(readFileSync(join(h, '.config/inema/modelos.env'), 'utf8')).toBe('# x\nINEMA_CLAUDE_EXECUTOR_EFFORT=max\nINEMA_CODEX_TOPO_EFFORT=\nINEMA_CLAUDE_EFFORT=max\n');
  });
  it('recusa fora da lista', () => {
    const h = novoHome();
    expect(trocarEsforco(deps(h), 'codex', 'TOPO', 'max').status).toBe(400);
    expect(trocarEsforco(deps(h), 'claude', 'TOPO', 'xhigh').status).toBe(400);
    expect(trocarEsforco(deps(h), 'claude', 'X', 'low').status).toBe(400);
    expect(trocarEsforco(deps(h), 'claude', 'TOPO', 'low\nINEMA_X=1').status).toBe(400);
  });
});

import { symlinkSync } from 'node:fs';
import { trocarEsforcoPadrao } from './fontes/motores.js';
describe('trocarEsforcoPadrao', () => {
  const casa = () => {
    const h = mkdtempSync(join(tmpdir(), 'esfp-'));
    mkdirSync(join(h, '.config/inema'), { recursive: true }); mkdirSync(join(h, '.claude')); mkdirSync(join(h, '.codex')); mkdirSync(join(h, '.codex-2'));
    writeFileSync(join(h, '.config/inema/claude-conta.env'), 'CONTA=nei\n');
    writeFileSync(join(h, '.config/inema/codex-conta.env'), `CODEX_HOME=${join(h, '.codex-2')}\n`);
    writeFileSync(join(h, '.claude/settings.json'), JSON.stringify({ model: 'opus', effortLevel: 'low', modelSettings: { 'claude-opus-5-5': { effortLevel: 'medium' } } }, null, 2) + '\n');
    writeFileSync(join(h, '.codex/config.toml'), 'model = "gpt-x"\nmodel_reasoning_effort = "medium"\n\n[projects."/a"]\nmodel_reasoning_effort = "low"\n');
    symlinkSync(join(h, '.codex/config.toml'), join(h, '.codex-2/config.toml'));
    return h;
  };
  const deps = (h: string) => ({ caminhos: { home: h }, cache: { apagar: () => {} } }) as never;
  it('Claude: grava no modelSettings do modelo padrão', () => {
    const h = casa();
    expect(trocarEsforcoPadrao(deps(h), 'claude', 'high').status).toBe(200);
    const s = JSON.parse(readFileSync(join(h, '.claude/settings.json'), 'utf8'));
    expect(s.modelSettings['claude-opus-5-5'].effortLevel).toBe('high');
    expect(s.effortLevel).toBe('low');
  });
  it('Codex: troca só a linha do topo e mantém o link', () => {
    const h = casa();
    expect(trocarEsforcoPadrao(deps(h), 'codex', 'xhigh').status).toBe(200);
    expect(readFileSync(join(h, '.codex/config.toml'), 'utf8')).toBe('model = "gpt-x"\nmodel_reasoning_effort = "xhigh"\n\n[projects."/a"]\nmodel_reasoning_effort = "low"\n');
    expect(trocarEsforcoPadrao(deps(h), 'codex', 'max').status).toBe(400);
    expect(trocarEsforcoPadrao(deps(h), 'claude', 'x"\n').status).toBe(400);
  });
});
